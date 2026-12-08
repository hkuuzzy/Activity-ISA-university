const express = require("express");
const controller = require("../controllers/profileChangeController");
const { requireAuth, requireTeacherOrAdmin } = require("../auth/middleware");

const router = express.Router();

router.use(requireAuth);
router.get("/", controller.listRequests);
router.post("/", controller.createRequest);
router.patch("/:id/review", requireTeacherOrAdmin, controller.reviewRequest);

module.exports = router;
