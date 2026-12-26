import mongoose from 'mongoose';
import { de } from 'zod/v4/locales';

const auditLogSchema = new mongoose.Schema({
    actorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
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

// An audit log must be append-only: block every kind of update or delete
auditLogSchema.pre(['updateOne', 'updateMany', 'findOneAndUpdate', 'deleteOne', 'deleteMany', 'findOneAndDelete'], function () {
    throw new Error('AuditLog is append-only');
});
export const AuditLog = mongoose.model('AuditLog', auditLogSchema); 
