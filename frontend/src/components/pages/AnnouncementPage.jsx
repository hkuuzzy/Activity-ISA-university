import { useState } from "react";
import { Megaphone, Pencil, Trash2 } from "lucide-react";
import Layout from "../navbar/Layout.jsx";
import LoadState from "../modalDirectory/LoadState.jsx";
import PageHeader from "../navbar/PageHeader.jsx";
import useApi from "../../services/useApi.js";
import { request } from "../../services/api.js";
import "../styles/AnnouncementPage.css";

function formatPostedDate(value) {
  const parsedDate = new Date(value);
  return Number.isNaN(parsedDate.getTime()) ? value : parsedDate.toLocaleDateString();
}

export default function AnnouncementPage() {
  const { data, error, loading, reload } = useApi("/api/announcements");
  const { data: departments = [] } = useApi("/api/departments");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  let user = null;
  try {
    user = JSON.parse(sessionStorage.getItem("user") || "null");
  } catch {
    sessionStorage.removeItem("user");
  }
  const canManage = ["teacher", "admin"].includes(user?.role);
  const isAdmin = user?.role === "admin";

  function openCreateForm() {
    setEditingId(null);
    setFormOpen(true);
    setFormError("");
    setSuccessMessage("");
  }

  function openEditForm(announcement) {
    setEditingId(announcement._id);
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
    setSaving(true);
    setFormError("");
    setSuccessMessage("");
    const formData = Object.fromEntries(new FormData(event.currentTarget));
    formData.important = formData.important === "on";
    try {
      await request(
        editingId ? `/api/announcements/${editingId}` : "/api/announcements",
        {
          method: editingId ? "PUT" : "POST",
          body: JSON.stringify(formData),
        },
      );
      setSuccessMessage(editingId ? "Announcement updated successfully." : "Announcement added successfully.");
      closeForm();
      await reload();
    } catch (saveError) {
      setFormError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteAnnouncement(announcement) {
    if (!window.confirm(`Delete "${announcement.title}"?`)) return;
    setSaving(true);
    setFormError("");
    setSuccessMessage("");
    try {
      await request(`/api/announcements/${announcement._id}`, { method: "DELETE" });
      if (editingId === announcement._id) closeForm();
      setSuccessMessage("Announcement deleted successfully.");
      await reload();
    } catch (deleteError) {
      setFormError(deleteError.message);
    } finally {
      setSaving(false);
    }
  }

  async function markAsRead(announcement) {
    try {
      await request(`/api/announcements/${announcement._id}/read`, { method: "POST" });
      await reload();
    } catch (readError) {
      setFormError(readError.message);
    }
  }

  const editingAnnouncement = data?.find((item) => item._id === editingId);

  return (
    <Layout>
      <PageHeader title="Announcements">Create and manage university notices.</PageHeader>
      <LoadState loading={loading} error={error} onRetry={reload} />
      {data && (
        <section className="card announcement-list">
          <div className="announcement-header">
            <div>
              <h2>Published Notices</h2>
              <p className="muted">{data.length} announcement{data.length === 1 ? "" : "s"}</p>
            </div>
            {canManage && <button
              className="btn-small"
              type="button"
              onClick={() => formOpen ? closeForm() : openCreateForm()}
            >
              {formOpen ? "Cancel" : "+ Add Announcement"}
            </button>}
          </div>
          {successMessage && <p className="success-message" role="status">{successMessage}</p>}
          {formError && !formOpen && <p className="form-error" role="alert">{formError}</p>}
          {formOpen && (
            <form className="announcement-form" key={editingId || "new"} onSubmit={submit}>
              <label className="field">
                <span>Category</span>
                <input name="category" defaultValue={editingAnnouncement?.category ?? ""} required />
              </label>
              <label className="field">
                <span>Title</span>
                <input name="title" defaultValue={editingAnnouncement?.title ?? ""} required />
              </label>
              {isAdmin && (
                <label className="field">
                  <span>Audience</span>
                  <select name="department" defaultValue={editingAnnouncement?.department ?? ""}>
                    <option value="">All departments</option>
                    {departments.map(({ name }) => <option key={name} value={name}>{name}</option>)}
                  </select>
                </label>
              )}
              <label className="field body-field">
                <span>Message</span>
                <textarea name="body" defaultValue={editingAnnouncement?.body ?? ""} required />
              </label>
              <label className="important-field">
                <input
                  name="important"
                  type="checkbox"
                  defaultChecked={editingAnnouncement?.important ?? false}
                />
                Mark as important
              </label>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <button className="btn-small" type="submit" disabled={saving}>
                {saving ? "Saving..." : editingId ? "Update announcement" : "Save announcement"}
              </button>
            </form>
          )}
          {data.map((announcement) => (
            <article
              className={`announcement-item${announcement.important ? " important" : ""}`}
              key={announcement._id}
            >
              <div className="announcement-item-top">
                <div className={`tag${announcement.important ? "" : " secondary"}`}>{announcement.category}</div>
                {canManage && <div className="announcement-actions">
                  <button
                    className="action-button edit"
                    type="button"
                    title="Edit announcement"
                    aria-label={`Edit ${announcement.title}`}
                    onClick={() => openEditForm(announcement)}
                  >
                    <Pencil size={16} aria-hidden="true" />
                  </button>
                  <button
                    className="action-button delete"
                    type="button"
                    title="Delete announcement"
                    aria-label={`Delete ${announcement.title}`}
                    disabled={saving}
                    onClick={() => deleteAnnouncement(announcement)}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>}
              </div>
              <div className="announcement-title-row">
                {announcement.important && <Megaphone size={18} aria-hidden="true" />}
                <h2>{announcement.title}</h2>
              </div>
              <p>{announcement.body}</p>
              <span className="meta">
                Posted by {announcement.postedBy} - {formatPostedDate(announcement.postedAt)}
                {" · "}{announcement.department || "All departments"}
                {canManage && ` · ${announcement.readCount ?? 0} read`}
              </span>
              <button
                className={`read-status${announcement.isRead ? " is-read" : ""}`}
                type="button"
                disabled={announcement.isRead}
                onClick={() => markAsRead(announcement)}
              >
                {announcement.isRead ? "Read" : "Mark as read"}
              </button>
            </article>
          ))}
          {data.length === 0 && <p>No announcements have been posted.</p>}
        </section>
      )}
    </Layout>
  );
}