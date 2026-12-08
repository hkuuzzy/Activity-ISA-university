import { useState } from "react";
import { request } from "../../services/api.js";
import useApi from "../../services/useApi.js";
import "../styles/LoginPage.css";

const accountFields = {
  student: [
    ["name", "Full name", "text"],
    ["age", "Age", "number"],
    ["studentNo", "Student number", "text"],
    ["department", "Department", "select"],
    ["year", "Year level", "year-select"],
    ["section", "Section", "section-select"],
    ["course", "Course", "course-select"],
    ["address", "Address", "text"],
    ["birthdate", "Birthdate", "date"],
  ],
  teacher: [
    ["name", "Full name", "text"],
    ["age", "Age", "number"],
    ["teacherNo", "Teacher number", "text"],
    ["department", "Department / faculty", "select"],
  ],
};

export default function LoginPage({ onLogin }) {
  const { data: departments = [], error: departmentError } = useApi("/api/departments");
  const { data: sections = [] } = useApi("/api/sections");
  const { data: courses = [] } = useApi("/api/courses");
  const [isRegistering, setIsRegistering] = useState(false);
  const [role, setRole] = useState("student");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("");

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const account = Object.fromEntries(form);
    account.age = account.age ? Number(account.age) : undefined;
    if (role === "teacher") account.sections = form.getAll("sections");
    setError("");
    setSubmitting(true);
    try {
      const path = isRegistering ? "/api/auth/register" : "/api/auth/login";
      const result = await request(path, {
        method: "POST",
        body: JSON.stringify(isRegistering ? { ...account, role } : account),
      });
      onLogin(result.user);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="center">
      <form className="card login" onSubmit={submit}>
        <h1>{isRegistering ? "Create your account" : "Welcome back"}</h1>
        <p className="muted">
          {isRegistering ? "Register as a student or teacher." : "Log in to your school account."}
        </p>
        {isRegistering && (
          <>
            {departmentError && <p className="err" role="alert">{departmentError}</p>}
            <label className="field">
              <span>Account type</span>
              <select value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
              </select>
            </label>
            {accountFields[role].map(([name, label, type]) => (
              <label className="field" key={name}>
                <span>{label}</span>
                {type === "section-select" ? (
                  <select name={name} defaultValue="" required>
                    <option value="" disabled>Select a section</option>
                    {sections
                      .filter((section) => section.department === selectedDepartment)
                      .filter((section) => section.year === selectedYear)
                      .map((section) => (
                        <option key={section._id} value={section.name}>{section.name}</option>
                      ))}
                  </select>
                ) : type === "course-select" ? (
                  <select
                    name={name}
                    value={selectedCourse}
                    onChange={(event) => setSelectedCourse(event.target.value)}
                    required
                  >
                    <option value="" disabled>Select a course</option>
                    {courses
                      .filter((course) => course.department === selectedDepartment)
                      .map((course) => (
                        <option key={course._id} value={course.name}>{course.name}</option>
                      ))}
                  </select>
                ) : type === "section-multi-select" ? (
                  <select name={name} multiple size={Math.min(5, Math.max(3, sections.filter((section) => section.department === selectedDepartment).length))}>
                    {sections
                      .filter((section) => section.department === selectedDepartment)
                      .map((section) => (
                        <option key={section._id} value={section._id}>{section.year} · {section.name}</option>
                      ))}
                  </select>
                ) : type === "year-select" ? (
                  <select
                    name={name}
                    defaultValue=""
                    required
                    onChange={(event) => setSelectedYear(event.target.value)}
                  >
                    <option value="" disabled>Select a year level</option>
                    {["1st", "2nd", "3rd", "4th"].map((year) => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                ) : type === "select" ? (
                  <select
                    name={name}
                    defaultValue=""
                    required
                    onChange={name === "department" ? (event) => {
                      setSelectedDepartment(event.target.value);
                      setSelectedYear("");
                      setSelectedCourse("");
                    } : undefined}
                  >
                    <option value="" disabled>Select a department</option>
                    {departments.map(({ name }) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    name={name}
                    type={type}
                    min={type === "number" ? "1" : undefined}
                    onChange={name === "year" ? (event) => setSelectedYear(event.target.value) : undefined}
                    required
                  />
                )}
              </label>
            ))}
          </>
        )}
        <div className="field">
          <label htmlFor="identifier">{isRegistering ? "Email" : "Email or ID number"}</label>
          <input
            id="identifier"
            name={isRegistering ? "email" : "identifier"}
            type={isRegistering ? "email" : "text"}
            autoComplete={isRegistering ? "email" : "username"}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={isRegistering ? "new-password" : "current-password"}
            minLength={isRegistering ? 8 : undefined}
            required
          />
        </div>
        <p className="err" role="alert">{error}</p>
        <button className="btn" type="submit" disabled={submitting}>
          {submitting ? "Please wait..." : isRegistering ? "Create account" : "Log in"}
        </button>
        <button
          className="login-toggle"
          type="button"
          onClick={() => { setIsRegistering(!isRegistering); setError(""); }}
        >
          {isRegistering ? "Already have an account? Log in" : "New here? Create an account"}
        </button>
      </form>
    </div>
  );
}