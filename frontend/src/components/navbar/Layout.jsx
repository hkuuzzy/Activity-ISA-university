import { Link, NavLink } from "react-router-dom";
import { BookOpen, Building2, ClipboardCheck, GraduationCap, House, LogOut, Megaphone, MessageSquareWarning, Settings, UserRound, UsersRound } from "lucide-react";
import { useState } from "react";
import { request } from "../../services/api.js";
import "../styles/Layout.css";

const baseNavigation = [
  { to: "/home", label: "Home", icon: House },
  { to: "/students", label: "Students", icon: UsersRound },
  { to: "/teachers", label: "Teachers", icon: GraduationCap },
  { to: "/profile", label: "Profile", icon: UserRound },
  { to: "/announcements", label: "Announcements", icon: Megaphone },
  { to: "/concerns", label: "Concerns", icon: MessageSquareWarning },
];

function getStoredUser() {
  try {
    return JSON.parse(sessionStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

export default function Layout({ children }) {
  const [logoutError, setLogoutError] = useState("");
  const user = getStoredUser();
  const navigation = [
    ...baseNavigation,
    ...(["teacher", "admin"].includes(user?.role)
      ? [
        { to: "/profile-requests", label: "Profile Requests", icon: ClipboardCheck },
        { to: "/courses", label: "Courses", icon: BookOpen },
      ]
      : []),
    ...(user?.role === "admin"
      ? [{ to: "/admin", label: "Admin", icon: Settings }]
      : []),
  ];

  async function logout() {
    setLogoutError("");
    try {
      await request("/api/auth/logout", { method: "POST" });
    } catch (error) {
      setLogoutError(error.message);
      return;
    }
    sessionStorage.removeItem("user");
    window.location.assign("/login");
  }

  return (
    <div className="app">
      <aside className="side">
        <Link className="brand" to="/home">
          <span className="brand-mark">C</span>
          <span>ISA University</span>
        </Link>
        <div className="department-indicator">
          <span className="department-indicator-label">Department / Faculty</span>
          <span className="department-indicator-value">
            <Building2 size={16} aria-hidden="true" />
            {user?.department || (user?.role === "admin" ? "All departments" : "Not assigned")}
          </span>
        </div>
        <nav className="nav-list" aria-label="Main navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
              >
                <span className="nav-icon" aria-hidden="true">
                  <Icon size={18} strokeWidth={1.8} />
                </span>
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
        {logoutError && <p className="form-error" role="alert">{logoutError}</p>}
        <button className="logout-button" type="button" onClick={logout}>
          <LogOut size={17} strokeWidth={1.8} aria-hidden="true" />
          <span>Log out</span>
        </button>
      </aside>
      <main>{children}</main>
    </div>
  );
}