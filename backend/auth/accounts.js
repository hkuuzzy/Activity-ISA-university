const { Admin, Course, Department, Section, Student, Teacher } = require("../models");
const { hashPassword } = require("./password");
const { yearLevels } = require("../constants/yearLevels");
const { validateSectionAssignments } = require("../utils/sectionAssignments");

const profileFields = {
  student: ["name", "age", "department", "course", "address", "studentNo", "birthdate", "year", "section"],
  teacher: ["name", "age", "department", "teacherNo", "sections"],
};

async function createAccount(role, data) {
  if (!["student", "teacher"].includes(role)) {
    throw new Error("Unsupported account type.");
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    const error = new Error("Account details must be provided as an object.");
    error.status = 400;
    throw error;
  }
  if (typeof data.email !== "string" || !data.email.trim()) {
    const error = new Error("Email is required.");
    error.status = 400;
    throw error;
  }
  if (typeof data.password !== "string" || data.password.length < 8) {
    const error = new Error("Password must be at least 8 characters.");
    error.status = 400;
    throw error;
  }

  const email = data.email.trim().toLowerCase();
  if (typeof data.department !== "string" || !await Department.exists({ name: data.department.trim() })) {
    const error = new Error("Choose an existing department.");
    error.status = 400;
    throw error;
  }
  if (role === "student") {
    const year = typeof data.year === "string" ? data.year.trim() : "";
    const section = typeof data.section === "string" ? data.section.trim() : "";
    if (!yearLevels.includes(year)) {
      const error = new Error("Choose a valid year level.");
      error.status = 400;
      throw error;
    }
    if (!year || !section || !await Section.exists({
      department: data.department.trim(),
      year,
      name: section,
    })) {
      const error = new Error("Choose a valid year and section for this department.");
      error.status = 400;
      throw error;
    }
    if (typeof data.course !== "string" || !await Course.exists({
      department: data.department.trim(),
      name: data.course.trim(),
    })) {
      const error = new Error("Choose a registered course for this department.");
      error.status = 400;
      throw error;
    }
  }
  if (role === "teacher") {
    data.sections = await validateSectionAssignments(
      data.department.trim(),
      data.sections,
    );
  }
  const [existingStudent, existingTeacher, existingAdmin] = await Promise.all([
    Student.exists({ email }),
    Teacher.exists({ email }),
    Admin.exists({ email }),
  ]);
  if (existingStudent || existingTeacher || existingAdmin) {
    const error = new Error("An account with this email already exists.");
    error.status = 409;
    throw error;
  }

  const accountData = {
    email,
    passwordHash: await hashPassword(data.password),
  };
  for (const field of profileFields[role]) {
    if (data[field] !== undefined) accountData[field] = data[field];
  }
  return (role === "student" ? Student : Teacher).create(accountData);
}

module.exports = { createAccount };
