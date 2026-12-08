const mongoose = require("mongoose");
const { yearLevels } = require("../constants/yearLevels");

const sectionSchema = new mongoose.Schema(
  {
    department: { type: String, required: true, trim: true },
    year: { type: String, required: true, trim: true, enum: yearLevels },
    name: { type: String, required: true, trim: true, maxlength: 60 },
  },
  { timestamps: true },
);

sectionSchema.index(
  { department: 1, year: 1, name: 1 },
  { unique: true },
);

module.exports = mongoose.model("Section", sectionSchema);
