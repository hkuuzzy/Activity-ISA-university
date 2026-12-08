const { ConcernReport, Section, Teacher } = require("../models");
const { recordAudit } = require("../audit/record");
const { getSectionIds } = require("../utils/sectionAssignments");

const categories = ["Academic", "Faculty", "Facilities", "Account", "Safety", "Other"];
const statuses = ["pending", "in_review", "resolved"];

exports.listConcerns = async (req, res) => {
  let filter = req.account.role === "student"
    ? { studentId: req.account._id }
    : {};
  if (req.account.role === "teacher") {
    const sections = await Section.find({
      _id: { $in: getSectionIds(req.account.sections) },
      department: req.account.department,
    }).select("year name").lean();
    const access = sections.map(({ year, name }) => ({ year, section: name }));
    filter = {
      department: req.account.department,
      $or: [
        { recipientId: req.account._id },
        ...(access.length ? [{ $or: access }] : []),
      ],
    };
  }

  const concerns = await ConcernReport.find(filter)
    .populate("studentId", "name studentNo department")
    .populate("recipientId", "name teacherNo department")
    .sort({ createdAt: -1 })
    .lean();
  res.json(concerns);
};

exports.createConcern = async (req, res) => {
  if (req.account.role !== "student") {
    res.status(403).json({ error: "Only students can submit concerns." });
    return;
  }
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    res.status(400).json({ error: "Concern details must be provided as an object." });
    return;
  }

  const category = typeof req.body.category === "string" ? req.body.category : "";
  const subject = typeof req.body.subject === "string" ? req.body.subject.trim() : "";
  const message = typeof req.body.message === "string" ? req.body.message.trim() : "";
  if (!categories.includes(category)) {
    res.status(400).json({ error: "Choose a valid concern category." });
    return;
  }
  if (!subject || subject.length > 120) {
    res.status(400).json({ error: "A subject between 1 and 120 characters is required." });
    return;
  }
  if (!message || message.length > 2000) {
    res.status(400).json({ error: "A message between 1 and 2000 characters is required." });
    return;
  }

  let recipient = null;
  if (typeof req.body.recipientId === "string" && req.body.recipientId) {
    const studentSection = await Section.findOne({
      department: req.account.department,
      year: req.account.year,
      name: req.account.section,
    }).select("_id").lean();
    recipient = studentSection && await Teacher.findOne({
      _id: req.body.recipientId,
      department: req.account.department,
      sections: String(studentSection._id),
    }).select("name");
    if (!recipient) {
      res.status(400).json({ error: "Choose a faculty member from your department." });
      return;
    }
  }

  const concern = await ConcernReport.create({
    studentId: req.account._id,
    department: req.account.department,
    year: req.account.year || "",
    section: req.account.section || "",
    category,
    subject,
    message,
    recipientId: recipient?._id || null,
    recipientName: recipient?.name || "",
  });
  await recordAudit(req.account, "submitted", "concern-report", concern.id, {
    category,
    recipientName: recipient?.name || "Department",
  });
  res.status(201).json(concern);
};

exports.respondToConcern = async (req, res) => {
  if (req.account.role === "student") {
    res.status(403).json({ error: "Only teachers or administrators can respond to concerns." });
    return;
  }
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    res.status(400).json({ error: "Response details must be provided as an object." });
    return;
  }
  const { status, response = "" } = req.body;
  if (!statuses.includes(status)) {
    res.status(400).json({ error: "Choose a valid concern status." });
    return;
  }
  if (typeof response !== "string" || response.length > 2000) {
    res.status(400).json({ error: "Responses must be 2000 characters or fewer." });
    return;
  }

  const filter = { _id: req.params.id };
  if (req.account.role === "teacher") filter.department = req.account.department;
  const concern = await ConcernReport.findOne(filter);
  if (!concern) {
    res.status(404).json({ error: "Concern not found." });
    return;
  }
  if (req.account.role === "teacher") {
    const assignedSections = await Section.find({
      _id: { $in: getSectionIds(req.account.sections) },
      department: req.account.department,
    }).select("year name").lean();
    const assignedToConcern = assignedSections.some(
      (section) => section.year === concern.year && section.name === concern.section,
    );
    if (String(concern.recipientId || "") !== String(req.account._id) && !assignedToConcern) {
      res.status(404).json({ error: "Concern not found." });
      return;
    }
  }

  concern.status = status;
  concern.response = response.trim();
  concern.responderId = String(req.account._id);
  concern.responderRole = req.account.role;
  concern.respondedAt = new Date();
  await concern.save();
  await recordAudit(req.account, "responded", "concern-report", concern.id, {
    status,
  });
  res.json(concern);
};
