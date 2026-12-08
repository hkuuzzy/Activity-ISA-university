const { Course, Department, Section, Student } = require("../models");
const { createAccount } = require("../auth/accounts");
const { recordAudit } = require("../audit/record");
const { escapeRegex, getPagination, getSearch } = require("../utils/pagination");
const { yearLevels } = require("../constants/yearLevels");
const {
  getSectionIds,
  getTeacherStudentSectionFilter,
} = require("../utils/sectionAssignments");

const teacherEditableFields = ["name", "age", "course", "address", "studentNo", "birthdate", "year", "section"];
const adminEditableFields = [...teacherEditableFields, "department"];

function pickFields(source, fields) {
  return Object.fromEntries(fields.filter((field) => source[field] !== undefined).map((field) => [field, source[field]]));
}

exports.getStudents = async (req, res) => {
  const filter = req.account.role === "admin" ? {} : { department: req.account.department };
  if (req.account.role === "student") {
    if (req.account.year) filter.year = req.account.year;
    if (req.account.section) filter.section = req.account.section;
  }
  if (req.account.role === "teacher") {
    filter.$and = [await getTeacherStudentSectionFilter(req.account)];
  }
  if (typeof req.query.department === "string" && req.account.role === "admin") {
    filter.department = req.query.department;
  }
  if (typeof req.query.year === "string" && req.account.role === "admin") {
    filter.year = req.query.year;
  }
  if (typeof req.query.section === "string" && req.query.section) {
    if (req.account.role === "admin") filter.section = req.query.section;
  }
  const searchTerm = getSearch(req.query);
  if (searchTerm) {
    const search = new RegExp(escapeRegex(searchTerm), "i");
    const searchFilter = { $or: [
      { name: search },
      { course: search },
      { studentNo: search },
      { department: search },
      { year: search },
      { section: search },
    ] };
    if (filter.$and) filter.$and.push(searchFilter);
    else if (req.account.role === "teacher") filter.$and = [searchFilter];
    else filter.$or = searchFilter.$or;
  }
  const { page, pageSize, skip } = getPagination(req.query);
  const projection = req.account.role === "student"
    ? "name course department year section"
    : "-passwordHash";
  const [items, total] = await Promise.all([
    Student.find(filter).select(projection).sort({ name: 1, _id: 1 }).skip(skip).limit(pageSize).lean(),
    Student.countDocuments(filter),
  ]);
  res.json({ items, total, page, pageSize, pageCount: Math.ceil(total / pageSize) });
};

exports.createStudent = async (req, res) => {
  if (req.body.year && !yearLevels.includes(req.body.year)) {
    res.status(400).json({ error: "Choose 1st, 2nd, 3rd, or 4th year." });
    return;
  }
  const student = await createAccount("student", req.body);
  const result = await Student.findById(student._id).select("-passwordHash").lean();
  await recordAudit(req.account, "created", "student", student.id, { department: student.department });
  res.status(201).json(result);
};

exports.updateStudent = async (req, res) => {
  if (req.account.role === "student") {
    res.status(403).json({ error: "Submit a profile change request for staff review." });
    return;
  }
  const filter = { _id: req.params.id };
  if (req.account.role === "teacher") filter.department = req.account.department;
  const scopedFilter = req.account.role === "teacher"
    ? { $and: [filter, await getTeacherStudentSectionFilter(req.account)] }
    : filter;
  const updates = pickFields(req.body, req.account.role === "admin" ? adminEditableFields : teacherEditableFields);
  if (updates.department && !await Department.exists({ name: updates.department })) {
    res.status(400).json({ error: "Choose an existing department." });
    return;
  }
  const changesAssignment = ["department", "course", "year", "section"]
    .some((field) => updates[field] !== undefined);
  let existingStudent;
  if (changesAssignment) {
    existingStudent = await Student.findOne(scopedFilter)
      .select("department course year section")
      .lean();
    if (!existingStudent) {
      res.status(404).json({ error: "Student not found." });
      return;
    }
  }
  if (updates.course !== undefined || updates.department !== undefined) {
    const department = updates.department ?? existingStudent.department;
    const course = updates.course ?? existingStudent.course;
    if (!await Course.exists({ department, name: course })) {
      res.status(400).json({ error: "Choose a registered course for this department." });
      return;
    }
  }
  if (updates.department !== undefined || updates.year !== undefined || updates.section !== undefined) {
    const studentDepartment = updates.department ?? existingStudent.department;
    const year = updates.year ?? existingStudent.year;
    const section = updates.section ?? existingStudent.section;
    if (!yearLevels.includes(year)) {
      res.status(400).json({ error: "Choose 1st, 2nd, 3rd, or 4th year." });
      return;
    }
    if (!await Section.exists({ department: studentDepartment, year, name: section })) {
      res.status(400).json({ error: "Choose a valid section for this department and year." });
      return;
    }
    if (req.account.role === "teacher" && !await Section.exists({
      _id: { $in: getSectionIds(req.account.sections) },
      department: studentDepartment,
      year,
      name: section,
    })) {
      res.status(403).json({ error: "You can only assign students to your assigned sections." });
      return;
    }
  }
  const student = await Student.findOneAndUpdate(scopedFilter, updates, {
    new: true,
    runValidators: true,
  });
  if (!student) {
    res.status(404).json({ error: "Student not found." });
    return;
  }
  const result = await Student.findById(student._id).select("-passwordHash").lean();
  await recordAudit(req.account, "updated", "student", student.id, { fields: Object.keys(updates) });
  res.json(result);
};

exports.deleteStudent = async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.account.role === "teacher") filter.department = req.account.department;
  const scopedFilter = req.account.role === "teacher"
    ? { $and: [filter, await getTeacherStudentSectionFilter(req.account)] }
    : filter;
  const student = await Student.findOneAndDelete(scopedFilter);
  if (!student) {
    res.status(404).json({ error: "Student not found." });
    return;
  }
  await recordAudit(req.account, "deleted", "student", student.id, { department: student.department });
  res.status(204).end();
};
