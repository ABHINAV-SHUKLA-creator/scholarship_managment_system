import mongoose from 'mongoose';
import { SEVERITY } from '../config/constants.js';

const flagSchema = new mongoose.Schema({
    code: {
        type: String,
        required: true,
    },
    severity: {
        type: String,
        enum: Object.values(SEVERITY),
        required: true,
    },
    message: {
        type: String,
        required: true,
    },
    documentType: {
        type: String,
        default: null, // a "missing document" flag has no document
    },
    dismissed: {
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        reason: { type: String },
        at: { type: Date },
    }
}); 

const verificationReportSchema = new mongoose.Schema({
    applicationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Application',
        required: true,
        unique: true, // one report per application
    },
    flags: [flagSchema],
    eligibilityResult: {
        type: Boolean,
    },
    eligibilityChecks: [{ criterion: String, passed: Boolean, detail: String, _id: false }],
    overallConfidence: {
        type: Number,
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
