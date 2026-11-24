const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    age: { type: Number, required: true, min: 1 },
    course: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    studentNo: { type: String, required: true, trim: true },
    birthdate: { type: String, required: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Student", studentSchema);
