const { Course, Department, ProfileChangeRequest, Section, Student } = require("../models");
const { recordAudit } = require("../audit/record");
const { yearLevels } = require("../constants/yearLevels");
const {
  getSectionIds,
  getTeacherAssignedStudentIds,
} = require("../utils/sectionAssignments");

const requestableFields = ["name", "age", "department", "course", "address", "birthdate", "year", "section"];

function pickRequestedChanges(body) {
  const changes = {};
  for (const field of requestableFields) {
    if (body[field] !== undefined) changes[field] = field === "age" ? Number(body[field]) : body[field];
  }
  return changes;
}

exports.listRequests = async (req, res) => {
  let filter = req.account.role === "student"
    ? { studentId: req.account._id }
    : {};
  if (req.account.role === "teacher") {
    const assignedSections = await Section.find({
      _id: { $in: getSectionIds(req.account.sections) },
      department: req.account.department,
    }).select("year name").lean();
    const assignedStudentIds = await getTeacherAssignedStudentIds(req.account);
    const requests = await ProfileChangeRequest.find({
      department: req.account.department,
      $or: [
        ...assignedSections.map(({ year, name }) => ({ year, section: name })),
        { studentId: { $in: assignedStudentIds } },
      ],
    })
      .populate("studentId", "name studentNo department")
      .sort({ createdAt: -1 })
      .lean();
    res.json(requests);
    return;
  }
  const requests = await ProfileChangeRequest.find(filter)
    .populate("studentId", "name studentNo department")
    .sort({ createdAt: -1 })
    .lean();
  res.json(requests);
};

exports.createRequest = async (req, res) => {
  if (req.account.role !== "student") {
    res.status(403).json({ error: "Only students can submit profile change requests." });
    return;
  }
  const student = await Student.findById(req.account._id)
    .select("department year section course")
    .lean();
  if (!student) {
    res.status(404).json({ error: "Student account not found." });
    return;
  }
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    res.status(400).json({ error: "Profile change details must be provided as an object." });
    return;
  }
  const requestedChanges = pickRequestedChanges(req.body);
  if (Object.keys(requestedChanges).length === 0) {
    res.status(400).json({ error: "Provide at least one profile change to request." });
    return;
  }
  for (const [field, value] of Object.entries(requestedChanges)) {
    if (
      (field === "age" && (!Number.isInteger(value) || value < 1)) ||
      (field !== "age" && (typeof value !== "string" || !value.trim() || value.length > 300))
    ) {
      res.status(400).json({ error: "Enter valid values for the requested profile changes." });
      return;
    }
    if (typeof value === "string") requestedChanges[field] = value.trim();
  }
  if (requestedChanges.year || requestedChanges.section) {
    const department = requestedChanges.department || student.department;
    const year = requestedChanges.year || student.year;
    const section = requestedChanges.section || student.section;
    if (!year || !section) {
      res.status(400).json({ error: "A valid year and section assignment is required." });
      return;
    }
    if (!yearLevels.includes(year)) {
      res.status(400).json({ error: "Choose 1st, 2nd, 3rd, or 4th year." });
      return;
    }
    if (!await Section.exists({ department, year, name: section })) {
      res.status(400).json({ error: "Choose a valid year and section." });
      return;
    }
  }
  if (
    requestedChanges.department &&
    !await Department.exists({ name: requestedChanges.department })
  ) {
    res.status(400).json({ error: "Choose an existing department." });
    return;
  }
  if (requestedChanges.course || requestedChanges.department) {
    const department = requestedChanges.department || student.department;
    const course = requestedChanges.course || student.course;
    if (!await Course.exists({ department, name: course })) {
      res.status(400).json({ error: "Choose a registered course for this department." });
      return;
    }
  }
  if (await ProfileChangeRequest.exists({ studentId: req.account._id, status: "pending" })) {
    res.status(409).json({ error: "You already have a pending profile change request." });
    return;
  }

  const changeRequest = await ProfileChangeRequest.create({
    studentId: req.account._id,
    department: student.department,
    year: student.year,
    section: student.section,
    requestedChanges,
  });
  await recordAudit(req.account, "submitted", "profile-change-request", changeRequest.id, {
    fields: Object.keys(requestedChanges),
  });
  res.status(201).json(changeRequest);
};

exports.reviewRequest = async (req, res) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    res.status(400).json({ error: "Review details must be provided as an object." });
    return;
  }
  const { status, reviewNote = "" } = req.body;
  if (!["approved", "rejected"].includes(status)) {
    res.status(400).json({ error: "Choose whether to approve or reject the request." });
    return;
  }
  if (typeof reviewNote !== "string" || reviewNote.length > 500) {
    res.status(400).json({ error: "Review notes must be 500 characters or fewer." });
    return;
  }

  const filter = { _id: req.params.id, status: "pending" };
  if (req.account.role === "teacher") {
    const assignedSections = await Section.find({
      _id: { $in: getSectionIds(req.account.sections) },
      department: req.account.department,
    }).select("year name").lean();
    filter.department = req.account.department;
    const assignedStudentIds = await getTeacherAssignedStudentIds(req.account);
    filter.$or = [
      ...assignedSections.map(({ year, name }) => ({ year, section: name })),
      { studentId: { $in: assignedStudentIds } },
    ];
  }
  const changeRequest = await ProfileChangeRequest.findOne(filter);
  if (!changeRequest) {
    res.status(404).json({ error: "Pending profile change request not found." });
    return;
  }
  if (status === "approved") {
    if (
      changeRequest.requestedChanges.department &&
      !await Department.exists({ name: changeRequest.requestedChanges.department })
    ) {
      res.status(400).json({ error: "The requested department no longer exists." });
      return;
    }
    if (changeRequest.requestedChanges.course || changeRequest.requestedChanges.department) {
      const student = await Student.findById(changeRequest.studentId).select("department course").lean();
      const department = changeRequest.requestedChanges.department || student?.department;
      const course = changeRequest.requestedChanges.course || student?.course;
      if (!student || !await Course.exists({ department, name: course })) {
        res.status(400).json({ error: "The requested course is no longer available for this department." });
        return;
      }
    }
    if (changeRequest.requestedChanges.year || changeRequest.requestedChanges.section) {
      const department = changeRequest.requestedChanges.department || changeRequest.department;
      const year = changeRequest.requestedChanges.year || changeRequest.year;
      const section = changeRequest.requestedChanges.section || changeRequest.section;
      if (
        !yearLevels.includes(year) ||
        !await Section.exists({ department, year, name: section })
      ) {
        res.status(400).json({ error: "The requested year and section assignment is no longer valid." });
        return;
      }
    }
    const student = await Student.findByIdAndUpdate(
      changeRequest.studentId,
      changeRequest.requestedChanges,
      { new: true, runValidators: true },
    );
    if (!student) {
      res.status(404).json({ error: "The student account for this request no longer exists." });
      return;
    }
  }

  changeRequest.status = status;
  changeRequest.reviewerId = String(req.account._id);
  changeRequest.reviewerRole = req.account.role;
  changeRequest.reviewNote = reviewNote.trim();
  changeRequest.reviewedAt = new Date();
  await changeRequest.save();
  await recordAudit(req.account, status, "profile-change-request", changeRequest.id, {
    studentId: String(changeRequest.studentId),
    fields: Object.keys(changeRequest.requestedChanges),
  });
  res.json(changeRequest);
};
