const express = require("express");
const mongoose = require("mongoose");
const { connectToDatabase } = require("./database");
const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const teacherRoutes = require("./routes/teacherRoutes");
const announcementRoutes = require("./routes/announcementRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const courseRoutes = require("./routes/courseRoutes");
const profileChangeRoutes = require("./routes/profileChangeRoutes");
const auditRoutes = require("./routes/auditRoutes");
const reportRoutes = require("./routes/reportRoutes");
const concernRoutes = require("./routes/concernRoutes");
const sectionRoutes = require("./routes/sectionRoutes");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/teachers", teacherRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/profile-requests", profileChangeRoutes);
app.use("/api/audit", auditRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/concerns", concernRoutes);
app.use("/api/sections", sectionRoutes);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API route not found." });
});

app.use((error, _req, res, _next) => {
  if (error.code === 11000) {
    const duplicateField = Object.keys(error.keyPattern || {})[0];
    if (error.keyPattern?.department && error.keyPattern?.name) {
      res.status(409).json({ error: "A course with that name already exists in this department." });
      return;
    }
    const errorMessages = {
      studentId: "You already have a pending profile change request.",
      name: "A department with that name already exists.",
    };
    const errorMessage = errorMessages[duplicateField] || "An account with this email or ID already exists.";
    res.status(409).json({ error: errorMessage });
    return;
  }

  if (
    error instanceof mongoose.Error.ValidationError ||
    error instanceof mongoose.Error.CastError ||
    error.status === 400 ||
    error.status === 409
  ) {
    res.status(error.status === 409 ? 409 : 400).json({ error: error.message });
    return;
  }

  console.error("API request failed:", error);
  res.status(500).json({ error: "Internal server error." });
});

connectToDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log(`Backend is listening on port ${port}.`);
    });
  })
  .catch((error) => {
    console.error("Could not start the backend:", error.message);
    process.exitCode = 1;
  });
