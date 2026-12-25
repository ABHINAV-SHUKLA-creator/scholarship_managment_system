import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema({
    applicationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Application',
        required: true,
    },
    type: {
        type: String,
        enum: ['id', 'address', 'income', 'academic'],
        required: true,
    },
    filePath: {
        type: String,
        required: true,
    },
    fileHash: {
        type: String,
        required: true,
    },
    mimeType: {
        type: String,
        required: true,
    },
    version: {
        type: Number,
        default: 1,
    },
    extracted: {
        type: Map,
        of: mongoose.Schema.Types.Mixed,
    },
    confidence: {
        type: Number,
        default: 0,
    },
    legible: {
        type: Boolean,
        default: false,
    },
    status: {
        type: String,
        enum: ['pending', 'processing', 'completed', 'failed'],
        default: 'pending',
    },
    isCurrent: {
        type: Boolean,
        default: false,
    }
}, { timestamps: true });

documentSchema.index({ applicationId: 1, type: 1, version: -1 });

export const Document = mongoose.model('Document', documentSchema);
