import Layout from "../navbar/Layout.jsx";
import PageHeader from "../navbar/PageHeader.jsx";
import { BadgeCheck, Building2, Clock3, Mail, ShieldCheck } from "lucide-react";
import "../styles/ProfilePage.css";

const accountInfo = [
  ["Full Name", "Alexandra Morgan"],
  ["Email", "alex.morgan@isa.edu"],
  ["Employee ID", "ADM-2026-001"],
  ["Department", "Administration"],
  ["Role", "System Administrator"],
  ["Status", "Active"],
];

const adminActivity = [
  ["Today, 8:42 AM", "Updated student records"],
  ["Yesterday, 4:18 PM", "Added a faculty account"],
  ["November 19, 2:05 PM", "Published an announcement"],
];

export default function ProfilePage() {
  return (
    <Layout>
      <PageHeader title="Administrator Profile">Account information and system access.</PageHeader>
      <div className="profile-layout">
        <section className="card profile-card">
          <div className="profile-top">
            <div className="avatar-wrap"><div className="avatar">AM</div></div>
            <div>
              <div className="profile-name-row">
                <h2>Alexandra Morgan</h2>
                <span className="role-badge"><ShieldCheck size={15} /> Administrator</span>
              </div>
              <p className="muted">ADM-2026-001</p>
            </div>
          </div>
          <h3 className="section-heading">Account Details</h3>
          <div className="profile-grid">
            {accountInfo.map(([label, value]) => (
              <div className="info-block" key={label}>
                <span className="label">{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
        </section>
        <aside className="profile-side">
          <section className="card access-panel">
            <h3>Access Summary</h3>
            <div className="access-item">
              <div className="access-icon"><Mail size={18} /></div>
              <div><span>Email</span><strong>Verified</strong></div>
            </div>
            <div className="access-item">
              <div className="access-icon"><Building2 size={18} /></div>
              <div><span>Organization</span><strong>ISA University</strong></div>
            </div>
            <div className="access-item">
              <div className="access-icon"><BadgeCheck size={18} /></div>
              <div><span>Permissions</span><strong>Full access</strong></div>
            </div>
          </section>
          <section className="card activity-panel">
            <h3>Recent Activity</h3>
            {adminActivity.map(([time, description]) => (
              <div className="activity-item" key={`${time}-${description}`}>
                <Clock3 size={16} />
                <div><strong>{description}</strong><span>{time}</span></div>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </Layout>
  );
}