import { useState } from "react";
import { Check, X } from "lucide-react";
import Layout from "../navbar/Layout.jsx";
import LoadState from "../modalDirectory/LoadState.jsx";
import PageHeader from "../navbar/PageHeader.jsx";
import { request } from "../../services/api.js";
import useApi from "../../services/useApi.js";
import "../styles/ProfileRequestsPage.css";

const fieldLabels = {
  name: "Name",
  age: "Age",
  department: "Department",
  course: "Course",
  address: "Address",
  birthdate: "Birthdate",
  year: "Year",
  section: "Section",
};

export default function ProfileRequestsPage() {
  const { data, error, loading, reload } = useApi("/api/profile-requests");
  const [notes, setNotes] = useState({});
  const [actionError, setActionError] = useState("");
  const [savingId, setSavingId] = useState("");

  async function review(changeRequest, status) {
    setSavingId(changeRequest._id);
    setActionError("");
    try {
      await request(`/api/profile-requests/${changeRequest._id}/review`, {
        method: "PATCH",
        body: JSON.stringify({ status, reviewNote: notes[changeRequest._id] || "" }),
      });
      await reload();
    } catch (reviewError) {
      setActionError(reviewError.message);
    } finally {
      setSavingId("");
    }
  }

  return (
    <Layout>
      <PageHeader title="Profile change requests">Review student profile changes for your department.</PageHeader>
      <LoadState loading={loading} error={error} onRetry={reload} />
      {actionError && <p className="form-error" role="alert">{actionError}</p>}
      {data && (
        <section className="profile-request-list">
          {data.map((changeRequest) => (
            <article className="card profile-request" key={changeRequest._id}>
              <div className="profile-request-heading">
                <div>
                  <h2>{changeRequest.studentId?.name || "Student account"}</h2>
                  <p className="muted">{changeRequest.studentId?.studentNo} · {changeRequest.department}</p>
                </div>
                <span className={`request-status ${changeRequest.status}`}>{changeRequest.status}</span>
              </div>
              <dl className="requested-changes">
                {Object.entries(changeRequest.requestedChanges).map(([field, value]) => (
                  <div key={field}><dt>{fieldLabels[field] || field}</dt><dd>{String(value)}</dd></div>
                ))}
              </dl>
              <p className="muted">Submitted {new Date(changeRequest.createdAt).toLocaleString()}</p>
              {changeRequest.status === "pending" ? (
                <>
                  <label className="field">
                    <span>Review note (optional)</span>
                    <textarea
                      maxLength={500}
                      value={notes[changeRequest._id] || ""}
                      onChange={(event) => setNotes((current) => ({ ...current, [changeRequest._id]: event.target.value }))}
                    />
                  </label>
                  <div className="request-actions">
                    <button className="btn-small" type="button" disabled={savingId === changeRequest._id} onClick={() => review(changeRequest, "approved")}>
                      <Check size={16} aria-hidden="true" /> Approve
                    </button>
                    <button className="profile-cancel" type="button" disabled={savingId === changeRequest._id} onClick={() => review(changeRequest, "rejected")}>
                      <X size={16} aria-hidden="true" /> Reject
                    </button>
                  </div>
                </>
              ) : (
                <p className="review-summary">Reviewed by {changeRequest.reviewerRole}{changeRequest.reviewNote ? `: ${changeRequest.reviewNote}` : ""}</p>
              )}
            </article>
          ))}
          {data.length === 0 && <p className="muted">There are no profile change requests to review.</p>}
        </section>
      )}
    </Layout>
  );
}
