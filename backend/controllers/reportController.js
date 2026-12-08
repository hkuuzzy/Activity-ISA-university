const { Department, Student, Teacher } = require("../models");
const { escapeRegex, getSearch } = require("../utils/pagination");
const { getTeacherStudentSectionFilter } = require("../utils/sectionAssignments");

const maxExportRows = 5000;

function csvCell(value) {
  let text = String(value ?? "");
  if (/^\s*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function sendCsv(res, filename, headers, rows) {
  const content = [
    headers.map(csvCell).join(","),
    ...rows.map((row) => row.map(csvCell).join(",")),
  ].join("\r\n");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.send(`\uFEFF${content}`);
}

async function getDepartmentFilter(req, res) {
  if (req.account.role === "student") {
    res.status(403).json({ error: "Student accounts cannot export directory reports." });
    return null;
  }
  const department = req.account.role === "teacher"
    ? req.account.department
    : typeof req.query.department === "string" && req.query.department
      ? req.query.department
      : null;
  if (department && !await Department.exists({ name: department })) {
    res.status(400).json({ error: "Choose an existing department." });
    return null;
  }
  return department ? { department } : {};
}

async function exportRecords(req, res, model, fields, headers, filename) {
  const departmentFilter = await getDepartmentFilter(req, res);
  if (!departmentFilter) return;
  const filter = { ...departmentFilter };
  if (req.account.role === "teacher" && model === Student) {
    filter.$and = [await getTeacherStudentSectionFilter(req.account)];
  }
  const searchTerm = getSearch(req.query);
  if (searchTerm) {
    const search = new RegExp(escapeRegex(searchTerm), "i");
    const searchFilter = { $or: model === Student
      ? [{ name: search }, { course: search }, { studentNo: search }, { department: search }]
      : [{ name: search }, { teacherNo: search }, { department: search }] };
    if (filter.$and) filter.$and.push(searchFilter);
    else filter.$or = searchFilter.$or;
  }
  const total = await model.countDocuments(filter);
  if (total > maxExportRows) {
    res.status(413).json({ error: `Narrow the report to ${maxExportRows} records or fewer.` });
    return;
  }
  const records = await model.find(filter).select(fields.join(" ")).sort({ name: 1 }).lean();
  sendCsv(
    res,
    filename,
    headers,
    records.map((record) => fields.map((field) => record[field])),
  );
}

exports.exportStudents = async (req, res) => exportRecords(
  req,
  res,
  Student,
  ["name", "department", "course", "studentNo", "age"],
  ["Name", "Department", "Course", "Student number", "Age"],
  "students.csv",
);

exports.exportTeachers = async (req, res) => exportRecords(
  req,
  res,
  Teacher,
  ["name", "department", "teacherNo", "age"],
  ["Name", "Department", "Teacher number", "Age"],
  "teachers.csv",
);
