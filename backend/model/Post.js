import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, trim: true, maxlength: 1200 },
    parentId: { type: mongoose.Schema.Types.ObjectId, default: null },
  },
  { timestamps: true }
);

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, default: "", trim: true, maxlength: 160 },
    content: { type: String, default: "", trim: true, maxlength: 12000 },
    kind: { type: String, enum: ["post", "resource"], default: "post", index: true },
    link: { type: String, default: "" },
    tags: { type: [String], default: [], index: true },
    image: { type: String, default: "" },
    video: { type: String, default: "" },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    comments: [commentSchema],
  },
  { timestamps: true }
);

postSchema.index({ createdAt: -1 });
postSchema.index({ createdAt: -1, tags: 1 });
postSchema.index({ title: "text", content: "text", tags: "text" });

export default mongoose.models.Post || mongoose.model("Post", postSchema);
