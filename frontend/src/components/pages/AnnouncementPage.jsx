import { useState } from "react";
import { Megaphone, Pencil, Trash2 } from "lucide-react";
import Layout from "../navbar/Layout.jsx";
import LoadState from "../modalDirectory/LoadState.jsx";
import PageHeader from "../navbar/PageHeader.jsx";
import useApi from "../../services/useApi.js";
import { request } from "../../services/api.js";
import "../styles/AnnouncementPage.css";

export default function AnnouncementPage() {
  const { data, error, loading, reload } = useApi("/api/announcements");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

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
            <button
              className="btn-small"
              type="button"
              onClick={() => formOpen ? closeForm() : openCreateForm()}
            >
              {formOpen ? "Cancel" : "+ Add Announcement"}
            </button>
          </div>
          {successMessage && <p className="success-message" role="status">{successMessage}</p>}
          {formOpen && (
            <form className="announcement-form" onSubmit={submit}>
              <label className="field">
                <span>Category</span>
                <input name="category" defaultValue={editingAnnouncement?.category ?? ""} required />
              </label>
              <label className="field">
                <span>Title</span>
                <input name="title" defaultValue={editingAnnouncement?.title ?? ""} required />
              </label>
              <label className="field">
                <span>Posted By</span>
                <input name="postedBy" defaultValue={editingAnnouncement?.postedBy ?? ""} required />
              </label>
              <label className="field">
                <span>Posted At</span>
                <input name="postedAt" defaultValue={editingAnnouncement?.postedAt ?? ""} required />
              </label>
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
                <div className="announcement-actions">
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
                </div>
              </div>
              <div className="announcement-title-row">
                {announcement.important && <Megaphone size={18} aria-hidden="true" />}
                <h2>{announcement.title}</h2>
              </div>
              <p>{announcement.body}</p>
              <span className="meta">Posted by {announcement.postedBy} - {announcement.postedAt}</span>
            </article>
          ))}
          {data.length === 0 && <p>No announcements have been posted.</p>}
        </section>
      )}
    </Layout>
  );
}