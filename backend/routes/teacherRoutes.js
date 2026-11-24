const express = require("express");
const controller = require("../controllers/teacherController");

const router = express.Router();

router.get("/", controller.getTeachers);
router.post("/", controller.createTeacher);
router.put("/:id", controller.updateTeacher);
router.delete("/:id", controller.deleteTeacher);

module.exports = router;
