import { useState, useEffect, useRef } from "react";
import { getAuth } from "firebase/auth";

// Hook untuk deteksi ukuran layar
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 600);
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 600);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return isMobile;
}

const initialConfig = {
  ip: "10.10.1.1",
  username: "basil",
  password: "123456",
  port: "8728",
};

const STORAGE_KEY = "mikrotik_config";

export default function MikroTikNavbar({ connected = false, pingStatus = null, lastUpdate = null }) {
  const [panelOpen, setPanelOpen] = useState(false);
  const [config, setConfig] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : initialConfig;
    } catch {
      return initialConfig;
    }
  });
  const [saved, setSaved] = useState(false);
  const [connStatus, setConnStatus] = useState("connected");
  const panelRef = useRef(null);
  const btnRef = useRef(null);
  const isMobile = useIsMobile();

  const API = `http://${window.location.hostname}:3000`;

  useEffect(() => {
    function handleClickOutside(e) {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target) &&
        btnRef.current &&
        !btnRef.current.contains(e.target)
      ) {
        setPanelOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function postConfig() {
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) {
      alert("Sesi login habis, silakan login ulang.");
      return { ok: false, message: "Not logged in" };
    }
    const token = await user.getIdToken();
    const res = await fetch(`${API}/api/config`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
      },
      body: JSON.stringify({
        host: config.ip,
        user: config.username,
        password: config.password,
        port: config.port,
      }),
    });
    return res.json();
  }

  async function handleSave() {
    setConnStatus("testing");
    try {
      const json = await postConfig();
      if (json.ok) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
        setConnStatus("connected");
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      } else {
        setConnStatus("failed");
        alert(`Gagal: ${json.message}`);
      }
    } catch (e) {
      setConnStatus("failed");
      alert(`Tidak bisa menghubungi backend: ${e.message}`);
    }
  }

  async function handleTest() {
    setConnStatus("testing");
    try {
      const json = await postConfig();
      setConnStatus(json.ok ? "connected" : "failed");
    } catch {
      setConnStatus("failed");
    }
  }

  const statusMap = {
    connected: { color: "#22c55e", label: "Terhubung" },
    testing:   { color: "#f59e0b", label: "Menghubungkan..." },
    failed:    { color: "#ef4444", label: "Gagal" },
  };
  const status = statusMap[connStatus];

  return (
    <div style={{ background: "#0f1117", marginBottom: 16 }}>
      <nav style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "#1a1d23",
        borderRadius: "10px",
        padding: isMobile ? "10px 12px" : "10px 18px",
        minHeight: "52px",
        position: "relative",
        border: "0.5px solid #2a2f3a",
        flexWrap: "wrap",
        gap: "8px",
      }}>

        {/* ── KIRI: Logo + Title ── */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{
            width: 36, height: 36, borderRadius: 8,
            background: "#2dd4bf",
            display: "flex", alignItems: "center",
            justifyContent: "center", fontSize: 18,
            flexShrink: 0,
          }}>
            ⚙️
          </div>
          {/* Sembunyikan title di HP sangat kecil */}
          {!isMobile && (
            <span style={{ fontSize: 15, fontWeight: 500, color: "#f1f5f9" }}>
              MikroTik Monitor
            </span>
          )}
        </div>

        {/* ── TENGAH: Status Badges ── */}
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          flexWrap: "wrap",
          flex: 1,
          justifyContent: "center",
        }}>

          {/* Ping Badge */}
          <div style={{
            display: "flex", alignItems: "center", gap: 6,
            background: "#1e2530",
            border: "0.5px solid rgba(45,212,191,0.25)",
            borderRadius: 20,
            padding: isMobile ? "4px 8px" : "5px 12px",
            fontSize: isMobile ? 11 : 12,
            color: "#cbd5e1",
          }}>
            🌐
            {pingStatus === null ? (
              <span style={{ color: "#94a3b8" }}>Mengecek...</span>
            ) : pingStatus.alive ? (
              <>
                <span style={{
                  width: 8, height: 8, borderRadius: "50%",
                  background: "#22c55e", border: "1.5px solid #16a34a",
                  display: "inline-block",
                }} />
                <span style={{ color: "#22c55e", fontWeight: 600 }}>Online</span>
                {pingStatus.avgRtt && !isMobile && (
                  <span style={{ color: "#64748b" }}>({pingStatus.avgRtt}ms)</span>
                )}
              </>
            ) : (
              <>
                <span style={{
                  width: 8, height: 8, borderRadius: "50%",
                  background: "#ef4444", border: "1.5px solid #b91c1c",
                  display: "inline-block",
                }} />
                <span style={{ color: "#ef4444", fontWeight: 600 }}>Offline</span>
              </>
            )}
          </div>

          {/* WebSocket Badge */}
          <div style={{
            display: "flex", alignItems: "center", gap: 6,
            background: "#1e2530",
            border: `0.5px solid ${connected ? "rgba(34,197,94,0.25)" : "rgba(239,68,68,0.25)"}`,
            borderRadius: 20,
            padding: isMobile ? "4px 8px" : "5px 12px",
            fontSize: isMobile ? 11 : 12,
            color: "#cbd5e1",
          }}>
            <span style={{
              width: 8, height: 8, borderRadius: "50%",
              background: connected ? "#22c55e" : "#ef4444",
              display: "inline-block",
            }} />
            {connected ? "Online" : "Offline"}
          </div>

          {/* Last Update — sembunyikan di HP */}
          {!isMobile && (
            <span style={{ fontSize: 12, color: "#64748b" }}>
              Update: {lastUpdate ? new Date(lastUpdate).toLocaleTimeString("id-ID") : "–"}
            </span>
          )}
        </div>

        {/* ── KANAN: Settings Button ── */}
        <div style={{ position: "relative" }}>
          <button
            ref={btnRef}
            onClick={() => setPanelOpen((v) => !v)}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              background: "rgba(45,212,191,0.1)",
              border: "0.5px solid rgba(45,212,191,0.4)",
              color: "#2dd4bf", borderRadius: 8,
              padding: isMobile ? "6px 10px" : "6px 12px",
              fontSize: 12, cursor: "pointer",
              transition: "background 0.15s",
              whiteSpace: "nowrap",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(45,212,191,0.18)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(45,212,191,0.1)")}
            aria-expanded={panelOpen}
          >
            🔌 {isMobile ? "Settings" : "MikroTik Settings"}
            <span style={{
              display: "inline-block",
              transition: "transform 0.2s",
              transform: panelOpen ? "rotate(180deg)" : "rotate(0deg)",
            }}>▾</span>
          </button>

          {/* Settings Panel */}
          {panelOpen && (
            <div
              ref={panelRef}
              style={{
                position: "absolute",
                top: "calc(100% + 8px)",
                right: 0,
                width: isMobile ? "calc(100vw - 32px)" : 320,
                background: "#1a1d23",
                border: "0.5px solid rgba(45,212,191,0.25)",
                borderRadius: 12,
                padding: 20,
                zIndex: 100,
                boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
              }}
            >
              {/* Panel Header */}
              <div style={{
                display: "flex", alignItems: "center",
                justifyContent: "space-between", marginBottom: 16,
              }}>
                <span style={{
                  fontSize: 11, fontWeight: 500, color: "#94a3b8",
                  letterSpacing: "0.08em", textTransform: "uppercase",
                }}>
                  ⚙ Konfigurasi MikroTik
                </span>
                <button
                  onClick={() => setPanelOpen(false)}
                  style={{
                    background: "none", border: "none", cursor: "pointer",
                    color: "#64748b", fontSize: 16, lineHeight: 1, padding: 2,
                  }}
                  aria-label="Tutup"
                >✕</button>
              </div>

              {/* IP Address */}
              <Field label="🌐 IP Address">
                <input
                  style={inputStyle} type="text" placeholder="192.168.88.1"
                  value={config.ip}
                  onChange={(e) => setConfig((c) => ({ ...c, ip: e.target.value }))}
                />
              </Field>

              {/* Username & Password */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <Field label="👤 Username">
                  <input
                    style={inputStyle} type="text" placeholder="admin"
                    value={config.username}
                    onChange={(e) => setConfig((c) => ({ ...c, username: e.target.value }))}
                  />
                </Field>
                <Field label="🔒 Password">
                  <input
                    style={inputStyle} type="password" placeholder="••••••••"
                    value={config.password}
                    onChange={(e) => setConfig((c) => ({ ...c, password: e.target.value }))}
                  />
                </Field>
              </div>

              {/* Port */}
              <Field label="🔌 Port API">
                <input
                  style={{ ...inputStyle, width: 120 }} type="number" placeholder="8728"
                  value={config.port}
                  onChange={(e) => setConfig((c) => ({ ...c, port: e.target.value }))}
                />
              </Field>

              {/* Divider */}
              <div style={{ height: "0.5px", background: "#2a2f3a", margin: "16px 0" }} />

              {/* Connection Status */}
              <div style={{
                display: "flex", alignItems: "center",
                justifyContent: "space-between", marginBottom: 14,
              }}>
                <span style={{ fontSize: 12, color: "#64748b" }}>Status koneksi</span>
                <span style={{
                  display: "flex", alignItems: "center", gap: 5,
                  fontSize: 12, color: status.color,
                }}>
                  <span style={{
                    width: 6, height: 6, borderRadius: "50%",
                    background: status.color, display: "inline-block",
                  }} />
                  {status.label}
                </span>
              </div>

              {/* Buttons */}
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={handleTest}
                  disabled={connStatus === "testing"}
                  style={{
                    background: "none", border: "0.5px solid #2a2f3a",
                    borderRadius: 7, color: "#94a3b8", fontSize: 13,
                    padding: "9px 14px",
                    cursor: connStatus === "testing" ? "not-allowed" : "pointer",
                    opacity: connStatus === "testing" ? 0.6 : 1,
                    transition: "border-color 0.15s, color 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    if (connStatus !== "testing") {
                      e.currentTarget.style.borderColor = "rgba(45,212,191,0.4)";
                      e.currentTarget.style.color = "#2dd4bf";
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = "#2a2f3a";
                    e.currentTarget.style.color = "#94a3b8";
                  }}
                >
                  {connStatus === "testing" ? "Mengecek..." : "Test Koneksi"}
                </button>
                <button
                  onClick={handleSave}
                  disabled={connStatus === "testing"}
                  style={{
                    flex: 1,
                    background: saved ? "#22c55e" : "#2dd4bf",
                    border: "none", borderRadius: 7,
                    color: "#0f172a", fontSize: 13, fontWeight: 500,
                    padding: 9,
                    cursor: connStatus === "testing" ? "not-allowed" : "pointer",
                    opacity: connStatus === "testing" ? 0.6 : 1,
                    transition: "background 0.2s",
                  }}
                >
                  {connStatus === "testing" ? "Menghubungkan..." : saved ? "Tersimpan ✓" : "Simpan"}
                </button>
              </div>
            </div>
          )}
        </div>
      </nav>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{
        fontSize: 11, color: "#64748b", marginBottom: 5,
        textTransform: "uppercase", letterSpacing: "0.06em",
      }}>
        {label}
      </div>
      {children}
    </div>
  );
}

const inputStyle = {
  width: "100%",
  background: "#0f1117",
  border: "0.5px solid #2a2f3a",
  borderRadius: 7,
  padding: "8px 10px",
  fontSize: 13,
  color: "#e2e8f0",
  outline: "none",
  fontFamily: "inherit",
};