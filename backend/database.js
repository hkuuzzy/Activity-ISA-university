const path = require("node:path");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const { Department, Student, Teacher } = require("./models");
const { departments: defaultDepartments } = require("./constants/departments");

dotenv.config({ path: path.join(__dirname, ".env") });

async function connectToDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is missing. Create backend/.env from backend/.env.example.");
  }

  await mongoose.connect(uri);
  const [studentDepartments, teacherDepartments] = await Promise.all([
    Student.distinct("department"),
    Teacher.distinct("department"),
  ]);
  const departmentCount = await Department.countDocuments();
  const existingDepartments = new Set([
    ...(departmentCount === 0 ? defaultDepartments : []),
    ...studentDepartments,
    ...teacherDepartments,
  ].filter((name) => typeof name === "string" && name.trim()));
  await Promise.all([...existingDepartments].map((name) =>
    Department.updateOne({ name }, { $setOnInsert: { name } }, { upsert: true }),
  ));
  console.log(`Connected to MongoDB database "${mongoose.connection.name}".`);
}

module.exports = { connectToDatabase };
