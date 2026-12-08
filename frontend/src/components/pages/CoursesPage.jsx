import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import Layout from "../navbar/Layout.jsx";
import LoadState from "../modalDirectory/LoadState.jsx";
import PageHeader from "../navbar/PageHeader.jsx";
import { request } from "../../services/api.js";
import useApi from "../../services/useApi.js";
import "../styles/CoursesPage.css";

function getStoredUser() {
  try {
    return JSON.parse(sessionStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

export default function CoursesPage() {
  const user = getStoredUser();
  const isAdmin = user?.role === "admin";
  const [departmentFilter, setDepartmentFilter] = useState(user?.department || "");
  const [formDepartment, setFormDepartment] = useState(user?.department || "");
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const { data: departmentData } = useApi("/api/departments");
  const departments = departmentData ?? [];
  const coursesPath = `/api/courses${departmentFilter ? `?department=${encodeURIComponent(departmentFilter)}` : ""}`;
  const { data: courses, error, loading, reload } = useApi(coursesPath);
  const visibleCourses = courses ?? [];

  function startEditing(course) {
    setDepartmentFilter(course.department);
    setFormDepartment(course.department);
    setName(course.name);
    setEditingId(course._id);
    setFormError("");
    setSuccessMessage("");
  }

  function cancelEditing() {
    setEditingId("");
    setName("");
    setFormDepartment(user?.department || departmentFilter);
    setFormError("");
  }

  async function saveCourse(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    setSuccessMessage("");
    try {
      await request(editingId ? `/api/courses/${editingId}` : "/api/courses", {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify({ name, department: formDepartment }),
      });
      setName("");
      setEditingId("");
      await reload();
      setSuccessMessage(editingId ? "Course renamed." : "Course added.");
    } catch (saveError) {
      setFormError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteCourse(course) {
    if (!window.confirm(`Delete ${course.name} from ${course.department}?`)) return;
    setFormError("");
    setSuccessMessage("");
    try {
      await request(`/api/courses/${course._id}`, { method: "DELETE" });
      if (editingId === course._id) cancelEditing();
      await reload();
      setSuccessMessage("Course deleted.");
    } catch (deleteError) {
      setFormError(deleteError.message);
    }
  }

  return (
    <Layout>
      <PageHeader title="Course Catalog">
        Manage the approved courses students can select in your department.
      </PageHeader>
      <section className="card course-catalog-panel">
        <div className="course-catalog-heading">
          <div>
            <h2>{isAdmin ? "Department courses" : `${user?.department || "Department"} courses`}</h2>
            <p className="muted">Courses in use by students cannot be deleted; rename to update their records.</p>
          </div>
          {isAdmin && (
            <label className="field course-department-filter">
              <span>Department</span>
              <select
                value={departmentFilter}
                onChange={(event) => {
                  const value = event.target.value;
                  setDepartmentFilter(value);
                  if (!editingId) setFormDepartment(value);
                }}
              >
                <option value="">All departments</option>
                {departments.map((item) => (
                  <option key={item._id} value={item.name}>{item.name}</option>
                ))}
              </select>
            </label>
          )}
        </div>
        <form className="course-catalog-form" onSubmit={saveCourse}>
          {isAdmin && (
            <label className="field">
              <span>Department</span>
              <select
                value={formDepartment}
                onChange={(event) => setFormDepartment(event.target.value)}
                required
              >
                <option value="" disabled>Select a department</option>
                {departments.map((item) => (
                  <option key={item._id} value={item.name}>{item.name}</option>
                ))}
              </select>
            </label>
          )}
          <label className="field">
            <span>{editingId ? "Course name" : "New course name"}</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              maxLength={60}
              required
            />
          </label>
          <button className="btn-small" type="submit" disabled={saving || !formDepartment}>
            {saving ? "Saving..." : editingId ? "Save name" : "Add course"}
          </button>
          {editingId && (
            <button className="profile-cancel" type="button" onClick={cancelEditing} disabled={saving}>
              Cancel
            </button>
          )}
        </form>
        {formError && <p className="form-error" role="alert">{formError}</p>}
        {successMessage && <p className="success-message" role="status">{successMessage}</p>}
        <LoadState loading={loading} error={error} onRetry={reload} />
        {courses && (
          <div className="course-catalog-list">
            {visibleCourses.map((course) => (
              <article className="course-catalog-row" key={course._id}>
                <div>
                  <strong>{course.name}</strong>
                  <span>{course.department}</span>
                </div>
                <div className="course-catalog-actions">
                  <button
                    className="action-button edit"
                    type="button"
                    aria-label={`Rename ${course.name}`}
                    onClick={() => startEditing(course)}
                  >
                    <Pencil size={16} aria-hidden="true" />
                  </button>
                  <button
                    className="action-button delete"
                    type="button"
                    aria-label={`Delete ${course.name}`}
                    onClick={() => deleteCourse(course)}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
            {visibleCourses.length === 0 && (
              <p className="muted">No courses are registered for this department yet.</p>
            )}
          </div>
        )}
      </section>
    </Layout>
  );
}
