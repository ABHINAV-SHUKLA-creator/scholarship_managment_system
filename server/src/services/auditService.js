import { AuditLog } from "../models/AuditLog.js";

// Auditing must never break the request that triggered it, so errors are only logged.
const auditLog = async ({ actorId = null, action, entity, entityId, before, after, reason }) => {
    try {
        await AuditLog.create({ actorId, action, entity, entityId, before, after, reason });
    } catch (err) {
        console.error("Audit log failed:", err.message);
    }
};

export { auditLog };
