const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
  {
    department: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
  },
  { timestamps: true },
);

courseSchema.index({ department: 1, name: 1 }, { unique: true });

module.exports = mongoose.model("Course", courseSchema);
