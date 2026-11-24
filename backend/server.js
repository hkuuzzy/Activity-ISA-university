const express = require("express");
const mongoose = require("mongoose");
const { connectToDatabase } = require("./database");
const studentRoutes = require("./routes/studentRoutes");
const teacherRoutes = require("./routes/teacherRoutes");
const announcementRoutes = require("./routes/announcementRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/students", studentRoutes);
app.use("/api/teachers", teacherRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API route not found." });
});

app.use((error, _req, res, _next) => {
  if (
    error instanceof mongoose.Error.ValidationError ||
    error instanceof mongoose.Error.CastError ||
    error.status === 400
  ) {
    res.status(400).json({ error: error.message });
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
