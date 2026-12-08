const mongoose = require("mongoose");
const { Section, Student } = require("../models");

function invalidAssignmentsError() {
  const error = new Error("Choose sections that belong to the teacher's department.");
  error.status = 400;
  return error;
}

function normalizeSectionIds(value) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw invalidAssignmentsError();

  const ids = [...new Set(value)];
  if (ids.some((id) => typeof id !== "string" || !mongoose.isValidObjectId(id))) {
    throw invalidAssignmentsError();
  }
  return ids;
}

async function validateSectionAssignments(department, value) {
  const ids = normalizeSectionIds(value);
  if (!department && ids.length) throw invalidAssignmentsError();
  if (!ids.length) return ids;

  const matchingSections = await Section.find({
    _id: { $in: ids },
    department,
  }).select("_id").lean();
  if (matchingSections.length !== ids.length) throw invalidAssignmentsError();
  return ids;
}

function getSectionIds(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id) =>
    typeof id === "string" && mongoose.isValidObjectId(id),
  ))];
}

async function getTeacherStudentSectionFilter(teacher) {
  const sections = await Section.find({
    _id: { $in: getSectionIds(teacher.sections) },
    department: teacher.department,
  }).select("year name").lean();
  return buildTeacherStudentSectionFilter(sections);
}

async function getTeacherAssignedStudentIds(teacher) {
  const sectionFilter = await getTeacherStudentSectionFilter(teacher);
  return Student.distinct("_id", {
    department: teacher.department,
    ...sectionFilter,
  });
}

function buildTeacherStudentSectionFilter(sections) {
  return sections.length
    ? { $or: sections.map(({ year, name }) => ({ year, section: name })) }
    : { _id: { $in: [] } };
}

module.exports = {
  buildTeacherStudentSectionFilter,
  getSectionIds,
  getTeacherAssignedStudentIds,
  getTeacherStudentSectionFilter,
  normalizeSectionIds,
  validateSectionAssignments,
};
