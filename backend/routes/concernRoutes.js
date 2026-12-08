const express = require("express");
const controller = require("../controllers/concernController");
const { requireAuth, requireTeacherOrAdmin } = require("../auth/middleware");

const router = express.Router();

router.use(requireAuth);
router.get("/", controller.listConcerns);
router.post("/", controller.createConcern);
router.patch("/:id/respond", requireTeacherOrAdmin, controller.respondToConcern);

module.exports = router;
