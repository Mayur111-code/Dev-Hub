import mongoose from "mongoose";

const answerSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, required: true, trim: true, maxlength: 12000 },
    votes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    isAccepted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const questionSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    body: { type: String, required: true, trim: true, maxlength: 12000 },
    tags: { type: [String], default: [], index: true },
    votes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    answers: [answerSchema],
    acceptedAnswer: { type: mongoose.Schema.Types.ObjectId, default: null },
    views: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

questionSchema.index({ createdAt: -1 });
questionSchema.index({ tags: 1, createdAt: -1 });
questionSchema.index({ title: "text", body: "text", tags: "text" });

export default mongoose.models.Question || mongoose.model("Question", questionSchema);
