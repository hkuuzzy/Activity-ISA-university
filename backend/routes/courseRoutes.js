const express = require("express");
const controller = require("../controllers/courseController");
const { requireAuth, requireTeacherOrAdmin } = require("../auth/middleware");

const router = express.Router();

router.get("/", controller.listCourses);
router.use(requireAuth, requireTeacherOrAdmin);
router.post("/", controller.createCourse);
router.put("/:id", controller.renameCourse);
router.delete("/:id", controller.deleteCourse);

module.exports = router;
