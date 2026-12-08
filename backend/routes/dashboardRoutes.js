const express = require("express");
const controller = require("../controllers/dashboardController");
const { requireAuth } = require("../auth/middleware");

const router = express.Router();

router.get("/", requireAuth, controller.getDashboard);

module.exports = router;
