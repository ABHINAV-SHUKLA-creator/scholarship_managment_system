import { Router } from "express";
import { listMine, markRead, markAllRead } from "../controllers/notificationController.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.use(protect);

router.get("/", listMine);
router.patch("/read-all", markAllRead); // must stay above "/:notificationId"
router.patch("/:notificationId", markRead);

export default router;
