import { useState } from "react";
import { Eye, Pencil, Trash2, X } from "lucide-react";
import { request } from "../../services/api.js";
import useApi from "../../services/useApi.js";
import Layout from "../navbar/Layout.jsx";
import LoadState from "../modalDirectory/LoadState.jsx";
import PageHeader from "../navbar/PageHeader.jsx";
import "../styles/DirectoryPage.css";

function storedUser() {
  try {
    return JSON.parse(sessionStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

export default function DirectoryPage({ config }) {
  const [searchText, setSearchText] = useState("");
  const [filters, setFilters] = useState({ q: "", department: "", page: 1 });
  const query = new URLSearchParams();
  if (filters.q) query.set("q", filters.q);
  if (filters.department) query.set("department", filters.department);
  query.set("page", String(filters.page));
  const { data, error, loading, reload } = useApi(`${config.endpoint}?${query}`);
  const { data: departments = [] } = useApi("/api/departments");
  const { data: sections = [] } = useApi("/api/sections");
  const { data: courses = [] } = useApi("/api/courses");
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [exportError, setExportError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [formDepartment, setFormDepartment] = useState("");
  const [formYear, setFormYear] = useState("");
  const [formCourse, setFormCourse] = useState("");
  const user = storedUser();
  const isAdmin = user?.role === "admin";
  const canManage = isAdmin || (user?.role === "teacher" && !config.readOnly);
  const canCreate = isAdmin || (canManage && !config.adminOnlyCreate);
  const canEdit = canManage;
  const canViewProfiles = Boolean(
    config.viewProfile && ["student", "teacher", "admin"].includes(user?.role),
  );
  const hasRecordActions = canEdit || canViewProfiles;
  const records = data?.items ?? [];

  function openCreateForm() {
    setEditingId(null);
    setFormDepartment(user?.department || "");
    setFormYear("");
    setFormCourse("");
    setFormOpen(true);
    setFormError("");
    setSuccessMessage("");
  }

  function openEditForm(record) {
    setSelectedProfile(null);
    setEditingId(record._id);
    setFormDepartment(record.department || "");
    setFormYear(record.year || "");
    setFormCourse(record.course || "");
    setFormOpen(true);
    setFormError("");
    setSuccessMessage("");
  }

  function closeForm() {
    setEditingId(null);
    setFormOpen(false);
    setFormError("");
  }

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setSaving(true);
    setFormError("");
    setSuccessMessage("");
    const formData = Object.fromEntries(new FormData(form));
    if (formData.age) formData.age = Number(formData.age);
    if (config.fields.some(([field, , type]) => field === "sections" && type === "section-multi-select")) {
      formData.sections = new FormData(form).getAll("sections");
    }
    try {
      if (editingId) {
        await request(`${config.endpoint}/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(formData),
        });
        setSuccessMessage("Record updated successfully.");
      } else {
        await request(config.endpoint, { method: "POST", body: JSON.stringify(formData) });
        setSuccessMessage("Record added successfully.");
      }
      form.reset();
      closeForm();
      await reload();
    } catch (saveError) {
      setFormError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteRecord(record) {
    const recordName = record.name || "this record";
    if (!window.confirm(`Delete ${recordName}?`)) return;

    setSaving(true);
    setFormError("");
    setSuccessMessage("");
    try {
      await request(`${config.endpoint}/${record._id}`, { method: "DELETE" });
      if (editingId === record._id) closeForm();
      setSuccessMessage("Record deleted successfully.");
      await reload();
    } catch (deleteError) {
      setFormError(deleteError.message);
    } finally {
      setSaving(false);
    }
  }

  function applySearch(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setFilters({
      q: String(formData.get("q") || "").trim(),
      department: isAdmin ? String(formData.get("department") || "") : "",
      page: 1,
    });
  }

  function exportUrl() {
    const params = new URLSearchParams();
    if (isAdmin && filters.department) params.set("department", filters.department);
    if (filters.q) params.set("q", filters.q);
    const type = config.endpoint.endsWith("/students") ? "students" : "teachers";
    return `/api/reports/${type}.csv${params.toString() ? `?${params}` : ""}`;
  }

  async function exportCsv() {
    setExportError("");
    setExporting(true);
    try {
      const response = await fetch(exportUrl(), { credentials: "same-origin" });
      const content = await response.text();
      if (!response.ok) {
        let errorMessage = `Report export failed with status ${response.status}.`;
        try {
          errorMessage = JSON.parse(content).error || errorMessage;
        } catch {
          throw new Error(errorMessage);
        }
        throw new Error(errorMessage);
      }
      const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = config.endpoint.endsWith("/students") ? "students.csv" : "teachers.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setExportError(error.message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <Layout>
      <PageHeader title={config.title}>{config.description}</PageHeader>
      <LoadState loading={loading} error={error} onRetry={reload} />
      {data && (
        <section className="card table-wrap">
          <div className="table-header">
            <div>
              <h2>{config.heading}</h2>
              <p className="muted">{data.total} record{data.total === 1 ? "" : "s"}</p>
            </div>
            {canCreate && <button
              className="btn-small"
              type="button"
              onClick={() => { formOpen ? closeForm() : openCreateForm(); }}
            >
              {formOpen ? "Cancel" : config.button}
            </button>}
            {user?.role !== "student" && <button className="btn-small" type="button" onClick={exportCsv} disabled={exporting}>{exporting ? "Exporting..." : "Export CSV"}</button>}
          </div>
          {exportError && <p className="form-error" role="alert">{exportError}</p>}
          <form className="directory-filters" onSubmit={applySearch}>
            <label className="field">
              <span>Search directory</span>
              <input
                name="q"
                placeholder="Search by name, ID, course, or department"
                maxLength={100}
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
              />
            </label>
            {isAdmin && (
              <label className="field">
                <span>Department</span>
                <select
                  name="department"
                  value={filters.department}
                  onChange={(event) => setFilters((current) => ({ ...current, department: event.target.value, page: 1 }))}
                >
                  <option value="">All departments</option>
                  {departments.map(({ name }) => <option key={name} value={name}>{name}</option>)}
                </select>
              </label>
            )}
            <button className="btn-small" type="submit">Search</button>
          </form>
          {successMessage && <p className="success-message" role="status">{successMessage}</p>}
          {formOpen && (
            <form className="record-form" onSubmit={submit}>
              {[...config.fields, ...(editingId ? [] : (config.accountFields ?? []))].map(([name, label, inputType]) => (
                <label className="field" key={name}>
                  <span>{label}</span>
                  {name === "department" && isAdmin ? (
                    <select
                      name={name}
                      required
                      onChange={(event) => {
                        setFormDepartment(event.target.value);
                        setFormCourse("");
                        setFormYear("");
                      }}
                      defaultValue={editingId ? records.find((record) => record._id === editingId)?.[name] ?? "" : ""}
                    >
                      <option value="" disabled>Select a department</option>
                      {departments.map(({ name: departmentName }) => (
                        <option key={departmentName} value={departmentName}>{departmentName}</option>
                      ))}
                    </select>
                  ) : inputType === "section-multi-select" ? (
                    <select
                      name={name}
                      multiple
                      size={Math.min(6, Math.max(3, sections.filter((section) => section.department === formDepartment).length))}
                      defaultValue={
                        editingId
                          ? records.find((record) => record._id === editingId)?.sections?.map((section) => section._id) ?? []
                          : []
                      }
                    >
                      {sections
                        .filter((section) => section.department === formDepartment)
                        .map((section) => (
                          <option key={section._id} value={section._id}>{section.year} · {section.name}</option>
                        ))}
                    </select>
                  ) : inputType === "course-select" ? (
                    <select
                        name={name}
                        required
                        value={formCourse}
                        onChange={(event) => setFormCourse(event.target.value)}
                    >
                        <option value="" disabled>Select a course</option>
                        {courses
                          .filter((course) => course.department === formDepartment)
                          .map((course) => (
                            <option key={course._id} value={course.name}>{course.name}</option>
                          ))}
                    </select>
                  ) : name === "year" ? (
                    <select
                      name={name}
                      required
                      onChange={(event) => setFormYear(event.target.value)}
                      defaultValue={editingId ? records.find((record) => record._id === editingId)?.[name] ?? "" : ""}
                    >
                      <option value="" disabled>Select a year level</option>
                      {["1st", "2nd", "3rd", "4th"].map((year) => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  ) : inputType === "section-select" ? (
                    <select
                      name={name}
                      required
                      defaultValue={editingId ? records.find((record) => record._id === editingId)?.[name] ?? "" : ""}
                    >
                      <option value="" disabled>Select a section</option>
                      {sections
                        .filter((section) => section.department === formDepartment && section.year === formYear)
                        .filter((section) => user?.role !== "teacher" || user.sections?.includes(section._id))
                        .map((section) => (
                          <option key={section._id} value={section.name}>{section.name}</option>
                        ))}
                    </select>
                  ) : (
                    <input
                      name={name}
                      type={inputType}
                      min={inputType === "number" ? "1" : undefined}
                      minLength={inputType === "password" ? 8 : undefined}
                      autoComplete={inputType === "password" ? "new-password" : undefined}
                      readOnly={name === "department" || (!canManage && name === "studentNo")}
                      defaultValue={
                        editingId
                          ? records.find((record) => record._id === editingId)?.[name] ?? ""
                          : name === "department"
                            ? user?.department ?? ""
                            : ""
                      }
                      required
                    />
                  )}
                </label>
              ))}
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <button className="btn-small" type="submit" disabled={saving}>
                {saving ? "Saving..." : editingId ? "Update record" : "Save record"}
              </button>
            </form>
          )}
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {config.fields.map(([name, label]) => <th key={name}>{label}</th>)}
                  {hasRecordActions && <th aria-label="Record actions"></th>}
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record._id}>
                    {config.fields.map(([name]) => (
                      <td key={name}>
                        {name === "sections" && Array.isArray(record[name])
                          ? record[name].map((section) => section.name).join(", ")
                          : record[name]}
                      </td>
                    ))}
                    {hasRecordActions && <td className="action-cell">
                      {canEdit && (
                        <button
                          className="action-button edit"
                          type="button"
                          title="Edit record"
                          aria-label={`Edit ${record.name}`}
                          onClick={() => openEditForm(record)}
                        >
                          <Pencil size={16} strokeWidth={2} aria-hidden="true" />
                        </button>
                      )}
                      {canViewProfiles && (
                        <button
                          className="action-button edit"
                          type="button"
                          title="View teacher profile"
                          aria-label={`View ${record.name}'s profile`}
                          onClick={() => setSelectedProfile(record)}
                        >
                          <Eye size={16} strokeWidth={2} aria-hidden="true" />
                        </button>
                      )}
                      {canManage && (
                        <button
                          className="action-button delete"
                          type="button"
                          disabled={saving}
                          title="Delete record"
                          aria-label={`Delete ${record.name}`}
                          onClick={() => deleteRecord(record)}
                        >
                          <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                        </button>
                      )}
                    </td>}
                  </tr>
                ))}
                {records.length === 0 && <tr><td colSpan={config.fields.length + (hasRecordActions ? 1 : 0)}>No records found.</td></tr>}
              </tbody>
            </table>
          </div>
          {data.pageCount > 1 && (
            <div className="pagination">
              <button
                className="action-button"
                type="button"
                disabled={filters.page <= 1}
                onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}
              >
                Previous
              </button>
              <span>Page {data.page} of {data.pageCount}</span>
              <button
                className="action-button"
                type="button"
                disabled={filters.page >= data.pageCount}
                onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}
              >
                Next
              </button>
            </div>
          )}
          {canViewProfiles && selectedProfile && (
            <section className="teacher-profile-card" aria-label="Teacher profile">
              <div className="teacher-profile-header">
                <div>
                  <h3>{selectedProfile.name}</h3>
                  <p className="muted">{selectedProfile.department}</p>
                </div>
                <button
                  className="action-button"
                  type="button"
                  aria-label="Close teacher profile"
                  onClick={() => setSelectedProfile(null)}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
              <div className="teacher-profile-details">
                {config.fields
                  .filter(([name]) => selectedProfile[name] !== undefined)
                  .map(([name, label]) => (
                    <div className="teacher-profile-detail" key={name}>
                      <span className="label">{label}</span>
                      <strong>{selectedProfile[name]}</strong>
                    </div>
                  ))}
              </div>
            </section>
          )}
        </section>
      )}
    </Layout>
  );
}