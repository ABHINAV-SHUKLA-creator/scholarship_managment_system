import asyncHandler from "express-async-handler";
import Notification from "../models/notificationModel.js";
import ApiError from "../utils/ApiError.js";

/**
 * @desc    List all notifications for the current user
 * @route   GET /api/notifications
 * @access  Private
 */
const listMine = asyncHandler(async (req, res) => {
    const { userId } = req.user;
    const notifications = await Notification.find({ user: userId }).sort({ createdAt: -1 });
    
    res.status(200).json({ success: true, data: notifications });
});

/**
 * @desc    Mark a notification as read
 * @route   PATCH /api/notifications/:notificationId
 * @access  Private
 */
const markRead = asyncHandler(async (req, res) => {
    const { userId } = req.user;
    const { notificationId } = req.params;
    const notification = await Notification.findOne({ _id: notificationId, user: userId });

    if (!notification) {
        throw new ApiError(404, "Notification not found");
    }
    notification.isRead = true;
    await notification.save();

    res.status(200).json({ success: true, message: "Notification marked as read" });
});

export { listMine, markRead };
