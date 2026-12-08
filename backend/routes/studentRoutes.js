const express = require("express");
const controller = require("../controllers/studentController");
const { requireAdmin, requireAuth, requireTeacherOrAdmin } = require("../auth/middleware");

const router = express.Router();

router.use(requireAuth);
router.get("/", controller.getStudents);
router.post("/", requireAdmin, controller.createStudent);
router.put("/:id", controller.updateStudent);
router.delete("/:id", requireTeacherOrAdmin, controller.deleteStudent);

module.exports = router;
