const { Student } = require("../models");

exports.getStudents = async (_req, res) => {
  const students = await Student.find().sort({ _id: 1 }).lean();
  res.json(students);
};

exports.createStudent = async (req, res) => {
  const student = await Student.create(req.body);
  res.status(201).json(student);
};

exports.updateStudent = async (req, res) => {
  const student = await Student.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!student) {
    res.status(404).json({ error: "Student not found." });
    return;
  }
  res.json(student);
};

exports.deleteStudent = async (req, res) => {
  const student = await Student.findByIdAndDelete(req.params.id);
  if (!student) {
    res.status(404).json({ error: "Student not found." });
    return;
  }
  res.status(204).end();
};
