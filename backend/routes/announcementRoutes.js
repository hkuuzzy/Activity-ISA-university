const express = require("express");
const controller = require("../controllers/announcementController");

const router = express.Router();

router.get("/", controller.getAnnouncements);
router.post("/", controller.createAnnouncement);
router.put("/:id", controller.updateAnnouncement);
router.delete("/:id", controller.deleteAnnouncement);

module.exports = router;
