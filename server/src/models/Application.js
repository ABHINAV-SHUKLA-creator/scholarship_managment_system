import mongoose from "mongoose"
import { STATUS } from "../config/constants.js";

const statusHistorySchema = new mongoose.Schema({
    from: {
        type: String,
        enum: Object.values(STATUS),
        default: null,
    },
    to: {
        type: String,
        enum: Object.values(STATUS),
        required: true,
    },
    by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
    at: {
        type: Date,
        default: Date.now,
    },
    reason: {
        type: String,
        default: '',
        trim: true,
    }
},{_id:false}); 

const applicationSchema = new mongoose.Schema({
    applicantId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    personalDetails: {
        firstName: { type: String, trim: true },
        lastName: { type: String, trim: true },
        dob: { type: Date },
        gender: { type: String, enum: ['male', 'female', 'other'] },
        phone: { type: String },
        address: { type: String },
    },
    categoryDetails: {
        category: { type: String, enum: ['general', 'OBC', 'SC', 'ST'] },
        isPwD: { type: Boolean, default: false },
        isPVTG: { type: Boolean, default: false },
    },
    income: {
        type: Number,
        min: 0,
    },
    academicDetails: {
        marks: { type: Number, min: 0, max: 100 }, // percentage
        university: { type: String },
        programme: { type: String, enum: ['MPhil', 'PhD'] },
        institution: { type: String },
    },
    status: {
        type: String,
        enum: Object.values(STATUS),
        default: STATUS.DRAFT,
    },
    statusHistory: [statusHistorySchema],
    score: {
        type: Number,   
        default: 0,
    },
    scoreBreakdown: {
        type: mongoose.Schema.Types.Mixed, // e.g. { marks: 70, female: 5, pwd: 0, pvtg: 0 }
    },
    manualOverride: {
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        reason: { type: String },
        at: { type: Date },
    },
    submissionVersion: {
        type: Number,
        default: 0,
        min: 0,
    },
    verificationQueuedVersion: {
        type: Number,
        default: 0,
        min: 0,
    },
    verificationClaimedAt: {
        type: Date,
        default: null,
    },
    rank: {
        type: Number,
        default: null,
    },
    submittedAt: {
        type: Date,
        default: null,
    },
    cycleYear: {
        type: Number,
        required: true,
    }
},{timestamps: true});

applicationSchema.index({ status: 1, rank: 1 });
applicationSchema.index({ applicantId: 1, cycleYear: 1 }, { unique: true });

export const Application = mongoose.model('Application', applicationSchema);
