//Deficiency: applicationId, type, message, source (ai | officer), status (open | resolved), raisedAt, resolvedAt.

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
    message: {
        type: String,
        required: true,
    },
    source: {
        type: String,
        enum: ['ai', 'officer'],
        required: true,
    },
    status: {
        type: String,
        enum: ['open', 'resolved'],
        required: true,
    },
    raisedAt: {
        type: Date,
        default: Date.now,
    },
    resolvedAt: {
        type: Date,
    }
}); 

export const Deficiency = mongoose.model('Deficiency', deficiencySchema);
