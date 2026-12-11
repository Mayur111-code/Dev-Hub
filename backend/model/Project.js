import mongoose from "mongoose";

const projectCommentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, trim: true, maxlength: 1200 },
  },
  { timestamps: true }
);

const projectSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    techStack: { type: [String], default: [], index: true },
    rolesRequired: { type: [String], default: [] },
    tags: { type: [String], default: [], index: true },
    githubUrl: { type: String, default: "" },
    liveUrl: { type: String, default: "" },
    image: { type: String, default: "" },
    team: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    teamSize: { type: Number, required: true, min: 1, max: 100, default: 1 },
    requests: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        message: { type: String, trim: true, maxlength: 500 },
        status: {
          type: String,
          enum: ["pending", "accepted", "rejected"],
          default: "pending",
        },
      },
    ],
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    comments: [projectCommentSchema],
    status: {
      type: String,
      enum: ["open", "in-progress", "completed"],
      default: "open",
      index: true,
    },
  },
  { timestamps: true }
);

projectSchema.index({ createdAt: -1 });
projectSchema.index({ title: "text", description: "text", tags: "text", techStack: "text" });

export default mongoose.models.Project || mongoose.model("Project", projectSchema);
