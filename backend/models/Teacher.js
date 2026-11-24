const mongoose = require("mongoose");

const teacherSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    age: { type: Number, required: true, min: 1 },
    department: { type: String, required: true, trim: true },
    teacherNo: { type: String, required: true, trim: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Teacher", teacherSchema);
