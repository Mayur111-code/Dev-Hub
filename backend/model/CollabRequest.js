import mongoose from "mongoose";

const collabRequestSchema = new mongoose.Schema(
  {
    from: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    to: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    postId: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

collabRequestSchema.index({ from: 1, to: 1, postId: 1, status: 1 });

export default mongoose.models.CollabRequest || mongoose.model("CollabRequest", collabRequestSchema);
