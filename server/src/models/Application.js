import mongoose from "mongoose"

const statusHistorySchema = new mongoose.Schema({
    from: {
        type: String,
        enum: ['draft','submitted', 'under_review', 'shortlisted', 'approved', 'rejected'],
        required: true,
    },
    to: {
        type: String,
        enum: ['draft','submitted', 'under_review', 'shortlisted', 'approved', 'rejected'],
        required: true,
    },
    by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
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
        firstName: { type: String, required: true },
        lastName: { type: String, required: true },
        dob: { type: Date, required: true },
        gender: { type: String, enum: ['male', 'female', 'other'], required: true },
        phone: { type: String, required: true },
        address: { type: String, required: true },
    },
    categoryDetails: {
        category: { type: String, enum: ['general', 'OBC', 'SC', 'ST'], required: true }
    },
    income: {
        type: Number,
        required: true,
    },
    academicDetails: {
        marks: { type: Number, required: true },
        university: { type: String, required: true },
        programme: { type: String, required: true },
    },
    status: {
        type: String,
        enum: ['draft','submitted', 'under_review', 'shortlisted', 'approved', 'rejected'],
        default: 'draft',
    },
    statusHistory: [statusHistorySchema],
    score: {
        type: Number,   
        default: 0,
    },
    scoreBreakdown: {
        acedemicScore: { type: Number, default: 0 },
        incomeScore: { type: Number, default: 0 },
        categoryScore: { type: Number, default: 0 },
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

applicationSchema.index({ status: 1 });
applicationSchema.index({ applicantId: 1 });
applicationSchema.index({ applicantId: 1, cycleYear: 1 }, { unique: true });

export const Application = mongoose.model('Application', applicationSchema);
