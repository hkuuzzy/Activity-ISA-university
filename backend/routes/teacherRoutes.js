const express = require("express");
const controller = require("../controllers/teacherController");
const { requireAdmin, requireAuth, requireTeacherOrAdmin } = require("../auth/middleware");

const router = express.Router();

router.use(requireAuth);
router.get("/", controller.getTeachers);
router.post("/", requireAdmin, controller.createTeacher);
router.put("/:id", requireTeacherOrAdmin, controller.updateTeacher);
router.delete("/:id", requireAdmin, controller.deleteTeacher);

module.exports = router;
