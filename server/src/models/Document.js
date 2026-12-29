import mongoose from 'mongoose';
import { DOC_TYPES } from '../config/constants.js';

const documentSchema = new mongoose.Schema({
    applicationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Application',
        required: true,
    },
    type: {
        type: String,
        enum: DOC_TYPES ,
        required: true,
    },
    originalName: {
        type: String,
    },
    filePath: {
        type: String, // path to the file on disk
        required: true,
    },
    size: {
        type: Number,    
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
    detectedType: {
        type: String, // what the AI thinks the document really is
    },
    extracted: {
        type: mongoose.Schema.Types.Mixed,
    },
    confidence: {
        type: mongoose.Schema.Types.Mixed,
    },
    legible: {
        type: Boolean,
        default: null, // unknown until the AI has looked at it
    },
    tamperingSuspected: {
        type: Boolean,
        default: false,
    },
    aiNotes: {
        type: String,
    },
    status: {
        type: String,
        enum: ['pending', 'processing', 'completed', 'failed'],
        default: 'pending',
    },
    isCurrent: {
        type: Boolean,
        default: true,
    }
}, { timestamps: true });


documentSchema.index({ fileHash: 1 });
documentSchema.index(
    { applicationId: 1, type: 1 },
    {
        unique: true,
        partialFilterExpression: { isCurrent: true }
    }
);
documentSchema.index({ applicationId: 1, type: 1, version: -1 }); // For retrieving the latest version of a document

export const Document = mongoose.model('Document', documentSchema);
