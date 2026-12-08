import { useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../navbar/Layout.jsx";
import LoadState from "../modalDirectory/LoadState.jsx";
import PageHeader from "../navbar/PageHeader.jsx";
import { request } from "../../services/api.js";
import useApi from "../../services/useApi.js";
import "../styles/AdminPage.css";

function formatAuditDetails(details) {
  return Object.entries(details || {})
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : value}`)
    .join(" · ");
}

export default function AdminPage() {
  const yearLevels = ["1st", "2nd", "3rd", "4th"];
  const { data: departmentData, error, loading, reload } = useApi("/api/departments");
  const departments = departmentData ?? [];
  const { data: sectionData, reload: reloadSections } = useApi("/api/sections");
  const sections = sectionData ?? [];
  const [sectionDepartment, setSectionDepartment] = useState("");
  const [sectionYear, setSectionYear] = useState("");
  const [sectionName, setSectionName] = useState("");
  const [auditPage, setAuditPage] = useState(1);
  const auditPath = `/api/audit?page=${auditPage}&pageSize=10`;
  const { data: auditData, error: auditError, loading: auditLoading, reload: reloadAudit } = useApi(auditPath);
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const sectionsByDepartment = departments.map((department) => ({
    ...department,
    sections: sections
      .filter((section) => section.department === department.name)
      .sort((first, second) =>
        yearLevels.indexOf(first.year) - yearLevels.indexOf(second.year)
        || first.name.localeCompare(second.name),
      ),
  }));

  async function saveDepartment(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      await request(editingId ? `/api/departments/${editingId}` : "/api/departments", {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify({ name }),
      });
      setName("");
      setEditingId("");
      await Promise.all([reload(), reloadAudit()]);
    } catch (saveError) {
      setFormError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteDepartment(department) {
    if (!window.confirm(`Delete the ${department.name} department?`)) return;
    setFormError("");
    try {
      await request(`/api/departments/${department._id}`, { method: "DELETE" });
      await Promise.all([reload(), reloadAudit()]);
    } catch (deleteError) {
      setFormError(deleteError.message);
    }
  }

  async function saveSection(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      await request("/api/sections", {
        method: "POST",
        body: JSON.stringify({
          department: sectionDepartment,
          year: sectionYear,
          name: sectionName,
        }),
      });
      setSectionDepartment("");
      setSectionYear("");
      setSectionName("");
      await Promise.all([reloadSections(), reloadAudit()]);
    } catch (saveError) {
      setFormError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteSection(section) {
    if (!window.confirm(`Delete section ${section.name}?`)) return;
    setFormError("");
    try {
      await request(`/api/sections/${section._id}`, { method: "DELETE" });
      await Promise.all([reloadSections(), reloadAudit()]);
    } catch (deleteError) {
      setFormError(deleteError.message);
    }
  }

  return (
    <Layout>
      <PageHeader title="Administration">Manage university departments, accounts, and system history.</PageHeader>
      <div className="admin-shortcuts">
        <Link className="card admin-shortcut" to="/students"><strong>Manage students</strong><span>Search, filter, export, and maintain student records.</span></Link>
        <Link className="card admin-shortcut" to="/teachers"><strong>Manage teachers</strong><span>Maintain teacher accounts across departments.</span></Link>
        <Link className="card admin-shortcut" to="/courses"><strong>Manage courses</strong><span>Maintain approved courses for each department.</span></Link>
        <Link className="card admin-shortcut" to="/profile-requests"><strong>Profile requests</strong><span>Review requested student profile changes.</span></Link>
      </div>
      <LoadState loading={loading} error={error} onRetry={reload} />
      {departmentData && (
        <section className="card admin-panel">
          <div className="admin-panel-heading">
            <div><h2>Departments</h2><p className="muted">Renaming updates linked student, teacher, announcement, and request records.</p></div>
          </div>
          <form className="department-form" onSubmit={saveDepartment}>
            <label className="field">
              <span>{editingId ? "Rename department" : "New department name"}</span>
              <input value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={60} required />
            </label>
            <button className="btn-small" type="submit" disabled={saving}>{saving ? "Saving..." : editingId ? "Save name" : "Add department"}</button>
            {editingId && <button className="profile-cancel" type="button" onClick={() => { setEditingId(""); setName(""); }}>Cancel</button>}
            {formError && <p className="form-error" role="alert">{formError}</p>}
          </form>
          <div className="department-list">
            {departments.map((department) => (
              <div className="department-row" key={department._id}>
                <strong>{department.name}</strong>
                <div>
                  <button className="action-button edit" type="button" onClick={() => { setEditingId(department._id); setName(department.name); }}>Rename</button>
                  <button className="action-button delete" type="button" onClick={() => deleteDepartment(department)}>Delete</button>
                </div>
              </div>
            ))}
            {departments.length === 0 && <p className="muted">No departments yet. Add one to enable registration.</p>}
          </div>
        </section>
      )}
      <section className="card admin-panel">
        <div className="admin-panel-heading">
          <div><h2>Sections</h2><p className="muted">Create sections for a department and year level.</p></div>
        </div>
        <form className="department-form" onSubmit={saveSection}>
          <label className="field">
            <span>Department</span>
            <select value={sectionDepartment} onChange={(event) => setSectionDepartment(event.target.value)} required>
              <option value="" disabled>Select a department</option>
              {departments.map((department) => <option key={department._id} value={department.name}>{department.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Year level</span>
            <select value={sectionYear} onChange={(event) => setSectionYear(event.target.value)} required>
              <option value="" disabled>Select a year level</option>
              {yearLevels.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Section name</span>
            <input value={sectionName} onChange={(event) => setSectionName(event.target.value)} maxLength={60} placeholder="Example: PS420" required />
          </label>
          <button className="btn-small" type="submit" disabled={saving}>Add section</button>
        </form>
        {sectionsByDepartment.length > 0 ? (
          <div className="section-department-grid">
            {sectionsByDepartment.map((department) => (
              <article className="section-department-table" key={department._id}>
                <div className="section-department-label">
                  <h3>{department.name}</h3>
                  <span>{department.sections.length} section{department.sections.length === 1 ? "" : "s"}</span>
                </div>
                {department.sections.length > 0 ? (
                  <div className="section-table-scroll">
                    <table className="section-table">
                      <thead>
                        <tr>
                          <th>Year level</th>
                          <th>Section</th>
                          <th aria-label="Section actions"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {department.sections.map((section) => (
                          <tr key={section._id}>
                            <td>{section.year}</td>
                            <td><strong>{section.name}</strong></td>
                            <td className="section-action-cell">
                              <button
                                className="action-button delete"
                                type="button"
                                onClick={() => deleteSection(section)}
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="muted section-empty">No sections for this department.</p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <p className="muted">Create a department first to manage its sections.</p>
        )}
      </section>
      <section className="card admin-panel">
        <div className="admin-panel-heading"><h2>Recent audit history</h2></div>
        {auditLoading && <p className="muted">Loading audit history...</p>}
        {auditError && <p className="form-error" role="alert">{auditError}</p>}
        {auditData?.items.map((entry) => (
          <article className="audit-row" key={entry._id}>
            <div>
              <strong>{entry.action} {entry.entityType.replaceAll("-", " ")}</strong>
              <span>By {entry.actorName} ({entry.actorRole}, {entry.actorId}) · {formatAuditDetails(entry.details)}</span>
            </div>
            <time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString()}</time>
          </article>
        ))}
        {auditData?.items.length === 0 && <p className="muted">No administrative changes have been recorded.</p>}
        {auditData?.pageCount > 1 && (
          <div className="pagination">
            <button className="action-button" type="button" disabled={auditPage <= 1} onClick={() => setAuditPage((page) => page - 1)}>Previous</button>
            <span>Page {auditData.page} of {auditData.pageCount}</span>
            <button className="action-button" type="button" disabled={auditPage >= auditData.pageCount} onClick={() => setAuditPage((page) => page + 1)}>Next</button>
          </div>
        )}
      </section>
    </Layout>
  );
}
