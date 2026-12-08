import DirectoryPage from "./DirectoryPage.jsx";

const config = {
  title: "Professors",
  description: "Browse teacher profiles in your department.",
  heading: "Faculty Directory",
  endpoint: "/api/teachers",
  readOnly: true,
  viewProfile: true,
  fields: [
    ["name", "Name", "text"],
    ["age", "Age", "number"],
    ["department", "Department", "text"],
    ["teacherNo", "Teacher No.", "text"],
  ],
};

function currentUser() {
  try {
    return JSON.parse(sessionStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

export default function TeacherPage() {
  const isAdmin = currentUser()?.role === "admin";
  const pageConfig = isAdmin
    ? {
      ...config,
      title: "Teachers",
      description: "Manage teacher accounts across university departments.",
      readOnly: false,
      fields: [...config.fields, ["sections", "Assigned Sections (Ctrl/Cmd-click for multiple)", "section-multi-select"]],
      button: "+ Add Teacher",
      accountFields: [
        ["email", "Account email", "email"],
        ["password", "Temporary password", "password"],
      ],
    }
    : config;
  return <DirectoryPage config={pageConfig} />;
}