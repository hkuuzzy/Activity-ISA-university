import DirectoryPage from "./DirectoryPage.jsx";

const config = {
  title: "Students",
  description: "University information system records.",
  heading: "Student Directory",
  button: "+ Add Student",
  adminOnlyCreate: true,
  endpoint: "/api/students",
  fields: [
    ["name", "Name", "text"],
    ["age", "Age", "number"],
    ["department", "Department", "text"],
    ["year", "Year", "year-select"],
    ["section", "Section", "section-select"],
    ["course", "Course", "course-select"],
    ["address", "Address", "text"],
    ["studentNo", "Student No.", "text"],
    ["birthdate", "Birthdate", "date"],
  ],
  accountFields: [
    ["email", "Account email", "email"],
    ["password", "Temporary password", "password"],
  ],
};

function getStudentDepartment() {
  try {
    const user = JSON.parse(sessionStorage.getItem("user") || "null");
    return user?.role === "student" ? user.department : null;
  } catch {
    sessionStorage.removeItem("user");
    return null;
  }
}

export default function StudentPage() {
  const department = getStudentDepartment();
  const studentConfig = department
    ? {
      ...config,
      title: "Students in Your Department",
      description: `Classmates in ${department}.`,
      heading: `${department} Students`,
      fields: [
        ["name", "Name", "text"],
        ["course", "Course", "text"],
      ],
    }
    : config;
  return <DirectoryPage config={studentConfig} />;
}