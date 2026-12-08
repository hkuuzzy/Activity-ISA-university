const mongoose = require("mongoose");

const teacherSchema = new mongoose.Schema(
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
    sections: [{ type: String, trim: true, default: [] }],
    teacherNo: { type: String, required: true, trim: true },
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

teacherSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: "string" } } },
);
teacherSchema.index(
  { teacherNo: 1 },
  { unique: true, partialFilterExpression: { teacherNo: { $type: "string" } } },
);
teacherSchema.index({ department: 1 });

module.exports = mongoose.model("Teacher", teacherSchema);
