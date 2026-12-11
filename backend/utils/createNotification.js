import Notification from "../model/Notification.js";

/**
 * Create one notification for a user. Self-notifications are ignored.
 */
const createNotification = async ({
  user,
  sender,
  type,
  postId = null,
  projectId = null,
  questionId = null,
}) => {
  try {
    if (!user || !sender || user.toString() === sender.toString()) return null;

    return await Notification.create({
      user,
      sender,
      type,
      postId,
      projectId,
      questionId,
    });
  } catch (error) {
    console.error("Notification error:", error.message);
    return null;
  }
};

export default createNotification;
