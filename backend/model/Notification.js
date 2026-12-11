import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: [
        "like",
        "comment",
        "reply",
        "mention",
        "follow",
        "answer",
        "accepted_answer",
        "project_like",
        "project_comment",
        "collab_request",
        "collab_accepted",
        "removed_from_project",
      ],
      required: true,
    },
    postId: { type: mongoose.Schema.Types.ObjectId, ref: "Post" },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project" },
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: "Question" },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

export default mongoose.models.Notification || mongoose.model("Notification", notificationSchema);
