import mongoose from 'mongoose';

const deficiencySchema = new mongoose.Schema({
    applicationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Application',
        required: true,
    },
    type: {
        type: String, 
        required: true,
    },
    documentType: {
        type: String,
        default: 'null',
    },
    message: {
        type: String,
        required: true,
    },
    source: {
        type: String,
        enum: ['ai', 'officer'],
        required: true,
    },
    raisedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null, // null = raised by the AI
    },
    status: {
        type: String,
        enum: ['open', 'resolved'],
        default: 'open',
    },
    raisedAt: {
        type: Date,
        default: Date.now,
    },
    resolvedAt: {
        type: Date,
    }
}); 
deficiencySchema.index({ applicationId: 1, status: 1 });
export const Deficiency = mongoose.model('Deficiency', deficiencySchema);
