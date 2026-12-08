const express = require("express");
const controller = require("../controllers/reportController");
const { requireAuth, requireTeacherOrAdmin } = require("../auth/middleware");

const router = express.Router();

router.use(requireAuth, requireTeacherOrAdmin);
router.get("/students.csv", controller.exportStudents);
router.get("/teachers.csv", controller.exportTeachers);

module.exports = router;
