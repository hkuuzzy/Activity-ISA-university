import { useEffect, useState } from "react";
import Layout from "../navbar/Layout.jsx";
import PageHeader from "../navbar/PageHeader.jsx";
import { BadgeCheck, Building2, Mail, ShieldCheck } from "lucide-react";
import { request } from "../../services/api.js";
import useApi from "../../services/useApi.js";
import "../styles/ProfilePage.css";

function getUser() {
  try {
    return JSON.parse(sessionStorage.getItem("user") || "null");
  } catch {
    sessionStorage.removeItem("user");
    return null;
  }
}

export default function ProfilePage() {
  const [user, setUser] = useState(() => getUser() || {});
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [changeRequests, setChangeRequests] = useState([]);
  const { data: departments = [] } = useApi("/api/departments");
  const { data: sections = [] } = useApi("/api/sections");
  const { data: courses = [] } = useApi("/api/courses");
  const [studentDepartment, setStudentDepartment] = useState("");
  const [studentYear, setStudentYear] = useState("");
  const [studentSection, setStudentSection] = useState("");
  const [studentCourse, setStudentCourse] = useState("");
  const isTeacher = user.role === "teacher";
  const isStudent = user.role === "student";
  const roleLabel = isTeacher ? "Teacher" : isStudent ? "Student" : "Administrator";
  const accountInfo = [
    ["Full Name", user.name],
    ["Email", user.email],
    ...(isTeacher ? [["Teacher Number", user.teacherNo]] : isStudent ? [["Student Number", user.studentNo]] : []),
    ["Department / Faculty", user.department || (user.role === "admin" ? "All departments" : "")],
    ...(isStudent ? [["Course", user.course]] : []),
    ...(isStudent ? [["Address", user.address], ["Birthdate", user.birthdate]] : []),
    ...(isStudent ? [["Year", user.year], ["Section", user.section]] : []),
    ["Age", user.age],
    ["Role", roleLabel],
  ];
  const initials = (user.name || roleLabel)
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    if (!isStudent) return undefined;
    let active = true;
    Promise.all([request("/api/auth/me"), request("/api/profile-requests")])
      .then(([{ user: currentUser }, requests]) => {
        if (!active) return;
        sessionStorage.setItem("user", JSON.stringify(currentUser));
        setUser(currentUser);
        setStudentDepartment(currentUser.department || "");
        setStudentYear(currentUser.year || "");
        setStudentSection(currentUser.section || "");
        setStudentCourse(currentUser.course || "");
        setChangeRequests(requests);
      })
      .catch((error) => {
        if (active) setFormError(error.message);
      });
    return () => { active = false; };
  }, [isStudent]);

  async function saveProfile(event) {
    event.preventDefault();
    const formData = Object.fromEntries(new FormData(event.currentTarget));
    formData.age = Number(formData.age);
    setSaving(true);
    setFormError("");
    setSuccessMessage("");
    try {
      if (isStudent) {
        const requestedChanges = Object.fromEntries(
          Object.entries(formData)
            .filter(([field]) => ["name", "age", "department", "course", "address", "birthdate", "year", "section"].includes(field))
            .filter(([field]) => {
              if (field === "year" || field === "section") {
                if (!studentYear || !studentSection) return false;
              }
              return true;
            })
            .filter(([field, value]) => String(value) !== String(user[field] ?? "")),
        );
        if (Object.keys(requestedChanges).length === 0) {
          setFormError("Make at least one change before submitting.");
          return;
        }
        const changeRequest = await request("/api/profile-requests", {
          method: "POST",
          body: JSON.stringify(requestedChanges),
        });
        setChangeRequests((current) => [changeRequest, ...current]);
        setSuccessMessage("Your change request was sent for staff review.");
      } else {
        const updatedProfile = await request(`/api/teachers/${user._id}`, {
          method: "PUT",
          body: JSON.stringify(formData),
        });
        const updatedUser = { ...user, ...updatedProfile, role: user.role };
        sessionStorage.setItem("user", JSON.stringify(updatedUser));
        setUser(updatedUser);
        setSuccessMessage("Your profile was updated.");
      }
      setEditing(false);
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Layout>
      <PageHeader title={`${roleLabel} Profile`}>Your account and university information.</PageHeader>
      <div className="profile-layout">
        <section className="card profile-card">
          <div className="profile-top">
            <div className="avatar-wrap"><div className="avatar">{initials}</div></div>
            <div>
              <div className="profile-name-row">
                <h2>{user.name || "Account"}</h2>
                <span className="role-badge"><ShieldCheck size={15} /> {roleLabel}</span>
              </div>
              <p className="muted">{isTeacher ? user.teacherNo : isStudent ? user.studentNo : "Administrative account"}</p>
            </div>
          </div>
          <div className="profile-section-title">
            <h3 className="section-heading">Account Details</h3>
            {!editing && user.role !== "admin" && !(isStudent && changeRequests.some((item) => item.status === "pending")) && (
              <button
                className="btn-small"
                type="button"
                onClick={() => {
                  setStudentDepartment(user.department || "");
                  setStudentYear(user.year || "");
                  setStudentSection(user.section || "");
                  setStudentCourse(user.course || "");
                  setEditing(true);
                  setFormError("");
                  setSuccessMessage("");
                }}
              >
                Edit Profile
              </button>
            )}
            {!editing && isStudent && changeRequests.some((item) => item.status === "pending") && (
              <span className="muted">A profile change request is awaiting review.</span>
            )}
          </div>
          {successMessage && <p className="profile-success" role="status">{successMessage}</p>}
          {formError && !editing && <p className="profile-error" role="alert">{formError}</p>}
          {editing ? (
            <form className="profile-edit-form" onSubmit={saveProfile}>
              <label className="field">
                <span>Full name</span>
                <input name="name" defaultValue={user.name ?? ""} required />
              </label>
              <label className="field">
                <span>Age</span>
                <input name="age" type="number" min="1" defaultValue={user.age ?? ""} required />
              </label>
              {isTeacher ? (
                <>
                  <label className="field">
                    <span>Department / Faculty</span>
                    <input value={user.department ?? ""} readOnly />
                  </label>
                  <label className="field">
                    <span>Teacher number</span>
                    <input value={user.teacherNo ?? ""} readOnly />
                  </label>
                </>
              ) : (
                <>
                  <label className="field">
                    <span>Department / Faculty</span>
                    <select
                      name="department"
                      value={studentDepartment}
                      onChange={(event) => {
                        setStudentDepartment(event.target.value);
                        setStudentYear("");
                        setStudentSection("");
                        setStudentCourse("");
                      }}
                      required
                    >
                      {departments.map(({ name }) => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Year</span>
                    <select
                      name="year"
                      value={studentYear}
                      onChange={(event) => {
                        setStudentYear(event.target.value);
                        setStudentSection("");
                      }}
                      required
                    >
                      <option value="" disabled>Select a year</option>
                      {["1st", "2nd", "3rd", "4th"].map((year) => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Section</span>
                    <select
                      name="section"
                      value={studentSection}
                      onChange={(event) => setStudentSection(event.target.value)}
                      required
                    >
                      <option value="" disabled>Select a section</option>
                      {sections
                        .filter((section) => section.department === studentDepartment && section.year === studentYear)
                        .map((section) => (
                          <option key={section._id} value={section.name}>{section.name}</option>
                        ))}
                    </select>
                    {studentDepartment && studentYear && !sections.some(
                      (section) => section.department === studentDepartment && section.year === studentYear,
                    ) && (
                      <p className="profile-error" role="alert">
                        No sections are currently assigned for {studentDepartment} - {studentYear}.
                        Ask an administrator to create one before changing this assignment.
                      </p>
                    )}
                  </label>
                  <label className="field">
                    <span>Course</span>
                    <select
                      name="course"
                      value={studentCourse}
                      onChange={(event) => setStudentCourse(event.target.value)}
                      required
                    >
                      <option value="" disabled>Select a course</option>
                      {courses
                        .filter((course) => course.department === studentDepartment)
                        .map((course) => (
                          <option key={course._id} value={course.name}>{course.name}</option>
                        ))}
                    </select>
                    {studentDepartment && !courses.some((course) => course.department === studentDepartment) && (
                      <p className="profile-error" role="alert">
                        No courses are registered for {studentDepartment}. Ask department staff to add one.
                      </p>
                    )}
                  </label>
                  <label className="field">
                    <span>Address</span>
                    <input name="address" defaultValue={user.address ?? ""} required />
                  </label>
                  <label className="field">
                    <span>Birthdate</span>
                    <input
                      name="birthdate"
                      type="date"
                      max={new Date().toISOString().split("T")[0]}
                      defaultValue={user.birthdate ?? ""}
                      required
                    />
                  </label>
                  <label className="field">
                    <span>Student number</span>
                    <input value={user.studentNo ?? ""} readOnly />
                  </label>
                </>
              )}
              {formError && <p className="profile-error" role="alert">{formError}</p>}
              <div className="profile-form-actions">
                <button className="btn-small" type="submit" disabled={saving}>
                  {saving ? "Saving..." : isStudent ? "Submit for approval" : "Save changes"}
                </button>
                <button
                  className="profile-cancel"
                  type="button"
                  disabled={saving}
                  onClick={() => { setEditing(false); setFormError(""); }}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="profile-grid">
              {accountInfo.filter(([, value]) => value).map(([label, value]) => (
                <div className="info-block" key={label}>
                  <span className="label">{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          )}
          {isStudent && (
            <section className="change-request-history">
              <h3 className="section-heading">Profile change requests</h3>
              {changeRequests.map((changeRequest) => (
                <article className="change-request-item" key={changeRequest._id}>
                  <div>
                    <strong className={`request-status ${changeRequest.status}`}>{changeRequest.status}</strong>
                    <span>{Object.keys(changeRequest.requestedChanges).join(", ")}</span>
                  </div>
                  <p>{changeRequest.reviewNote || (changeRequest.status === "pending" ? "Waiting for department staff review." : `Reviewed by ${changeRequest.reviewerRole}.`)}</p>
                </article>
              ))}
              {changeRequests.length === 0 && <p className="muted">No profile change requests yet.</p>}
            </section>
          )}
        </section>
        <aside className="profile-side">
          <section className="card access-panel">
            <h3>Access Summary</h3>
            <div className="access-item">
              <div className="access-icon"><Mail size={18} /></div>
              <div><span>Email</span><strong>{user.email || "Not provided"}</strong></div>
            </div>
            <div className="access-item">
              <div className="access-icon"><Building2 size={18} /></div>
              <div><span>Department / Faculty</span><strong>{user.department || "All departments"}</strong></div>
            </div>
            {isStudent && (
              <div className="access-item">
                <div className="access-icon"><Building2 size={18} /></div>
                <div><span>Course</span><strong>{user.course}</strong></div>
              </div>
            )}
            <div className="access-item">
              <div className="access-icon"><BadgeCheck size={18} /></div>
              <div><span>Account type</span><strong>{roleLabel}</strong></div>
            </div>
          </section>
        </aside>
      </div>
    </Layout>
  );
}