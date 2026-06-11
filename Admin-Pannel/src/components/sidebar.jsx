import { NavLink, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../api/configuration_conn";

export default function Sidebar() {
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await signOut(auth);
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout gagal:", error);
    }
  }

  return (
    <>
      {/* ── SIDEBAR (desktop) ── */}
      <div className="sidebar">

        {/* BRAND */}
        <div className="sidebar-brand">
          <div className="brand-logo">⚡</div>
          <div className="brand-text">
            <h2>IT Dashboard</h2>
            <p>Network Monitor</p>
          </div>
        </div>

        {/* MENU */}
        <div className="sidebar-menu">
          <NavLink to="/" end className={({ isActive }) => isActive ? "active" : ""}>
            <i className="ti ti-home"></i>
            <span>Home</span>
          </NavLink>

          <NavLink to="/tanggung-jawab-it" className={({ isActive }) => isActive ? "active" : ""}>
            <i className="ti ti-clipboard-list"></i>
            <span>Tanggung Jawab IT</span>
          </NavLink>

          <NavLink to="/problem" className={({ isActive }) => isActive ? "active" : ""}>
            <i className="ti ti-circle-plus"></i>
            <span>Add Problem</span>
          </NavLink>

          <NavLink to="/list-problem" className={({ isActive }) => isActive ? "active" : ""}>
            <i className="ti ti-list-details"></i>
            <span>List Problem</span>
          </NavLink>

          <NavLink to="/weekly-monthly" className={({ isActive }) => isActive ? "active" : ""}>
            <i className="ti ti-checkbox"></i>
            <span>Weekly & Monthly Check</span>
          </NavLink>

          <NavLink to="/list-wm" className={({ isActive }) => isActive ? "active" : ""}>
            <i className="ti ti-table"></i>
            <span>List Weekly & Monthly</span>
          </NavLink>
        </div>

        {/* LOGOUT */}
        <button className="logout" onClick={handleLogout}>
          <i className="ti ti-logout"></i>
          <span>Logout</span>
        </button>
      </div>

      {/* ── BOTTOM NAV (HP only) ── */}
      <div className="bottom-nav">
        <NavLink to="/" end className={({ isActive }) => isActive ? "active" : ""}>
          <i className="ti ti-home"></i>
          <span>Home</span>
        </NavLink>

        <NavLink to="/tanggung-jawab-it" className={({ isActive }) => isActive ? "active" : ""}>
          <i className="ti ti-clipboard-list"></i>
          <span>Tugas</span>
        </NavLink>

        <NavLink to="/problem" className={({ isActive }) => isActive ? "active" : ""}>
          <i className="ti ti-circle-plus"></i>
          <span>Problem</span>
        </NavLink>

        <NavLink to="/list-problem" className={({ isActive }) => isActive ? "active" : ""}>
          <i className="ti ti-list-details"></i>
          <span>List</span>
        </NavLink>

        <NavLink to="/weekly-monthly" className={({ isActive }) => isActive ? "active" : ""}>
          <i className="ti ti-checkbox"></i>
          <span>Weekly</span>
        </NavLink>

        {/* Logout di bottom nav */}
        <button
          onClick={handleLogout}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 4,
            color: "#ef4444",
            background: "none",
            border: "none",
            cursor: "pointer",
            fontSize: 10,
            padding: "4px 8px",
          }}
        >
          <i className="ti ti-logout" style={{ fontSize: 20 }}></i>
          <span>Logout</span>
        </button>
      </div>
    </>
  );
}