const { Teacher } = require("../models");

exports.getTeachers = async (_req, res) => {
  const teachers = await Teacher.find().sort({ _id: 1 }).lean();
  res.json(teachers);
};

exports.createTeacher = async (req, res) => {
  const teacher = await Teacher.create(req.body);
  res.status(201).json(teacher);
};

exports.updateTeacher = async (req, res) => {
  const teacher = await Teacher.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!teacher) {
    res.status(404).json({ error: "Teacher not found." });
    return;
  }
  res.json(teacher);
};

exports.deleteTeacher = async (req, res) => {
  const teacher = await Teacher.findByIdAndDelete(req.params.id);
  if (!teacher) {
    res.status(404).json({ error: "Teacher not found." });
    return;
  }
  res.status(204).end();
};
