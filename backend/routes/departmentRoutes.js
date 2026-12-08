const express = require("express");
const controller = require("../controllers/departmentController");
const { requireAdmin, requireAuth } = require("../auth/middleware");

const router = express.Router();

router.get("/", controller.listDepartments);
router.use(requireAuth, requireAdmin);
router.post("/", controller.createDepartment);
router.put("/:id", controller.renameDepartment);
router.delete("/:id", controller.deleteDepartment);

module.exports = router;
