import Layout from "../navbar/Layout.jsx";
import LoadState from "../modalDirectory/LoadState.jsx";
import PageHeader from "../navbar/PageHeader.jsx";
import useApi from "../../services/useApi.js";
import { GraduationCap, Megaphone, Plus, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";
import "../styles/HomePage.css";

export default function HomePage() {
  const { data, error, loading, reload } = useApi("/api/dashboard");
  let userRole = "";
  try {
    userRole = JSON.parse(sessionStorage.getItem("user") || "null")?.role || "";
  } catch {
    sessionStorage.removeItem("user");
  }
  const isTeacher = userRole === "teacher";
  const isAdmin = userRole === "admin";
  return (
    <Layout>
      <PageHeader title="Dashboard">Overview and shortcuts for university administration.</PageHeader>
      <LoadState loading={loading} error={error} onRetry={reload} />
      {data && (
        <>
          <div className="overview-grid">
            <Link className="card stat stat-link" to="/students">
              <div className="stat-icon"><UsersRound size={22} /></div>
              <div><b>{data.students}</b><span>Students</span></div>
            </Link>
            <Link className="card stat stat-link" to="/teachers">
              <div className="stat-icon"><GraduationCap size={22} /></div>
              <div><b>{data.teachers}</b><span>Teachers</span></div>
            </Link>
            <Link className="card stat stat-link" to="/announcements">
              <div className="stat-icon"><Megaphone size={22} /></div>
              <div><b>{data.announcements}</b><span>Announcements</span></div>
            </Link>
          </div>
          <div className="dashboard-content">
            <section className="card board">
              <div className="section-title-row">
                <h2>Quick Actions</h2>
              </div>
              <div className="quick-actions">
                {(isTeacher || isAdmin) && (
                <Link className="quick-action" to="/students">
                  <span className="quick-icon"><Plus size={18} /></span>
                  <span><strong>{isAdmin ? "Manage Students" : "Add Student"}</strong><small>Open the student directory</small></span>
                </Link>
                )}
                {(isTeacher || isAdmin) && (
                <Link className="quick-action" to="/teachers">
                  <span className="quick-icon"><GraduationCap size={18} /></span>
                  <span><strong>{isAdmin ? "Manage Teachers" : "View Teachers"}</strong><small>{isAdmin ? "Maintain faculty accounts" : "Browse your department"}</small></span>
                </Link>
                )}
                {!isTeacher && !isAdmin && (
                  <Link className="quick-action" to="/teachers">
                    <span className="quick-icon"><GraduationCap size={18} /></span>
                    <span><strong>Browse Teachers</strong><small>View faculty and teacher profiles</small></span>
                  </Link>
                )}
                {isAdmin && (
                  <Link className="quick-action" to="/admin">
                    <span className="quick-icon"><Plus size={18} /></span>
                    <span><strong>Administration</strong><small>Manage departments and audit history</small></span>
                  </Link>
                )}
                <Link className="quick-action" to="/announcements">
                  <span className="quick-icon"><Megaphone size={18} /></span>
                  <span><strong>{isTeacher || isAdmin ? "Manage Announcements" : "View Announcements"}</strong><small>{isTeacher || isAdmin ? "Create, edit, or delete notices" : "Read university notices"}</small></span>
                </Link>
              </div>
            </section>
            <section className="card board system-panel">
              <div className="section-title-row">
                <h2>Latest Announcement</h2>
                <Link className="text-button" to="/announcements">View all</Link>
              </div>
              {data.featuredAnnouncement ? (
                <div className="announcement-preview">
                  <span className={`tag${data.featuredAnnouncement.important ? "" : " secondary"}`}>
                    {data.featuredAnnouncement.category}
                  </span>
                  <h3>{data.featuredAnnouncement.title}</h3>
                  <p className="muted">{data.featuredAnnouncement.body}</p>
                  <span className="meta">Posted by {data.featuredAnnouncement.postedBy}</span>
                </div>
              ) : (
                <p className="muted">No announcements have been posted.</p>
              )}
            </section>
          </div>
        </>
      )}
    </Layout>
  );
}