// src/components/DeviceTab.jsx

import { useState, useEffect, useCallback } from "react";
import { getAuth } from "firebase/auth";

const API = `http://${window.location.hostname}:3000`;
const WS_URL = `ws://${window.location.hostname}:3000`;
const DEVICE_NAMES_KEY = "mikrotik_device_names";

export default function DeviceTab({ addLog }) {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [deviceNames, setDeviceNames] = useState(() => {
    try {
      const saved = localStorage.getItem(DEVICE_NAMES_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch { return {}; }
  });
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [toggling, setToggling] = useState(null);
  const [search, setSearch] = useState("");

  async function getToken() {
    const auth = getAuth();
    return await auth.currentUser?.getIdToken();
  }

  const fetchDevices = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getToken();
      // const res = await fetch("http://localhost:3000/api/devices", {
      const res = await fetch(`${API}/api/devices`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (Array.isArray(json)) {
        setDevices(json);
        addLog?.(`Loaded ${json.length} perangkat`, "ok");
      }
    } catch (e) {
      addLog?.(`Gagal load perangkat: ${e.message}`, "err");
    } finally {
      setLoading(false);
    }
  }, [addLog]);

  useEffect(() => { fetchDevices(); }, [fetchDevices]);

  function saveDeviceNames(updated) {
    setDeviceNames(updated);
    localStorage.setItem(DEVICE_NAMES_KEY, JSON.stringify(updated));
  }

  function startEdit(id, currentName) {
    setEditingId(id);
    setEditValue(currentName || "");
  }

  function saveEdit(id) {
    if (editValue.trim()) {
      saveDeviceNames({ ...deviceNames, [id]: editValue.trim() });
    } else {
      const updated = { ...deviceNames };
      delete updated[id];
      saveDeviceNames(updated);
    }
    setEditingId(null);
    setEditValue("");
  }

  async function toggleRule(ruleId, currentlyDisabled, deviceId) {
    setToggling(deviceId);
    try {
      const token = await getToken();
      // const res = await fetch("http://localhost:3000/api/action/toggle-firewall", {
      const res = await fetch(`${API}/api/action/toggle-firewall`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id: ruleId, disable: !currentlyDisabled }),
      });
      const json = await res.json();
      if (json.ok) {
        setDevices(prev => prev.map(d =>
          d.mac === deviceId ? { ...d, ruleDisabled: !currentlyDisabled } : d
        ));
        addLog?.(json.message, "ok");
      } else {
        addLog?.(json.message, "err");
      }
    } catch (e) {
      addLog?.(e.message, "err");
    } finally {
      setToggling(null);
    }
  }

  // Filter berdasarkan search
  const filtered = devices.filter(d => {
    const q = search.toLowerCase();
    const name = (deviceNames[d.mac] || "").toLowerCase();
    return (
      d.ip?.toLowerCase().includes(q) ||
      d.mac?.toLowerCase().includes(q) ||
      name.includes(q) ||
      d.comment?.toLowerCase().includes(q)
    );
  });

  const enabledCount = devices.filter(d => d.ruleId && !d.ruleDisabled).length;
  const disabledCount = devices.filter(d => d.ruleId && d.ruleDisabled).length;

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <span style={{ fontSize: 12, background: "rgba(34,197,94,0.15)", color: "#22c55e", padding: "3px 10px", borderRadius: 20, border: "0.5px solid rgba(34,197,94,0.3)" }}>
            ✅ {enabledCount} Rule Aktif
          </span>
          <span style={{ fontSize: 12, background: "rgba(239,68,68,0.15)", color: "#ef4444", padding: "3px 10px", borderRadius: 20, border: "0.5px solid rgba(239,68,68,0.3)" }}>
            ❌ {disabledCount} Rule Nonaktif
          </span>
          <span style={{ fontSize: 12, background: "rgba(100,116,139,0.15)", color: "#94a3b8", padding: "3px 10px", borderRadius: 20, border: "0.5px solid rgba(100,116,139,0.3)" }}>
            🖥️ {devices.length} Total
          </span>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="🔍 Cari IP / MAC / nama..."
            style={{
              background: "#0f1117", border: "0.5px solid #2a2f3a",
              borderRadius: 8, padding: "5px 12px", fontSize: 12,
              color: "#e2e8f0", outline: "none", width: 200,
            }}
          />
          <button
            onClick={fetchDevices}
            disabled={loading}
            style={{
              background: "rgba(45,212,191,0.1)", border: "0.5px solid rgba(45,212,191,0.4)",
              color: "#2dd4bf", borderRadius: 8, padding: "5px 14px",
              fontSize: 12, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.6 : 1,
            }}
          >
            {loading ? "Memuat..." : "🔄 Refresh"}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="card-header">
          🖥️ Perangkat 10.10.x.x dengan Firewall Rule
          <span style={{ marginLeft: 8, fontSize: 12, color: "#64748b" }}>
            ({filtered.length} perangkat)
          </span>
        </div>
        <div className="scroll-x">
          <table className="mtk">
            <thead>
              <tr>
                <th>Nama Perangkat</th>
                <th>IP Address</th>
                <th>MAC Address</th>
                <th>Comment MikroTik</th>
                <th>Status Rule</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" className="no-data">
                    {loading ? "Memuat data..." : "Tidak ada perangkat ditemukan"}
                  </td>
                </tr>
              ) : (
                filtered.map((device) => {
                  const customName = deviceNames[device.mac];
                  const isEditing = editingId === device.mac;
                  const isToggling = toggling === device.mac;

                  return (
                    <tr key={device.mac} style={{ opacity: device.ruleDisabled ? 0.65 : 1 }}>

                      {/* Nama Perangkat */}
                      <td>
                        {isEditing ? (
                          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                            <input
                              autoFocus
                              value={editValue}
                              onChange={e => setEditValue(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === "Enter") saveEdit(device.mac);
                                if (e.key === "Escape") setEditingId(null);
                              }}
                              placeholder="Nama perangkat..."
                              style={{
                                background: "#0f1117", border: "0.5px solid #2dd4bf",
                                borderRadius: 6, padding: "4px 8px", fontSize: 12,
                                color: "#e2e8f0", outline: "none", width: 150,
                              }}
                            />
                            <button onClick={() => saveEdit(device.mac)} style={{ background: "#2dd4bf", border: "none", borderRadius: 5, padding: "3px 8px", fontSize: 11, color: "#0f172a", cursor: "pointer" }}>✓</button>
                            <button onClick={() => setEditingId(null)} style={{ background: "none", border: "0.5px solid #475569", borderRadius: 5, padding: "3px 8px", fontSize: 11, color: "#94a3b8", cursor: "pointer" }}>✕</button>
                          </div>
                        ) : (
                          <span
                            onClick={() => startEdit(device.mac, customName)}
                            title="Klik untuk edit nama"
                            style={{
                              cursor: "pointer",
                              color: customName ? "#e2e8f0" : "#475569",
                              fontStyle: customName ? "normal" : "italic",
                              borderBottom: "1px dashed #334155",
                              paddingBottom: 1,
                            }}
                          >
                            {customName || "— beri nama —"}
                          </span>
                        )}
                      </td>

                      {/* IP */}
                      <td style={{ fontFamily: "monospace", color: "#00c896", fontWeight: 600 }}>
                        {device.ip}
                      </td>

                      {/* MAC */}
                      <td style={{ fontFamily: "monospace", fontSize: 11, color: "#64748b" }}>
                        {device.mac}
                      </td>

                      {/* Comment MikroTik */}
                      <td style={{ fontSize: 12, color: "#94a3b8" }}>
                        {device.comment || "–"}
                      </td>

                      {/* Status */}
                      <td>
                        <span style={{
                          background: device.ruleDisabled ? "rgba(239,68,68,0.15)" : "rgba(34,197,94,0.15)",
                          color: device.ruleDisabled ? "#ef4444" : "#22c55e",
                          padding: "2px 8px", borderRadius: 10, fontSize: 11, fontWeight: 700,
                        }}>
                          {device.ruleDisabled ? "❌ Disabled" : "✅ Enabled"}
                        </span>
                      </td>

                      {/* Aksi */}
                      <td>
                        <button
                          onClick={() => toggleRule(device.ruleId, device.ruleDisabled, device.mac)}
                          disabled={isToggling}
                          style={{
                            background: device.ruleDisabled ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)",
                            color: device.ruleDisabled ? "#22c55e" : "#ef4444",
                            border: `1px solid ${device.ruleDisabled ? "#22c55e" : "#ef4444"}`,
                            padding: "3px 12px", borderRadius: 6,
                            cursor: isToggling ? "not-allowed" : "pointer",
                            fontSize: 11, fontWeight: 600,
                            opacity: isToggling ? 0.6 : 1,
                          }}
                        >
                          {isToggling ? "..." : device.ruleDisabled ? "Enable" : "Disable"}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ marginTop: 12, fontSize: 11, color: "#475569", lineHeight: 1.6 }}>
        💡 Hanya menampilkan IP <strong style={{color:"#64748b"}}>10.10.x.x</strong> yang MAC-nya terdaftar di firewall. Nama perangkat disimpan di browser — klik untuk edit.
      </div>
    </div>
  );
}