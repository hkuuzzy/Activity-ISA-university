import { useState } from "react";
import Layout from "../navbar/Layout.jsx";
import LoadState from "../modalDirectory/LoadState.jsx";
import PageHeader from "../navbar/PageHeader.jsx";
import useApi from "../../services/useApi.js";
import { request } from "../../services/api.js";
import "../styles/ConcernsPage.css";

const categories = ["Academic", "Faculty", "Facilities", "Account", "Safety", "Other"];
const statuses = [
  ["pending", "Pending"],
  ["in_review", "In review"],
  ["resolved", "Resolved"],
];

function getStoredUser() {
  try {
    return JSON.parse(sessionStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

export default function ConcernsPage() {
  const user = getStoredUser();
  const isStudent = user?.role === "student";
  const canRespond = ["teacher", "admin"].includes(user?.role);
  const { data, error, loading, reload } = useApi("/api/concerns");
  const { data: teacherData } = useApi("/api/teachers?pageSize=100");
  const [formOpen, setFormOpen] = useState(false);
  const [savingId, setSavingId] = useState("");
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [responses, setResponses] = useState({});

  async function submit(event) {
    event.preventDefault();
    setSavingId("new");
    setFormError("");
    setSuccessMessage("");
    const formData = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await request("/api/concerns", {
        method: "POST",
        body: JSON.stringify(formData),
      });
      setSuccessMessage("Your concern was submitted successfully.");
      setFormOpen(false);
      event.target.reset();
      await reload();
    } catch (submitError) {
      setFormError(submitError.message);
    } finally {
      setSavingId("");
    }
  }

  async function respond(concern) {
    const form = responses[concern._id];
    if (!form) return;
    setSavingId(concern._id);
    setFormError("");
    setSuccessMessage("");
    try {
      await request(`/api/concerns/${concern._id}/respond`, {
        method: "PATCH",
        body: JSON.stringify(form),
      });
      setSuccessMessage("The concern was updated.");
      await reload();
    } catch (responseError) {
      setFormError(responseError.message);
    } finally {
      setSavingId("");
    }
  }

  return (
    <Layout>
      <PageHeader title="Concerns">Submit school concerns and contact faculty through a private request.</PageHeader>
      <LoadState loading={loading} error={error} onRetry={reload} />
      {successMessage && <p className="success-message" role="status">{successMessage}</p>}
      {data && (
        <section className="concerns-page">
          {isStudent && (
            <div className="card concern-submit">
              <div className="concern-submit-heading">
                <div>
                  <h2>Submit a concern</h2>
                  <p className="muted">Choose a faculty member only if you need to contact someone specifically.</p>
                </div>
                <button
                  className="btn-small"
                  type="button"
                  onClick={() => {
                    setFormOpen((current) => !current);
                    setFormError("");
                  }}
                >
                  {formOpen ? "Cancel" : "+ New concern"}
                </button>
              </div>
              {formOpen && (
                <form className="concern-form" onSubmit={submit}>
                  <label className="field">
                    <span>Category</span>
                    <select name="category" required defaultValue="">
                      <option value="" disabled>Select a category</option>
                      {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                    </select>
                  </label>
                  <label className="field">
                    <span>Faculty member (optional)</span>
                    <select name="recipientId" defaultValue="">
                      <option value="">Department or general concern</option>
                      {(teacherData?.items || []).map((teacher) => (
                        <option key={teacher._id} value={teacher._id}>{teacher.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field concern-subject">
                    <span>Subject</span>
                    <input name="subject" maxLength={120} required placeholder="Brief summary" />
                  </label>
                  <label className="field concern-message">
                    <span>Details</span>
                    <textarea name="message" maxLength={2000} required placeholder="Describe the concern clearly..." />
                  </label>
                  {formError && <p className="form-error concern-form-error" role="alert">{formError}</p>}
                  <button className="btn-small concern-submit-button" type="submit" disabled={savingId === "new"}>
                    {savingId === "new" ? "Submitting..." : "Submit concern"}
                  </button>
                </form>
              )}
            </div>
          )}

          <div className="concern-list">
            {data.map((concern) => {
              const response = responses[concern._id] || {
                status: concern.status,
                response: concern.response || "",
              };
              return (
                <article className="card concern-item" key={concern._id}>
                  <div className="concern-heading">
                    <div>
                      <h2>{concern.subject}</h2>
                      <p className="muted">
                        {concern.category}
                        {concern.studentId ? ` · ${concern.studentId.name}` : ""}
                        {" · "}Submitted {new Date(concern.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span className={`concern-status ${concern.status}`}>
                      {statuses.find(([value]) => value === concern.status)?.[1] || concern.status}
                    </span>
                  </div>
                  <p className="concern-message">{concern.message}</p>
                  <p className="concern-recipient">
                    <strong>Contact:</strong> {concern.recipientName || concern.recipientId?.name || "Department"}
                  </p>
                  {concern.response && (
                    <div className="concern-response">
                      <strong>Response</strong>
                      <p>{concern.response}</p>
                    </div>
                  )}
                  {canRespond && (
                    <div className="concern-response-form">
                      <label className="field">
                        <span>Status</span>
                        <select
                          value={response.status}
                          onChange={(event) => setResponses((current) => ({
                            ...current,
                            [concern._id]: { ...response, status: event.target.value },
                          }))}
                        >
                          {statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </select>
                      </label>
                      <label className="field">
                        <span>Response</span>
                        <textarea
                          maxLength={2000}
                          value={response.response}
                          onChange={(event) => setResponses((current) => ({
                            ...current,
                            [concern._id]: { ...response, response: event.target.value },
                          }))}
                          placeholder="Add a reply or update..."
                        />
                      </label>
                      {formError && savingId === concern._id && <p className="form-error" role="alert">{formError}</p>}
                      <button
                        className="btn-small"
                        type="button"
                        disabled={savingId === concern._id}
                        onClick={() => respond(concern)}
                      >
                        {savingId === concern._id ? "Saving..." : "Save response"}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
            {data.length === 0 && <p className="card muted">No concerns have been submitted.</p>}
          </div>
        </section>
      )}
    </Layout>
  );
}
