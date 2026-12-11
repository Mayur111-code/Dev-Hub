import Notification from "../model/Notification.js";
import asyncHandler from "../utils/asyncHandler.js";
import { publicUserFields } from "../utils/postPopulation.js";

const notificationPopulation = [
  { path: "sender", select: publicUserFields },
  { path: "postId", select: "title content" },
  { path: "projectId", select: "title" },
  { path: "questionId", select: "title" },
];

export const getMyNotifications = asyncHandler(async (req, res) => {
  const list = await Notification.find({ user: req.user.id })
    .populate(notificationPopulation)
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.set("Cache-Control", "private, max-age=10");
  return res.json(list);
});

export const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await Notification.countDocuments({ user: req.user.id, isRead: false });
  return res.json({ count });
});

export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: { isRead: true } },
    { new: true }
  ).lean();

  if (!notification) return res.status(404).json({ message: "Notification not found" });
  return res.json({ message: "Notification marked as read" });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { user: req.user.id, isRead: false },
    { $set: { isRead: true } }
  );
  return res.json({ message: "All notifications marked as read" });
});

export const deleteNotification = asyncHandler(async (req, res) => {
  const result = await Notification.deleteOne({ _id: req.params.id, user: req.user.id });
  if (!result.deletedCount) return res.status(404).json({ message: "Notification not found" });
  return res.json({ message: "Notification deleted" });
});
