const { Announcement, Student, Teacher } = require("../models");

exports.getDashboard = async (_req, res) => {
  const [students, teachers, announcements, featuredAnnouncement] = await Promise.all([
    Student.countDocuments(),
    Teacher.countDocuments(),
    Announcement.countDocuments(),
    Announcement.findOne().sort({ createdAt: -1 }).lean(),
  ]);

  res.json({ students, teachers, announcements, featuredAnnouncement });
};
