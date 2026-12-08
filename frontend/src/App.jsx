import { useEffect, useState } from "react";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { request } from "./services/api.js";
import AnnouncementPage from "./components/pages/AnnouncementPage.jsx";
import HomePage from "./components/pages/HomePage.jsx";
import LoginPage from "./components/pages/LoginPage.jsx";
import ProfilePage from "./components/pages/ProfilePage.jsx";
import StudentPage from "./components/pages/StudentPage.jsx";
import TeacherPage from "./components/pages/TeacherPage.jsx";
import AdminPage from "./components/pages/AdminPage.jsx";
import ProfileRequestsPage from "./components/pages/ProfileRequestsPage.jsx";
import ConcernsPage from "./components/pages/ConcernsPage.jsx";
import CoursesPage from "./components/pages/CoursesPage.jsx";

function RequireAuth({ user, checking }) {
  if (checking) return <p className="muted">Checking your account...</p>;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    request("/api/auth/me")
      .then(({ user: currentUser }) => {
        if (active) {
          sessionStorage.setItem("user", JSON.stringify(currentUser));
          setUser(currentUser);
        }
      })
      .catch(() => {
        if (active) {
          sessionStorage.removeItem("user");
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => { active = false; };
  }, []);

  function handleLogin(account) {
    sessionStorage.setItem("user", JSON.stringify(account));
    setUser(account);
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={checking ? <p className="muted">Checking your account...</p> : user ? <Navigate to="/home" replace /> : <LoginPage onLogin={handleLogin} />}
      />
      <Route element={<RequireAuth user={user} checking={checking} />}>
        <Route path="/home" element={<HomePage />} />
        <Route path="/students" element={<StudentPage />} />
        <Route path="/teachers" element={<TeacherPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/announcements" element={<AnnouncementPage />} />
        <Route path="/concerns" element={<ConcernsPage />} />
        <Route path="/courses" element={["teacher", "admin"].includes(user?.role) ? <CoursesPage /> : <Navigate to="/home" replace />} />
        <Route path="/profile-requests" element={["teacher", "admin"].includes(user?.role) ? <ProfileRequestsPage /> : <Navigate to="/home" replace />} />
        <Route path="/admin" element={user?.role === "admin" ? <AdminPage /> : <Navigate to="/home" replace />} />
      </Route>
      <Route path="/" element={<Navigate to="/home" replace />} />
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  );
}