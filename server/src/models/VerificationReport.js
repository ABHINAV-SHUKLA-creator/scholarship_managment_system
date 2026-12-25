//VerificationReport: applicationId, flags[] (code, severity, message, documentId), eligibilityResult, overallConfidence, recommendation (pass | deficiency | needs_review), generatedAt

import mongoose from 'mongoose';

const flagSchema = new mongoose.Schema({
    code: {
        type: String,
        required: true,
    },
    severity: {
        type: String,
        enum: ['low', 'medium', 'high'],
        required: true,
    },
    message: {
        type: String,
        required: true,
    },
    documentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Document',
        required: true,
    }
}); 

const verificationReportSchema = new mongoose.Schema({
    applicationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Application',
        required: true,
    },
    flags: [flagSchema],
    eligibilityResult: {
        type: Boolean,
        required: true,
    },
    overallConfidence: {
        type: Number,
        required: true,
    },
    recommendation: {
        type: String,
        enum: ['pass', 'deficiency', 'needs_review'],
        required: true,
    },
    generatedAt: {
        type: Date,
        default: Date.now,
    }
}); 

export const VerificationReport = mongoose.model('VerificationReport', verificationReportSchema);
