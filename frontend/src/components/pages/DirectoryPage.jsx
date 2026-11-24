import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { request } from "../../services/api.js";
import useApi from "../../services/useApi.js";
import Layout from "../navbar/Layout.jsx";
import LoadState from "../modalDirectory/LoadState.jsx";
import PageHeader from "../navbar/PageHeader.jsx";
import "../styles/DirectoryPage.css";

export default function DirectoryPage({ config }) {
  const { data, error, loading, reload } = useApi(config.endpoint);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  function openCreateForm() {
    setEditingId(null);
    setFormOpen(true);
    setFormError("");
    setSuccessMessage("");
  }

  function openEditForm(record) {
    setEditingId(record._id);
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

  return (
    <Layout>
      <PageHeader title={config.title}>{config.description}</PageHeader>
      <LoadState loading={loading} error={error} onRetry={reload} />
      {data && (
        <section className="card table-wrap">
          <div className="table-header">
            <h2>{config.heading}</h2>
            <button
              className="btn-small"
              type="button"
              onClick={() => { formOpen ? closeForm() : openCreateForm(); }}
            >
              {formOpen ? "Cancel" : config.button}
            </button>
          </div>
          {successMessage && <p className="success-message" role="status">{successMessage}</p>}
          {formOpen && (
            <form className="record-form" onSubmit={submit}>
              {config.fields.map(([name, label, inputType]) => (
                <label className="field" key={name}>
                  <span>{label}</span>
                  <input
                    name={name}
                    type={inputType}
                    min={inputType === "number" ? "1" : undefined}
                    defaultValue={editingId ? data.find((record) => record._id === editingId)?.[name] ?? "" : ""}
                    required
                  />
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
                  <th aria-label="Record actions"></th>
                </tr>
              </thead>
              <tbody>
                {data.map((record) => (
                  <tr key={record._id}>
                    {config.fields.map(([name]) => <td key={name}>{record[name]}</td>)}
                    <td className="action-cell">
                      <button
                        className="action-button edit"
                        type="button"
                        title="Edit record"
                        aria-label={`Edit ${record.name}`}
                        onClick={() => openEditForm(record)}
                      >
                        <Pencil size={16} strokeWidth={2} aria-hidden="true" />
                      </button>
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
                    </td>
                  </tr>
                ))}
                {data.length === 0 && <tr><td colSpan={config.fields.length + 1}>No records found.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </Layout>
  );
}