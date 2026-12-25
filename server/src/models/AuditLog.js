//AuditLog: actorId, action, entity, entityId, before, after, reason, timestamp. This is append-only, so expose no update or delete

import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
    actorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    action: {
        type: String,
        required: true,
    },
    entity: {
        type: String,
        required: true,
    },
    entityId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
    },
    before: {
        type: mongoose.Schema.Types.Mixed,
    },
    after: {
        type: mongoose.Schema.Types.Mixed,
    },
    reason: {
        type: String,
    },
    timestamp: {
        type: Date,
        default: Date.now,
    }
});
export const AuditLog = mongoose.model('AuditLog', auditLogSchema); 
