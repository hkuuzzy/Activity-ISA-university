const mongoose = require("mongoose");

const concernReportSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    department: { type: String, required: true, trim: true },
    year: { type: String, trim: true, default: "" },
    section: { type: String, trim: true, default: "" },
    category: {
      type: String,
      enum: ["Academic", "Faculty", "Facilities", "Account", "Safety", "Other"],
      required: true,
    },
    subject: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    recipientId: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
    recipientName: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["pending", "in_review", "resolved"],
      default: "pending",
      required: true,
    },
    response: { type: String, trim: true, maxlength: 2000, default: "" },
    responderId: { type: String, default: null },
    responderRole: { type: String, enum: ["teacher", "admin", null], default: null },
    respondedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

concernReportSchema.index({ studentId: 1, createdAt: -1 });
concernReportSchema.index({ department: 1, status: 1, createdAt: -1 });
concernReportSchema.index({ recipientId: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model("ConcernReport", concernReportSchema);
