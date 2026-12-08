const { Section, Student, Teacher } = require("../models");
const { recordAudit } = require("../audit/record");
const { yearLevels } = require("../constants/yearLevels");

function validateSection(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    const error = new Error("Section details must be provided.");
    error.status = 400;
    throw error;
  }
  const department = typeof body.department === "string" ? body.department.trim() : "";
  const year = typeof body.year === "string" ? body.year.trim() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!yearLevels.includes(year)) {
    const error = new Error("Year level must be 1st, 2nd, 3rd, or 4th.");
    error.status = 400;
    throw error;
  }
  if (!department || !year || !name || name.length > 60 || year.length > 30) {
    const error = new Error("Department, year, and section name are required.");
    error.status = 400;
    throw error;
  }
  return { department, year, name };
}

exports.listSections = async (req, res) => {
  const filter = {};
  if (req.query.department) filter.department = req.query.department;
  if (req.account?.role === "student" || req.account?.role === "teacher") {
    filter.department = req.account.department;
  }
  const sections = await Section.find(filter).sort({ department: 1, year: 1, name: 1 }).lean();
  res.json(sections);
};

exports.createSection = async (req, res) => {
  const values = validateSection(req.body);
  const section = await Section.findOneAndUpdate(
    values,
    { $setOnInsert: values },
    { upsert: true, new: true },
  );
  await recordAudit(req.account, "created", "section", section.id, values);
  res.status(201).json(section);
};

exports.deleteSection = async (req, res) => {
  const section = await Section.findById(req.params.id);
  if (!section) {
    res.status(404).json({ error: "Section not found." });
    return;
  }
  const inUse = await Promise.all([
    Student.exists({ department: section.department, year: section.year, section: section.name }),
    Teacher.exists({ department: section.department, sections: String(section._id) }),
  ]);
  if (inUse.some(Boolean)) {
    res.status(409).json({ error: "This section still has students or teachers assigned." });
    return;
  }
  await section.deleteOne();
  await recordAudit(req.account, "deleted", "section", section.id, {
    department: section.department,
    year: section.year,
    name: section.name,
  });
  res.status(204).end();
};
