const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    passwordHash: { type: String, required: true, select: false },
    age: { type: Number, required: true, min: 1 },
    department: { type: String, required: true, trim: true },
    year: { type: String, required: true, trim: true, enum: ["1st", "2nd", "3rd", "4th"] },
    section: { type: String, required: true, trim: true },
    course: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    studentNo: { type: String, required: true, trim: true },
    birthdate: { type: String, required: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

studentSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: "string" } } },
);
studentSchema.index(
  { studentNo: 1 },
  { unique: true, partialFilterExpression: { studentNo: { $type: "string" } } },
);
studentSchema.index({ department: 1 });

module.exports = mongoose.model("Student", studentSchema);
