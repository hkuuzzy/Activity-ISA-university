const express = require("express");
const controller = require("../controllers/announcementController");
const { requireAuth, requireTeacherOrAdmin } = require("../auth/middleware");

const router = express.Router();

router.use(requireAuth);
router.get("/", controller.getAnnouncements);
router.post("/", requireTeacherOrAdmin, controller.createAnnouncement);
router.post("/:id/read", controller.markAsRead);
router.put("/:id", requireTeacherOrAdmin, controller.updateAnnouncement);
router.delete("/:id", requireTeacherOrAdmin, controller.deleteAnnouncement);

module.exports = router;
