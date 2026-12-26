import { Notification } from "../models/Notification.js";

// A failed notification must never break the main flow either.
const notify = async (userId, title, body, channel = "in_app") => {
    try {
        return await Notification.create({ userId, title, body, channel });
    } catch (err) {
        console.error("Notification failed:", err.message);
        return null;
    }
};

export { notify };
