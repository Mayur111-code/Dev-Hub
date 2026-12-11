import express from "express";
import {
  deleteNotification,
  getMyNotifications,
  getUnreadCount,
  markAllRead,
  markAsRead,
} from "../controllers/notificationController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/my", getMyNotifications);
router.get("/unread-count", getUnreadCount);
router.put("/read-all", markAllRead);
router.put("/read/:id", markAsRead);
router.delete("/delete/:id", deleteNotification);

export default router;
