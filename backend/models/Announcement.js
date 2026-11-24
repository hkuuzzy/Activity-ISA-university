const mongoose = require("mongoose");

const announcementSchema = new mongoose.Schema(
  {
    category: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
    postedBy: { type: String, required: true, trim: true },
    postedAt: { type: String, required: true },
    important: { type: Boolean, default: false },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Announcement", announcementSchema);
