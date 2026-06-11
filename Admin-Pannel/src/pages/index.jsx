import { useEffect, useRef, useState, useCallback } from "react";
import Chart from "chart.js/auto";
import "../assets/css/dashbord.css";
import Sidebar from "../components/sidebar";
import MikroTikNavbar from "../components/MikroTikNavbar";
import DeviceTab from "../components/DeviceTab";
import VocherTab from "../components/VocherTab";
import VoucherTab from "../components/VocherTab";

const API = `http://${window.location.hostname}:3000`;
const WS_URL = `ws://${window.location.hostname}:3000`;
// ─────────────────────────────
// HELPERS
// ─────────────────────────────
function fmtBytes(b) {
  if (!b || isNaN(b)) return "–";
  const n = parseInt(b);
  if (n >= 1e9) return (n / 1e9).toFixed(2) + " GB";
  if (n >= 1e6) return (n / 1e6).toFixed(2) + " MB";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + " KB";
  return n + " B";
}

function fmtTime(ts) {
  if (!ts) return "–";
  return new Date(ts).toLocaleTimeString("id-ID");
}

function pct(val, total) {
  if (!total) return 0;
  return Math.round((val / total) * 100);
}

// ─────────────────────────────
// KOMPONEN KECIL
// ─────────────────────────────

// Badge suhu dengan warna
function TempBadge({ temp }) {
  const t = parseFloat(temp || 0);
  const color = t >= 80 ? "#ef4444" : t >= 70 ? "#f59e0b" : "#10b981";
  const label = t >= 80 ? "KRITIS" : t >= 70 ? "PANAS" : "NORMAL";
  return (
    <span style={{ color, fontWeight: 700, fontSize: 12 }}>
      {t}°C <span style={{ fontSize: 10, opacity: 0.8 }}>({label})</span>
    </span>
  );
}

// Badge status ping
function PingBadge({ pingStatus }) {
  if (!pingStatus || pingStatus.alive === null) {
    return <span style={{ color: "#94a3b8", fontSize: 12 }}>Mengecek...</span>;
  }
  return (
    <span style={{ color: pingStatus.alive ? "#10b981" : "#ef4444", fontWeight: 700, fontSize: 12 }}>
      {pingStatus.alive ? "✅ Online" : "🔴 Offline"}{" "}
      {pingStatus.avgRtt && <span style={{ opacity: 0.7 }}>({pingStatus.avgRtt}ms)</span>}
    </span>
  );
}

// ─────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────
export default function Dashboard() {

  // REFS
  const chartRef = useRef(null);
  const historyChartRef = useRef(null);
  const trafficChartRef = useRef(null);
  const historyChartInstanceRef = useRef(null);
  const [searchDhcp, setSearchDhcp] = useState("");
  const [searchHostpot, setSearchHotspot] = useState("");

  // STATES
  const [data, setData] = useState(null);
  const [connected, setConnected] = useState(false);
  const [logs, setLogs] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [modalConfig, setModalConfig] = useState({});
  const [rebootCountdown, setRebootCountdown] = useState(null);
  const [activeTab, setActiveTab] = useState("overview"); // overview | dhcp | hotspot | history
  const [alerts, setAlerts] = useState([]);
  const [pingStatus, setPingStatus] = useState(null);

  // ─────────────────────────────
  // LOGS
  // ─────────────────────────────
  const addLog = useCallback((msg, type = "info") => {
    setLogs(prev => [...prev, {
      msg, type,
      time: new Date().toLocaleTimeString("id-ID")
    }].slice(-80));
  }, []);

  // ─────────────────────────────
  // ALERTS
  // ─────────────────────────────
  function addAlert(message, level = "warn") {
    const id = Date.now();
    setAlerts(prev => [...prev, { id, message, level }]);
    setTimeout(() => {
      setAlerts(prev => prev.filter(a => a.id !== id));
    }, 8000);
  }

  // ─────────────────────────────
  // TRAFFIC CHART
  // ─────────────────────────────
  useEffect(() => {
    if (!chartRef.current) return;
    trafficChartRef.current = new Chart(chartRef.current, {
      type: "line",
      data: {
        labels: [],
        datasets: [
          { label: "TX", data: [], borderColor: "#00c896", backgroundColor: "rgba(0,200,150,.1)", fill: true, tension: 0.4 },
          { label: "RX", data: [], borderColor: "#3b82f6", backgroundColor: "rgba(59,130,246,.1)", fill: true, tension: 0.4 },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false,
        plugins: { legend: { labels: { color: "#94a3b8" } } },
        scales: {
          x: { display: false },
          y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(255,255,255,.05)" } },
        },
      },
    });
    return () => { if (trafficChartRef.current) trafficChartRef.current.destroy(); };
  }, []);

  // ─────────────────────────────
  // HISTORY CHART
  // ─────────────────────────────
  useEffect(() => {
  if (activeTab !== "history") return;
  if (!historyChartRef.current) return;

  // Destroy dulu kalau sudah ada instance sebelumnya
  if (historyChartInstanceRef.current) {
    historyChartInstanceRef.current.destroy();
    historyChartInstanceRef.current = null;
  }

  historyChartInstanceRef.current = new Chart(historyChartRef.current, {
    type: "line",
    data: {
      labels: [],
      datasets: [
        { label: "TX (historis)", data: [], borderColor: "#f59e0b", backgroundColor: "rgba(245,158,11,.1)", fill: true, tension: 0.4, pointRadius: 0 },
        { label: "RX (historis)", data: [], borderColor: "#8b5cf6", backgroundColor: "rgba(139,92,246,.1)", fill: true, tension: 0.4, pointRadius: 0 },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false, animation: false,
      plugins: {
        legend: { labels: { color: "#94a3b8" } },
        title: { display: true, text: "Traffic Historis (60 data terakhir)", color: "#94a3b8" },
      },
      scales: {
        x: { ticks: { color: "#64748b", maxTicksLimit: 10 }, grid: { color: "rgba(255,255,255,.03)" } },
        y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(255,255,255,.05)" } },
      },
    },
  });

  // Langsung isi data kalau sudah ada
  if (data?.trafficHistory?.length) {
    updateHistoryChart(data.trafficHistory);
  }

  return () => {
    if (historyChartInstanceRef.current) {
      historyChartInstanceRef.current.destroy();
      historyChartInstanceRef.current = null;
    }
  };
}, [activeTab]); // ← trigger setiap tab berubah

  // ─────────────────────────────
  // UPDATE CHART
  // ─────────────────────────────
  function updateTrafficChart(result) {
    if (!trafficChartRef.current || !result.interfaces) return;
    let tx = 0, rx = 0;
    result.interfaces.forEach(i => {
      tx += parseInt(i["tx-byte"] || 0);
      rx += parseInt(i["rx-byte"] || 0);
    });
    const chart = trafficChartRef.current;
    chart.data.labels.push("");
    chart.data.datasets[0].data.push(tx);
    chart.data.datasets[1].data.push(rx);
    if (chart.data.labels.length > 30) {
      chart.data.labels.shift();
      chart.data.datasets[0].data.shift();
      chart.data.datasets[1].data.shift();
    }
    chart.update();
  }

  function updateHistoryChart(history) {
    if (!historyChartInstanceRef.current || !history?.length) return;
    const chart = historyChartInstanceRef.current;
    chart.data.labels = history.map(h => h.time);
    chart.data.datasets[0].data = history.map(h => h.tx);
    chart.data.datasets[1].data = history.map(h => h.rx);
    chart.update();
  }

  // ─────────────────────────────
  // WEBSOCKET
  // ─────────────────────────────
  useEffect(() => {
    // const ws = new WebSocket("ws://localhost:3000");
    const ws = new WebSocket(WS_URL);

    ws.onopen = () => { setConnected(true); addLog("WebSocket connected", "ok"); };
    ws.onclose = () => { setConnected(false); addLog("WebSocket disconnected", "err"); };
    ws.onerror = () => { setConnected(false); };

    ws.onmessage = (event) => {
      try {
        const result = JSON.parse(event.data);

        // ALERT dari server
        if (result.type === "alert") {
          addAlert(result.message, result.level);
          addLog(result.message, result.level === "danger" ? "err" : "ok");
          return;
        }

        // ACTION
        if (result.type === "action") {
          addLog(result.message, "warn");
          if (result.action === "reboot") startRebootCountdown();
          return;
        }

        // DATA
        setData(result);
        if (result.pingStatus) setPingStatus(result.pingStatus);
        updateTrafficChart(result);
        if (result.trafficHistory) updateHistoryChart(result.trafficHistory);

      } catch (err) { console.error(err); }
    };

    return () => ws.close();
  }, []);

  // ─────────────────────────────
  // ACTIONS
  // ─────────────────────────────
  async function executeAction(action, body = {}) {
    try {
      // const res = await fetch(`http://localhost:3000/api/action/${action}`, {
      const res = await fetch(`${API}/api/action/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      addLog(json.message, json.ok ? "ok" : "err");
    } catch (e) { addLog(e.message, "err"); }
  }

  function confirmAction(action) {
    const cfg = {
      reboot: { title: "Restart MikroTik?", desc: "Semua koneksi akan terputus sementara.", btn: "Ya, Restart" },
      "flush-dns": { title: "Flush DNS?", desc: "DNS cache akan dihapus dari MikroTik.", btn: "Ya, Flush DNS" },
      "fix-guest": { title: "Perbaiki Koneksi Guest?", desc:"Semua cookie & seassion guest akan direset. Tampu perlu login ulang.", btn: "Ya, Perbaiki"},
    };
    setModalConfig({ action, ...cfg[action] });
    setShowModal(true);
  }

  function startRebootCountdown() {
    let sec = 40;
    setRebootCountdown(sec);
    const interval = setInterval(() => {
      sec--;
      setRebootCountdown(sec);
      if (sec <= 0) { clearInterval(interval); setRebootCountdown(null); }
    }, 1000);
  }

  async function manualRefresh() {
    try {
      // const res = await fetch("http://localhost:3000/api/data");
      const res = await fetch(`${API}/api/data`);
      const json = await res.json();
      setData(json);
      updateTrafficChart(json);
      if (json.trafficHistory) updateHistoryChart(json.trafficHistory);
      if (json.pingStatus) setPingStatus(json.pingStatus);
      addLog("Data refreshed", "ok");
    } catch (e) { addLog("Refresh failed", "err"); }
  }

  async function pingTest() {
    const target = prompt("Ping target:", "8.8.8.8");
    if (!target) return;
    try {
      // const res = await fetch("http://localhost:3000/api/action/ping", {
      const res = await fetch(`${API}/api/action/ping`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target }),
      });
      const json = await res.json();
      if (json.ok && json.result?.length > 0) {
        const r = json.result[0];
        addLog(`Ping ${r.host} → avg: ${r["avg-rtt"]}ms, loss: ${r["packet-loss"]}%`, "ok");
      } else {
        addLog(`Ping ${target} gagal`, "err");
      }
    } catch (e) { addLog(e.message, "err"); }
  }

  async function kickHotspotUser(id, name) {
    if (!window.confirm(`Kick user ${name}?`)) return;
    try {
      // const res = await fetch("http://localhost:3000/api/action/kick-hotspot", {
      const res = await fetch(`${API}/api/action/kick-hotspot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const json = await res.json();
      addLog(json.message, json.ok ? "ok" : "err");
    } catch (e) { addLog(e.message, "err"); }
  }

  // ─────────────────────────────
  // DATA
  // ─────────────────────────────
  const sys = data?.system || {};
  const rb = data?.routerboard || {};
  const health = data?.health || {};
  const summary = data?.summary || {};
  const dhcpLeases = data?.dhcpLeases || [];
  const hotspotUsers = data?.hotspotUsers || [];
  // Filter DHCP
  const filteredDhcp = dhcpLeases.filter(d => 
  (d.address || "").toLowerCase().includes(searchDhcp.toLowerCase()) ||
  (d["mac-address"] || "").toLowerCase().includes(searchDhcp.toLowerCase()) ||
  (d.hostname || d["host-name"] || "").toLowerCase().includes(searchDhcp.toLowerCase())
  );

  // Filter Hotspot
  const filteredHostpot = hotspotUsers.filter(u => 
  (u.address || "").toLowerCase().includes(searchHostpot.toLowerCase()) ||
  (u["mac-address"] || "").toLowerCase().includes(searchHostpot.toLowerCase()) ||
  (u.user || "").toLowerCase().includes(searchHostpot.toLowerCase())
  );

  const memTotal = parseInt(sys["total-memory"] || 0);
  const memFree = parseInt(sys["free-memory"] || 0);
  const memUsed = memTotal - memFree;
  const memPct = pct(memUsed, memTotal);

  const hddTotal = parseInt(sys["total-hdd-space"] || 0);
  const hddFree = parseInt(sys["free-hdd-space"] || 0);
  const temp = parseFloat(health.temperature || 0);

  // ─────────────────────────────
  // JSX
  // ─────────────────────────────
  return (
    <>
      <Sidebar />

      {/* REBOOT BANNER */}
      {rebootCountdown && (
        <div className="reboot-banner show">
          ⚠️ MikroTik sedang restart... reconnect dalam {rebootCountdown}s
        </div>
      )}

      {/* ALERT TOASTS */}
      <div style={{ position: "fixed", top: 16, right: 16, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8 }}>
        {alerts.map(alert => (
          <div key={alert.id} style={{
            background: alert.level === "danger" ? "#7f1d1d" : alert.level === "ok" ? "#14532d" : "#78350f",
            border: `1px solid ${alert.level === "danger" ? "#ef4444" : alert.level === "ok" ? "#22c55e" : "#f59e0b"}`,
            color: "#fff", padding: "10px 16px", borderRadius: 8, fontSize: 13,
            boxShadow: "0 4px 20px rgba(0,0,0,.4)", maxWidth: 320, animation: "fadeIn .3s ease",
          }}>
            {alert.message}
          </div>
        ))}
      </div>

      {/* MODAL */}
      {showModal && (
        <div className="modal-backdrop open" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{modalConfig.title}</h2>
            <p>{modalConfig.desc}</p>
            <div className="modal-btns">
              <button className="modal-btn cancel" onClick={() => setShowModal(false)}>Batal</button>
              <button className="modal-btn" onClick={() => { executeAction(modalConfig.action); setShowModal(false); }}>
                {modalConfig.btn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HEADER */}
      {/* <header>
        <div className="logo">
          <div className="logo-icon">⚙</div>
          MikroTik Monitor
        </div>
        <div className="header-right">
        
          <div style={{ display: "flex", alignItems: "center", gap: 6, background: "rgba(255,255,255,.05)", padding: "4px 10px", borderRadius: 20, fontSize: 12 }}>
            🌐 <PingBadge pingStatus={pingStatus} />
          </div>
          <div className="conn-badge">
            <div className={connected ? "dot online" : "dot offline"} />
            <span>{connected ? "Online" : "Offline"}</span>
          </div>
          <div id="last-update">Update: {fmtTime(data?.timestamp)}</div>
        </div>
      </header> */}
     
        <MikroTikNavbar
          connected={connected}
          pingStatus={pingStatus}
          lastUpdate={data?.timestamp}
        />
 

      {/* MAIN */}
      <div className="main">

        {/* STATS GRID */}
        <div className="stats-grid">
          <div className="stat-card green">
            <div className="stat-label">CPU Load</div>
            <div className="stat-value">{sys["cpu-load"] || 0}%</div>
          </div>
          <div className="stat-card blue">
            <div className="stat-label">Memory</div>
            <div className="stat-value">{memPct}%</div>
            <div className="stat-sub">{fmtBytes(memUsed)}</div>
          </div>
          <div className="stat-card warn">
            <div className="stat-label">Uptime</div>
            <div className="stat-value" style={{ fontSize: 18 }}>{sys["uptime"] || "–"}</div>
          </div>
          <div className="stat-card green">
            <div className="stat-label">DHCP Aktif</div>
            <div className="stat-value">{summary.activeDhcpLeases || 0}</div>
          </div>
          <div className={`stat-card ${temp >= 80 ? "red" : temp >= 70 ? "warn" : "green"}`}>
            <div className="stat-label">Suhu</div>
            <div className="stat-value" style={{ fontSize: 22 }}>{temp}°C</div>
            <div className="stat-sub">{temp >= 80 ? "⚠️ KRITIS" : temp >= 70 ? "⚠️ Panas" : "✅ Normal"}</div>
          </div>
          <div className="stat-card blue">
            <div className="stat-label">Hotspot Aktif</div>
            <div className="stat-value">{summary.hotspotActive || 0}</div>
          </div>
          <div className="stat-card red">
            <div className="stat-label">HDD Free</div>
            <div className="stat-value" style={{ fontSize: 18 }}>{fmtBytes(hddFree)}</div>
          </div>
          <div className={`stat-card ${pingStatus?.alive === false ? "red" : pingStatus?.alive ? "green" : "warn"}`}>
            <div className="stat-label">Internet</div>
            <div className="stat-value" style={{ fontSize: 18 }}>{pingStatus?.alive === false ? "MATI" : pingStatus?.alive ? "OK" : "–"}</div>
            <div className="stat-sub">{pingStatus?.avgRtt ? `${pingStatus.avgRtt}ms` : ""}</div>
          </div>
        </div>

        {/* ACTIONS */}
        <div className="action-panel">
          <div className="action-grid">
            <button className="action-btn reboot" onClick={() => confirmAction("reboot")}>Restart</button>
            <button className="action-btn dns" onClick={() => confirmAction("flush-dns")}>Flush DNS</button>
            <button className="action-btn ping" onClick={pingTest}>Ping</button>
            <button className="action-btn refresh" onClick={manualRefresh}>Refresh</button>
          </div>
        </div>

        {/* TABS */}
        <div className="tabs-wrap" style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          {["overview", "dhcp", "hotspot", "history", "devices", "voucher"].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{
              padding: "6px 16px", borderRadius: 20, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600,
              background: activeTab === tab ? "#00c896" : "rgba(255,255,255,.07)",
              color: activeTab === tab ? "#0f172a" : "#94a3b8",
              transition: "all .2s",
            }}>
              {tab === "overview" ? "📊 Overview" : tab === "dhcp" ? "👥 DHCP Client" : tab === "hotspot" ? "🔒 Hotspot" : tab === "history" ? "📈 Historis" : tab === "devices" ? " 🖥️ Perangkat" : "🎫 Voucher"}
            </button>
          ))}
        </div>

        {/* TAB: OVERVIEW */}
        {activeTab === "overview" && (
          <>
            <div className="grid2">
              {/* SYSTEM INFO */}
              <div className="card">
                <div className="card-header">System Info</div>
                <div className="info-row"><span>Board</span><span>{rb.model || sys["board-name"]}</span></div>
                <div className="info-row"><span>Version</span><span>{sys.version}</span></div>
                <div className="info-row"><span>Architecture</span><span>{sys["architecture-name"]}</span></div>
                <div className="info-row">
                  <span>Temperature</span>
                  <TempBadge temp={health.temperature} />
                </div>
                <div className="info-row"><span>Voltage</span><span>{health.voltage}V</span></div>
                <div className="info-row">
                  <span>Internet ({pingStatus?.target})</span>
                  <PingBadge pingStatus={pingStatus} />
                </div>
                <div className="info-row"><span>Loss</span><span>{pingStatus?.packetLoss ?? "–"}%</span></div>
              </div>

              {/* TRAFFIC CHART */}
              <div className="card">
                <div className="card-header">Network Traffic (Realtime)</div>
                <div className="chart-wrap"><canvas ref={chartRef} /></div>
              </div>
            </div>

            {/* INTERFACES */}
            <div className="card">
              <div className="card-header">Interfaces</div>
              <div className="scroll-x">
                <table className="mtk">
                  <thead>
                    <tr><th>Name</th><th>Status</th><th>TX</th><th>RX</th></tr>
                  </thead>
                  <tbody>
                    {data?.interfaces?.length ? data.interfaces.map((i, idx) => (
                      <tr key={idx}>
                        <td>{i.name}</td>
                        <td style={{ color: i.running === "true" ? "#10b981" : "#ef4444", fontWeight: 700 }}>
                          {i.running === "true" ? "UP" : "DOWN"}
                        </td>
                        <td>{fmtBytes(i["tx-byte"])}</td>
                        <td>{fmtBytes(i["rx-byte"])}</td>
                      </tr>
                    )) : (
                      <tr><td colSpan="4" className="no-data">Tidak ada data</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* TAB: DHCP CLIENT */}
        {activeTab === "dhcp" && (
          <div className="card">
            <div className="card-header" style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between"
            }}>
              <span>
                👥 DHCP Client List
                <span style={{ marginLeft: 8, fontSize: 12, color: "#64748b" }}>
                  ({summary.activeDhcpLeases || 0} aktif / {summary.totalDhcpLeases || 0} total)
                </span>
              </span>

              {/* Search Box */}
              <input 
                type="text"
                placeholder="🔍 Cari IP / MAC / Hostname..."
                value={searchDhcp}
                onChange={e => setSearchDhcp(e.target.value)}
                style={{
                  background: "rgba(255,255,255,.0,7)",
                  border: "1px solid rgba(255,255,255,.15)",
                  borderRadius: 8,
                  padding: "4px 12px",
                  fontSize: 12,
                  outline: "none",
                  width: 200,
                }}
                />
            </div>

            <div className="scroll-x">
              <table className="mtk">
                <thead>
                  <tr><th>IP Address</th><th>MAC Address</th><th>Hostname</th><th>Status</th><th>Expires</th></tr>
                </thead>
                <tbody>
                  {/* Ganti dhcpLease -> filterDHCP */}
                  {filteredDhcp.length ? filteredDhcp.map((d, idx) => (
                    <tr key={idx}>
                      <td style={{ fontFamily: "monospace", color: "#00c896" }}>{d.address || "–"}</td>
                      <td style={{ fontFamily: "monospace", fontSize: 12, color: "#64748b" }}>{d["mac-address"] || "–"}</td>
                      <td>{d.hostname || d["host-name"] || "–"}</td>
                      <td>
                        <span style={{
                          background: d.status === "bound" ? "rgba(16,185,129,.2)" : "rgba(100,116,139,.2)",
                          color: d.status === "bound" ? "#10b981" : "#64748b",
                          padding: "2px 8px", borderRadius: 10, fontSize: 11, fontWeight: 700,
                        }}>
                          {d.status || "–"}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, color: "#64748b" }}>{d["expires-after"] || "–"}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan="5" className="no-data"> {searchDhcp ? `Tidak ada hasil untuk "${searchDhcp}"` : "Tidak ada DHCP lease"}
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: HOTSPOT */}
        {activeTab === "hotspot" && (
          <div className="card">
            <div className="card-header" style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between"
            }}>
              <span>
                🔒 Hotspot User Aktif       
                <span style={{ marginLeft: 8, fontSize: 12, color: "#64748b" }}>
                  ({hotspotUsers.length} user)
                </span> 
              </span>

              {/* Kanan - Search + tombol */}
              <div style={{
                display: "flex",
                gap: 8,
                alignItems: "center"
              }}>
                <input
                  type="text"
                  placeholder="🔍 Cari IP / MAC..."
                  value={searchHostpot}
                  onChange={e => setSearchHotspot(e.target.value)}
                  style={{
                    background: "rgba(255,255,255,.07)",
                    border: "1px solid rgba(255,255,255,.15",
                    borderRadius: 8,
                    padding: "4px 12px",
                    color: "#e2e8f0",
                    fontSize: 12,
                    outline: "none",
                    width: 180,
                  }}
                />
                <button
                  onClick={() => {
                    setModalConfig({
                      action: "fix-guest",
                      title: "perbaiki Koneksi Guest?",
                      desc: "Semua cookie & session guest akan di reset. Tamu perlu login ulang.",
                      btn: "Ya, Perbaiki"
                    });
                    setShowModal(true);
                  }}
                  style={{
                    background: "rgba(245,158,11,.15)",
                    color: "#f59e0b",
                    border: "1px solid #f59e0b",
                    padding: "4px 14px",
                    borederRadius: 8,
                    cursor: "pointer",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  🔧 Perbaiki Login Guest
                </button>
              </div>
              
            </div>
            {hotspotUsers.length === 0 ? (
              <div style={{ padding: "24px", textAlign: "center", color: "#64748b" }}>
                Tidak ada user hotspot aktif, atau fitur hotspot tidak diaktifkan di MikroTik.
              </div>
            ) : (
              <div className="scroll-x">
                <table className="mtk">
                  <thead>
                    <tr><th>User</th><th>IP</th><th>MAC</th><th>Uptime</th><th>TX</th><th>RX</th><th>Aksi</th></tr>
                  </thead>
                  <tbody>
                    {/* Ganti Hostpot User -> FilteredHospot */}
                    {filteredHostpot.map((u, idx) => (
                      <tr key={idx}>
                        <td style={{ color: "#00c896", fontWeight: 600 }}>{u.user || "–"}</td>
                        <td style={{ fontFamily: "monospace" }}>{u.address || "–"}</td>
                        <td style={{ fontFamily: "monospace", fontSize: 11, color: "#64748b" }}>{u["mac-address"] || "–"}</td>
                        <td>{u.uptime || "–"}</td>
                        <td>{fmtBytes(u["bytes-out"])}</td>
                        <td>{fmtBytes(u["bytes-in"])}</td>
                        <td>
                          <button onClick={() => kickHotspotUser(u[".id"], u.user)} style={{
                            background: "rgba(239,68,68,.15)", color: "#ef4444", border: "1px solid #ef4444",
                            padding: "2px 10px", borderRadius: 6, cursor: "pointer", fontSize: 11,
                          }}>
                            Kick
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB: HISTORY */}
        {activeTab === "history" && (
          <div className="card">
            <div className="card-header">📈 Grafik Traffic Historis</div>
            <div style={{ height: 300, padding: "8px 0" }}>
              <canvas ref={historyChartRef} />
            </div>
            {data?.trafficHistory?.length > 0 && (
              <div style={{ padding: "12px 0 0", fontSize: 12, color: "#64748b", display: "flex", gap: 24 }}>
                <span>📊 {data.trafficHistory.length} data points tersimpan</span>
                <span>🕒 Dari: {data.trafficHistory[0]?.time} – {data.trafficHistory[data.trafficHistory.length - 1]?.time}</span>
              </div>
            )}
          </div>
        )}
        
        {/* TAB: DEVICES */}
        {activeTab === "devices" && (
          <DeviceTab addLog={addLog} />
        )} 
        
        {/* TAB : Vocher */}
        {activeTab === "voucher" && (
          <VoucherTab />
        )}
        <br />

        {/* ACTIVITY LOG */}
        <div className="card">
          <div className="card-header">Activity Log</div>
          <div className="log-feed">
            {logs.map((log, index) => (
              <div className="log-line" key={index}>
                <span className="log-time">{log.time}</span>
                <span className={`log-msg ${log.type}`}>{log.msg}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </>
  );
}