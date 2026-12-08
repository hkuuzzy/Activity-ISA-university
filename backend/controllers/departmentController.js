const {
  Announcement,
  ConcernReport,
  Course,
  Department,
  ProfileChangeRequest,
  Section,
  Student,
  Teacher,
} = require("../models");
const { recordAudit } = require("../audit/record");

function validateName(name) {
  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 60) {
    const error = new Error("Department name must be between 2 and 60 characters.");
    error.status = 400;
    throw error;
  }
  return name.trim();
}

async function findNameConflict(name, excludeId) {
  const conflict = await Department.findOne({
    name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  });
  if (conflict) {
    const error = new Error("A department with that name already exists.");
    error.status = 409;
    throw error;
  }
}

exports.listDepartments = async (_req, res) => {
  const departments = await Department.find().select("name").sort({ name: 1 }).lean();
  res.json(departments);
};

exports.createDepartment = async (req, res) => {
  const name = validateName(req.body?.name);
  await findNameConflict(name);
  const department = await Department.create({ name });
  await recordAudit(req.account, "created", "department", department.id, { name });
  res.status(201).json(department);
};

exports.renameDepartment = async (req, res) => {
  const name = validateName(req.body?.name);
  const department = await Department.findById(req.params.id);
  if (!department) {
    res.status(404).json({ error: "Department not found." });
    return;
  }
  await findNameConflict(name, department._id);
  const previousName = department.name;
  department.name = name;
  await department.save();

  await Promise.all([
    Student.updateMany({ department: previousName }, { $set: { department: name } }),
    Teacher.updateMany({ department: previousName }, { $set: { department: name } }),
    Course.updateMany({ department: previousName }, { $set: { department: name } }),
    Section.updateMany({ department: previousName }, { $set: { department: name } }),
    Announcement.updateMany({ department: previousName }, { $set: { department: name } }),
    ConcernReport.updateMany({ department: previousName }, { $set: { department: name } }),
    ProfileChangeRequest.updateMany({ department: previousName }, { $set: { department: name } }),
    ProfileChangeRequest.updateMany(
      { "requestedChanges.department": previousName },
      { $set: { "requestedChanges.department": name } },
    ),
  ]);
  await recordAudit(req.account, "renamed", "department", department.id, {
    from: previousName,
    to: name,
  });
  res.json(department);
};

exports.deleteDepartment = async (req, res) => {
  const department = await Department.findById(req.params.id);
  if (!department) {
    res.status(404).json({ error: "Department not found." });
    return;
  }
  const inUse = await Promise.all([
    Student.exists({ department: department.name }),
    Teacher.exists({ department: department.name }),
    Announcement.exists({ department: department.name }),
    ConcernReport.exists({ department: department.name }),
    ProfileChangeRequest.exists({
      $or: [
        { department: department.name },
        { "requestedChanges.department": department.name },
      ],
    }),
    Section.exists({ department: department.name }),
    Course.exists({ department: department.name }),
  ]);
  if (inUse.some(Boolean)) {
    res.status(409).json({ error: "This department still has accounts or records assigned to it." });
    return;
  }
  if (await Department.countDocuments() <= 1) {
    res.status(409).json({ error: "At least one department must remain in the system." });
    return;
  }

  await department.deleteOne();
  await recordAudit(req.account, "deleted", "department", department.id, { name: department.name });
  res.status(204).end();
};
