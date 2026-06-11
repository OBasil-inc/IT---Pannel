// src/pages/Login.jsx

import { useState } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { auth, googleProvider } from "../api/configuration_conn";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/* ─── Inline styles (tidak butuh CSS file tambahan) ─── */
const S = {
  page: {
    minHeight: "100vh",
    background: "#0d0f14",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
    color: "#e8ecf0",
    position: "relative",
    overflow: "hidden",
  },
  grid: {
    position: "fixed",
    inset: 0,
    backgroundImage:
      "linear-gradient(rgba(99,179,237,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(99,179,237,0.03) 1px, transparent 1px)",
    backgroundSize: "48px 48px",
    pointerEvents: "none",
  },
  wrapper: { width: "100%", maxWidth: 420, padding: "1.5rem", position: "relative", zIndex: 1 },
  brand: { textAlign: "center", marginBottom: "2rem" },
  brandIcon: {
    width: 48, height: 48, borderRadius: 14,
    background: "linear-gradient(135deg, #63b3ed, #4299e1)",
    display: "flex", alignItems: "center", justifyContent: "center",
    margin: "0 auto 1rem",
    boxShadow: "0 0 24px rgba(99,179,237,0.25)",
  },
  brandTitle: { fontSize: "1.5rem", fontWeight: 600, letterSpacing: "-0.02em", margin: 0 },
  brandSub: { fontSize: "0.875rem", color: "#6b7280", marginTop: 4 },
  card: {
    background: "#161a24",
    border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 20,
    padding: "2rem",
    animation: "fadeUp 0.35s ease both",
  },
  tabs: {
    display: "flex", background: "#1e2330", borderRadius: 12,
    padding: 4, marginBottom: "1.75rem", gap: 4,
  },
  tab: (active) => ({
    flex: 1, padding: "0.5rem", border: "none",
    background: active ? "#161a24" : "transparent",
    color: active ? "#e8ecf0" : "#6b7280",
    fontFamily: "inherit", fontSize: "0.875rem", fontWeight: 500,
    borderRadius: 9, cursor: "pointer",
    boxShadow: active ? "0 1px 4px rgba(0,0,0,0.3)" : "none",
    transition: "all 0.2s",
  }),
  btnGoogle: {
    width: "100%", display: "flex", alignItems: "center", justifyContent: "center",
    gap: 10, padding: "0.75rem",
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 12, color: "#e8ecf0",
    fontFamily: "inherit", fontSize: "0.875rem", fontWeight: 500,
    cursor: "pointer", marginBottom: "1.5rem", transition: "background 0.2s",
  },
  divider: { display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.5rem" },
  dividerLine: { flex: 1, height: 1, background: "rgba(255,255,255,0.07)" },
  dividerText: { fontSize: "0.75rem", color: "#6b7280" },
  label: {
    display: "block", fontSize: "0.8125rem", fontWeight: 500,
    color: "#6b7280", marginBottom: "0.4rem",
  },
  inputWrap: { position: "relative", marginBottom: "1rem" },
  input: {
    width: "100%", padding: "0.7rem 0.875rem 0.7rem 2.75rem",
    background: "#1e2330", border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 12, color: "#e8ecf0",
    fontFamily: "inherit", fontSize: "0.9rem",
    outline: "none", boxSizing: "border-box",
    transition: "border-color 0.2s",
  },
  inputFocus: { borderColor: "rgba(99,179,237,0.5)", background: "rgba(99,179,237,0.04)" },
  iconLeft: {
    position: "absolute", left: 14, top: "50%",
    transform: "translateY(-50%)", width: 16, height: 16,
    stroke: "#6b7280", pointerEvents: "none",
  },
  eyeBtn: {
    position: "absolute", right: 12, top: "50%",
    transform: "translateY(-50%)", background: "none",
    border: "none", cursor: "pointer", color: "#6b7280",
    display: "flex", alignItems: "center", padding: 4,
  },
  forgot: { textAlign: "right", marginTop: 4 },
  forgotLink: { fontSize: "0.75rem", color: "#63b3ed", textDecoration: "none", cursor: "pointer", background: "none", border: "none", fontFamily: "inherit" },
  btnSubmit: (loading) => ({
    width: "100%", padding: "0.8rem",
    background: loading ? "rgba(99,179,237,0.6)" : "#63b3ed",
    border: "none", borderRadius: 12,
    color: "#0a1628", fontFamily: "inherit",
    fontSize: "0.9rem", fontWeight: 600,
    cursor: loading ? "not-allowed" : "pointer",
    marginTop: "1.25rem", display: "flex",
    alignItems: "center", justifyContent: "center", gap: 8,
    transition: "opacity 0.2s",
  }),
  msg: (type) => ({
    padding: "0.6rem 0.875rem", borderRadius: 8,
    fontSize: "0.8125rem", marginTop: "0.75rem",
    background: type === "error" ? "rgba(252,129,129,0.1)" : "rgba(104,211,145,0.1)",
    border: `1px solid ${type === "error" ? "rgba(252,129,129,0.25)" : "rgba(104,211,145,0.25)"}`,
    color: type === "error" ? "#fc8181" : "#68d391",
  }),
  terms: { fontSize: "0.75rem", color: "#6b7280", textAlign: "center", marginTop: "1rem", lineHeight: 1.5 },
};

/* ─── Icon kecil SVG ─── */
const IconMail  = () => (
  <svg style={S.iconLeft} viewBox="0 0 24 24" fill="none" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
  </svg>
);
const IconLock  = () => (
  <svg style={S.iconLeft} viewBox="0 0 24 24" fill="none" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
);
const IconUser  = () => (
  <svg style={S.iconLeft} viewBox="0 0 24 24" fill="none" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);
const EyeOn  = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>
  </svg>
);
const EyeOff = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/>
    <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/>
    <line x1="2" x2="22" y1="2" y2="22"/>
  </svg>
);
const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

/* ─── Error messages Bahasa Indonesia ─── */
const FB_ERRORS = {
  "auth/user-not-found":       "Email tidak terdaftar.",
  "auth/wrong-password":       "Kata sandi salah.",
  "auth/invalid-email":        "Format email tidak valid.",
  "auth/email-already-in-use": "Email sudah digunakan, coba masuk.",
  "auth/weak-password":        "Kata sandi terlalu lemah (min. 8 karakter).",
  "auth/too-many-requests":    "Terlalu banyak percobaan. Coba lagi nanti.",
  "auth/invalid-credential":   "Email atau kata sandi salah.",
  "auth/popup-closed-by-user": null, // diam saja
};

/* ════════════════════════════════════════════════
   KOMPONEN UTAMA
════════════════════════════════════════════════ */
export default function Login() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const ALLOWED_EMAIL = import.meta.env.VITE_ALLOWED_EMAIL;

  // Redirect jika sudah login
  if (user) navigate("/", { replace: true });

  const [tab,      setTab]      = useState("login");    // "login" | "register"
  const [loading,  setLoading]  = useState(false);
  const [msg,      setMsg]      = useState(null);       // { text, type }
  const [showPwd,  setShowPwd]  = useState(false);
  const [showCfm,  setShowCfm]  = useState(false);
  const [focused,  setFocused]  = useState("");

  const [form, setForm] = useState({
    name: "", email: ALLOWED_EMAIL, password: "", confirm: "",
  });

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const err = (text) => setMsg({ text, type: "error" });
  const ok  = (text) => setMsg({ text, type: "success" });
  const clearMsg = () => setMsg(null);

  /* ── Submit login / register ── */
  async function handleSubmit(e) {
    e.preventDefault();
    clearMsg();
    setLoading(true);

    try {
      if (tab === "login") {
        await signInWithEmailAndPassword(auth, form.email, form.password);
        ok("Login berhasil! Mengalihkan...");
        setTimeout(() => navigate("/", { replace: true }), 800);

      } else {
        if (!form.name.trim())          return err("Masukkan nama lengkap kamu.");
        if (form.password !== form.confirm) return err("Kata sandi tidak cocok.");
        if (form.password.length < 8)   return err("Kata sandi minimal 8 karakter.");

        const cred = await createUserWithEmailAndPassword(auth, form.email, form.password);
        await updateProfile(cred.user, { displayName: form.name.trim() });
        ok("Akun berhasil dibuat! Selamat datang 🎉");
        setTimeout(() => navigate("/", { replace: true }), 800);
      }
    } catch (e) {
      const msg = FB_ERRORS[e.code];
      if (msg !== null) err(msg ?? `Terjadi kesalahan: ${e.message}`);
    } finally {
      setLoading(false);
    }
  }

  /* ── Google sign-in ── */
  async function handleGoogle() {
    clearMsg();
    try {
      await signInWithPopup(auth, googleProvider);
      navigate("/", { replace: true });
    } catch (e) {
      const msg = FB_ERRORS[e.code];
      if (msg !== null) err(msg ?? `Google error: ${e.message}`);
    }
  }

  /* ── Forgot password ── */
  async function handleForgot() {
    if (!form.email) return err("Masukkan email kamu terlebih dahulu.");
    clearMsg();
    try {
      await sendPasswordResetEmail(auth, form.email);
      ok(`Link reset dikirim ke ${form.email}`);
    } catch (e) {
      err(FB_ERRORS[e.code] ?? e.message);
    }
  }

  /* ── Input style dengan focus state ── */
  const inputStyle = (name) => ({
    ...S.input,
    ...(focused === name ? S.inputFocus : {}),
  });

  /* ─────────────────── RENDER ─────────────────── */
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&display=swap');
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        * { box-sizing: border-box; }
        input::placeholder { color: #4a5568; }
        input:-webkit-autofill {
          -webkit-box-shadow: 0 0 0 30px #1e2330 inset !important;
          -webkit-text-fill-color: #e8ecf0 !important;
        }
      `}</style>

      <div style={S.page}>
        <div style={S.grid} />

        <div style={S.wrapper}>
          {/* Brand */}
          <div style={S.brand}>
            <div style={S.brandIcon}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
              </svg>
            </div>
            <h1 style={S.brandTitle}>Admin Panel</h1>
            <p style={S.brandSub}>
              {tab === "login" ? "Masuk ke dashboard kamu" : "Buat akun baru"}
            </p>
          </div>

          {/* Card */}
          <div style={S.card}>
            {/* Tabs */}
            {/* <div style={S.tabs}>
              {["login","register"].map((t) => (
                <button key={t} style={S.tab(tab === t)}
                  onClick={() => { setTab(t); clearMsg(); }}>
                  {t === "login" ? "Masuk" : "Daftar"}
                </button>
              ))}
            </div> */}

            {/* Google */}
            {/* <button style={S.btnGoogle} onClick={handleGoogle}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.08)"}
              onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.05)"}>
              <GoogleIcon />
              Lanjutkan dengan Google
            </button> */}

            {/* Divider */}
            {/* <div style={S.divider}>
              <div style={S.dividerLine} />
              <span style={S.dividerText}>atau dengan email</span>
              <div style={S.dividerLine} />
            </div> */}

            {/* Form */}
            <form onSubmit={handleSubmit}>

              {/* Nama — register only */}
              {tab === "register" && (
                <div>
                  <label style={S.label}>Nama Lengkap</label>
                  <div style={S.inputWrap}>
                    <IconUser />
                    <input style={inputStyle("name")} type="text"
                      placeholder="Nama kamu" value={form.name}
                      onChange={set("name")} autoComplete="name"
                      onFocus={() => setFocused("name")}
                      onBlur={() => setFocused("")} />
                  </div>
                </div>
              )}

              {/* Email */}
              <div>
              <label style={S.label}>Email</label>
              <div style={S.inputWrap}>
                <IconMail />
                <input
                  style={{
                    ...S.input,
                    color: "#6b7280",
                    cursor: "not-allowed",
                  }}
                  type="email"
                  value={ALLOWED_EMAIL}
                  readOnly
                  autoComplete="email"
                />
              </div>
            </div>


              {/* Password */}
              <div>
                <label style={S.label}>Kata Sandi</label>
                <div style={S.inputWrap}>
                  <IconLock />
                  <input
                    style={{ ...inputStyle("password"), paddingRight: "2.5rem" }}
                    type={showPwd ? "text" : "password"}
                    placeholder="Minimal 8 karakter" value={form.password}
                    onChange={set("password")} required
                    autoComplete={tab === "login" ? "current-password" : "new-password"}
                    onFocus={() => setFocused("password")}
                    onBlur={() => setFocused("")} />
                  <button type="button" style={S.eyeBtn}
                    onClick={() => setShowPwd(v => !v)}
                    aria-label="Toggle tampilkan kata sandi">
                    {showPwd ? <EyeOff /> : <EyeOn />}
                  </button>
                </div>
                {tab === "login" && (
                  <div style={S.forgot}>
                    <button type="button" style={S.forgotLink} onClick={handleForgot}>
                      Lupa kata sandi?
                    </button>
                  </div>
                )}
              </div>

              {/* Konfirmasi — register only */}
              {tab === "register" && (
                <div>
                  <label style={S.label}>Konfirmasi Kata Sandi</label>
                  <div style={S.inputWrap}>
                    <IconLock />
                    <input
                      style={{ ...inputStyle("confirm"), paddingRight: "2.5rem" }}
                      type={showCfm ? "text" : "password"}
                      placeholder="Ulangi kata sandi" value={form.confirm}
                      onChange={set("confirm")} autoComplete="new-password"
                      onFocus={() => setFocused("confirm")}
                      onBlur={() => setFocused("")} />
                    <button type="button" style={S.eyeBtn}
                      onClick={() => setShowCfm(v => !v)}
                      aria-label="Toggle konfirmasi">
                      {showCfm ? <EyeOff /> : <EyeOn />}
                    </button>
                  </div>
                </div>
              )}

              {/* Pesan error / success */}
              {msg && <div style={S.msg(msg.type)}>{msg.text}</div>}

              {/* Submit */}
              <button type="submit" style={S.btnSubmit(loading)} disabled={loading}>
                {loading
                  ? <span style={{ display:"flex", alignItems:"center", gap:8 }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth="2"
                        style={{ animation:"spin 0.6s linear infinite" }}>
                        <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                      </svg>
                      Memproses...
                    </span>
                  : tab === "login" ? "Masuk" : "Buat Akun"
                }
              </button>

              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </form>

            {/* Terms — register only */}
            {tab === "register" && (
              <p style={S.terms}>
                Dengan mendaftar, kamu menyetujui{" "}
                <a href="/terms" style={{ color: "#63b3ed" }}>Syarat & Ketentuan</a> dan{" "}
                <a href="/privacy" style={{ color: "#63b3ed" }}>Kebijakan Privasi</a> kami.
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}