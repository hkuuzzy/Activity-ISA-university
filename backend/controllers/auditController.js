const { AuditLog } = require("../models");
const { getPagination } = require("../utils/pagination");

exports.listAuditLogs = async (req, res) => {
  const { page, pageSize, skip } = getPagination(req.query);
  const limit = Math.min(pageSize, 100);
  const [items, total] = await Promise.all([
    AuditLog.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(),
  ]);
  res.json({ items, total, page, pageSize: limit, pageCount: Math.ceil(total / limit) });
};
