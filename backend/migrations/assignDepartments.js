const mongoose = require("mongoose");
const { connectToDatabase } = require("../database");
const { departments } = require("../constants/departments");
const { Student, Teacher } = require("../models");

async function assignDepartments() {
  await connectToDatabase();

  try {
    const [students, teachers] = await Promise.all([
      Student.updateMany(
        { department: { $nin: departments } },
        { $set: { department: "BSCS" } },
      ),
      Teacher.updateMany(
        { department: /^IT$/i },
        { $set: { department: "BSIT" } },
      ),
    ]);
    console.log(
      `Assigned ${students.modifiedCount} student(s) to BSCS and ${teachers.modifiedCount} IT teacher(s) to BSIT.`,
    );
  } finally {
    await mongoose.disconnect();
  }
}

assignDepartments().catch((error) => {
  console.error("Could not assign departments:", error.message);
  process.exitCode = 1;
});
