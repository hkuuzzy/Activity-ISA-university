const { AuditLog } = require("../models");

async function recordAudit(actor, action, entityType, entityId, details = {}) {
  await AuditLog.create({
    actorId: String(actor._id),
    actorName: actor.name,
    actorRole: actor.role,
    action,
    entityType,
    entityId: String(entityId),
    details,
  });
}

module.exports = { recordAudit };
