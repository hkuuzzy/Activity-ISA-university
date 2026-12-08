const express = require("express");
const controller = require("../controllers/sectionController");
const { requireAdmin, requireAuth } = require("../auth/middleware");

const router = express.Router();

router.get("/", controller.listSections);
router.use(requireAuth);
router.post("/", requireAdmin, controller.createSection);
router.delete("/:id", requireAdmin, controller.deleteSection);

module.exports = router;
