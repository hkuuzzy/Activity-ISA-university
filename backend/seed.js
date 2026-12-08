const mongoose = require("mongoose");
const { connectToDatabase } = require("./database");
const { Announcement, Student, Teacher } = require("./models");

async function clearDatabase() {
  await connectToDatabase();

  try {
    await Promise.all([
      Student.deleteMany({}),
      Teacher.deleteMany({}),
      Announcement.deleteMany({}),
    ]);
    console.log("Cleared demo data from students, teachers, and announcements.");
  } finally {
    await mongoose.disconnect();
  }
}

clearDatabase().catch((error) => {
  console.error("Could not clear demo data:", error.message);
  process.exitCode = 1;
});
