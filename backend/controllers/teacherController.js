const { Department, Section, Teacher } = require("../models");
const { createAccount } = require("../auth/accounts");
const { recordAudit } = require("../audit/record");
const { escapeRegex, getPagination, getSearch } = require("../utils/pagination");
const { getSectionIds, validateSectionAssignments } = require("../utils/sectionAssignments");

const selfEditableFields = ["name", "age"];
const adminEditableFields = ["name", "age", "teacherNo", "department", "sections"];

function pickFields(source, fields) {
  return Object.fromEntries(fields.filter((field) => source[field] !== undefined).map((field) => [field, source[field]]));
}

exports.getTeachers = async (req, res) => {
  const filter = req.account.role === "admin" ? {} : { department: req.account.department };
  if (req.account.role === "student") {
    const section = await Section.findOne({
      department: req.account.department,
      year: req.account.year,
      name: req.account.section,
    }).select("_id").lean();
    filter.sections = section ? { $in: [String(section._id)] } : { $in: [] };
  }
  if (typeof req.query.department === "string" && req.account.role === "admin") {
    filter.department = req.query.department;
  }
  const searchTerm = getSearch(req.query);
  if (searchTerm) {
    const search = new RegExp(escapeRegex(searchTerm), "i");
    filter.$or = [{ name: search }, { teacherNo: search }, { department: search }];
  }
  const { page, pageSize, skip } = getPagination(req.query);
  const [items, total] = await Promise.all([
    Teacher.find(filter)
      .select("name age department teacherNo sections")
      .sort({ name: 1, _id: 1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    Teacher.countDocuments(filter),
  ]);
  const sectionIds = items.flatMap((teacher) => getSectionIds(teacher.sections));
  const assignedSections = await Section.find({ _id: { $in: sectionIds } })
    .select("department year name")
    .lean();
  const sectionsById = new Map(assignedSections.map((section) => [
    String(section._id),
    { _id: String(section._id), department: section.department, year: section.year, name: section.name },
  ]));
  const itemsWithSections = items.map((teacher) => ({
    ...teacher,
    sections: getSectionIds(teacher.sections)
      .map((id) => sectionsById.get(id))
      .filter((section) => section?.department === teacher.department),
  }));
  res.json({ items: itemsWithSections, total, page, pageSize, pageCount: Math.ceil(total / pageSize) });
};

exports.createTeacher = async (req, res) => {
  const teacher = await createAccount("teacher", req.body);
  const result = await Teacher.findById(teacher._id).select("-passwordHash").lean();
  await recordAudit(req.account, "created", "teacher", teacher.id, { department: teacher.department });
  res.status(201).json(result);
};

exports.updateTeacher = async (req, res) => {
  const filter = { _id: req.params.id };
  const updates = pickFields(
    req.body,
    req.account.role === "admin" ? adminEditableFields : selfEditableFields,
  );
  if (req.account.role === "teacher") filter._id = req.account._id;
  if (req.account.role === "admin" && updates.department && !await Department.exists({ name: updates.department })) {
    res.status(400).json({ error: "Choose an existing department." });
    return;
  }
  if (updates.sections !== undefined) {
    const currentTeacher = await Teacher.findById(filter._id).select("department").lean();
    if (!currentTeacher) {
      res.status(404).json({ error: "Teacher not found." });
      return;
    }
    updates.sections = await validateSectionAssignments(
      updates.department || currentTeacher.department,
      updates.sections,
    );
  }
  const teacher = await Teacher.findOneAndUpdate(
    filter,
    updates,
    {
      new: true,
      runValidators: true,
    },
  );
  if (!teacher) {
    res.status(404).json({ error: "Teacher not found." });
    return;
  }
  const result = await Teacher.findById(teacher._id).select("-passwordHash").lean();
  await recordAudit(req.account, "updated", "teacher", teacher.id, { fields: Object.keys(updates) });
  res.json(result);
};

exports.deleteTeacher = async (req, res) => {
  const teacher = await Teacher.findByIdAndDelete(req.params.id);
  if (!teacher) {
    res.status(404).json({ error: "Teacher not found." });
    return;
  }
  await recordAudit(req.account, "deleted", "teacher", teacher.id, { department: teacher.department });
  res.status(204).end();
};
