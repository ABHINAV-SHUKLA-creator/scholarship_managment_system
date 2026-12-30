import mongoose from 'mongoose';

const deficiencySchema = new mongoose.Schema({
    applicationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Application',
        required: true,
    },
    documentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Document',
        default: null,
    },
    submissionVersion: {
        type: Number,
        required: true,
        default: 0,
        min: 0,
    },
    type: {
        type: String, 
        required: true,
    },
    documentType: {
        type: String,
        default: null,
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
deficiencySchema.index({
    applicationId: 1,
    submissionVersion: 1,
    status: 1,
});
deficiencySchema.index({ applicationId: 1, status: 1 });
deficiencySchema.index(
    {
        applicationId: 1,
        submissionVersion: 1,
        documentId: 1,
        source: 1,
    },
    {
        unique: true,
        partialFilterExpression: {
            documentId: { $type: 'objectId' },
            source: 'ai',
            status: 'open',
        },
    }
);
export const Deficiency = mongoose.model('Deficiency', deficiencySchema);
