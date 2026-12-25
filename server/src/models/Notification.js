//Notification: userId, title, body, read, channel.
import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({    
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    title: {
        type: String,
        required: true,
    },
    body: {
        type: String,
        required: true,
    },
    read: {
        type: Boolean,
        default: false,
    },
    channel: {
        type: String,
        enum: ['email', 'sms', 'in_app'],
        required: true,
    }
}, { timestamps: true });

notificationSchema.index({ userId: 1, read: 1 });

export const Notification = mongoose.model('Notification', notificationSchema);
