const { Announcement, Student, Teacher } = require("../models");
const { getTeacherStudentSectionFilter } = require("../utils/sectionAssignments");

exports.getDashboard = async (req, res) => {
  let studentFilter = req.account.role === "admin"
    ? {}
    : { department: req.account.department };
  if (req.account.role === "student") {
    studentFilter = {
      ...studentFilter,
      year: req.account.year,
      section: req.account.section,
    };
  } else if (req.account.role === "teacher") {
    studentFilter = {
      ...studentFilter,
      ...(await getTeacherStudentSectionFilter(req.account)),
    };
  }
  const teacherFilter = req.account.role === "admin"
    ? {}
    : { department: req.account.department };
  const announcementFilter = req.account.role === "admin"
    ? {}
    : { $or: [{ department: null }, { department: req.account.department }] };
  const [students, teachers, announcements, featuredAnnouncement] = await Promise.all([
    Student.countDocuments(studentFilter),
    Teacher.countDocuments(teacherFilter),
    Announcement.countDocuments(announcementFilter),
    Announcement.findOne(announcementFilter)
      .select("category title body postedBy postedAt important department")
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  res.json({ students, teachers, announcements, featuredAnnouncement });
};
