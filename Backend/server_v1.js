/**
 * MikroTik Live Monitor - ENHANCED VERSION
 * Fitur baru:
 * - Ping monitor otomatis ke 8.8.8.8
 * - Alert suhu otomatis
 * - Hotspot user aktif
 * - Grafik historis (simpan 60 data point)
 * - DHCP client list lengkap
 */

require('dotenv').config();

const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const auth = require("./middleware/auth");
const { RouterOSAPI } = require('node-routeros');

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
  tempAlert: parseInt(process.env.TEMP_ALERT || '75'),   // suhu alert °C
  pingTarget: process.env.PING_TARGET || '8.8.8.8',     // target ping monitor
  pingInterval: parseInt(process.env.PING_INTERVAL || '30000'), // ping tiap 30 detik
  historyMax: 60, // simpan 60 data point historis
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

// Historis traffic (simpan array {time, tx, rx})
let trafficHistory = [];

// Status ping monitor
let pingStatus = {
  target: CONFIG.pingTarget,
  alive: null,
  avgRtt: null,
  packetLoss: null,
  lastCheck: null,
};

// Alert suhu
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

    // Hotspot aktif
    let hotspotUsers = [];
    try { hotspotUsers = await client.write('/ip/hotspot/active/print'); } catch {}

    // Hitung total TX/RX untuk historis
    let totalTx = 0;
    let totalRx = 0;
    interfaces.forEach(i => {
      totalTx += parseInt(i['tx-byte'] || 0);
      totalRx += parseInt(i['rx-byte'] || 0);
    });

    // Simpan ke historis
    trafficHistory.push({
      time: new Date().toLocaleTimeString('id-ID'),
      tx: totalTx,
      rx: totalRx,
    });
    if (trafficHistory.length > CONFIG.historyMax) {
      trafficHistory.shift();
    }

    // Cek alert suhu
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

      // Broadcast perubahan status internet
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

// DHCP LIST lengkap
app.get('/api/dhcp', auth, async (req, res) => {
  try {
    if (!client || !connected) await connectMikroTik();
    const leases = await client.write('/ip/dhcp-server/lease/print');
    res.json(leases);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Hotspot users
app.get('/api/hotspot', auth, async (req, res) => {
  try {
    if (!client || !connected) await connectMikroTik();
    const users = await client.write('/ip/hotspot/active/print');
    res.json(users);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Traffic history
app.get('/api/history', auth, (req, res) => {
  res.json(trafficHistory);
});

// Ping status
app.get('/api/ping-status', auth, (req, res) => {
  res.json(pingStatus);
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

// Kick hotspot user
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

  // Ping monitor terpisah
  setTimeout(async () => {
    await runPingMonitor();
    setInterval(runPingMonitor, CONFIG.pingInterval);
  }, 5000);
});