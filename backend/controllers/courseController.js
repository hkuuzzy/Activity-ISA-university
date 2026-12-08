const { Course, Department, ProfileChangeRequest, Student } = require("../models");
const { recordAudit } = require("../audit/record");

function validateCourseName(name) {
  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 60) {
    const error = new Error("Course name must be between 2 and 60 characters.");
    error.status = 400;
    throw error;
  }
  return name.trim();
}

async function findNameConflict(department, name, excludeId) {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const conflict = await Course.findOne({
    department,
    name: new RegExp(`^${escapedName}$`, "i"),
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  });
  if (conflict) {
    const error = new Error("A course with that name already exists in this department.");
    error.status = 409;
    throw error;
  }
}

exports.listCourses = async (req, res) => {
  const filter = {};
  if (typeof req.query.department === "string" && req.query.department) {
    filter.department = req.query.department;
  }
  if (req.account?.role === "teacher") {
    filter.department = req.account.department;
  } else if (req.account?.role === "student") {
    filter.department = req.account.department;
  }
  const courses = await Course.find(filter).sort({ department: 1, name: 1 }).lean();
  res.json(courses);
};

exports.createCourse = async (req, res) => {
  const name = validateCourseName(req.body?.name);
  const department = req.account.role === "teacher"
    ? req.account.department
    : typeof req.body?.department === "string"
      ? req.body.department.trim()
      : "";
  if (!await Department.exists({ name: department })) {
    const error = new Error("Choose an existing department.");
    error.status = 400;
    throw error;
  }
  await findNameConflict(department, name);
  const course = await Course.create({ department, name });
  await recordAudit(req.account, "created", "course", course.id, { department, name });
  res.status(201).json(course);
};

exports.renameCourse = async (req, res) => {
  const name = validateCourseName(req.body?.name);
  const filter = { _id: req.params.id };
  if (req.account.role === "teacher") filter.department = req.account.department;
  const course = await Course.findOne(filter);
  if (!course) {
    res.status(404).json({ error: "Course not found." });
    return;
  }
  await findNameConflict(course.department, name, course._id);
  const previousName = course.name;
  course.name = name;
  await course.save();
  await Promise.all([
    Student.updateMany(
      { department: course.department, course: previousName },
      { $set: { course: name } },
    ),
    ProfileChangeRequest.updateMany(
      {
        $or: [
          { department: course.department },
          { "requestedChanges.department": course.department },
        ],
        "requestedChanges.course": previousName,
      },
      { $set: { "requestedChanges.course": name } },
    ),
  ]);
  await recordAudit(req.account, "renamed", "course", course.id, {
    department: course.department,
    from: previousName,
    to: name,
  });
  res.json(course);
};

exports.deleteCourse = async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.account.role === "teacher") filter.department = req.account.department;
  const course = await Course.findOne(filter);
  if (!course) {
    res.status(404).json({ error: "Course not found." });
    return;
  }
  const inUse = await Promise.all([
    Student.exists({ department: course.department, course: course.name }),
    ProfileChangeRequest.exists({
      $or: [
        { department: course.department },
        { "requestedChanges.department": course.department },
      ],
      status: "pending",
      "requestedChanges.course": course.name,
    }),
  ]);
  if (inUse.some(Boolean)) {
    res.status(409).json({ error: "This course is assigned to students or pending profile requests." });
    return;
  }
  await course.deleteOne();
  await recordAudit(req.account, "deleted", "course", course.id, {
    department: course.department,
    name: course.name,
  });
  res.status(204).end();
};
