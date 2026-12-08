const mongoose = require("mongoose");

const profileChangeRequestSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    department: { type: String, required: true, trim: true },
    year: { type: String, required: true, trim: true },
    section: { type: String, required: true, trim: true },
    requestedChanges: { type: mongoose.Schema.Types.Mixed, required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      required: true,
    },
    reviewerId: { type: String, default: null },
    reviewerRole: { type: String, enum: ["teacher", "admin", null], default: null },
    reviewNote: { type: String, trim: true, maxlength: 500, default: "" },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

profileChangeRequestSchema.index(
  { studentId: 1 },
  { unique: true, partialFilterExpression: { status: "pending" } },
);
profileChangeRequestSchema.index({ department: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model("ProfileChangeRequest", profileChangeRequestSchema);
