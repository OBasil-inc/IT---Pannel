import { useState, useEffect } from "react";
import { getAuth } from "firebase/auth";

const API = `http://${window.location.hostname}:3000`;


function fmtBytes(b) {
  if (!b || isNaN(b)) return "–";
  const n = parseInt(b);
  if (n >= 1e12) return (n / 1e12).toFixed(2) + " TB";
  if (n >= 1e9)  return (n / 1e9).toFixed(2)  + " GB";
  if (n >= 1e6)  return (n / 1e6).toFixed(2)  + " MB";
  if (n >= 1e3)  return (n / 1e3).toFixed(1)  + " KB";
  return n + " B";
}

export default function VoucherTab({ addLog }) {
  const [users, setUsers]       = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [editUser, setEditUser] = useState(null); // user yang sedang diedit
  const [form, setForm]         = useState({ password: "", profile: "", rateLimit: "" });
  const [saving, setSaving]     = useState(false);

  // Ambil data
  async function getToken() {
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) return null;
    return await user.getIdToken();
    }
    async function fetchUsers() {
    setLoading(true);
    try {
        const token = await getToken();
        const res = await fetch(`${API}/api/voucher/users`, {
        headers: { 
            Authorization: `Bearer ${token}` 
        }
        });
        const data = await res.json();
        setUsers(data.users || []);
        setProfiles(data.profiles || []);
    } catch (e) {
        addLog?.("Gagal ambil data voucher", "err");
    } finally {
        setLoading(false);
    }
    }

  useEffect(() => { fetchUsers(); }, []);

  // Buka modal edit
  function openEdit(user) {
    if (user.name === "guest") return; // tidak bisa edit guest
    
    // Cari rate-limit dari profile user ini
    const userProfile = profiles.find(p => p.name === user.profile);
    
    setForm({
      password:  user.password || "",
      profile:   user.profile  || "",
      rateLimit: userProfile?.["rate-limit"] || "",
    });
    setEditUser(user);
  }

  // Simpan edit
    async function handleSave() {
    if (!editUser) return;
    setSaving(true);
    try {
        const token = await getToken();
        const res = await fetch(`${API}/api/voucher/users/${editUser[".id"]}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
        });
        const json = await res.json();
        if (json.ok) {
        addLog?.(json.message, "ok");
        setEditUser(null);
        fetchUsers();
        } else {
        addLog?.(json.message, "err");
        }
    } catch (e) {
        addLog?.(e.message, "err");
    } finally {
        setSaving(false);
    }
    }

  // Profile options untuk dropdown (kecuali Tamu)
  const profileOptions = profiles.filter(p => 
    !["default-trial", "hotspot"].includes(p.name)
  );

  if (loading) return (
    <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>
      Memuat data...
    </div>
  );

  return (
    <>
      {/* TABEL USER */}
      <div className="card">
        <div className="card-header" style={{
          display: "flex", alignItems: "center",
          justifyContent: "space-between"
        }}>
          <span>🎫 Hotspot Users</span>
          <button
            onClick={fetchUsers}
            style={{
              background: "rgba(59,130,246,.15)", color: "#3b82f6",
              border: "1px solid #3b82f6", padding: "4px 12px",
              borderRadius: 8, cursor: "pointer", fontSize: 12,
            }}
          >
            🔄 Refresh
          </button>
        </div>

        <div className="scroll-x">
          <table className="mtk">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Password</th>
                <th>Profile</th>
                <th>Rate Limit</th>
                <th>Total TX</th>
                <th>Total RX</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isGuest = u.name === "guest";
                const userProfile = profiles.find(p => p.name === u.profile);

                return (
                  <tr key={u[".id"]} style={{
                    opacity: isGuest ? 0.6 : 1,
                  }}>
                    <td style={{ color: "#00c896", fontWeight: 600 }}>
                      {u.name}
                      {isGuest && (
                        <span style={{
                          marginLeft: 6, fontSize: 10,
                          background: "rgba(100,116,139,.2)",
                          color: "#64748b",
                          padding: "1px 6px", borderRadius: 4,
                        }}>
                          terkunci
                        </span>
                      )}
                    </td>
                    <td style={{ fontFamily: "monospace", color: "#64748b" }}>
                      {isGuest ? "••••••" : u.password || "–"}
                    </td>
                    <td>
                      <span style={{
                        background: "rgba(59,130,246,.15)",
                        color: "#3b82f6",
                        padding: "2px 8px", borderRadius: 6,
                        fontSize: 11, fontWeight: 600,
                      }}>
                        {u.profile || "–"}
                      </span>
                    </td>
                    <td style={{ fontFamily: "monospace", fontSize: 12 }}>
                      {userProfile?.["rate-limit"] || "–"}
                    </td>
                    <td>{fmtBytes(u["bytes-out"])}</td>
                    <td>{fmtBytes(u["bytes-in"])}</td>
                    <td>
                      {isGuest ? (
                        <span style={{ color: "#64748b", fontSize: 11 }}>–</span>
                      ) : (
                        <button
                          onClick={() => openEdit(u)}
                          style={{
                            background: "rgba(59,130,246,.15)",
                            color: "#3b82f6",
                            border: "1px solid #3b82f6",
                            padding: "2px 10px", borderRadius: 6,
                            cursor: "pointer", fontSize: 11,
                          }}
                        >
                          ✏️ Edit
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL EDIT */}
      {editUser && (
        <div className="modal-backdrop open" onClick={() => setEditUser(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}
            style={{ maxWidth: 420 }}
          >
            {/* Header */}
            <div style={{
              display: "flex", alignItems: "center",
              justifyContent: "space-between", marginBottom: 20,
            }}>
              <h2 style={{ margin: 0, fontSize: 16 }}>
                ✏️ Edit User — <span style={{ color: "#00c896" }}>{editUser.name}</span>
              </h2>
              <button
                onClick={() => setEditUser(null)}
                style={{
                  background: "none", border: "none",
                  color: "#64748b", fontSize: 18, cursor: "pointer",
                }}
              >✕</button>
            </div>

            {/* Form */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

              {/* Password */}
              <div>
                <label style={{ fontSize: 12, color: "#64748b", display: "block", marginBottom: 6 }}>
                  🔒 Password
                </label>
                <input
                  type="text"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  style={{
                    width: "100%", background: "#0f1117",
                    border: "1px solid #2a2f3a", borderRadius: 8,
                    padding: "10px 12px", color: "#e2e8f0",
                    fontSize: 14, outline: "none",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {/* Profile */}
              <div>
                <label style={{ fontSize: 12, color: "#64748b", display: "block", marginBottom: 6 }}>
                  👤 Profile
                </label>
                <select
                  value={form.profile}
                  onChange={e => {
                    const selected = e.target.value;
                    // Auto-fill rate limit dari profile yang dipilih
                    const selectedProfile = profiles.find(p => p.name === selected);
                    setForm(f => ({
                      ...f,
                      profile: selected,
                      rateLimit: selectedProfile?.["rate-limit"] || f.rateLimit,
                    }));
                  }}
                  style={{
                    width: "100%", background: "#0f1117",
                    border: "1px solid #2a2f3a", borderRadius: 8,
                    padding: "10px 12px", color: "#e2e8f0",
                    fontSize: 14, outline: "none",
                    boxSizing: "border-box",
                  }}
                >
                  {profileOptions.map(p => (
                    <option key={p[".id"]} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>

              {/* Rate Limit */}
              <div>
                <label style={{ fontSize: 12, color: "#64748b", display: "block", marginBottom: 6 }}>
                  ⚡ Rate Limit <span style={{ color: "#475569" }}>(format: 10M/10M)</span>
                </label>
                <input
                  type="text"
                  value={form.rateLimit}
                  placeholder="contoh: 10M/10M"
                  onChange={e => setForm(f => ({ ...f, rateLimit: e.target.value }))}
                  style={{
                    width: "100%", background: "#0f1117",
                    border: "1px solid #2a2f3a", borderRadius: 8,
                    padding: "10px 12px", color: "#e2e8f0",
                    fontSize: 14, outline: "none",
                    boxSizing: "border-box",
                  }}
                />
                <div style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>
                  ⚠️ Rate limit berlaku untuk semua user dengan profile yang sama
                </div>
              </div>
            </div>

            {/* Buttons */}
            <div className="modal-btns" style={{ marginTop: 24 }}>
              <button
                className="modal-btn cancel"
                onClick={() => setEditUser(null)}
              >
                Batal
              </button>
              <button
                className="modal-btn"
                onClick={handleSave}
                disabled={saving}
                style={{ opacity: saving ? 0.6 : 1 }}
              >
                {saving ? "Menyimpan..." : "💾 Simpan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}