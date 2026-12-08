const express = require("express");
const controller = require("../controllers/auditController");
const { requireAdmin, requireAuth } = require("../auth/middleware");

const router = express.Router();

router.get("/", requireAuth, requireAdmin, controller.listAuditLogs);

module.exports = router;
