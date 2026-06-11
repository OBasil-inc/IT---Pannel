/**
 * MikroTik Live Monitor - ENHANCED VERSION
 * Fitur baru:
 * - Ping monitor otomatis ke 8.8.8.8
 * - Alert suhu otomatis
 * - Hotspot user aktif
 * - Grafik historis (simpan 60 data point)
 * - DHCP client list lengkap
 * - Dynamic config via API (host, user, password, port)
 */

require('dotenv').config();

const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const auth = require("./middleware/auth");
const { RouterOSAPI } = require('node-routeros');
const { promises } = require('dns');

// ─────────────────────────────────────────────
// CONFIG
// ─────────────────────────────────────────────
const CONFIG = {
  host: process.env.MIKROTIK_HOST || '10.10.1.1',
  user: process.env.MIKROTIK_USER || 'basil',
  password: process.env.MIKROTIK_PASS || '123456',
  port: parseInt(process.env.MIKROTIK_PORT || '8728'),
  interval: parseInt(process.env.POLL_INTERVAL || '3000'),
  httpPort: parseInt(process.env.HTTP_PORT || '3000'),
  tempAlert: parseInt(process.env.TEMP_ALERT || '75'),
  pingTarget: process.env.PING_TARGET || '8.8.8.8',
  pingInterval: parseInt(process.env.PING_INTERVAL || '30000'),
  historyMax: 60,
};

// ─────────────────────────────────────────────
// EXPRESS
// ─────────────────────────────────────────────
const app = express();
app.use(cors());
const server = http.createServer(app);
app.use(express.json());
app.use("/asset", express.static("asset"));

// ─────────────────────────────────────────────
// WEBSOCKET
// ─────────────────────────────────────────────
const wss = new WebSocket.Server({ server });

// ─────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────
let client = null;
let connected = false;
let lastData = {};
let trafficHistory = [];
let pingStatus = {
  target: CONFIG.pingTarget,
  alive: null,
  avgRtt: null,
  packetLoss: null,
  lastCheck: null,
};
let tempAlertSent = false;

// ─────────────────────────────────────────────
// MIKROTIK CONNECTION
// ─────────────────────────────────────────────
async function connectMikroTik() {
  if (client && connected) return client;

  try {
    client = new RouterOSAPI({
      host: CONFIG.host,
      user: CONFIG.user,
      password: CONFIG.password,
      port: CONFIG.port,
      timeout: 10000,
    });

    await client.connect();
    connected = true;
    console.log(`✅ Connected to MikroTik ${CONFIG.host}:${CONFIG.port}`);
    return client;

  } catch (e) {
    connected = false;
    console.error('❌ MikroTik connect failed:', e.message);
    throw e;
  }
}

// ─────────────────────────────────────────────
// FETCH DATA UTAMA
// ─────────────────────────────────────────────
async function fetchData() {
  try {
    if (!client || !connected) await connectMikroTik();

    const [resource, interfaces, dhcp, arp, routerboard] = await Promise.all([
      client.write('/system/resource/print'),
      client.write('/interface/print'),
      client.write('/ip/dhcp-server/lease/print'),
      client.write('/ip/arp/print'),
      client.write('/system/routerboard/print'),
    ]);

    let health = [{}];
    try { health = await client.write('/system/health/print'); } catch {}

    let hotspotUsers = [];
    try { 
      const [users, arp] = await Promise.all([
        client.write('/ip/hotspot/active/print'),
        client.write('/ip/arp/print'),
      ]);
      const arpMacs = new Set(
        arp.map(a=> a['mac-address']?.toLowerCase())
      );
      hotspotUsers = users.filter(u => 
        !arpMacs.has(u['mac-address']?.toLowerCase())
      );
    } catch {}

    let totalTx = 0;
    let totalRx = 0;
    interfaces.forEach(i => {
      totalTx += parseInt(i['tx-byte'] || 0);
      totalRx += parseInt(i['rx-byte'] || 0);
    });

    trafficHistory.push({
      time: new Date().toLocaleTimeString('id-ID'),
      tx: totalTx,
      rx: totalRx,
    });
    if (trafficHistory.length > CONFIG.historyMax) {
      trafficHistory.shift();
    }

    const temp = parseFloat(health[0]?.temperature || 0);
    if (temp >= CONFIG.tempAlert && !tempAlertSent) {
      tempAlertSent = true;
      broadcast({
        type: 'alert',
        level: 'danger',
        message: `⚠️ SUHU KRITIS: ${temp}°C! Periksa ventilasi MikroTik segera!`,
      });
      console.warn(`🌡️ TEMP ALERT: ${temp}°C`);
    } else if (temp < CONFIG.tempAlert) {
      tempAlertSent = false;
    }

    const data = {
      timestamp: new Date().toISOString(),
      system: resource[0] || {},
      routerboard: routerboard[0] || {},
      health: health[0] || {},
      interfaces,
      dhcpLeases: dhcp,
      arp,
      hotspotUsers,
      pingStatus,
      trafficHistory,
      summary: {
        totalInterfaces: interfaces.length,
        activeInterfaces: interfaces.filter(i => i.running === 'true').length,
        totalDhcpLeases: dhcp.length,
        activeDhcpLeases: dhcp.filter(d => d.status === 'bound').length,
        hotspotActive: hotspotUsers.length,
      },
    };

    lastData = data;
    return data;

  } catch (e) {
    console.error('❌ Fetch error:', e.message);
    connected = false;
    if (client) { try { client.close(); } catch {} }
    client = null;
    return { error: e.message };
  }
}

// ─────────────────────────────────────────────
// PING MONITOR OTOMATIS
// ─────────────────────────────────────────────
async function runPingMonitor() {
  try {
    if (!client || !connected) return;

    const result = await client.write('/ping', [
      `=address=${CONFIG.pingTarget}`,
      '=count=3',
    ]);

    if (result && result.length > 0) {
      const r = result[result.length - 1];
      const loss = parseInt(r['packet-loss'] || 100);
      const wasAlive = pingStatus.alive;

      pingStatus = {
        target: CONFIG.pingTarget,
        alive: loss < 100,
        avgRtt: r['avg-rtt'] || null,
        packetLoss: loss,
        lastCheck: new Date().toISOString(),
      };

      if (wasAlive !== null && wasAlive !== pingStatus.alive) {
        broadcast({
          type: 'alert',
          level: pingStatus.alive ? 'ok' : 'danger',
          message: pingStatus.alive
            ? `✅ Internet pulih! Ping ${CONFIG.pingTarget} berhasil`
            : `🔴 Internet MATI! Ping ${CONFIG.pingTarget} gagal`,
        });
      }

      console.log(`📡 Ping ${CONFIG.pingTarget}: ${pingStatus.alive ? 'OK' : 'FAIL'} | RTT: ${pingStatus.avgRtt}ms | Loss: ${loss}%`);
    }

  } catch (e) {
    console.error('❌ Ping monitor error:', e.message);
    pingStatus.alive = false;
    pingStatus.lastCheck = new Date().toISOString();
  }
}

// ─────────────────────────────────────────────
// API ROUTES
// ─────────────────────────────────────────────
app.get('/', (req, res) => res.json({ message: 'MikroTik Backend API Running' }));

// GET config aktif (password disembunyikan)
app.get('/api/config', auth, (req, res) => {
  res.json({
    host: CONFIG.host,
    user: CONFIG.user,
    port: CONFIG.port,
    // password sengaja tidak dikirim ke frontend
  });
});

// POST config baru → disconnect lama, reconnect dengan config baru
app.post('/api/config', auth, async (req, res) => {
  const { host, user, password, port } = req.body;

  if (!host || !user || !password || !port) {
    return res.status(400).json({ ok: false, message: 'host, user, password, dan port wajib diisi' });
  }

  // Tutup koneksi lama
  if (client) {
    try { client.close(); } catch {}
    client = null;
    connected = false;
  }

  // Update CONFIG
  CONFIG.host = host;
  CONFIG.user = user;
  CONFIG.password = password;
  CONFIG.port = parseInt(port);

  // Coba reconnect dengan config baru
  try {
    await connectMikroTik();
    console.log(`🔄 Config updated → ${CONFIG.host}:${CONFIG.port} (user: ${CONFIG.user})`);

    broadcast({
      type: 'alert',
      level: 'ok',
      message: `✅ Koneksi berhasil diperbarui ke ${CONFIG.host}:${CONFIG.port}`,
    });

    res.json({ ok: true, message: `Berhasil terhubung ke ${CONFIG.host}:${CONFIG.port}` });
  } catch (e) {
    console.error('❌ Reconnect failed:', e.message);
    res.status(500).json({ ok: false, message: `Gagal terhubung: ${e.message}` });
  }
});

app.get('/api/status', (req, res) => res.json({
  connected,
  host: CONFIG.host,
  lastUpdate: lastData.timestamp || null,
  pingStatus,
}));

app.get('/api/data', auth, async (req, res) => {
  try {
    const data = Object.keys(lastData).length ? lastData : await fetchData();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/dhcp', auth, async (req, res) => {
  try {
    if (!client || !connected) await connectMikroTik();
    const leases = await client.write('/ip/dhcp-server/lease/print');
    res.json(leases);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/hotspot', auth, async (req, res) => {
  try {
    if (!client || !connected) await connectMikroTik();
    const [users, arp ]= await Promise.all ([
      client.write('/ip/hotspot/active/print'),
      client.write('/ip/arp/print'), ]);
    // Buat set MAC dari ARP
    const arpMacs = new Set(
      arp.map(a=> a['mac-address']?.toLowerCase())
    );
    // Filter - buang yang MAC-nya ada di ARP
    const filteredUsers = users.filter(u =>
      !arpMacs.has(u['mac-address']?.toLowerCase())
    );
    res.json(filteredUsers);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/history', auth, (req, res) => {
  res.json(trafficHistory);
});

app.get('/api/ping-status', auth, (req, res) => {
  res.json(pingStatus);
});


// GET perangkat 10.10.x.x dari ARP yang MAC-nya ada di firewall
app.get('/api/devices', auth, async (req, res) => {
  try {
    if (!client || !connected) await connectMikroTik();
 
    const [rules, arp] = await Promise.all([
      client.write('/ip/firewall/filter/print'),
      client.write('/ip/arp/print'),
    ]);
 
    // Filter ARP hanya IP 10.10.x.x
    const localArp = arp.filter(a => a.address?.startsWith('10.10.'));
 
    // Buat map MAC → firewall rule untuk lookup cepat
    const firewallMap = {};
    rules.forEach(rule => {
      if (rule['src-mac-address']) {
        const mac = rule['src-mac-address'].toLowerCase();
        // Kalau MAC sama muncul lebih dari sekali, ambil yang tidak dynamic
        if (!firewallMap[mac] || rule.dynamic === 'false') {
          firewallMap[mac] = rule;
        }
      }
    });
 
    // Cocokkan ARP dengan firewall — hanya yang MAC-nya ada di firewall
    const devices = localArp
      .filter(a => {
        const mac = a['mac-address']?.toLowerCase();
        return mac && firewallMap[mac];
      })
      .map(a => {
        const mac = a['mac-address'].toLowerCase();
        const rule = firewallMap[mac];
        return {
          ip: a.address,
          mac: a['mac-address'],
          interface: a.interface,
          ruleId: rule['.id'],
          ruleDisabled: rule.disabled === 'true',
          comment: rule.comment?.trim() || null,
          bytes: rule.bytes || '0',
          packets: rule.packets || '0',
        };
      })
      // Urutkan berdasarkan IP
      .sort((a, b) => {
        const partsA = a.ip.split('.').map(Number);
        const partsB = b.ip.split('.').map(Number);
        for (let i = 0; i < 4; i++) {
          if (partsA[i] !== partsB[i]) return partsA[i] - partsB[i];
        }
        return 0;
      });
 
    res.json(devices);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST toggle enable/disable firewall rule
app.post('/api/action/toggle-firewall', auth, async (req, res) => {
  try {
    const {id, disable } = req.body;
    if(!id) return res.status(400).json({ok:false, message: 'ID rule required'});
    if(!client || !connected) await connectMikroTik();
    if (disable){
      await client.write('/ip/firewall/filter/disable', [`=.id=${id}`]);
    } else {
      await client.write('/ip/firewall/filter/enable', [`=.id=${id}`]);
    }

    const action = disable ? 'dinonaktifkan' : 'diaktifkan';
    res.json({ok:true, message:`Firewall rule ${id} berhasil ${action}`});
  } catch (e) {
    res.status(500).json({ ok: false, message: e.message});
  }
});

// DEBUG - hapus setelah selesai
app.get('/api/debug-firewall', async (req, res) => {
  try {
    if (!client || !connected) await connectMikroTik();
    const rules = await client.write('/ip/firewall/filter/print');
    const macRules = rules.filter(r => r['src-mac-address'] || r['mac-address']);
    res.json({ total: rules.length, macRules });
  } catch(e) {
    res.json({ error: e.message });
  }
});

// ─────────────────────────────────────────────
// ACTIONS
// ─────────────────────────────────────────────
app.post('/api/action/reboot', async (req, res) => {
  try {
    if (!client || !connected) await connectMikroTik();
    await client.write('/system/reboot');
    broadcast({ type: 'action', action: 'reboot', message: 'MikroTik sedang restart...' });
    res.json({ ok: true, message: 'Perintah reboot berhasil dikirim' });
  } catch (e) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

app.post('/api/action/flush-dns', async (req, res) => {
  try {
    if (!client || !connected) await connectMikroTik();
    await client.write('/ip/dns/cache/flush');
    broadcast({ type: 'action', action: 'flush-dns', message: 'DNS cache berhasil dihapus' });
    res.json({ ok: true, message: 'DNS cache berhasil dihapus' });
  } catch (e) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

app.post('/api/action/ping', async (req, res) => {
  try {
    const target = req.body.target || '8.8.8.8';
    if (!client || !connected) await connectMikroTik();
    const result = await client.write('/ping', [`=address=${target}`, '=count=4']);
    res.json({ ok: true, result });
  } catch (e) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

app.post('/api/action/kick-hotspot', auth, async (req, res) => {
  try {
    const { id } = req.body;
    if (!id) return res.status(400).json({ ok: false, message: 'ID user required' });
    if (!client || !connected) await connectMikroTik();
    await client.write('/ip/hotspot/active/remove', [`=.id=${id}`]);
    res.json({ ok: true, message: 'User hotspot berhasil dikick' });
  } catch (e) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// GET semua hotspot users (kecuali default-trial)
app.get('/api/voucher/users', auth, async (req, res) => {
  try {
    if (!client || !connected) await connectMikroTik();

    const [users, profiles] = await Promise.all([
      client.write('/ip/hotspot/user/print'),
      client.write('/ip/hotspot/user/profile/print'),
    ]);

    // Filter buang default-trial
    const filtered = users.filter(u => u.name !== 'default-trial');

    res.json({ users: filtered, profiles });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PUT edit user hotspot
app.put('/api/voucher/users/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { password, profile, rateLimit } = req.body;

    if (!client || !connected) await connectMikroTik();

    // Cek dulu nama usernya, guest tidak boleh diedit
    const users = await client.write('/ip/hotspot/user/print');
    const user = users.find(u => u['.id'] === id);

    if (!user) {
      return res.status(404).json({ ok: false, message: 'User tidak ditemukan' });
    }

    if (user.name === 'guest') {
      return res.status(403).json({ ok: false, message: 'User guest tidak bisa diedit' });
    }

    // Siapkan params update
    const params = [`=.id=${id}`];
    if (password) params.push(`=password=${password}`);
    if (profile) params.push(`=profile=${profile}`);

    await client.write('/ip/hotspot/user/set', params);

    // Update rate-limit di profile kalau ada
    if (rateLimit) {
      const profiles = await client.write('/ip/hotspot/user/profile/print');
      const targetProfile = profiles.find(p => p.name === profile);
      if (targetProfile) {
        await client.write('/ip/hotspot/user/profile/set', [
          `=.id=${targetProfile['.id']}`,
          `=rate-limit=${rateLimit}`,
        ]);
      }
    }

    res.json({ ok: true, message: `User ${user.name} berhasil diupdate` });
  } catch (e) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// ─────────────────────────────────────────────
// WEBSOCKET
// ─────────────────────────────────────────────
wss.on('connection', (ws) => {
  console.log('🖥️ Dashboard connected');
  if (Object.keys(lastData).length) ws.send(JSON.stringify(lastData));
  ws.on('close', () => console.log('🖥️ Dashboard disconnected'));
});

function broadcast(data) {
  const msg = JSON.stringify(data);
  wss.clients.forEach(c => {
    if (c.readyState === WebSocket.OPEN) c.send(msg);
  });
}

// ─────────────────────────────────────────────
// POLLING
// ─────────────────────────────────────────────
async function poll() {
  const data = await fetchData();
  broadcast(data);
}

// ─────────────────────────────────────────────
// START
// ─────────────────────────────────────────────
server.listen(CONFIG.httpPort, async () => {
  console.log('');
  console.log('🌐 MikroTik Monitor Enhanced Running');
  console.log(`➡  http://localhost:${CONFIG.httpPort}`);
  console.log(`📡 MikroTik : ${CONFIG.host}:${CONFIG.port}`);
  console.log(`⏱  Polling  : ${CONFIG.interval}ms`);
  console.log(`🌡️  Temp Alert: ${CONFIG.tempAlert}°C`);
  console.log(`📶 Ping Monitor: ${CONFIG.pingTarget} tiap ${CONFIG.pingInterval / 1000}s`);
  console.log('');

  try { await connectMikroTik(); } catch (e) { console.log('⚠ Initial connect failed:', e.message); }

  await poll();
  setInterval(poll, CONFIG.interval);

  setTimeout(async () => {
    await runPingMonitor();
    setInterval(runPingMonitor, CONFIG.pingInterval);
  }, 5000);
});