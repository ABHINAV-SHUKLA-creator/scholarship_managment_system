import {asyncHandler} from "../utils/asyncHandler.js";
import {Notification} from "../models/notificationModel.js";
import ApiError from "../utils/ApiError.js";

/**
 * @desc    List all notifications for the current user
 * @route   GET /api/notifications
 * @access  Private
 */
const listMine = asyncHandler(async (req, res) => {
    const notifications = await Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(100);
    const unreadCount = await Notification.countDocuments({ userId: req.user._id, read: false });

    res.status(200).json({ success: true, data: notifications, unreadCount });
});

/**
 * @desc    Mark a notification as read
 * @route   PATCH /api/notifications/:notificationId
 * @access  Private
 */
const markRead = asyncHandler(async (req, res) => {
    const { notificationId } = req.params;
    const notification = await Notification.findOne({ _id: notificationId, userId: req.user._id });

    if (!notification) {
        throw new ApiError(404, "Notification not found");
    }
    notification.Read = true;
    await notification.save();

    res.status(200).json({ success: true, message: "Notification marked as read" });
});

/**
 * @desc    Mark all notifications as read
 * @route   PATCH /api/notifications/read-all
 * @access  Private
 */
const markAllRead = asyncHandler(async (req, res) => {
    const result = await Notification.updateMany({ userId: req.user._id, read: false }, { read: true });
    res.status(200).json({ success: true, message: "All notifications marked as read", updated: result.modifiedCount });
});

export { listMine, markRead, markAllRead };
