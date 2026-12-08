const mongoose = require("mongoose");

const announcementSchema = new mongoose.Schema(
  {
    category: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
    postedBy: { type: String, required: true, trim: true },
    postedAt: { type: String, required: true },
    important: { type: Boolean, default: false },
    department: { type: String, default: null, trim: true },
    readBy: { type: [String], default: [] },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Announcement", announcementSchema);
