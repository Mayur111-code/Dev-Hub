import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    username: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
      maxlength: 30,
      match: [/^[a-z0-9._-]+$/, "Username can contain letters, numbers, dots, dashes and underscores"],
    },
    email: {
      type: String,
      unique: true,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 180,
    },
    password: { type: String, required: true, select: false },
    headline: { type: String, default: "", trim: true, maxlength: 120 },
    bio: { type: String, default: "", trim: true, maxlength: 500 },
    location: { type: String, default: "", trim: true, maxlength: 100 },
    website: { type: String, default: "", trim: true, maxlength: 500 },
    github: { type: String, default: "", trim: true, maxlength: 500 },
    linkedin: { type: String, default: "", trim: true, maxlength: 500 },
    avatar: { type: String, default: "" },
    coverImage: { type: String, default: "" },
    experience: { type: String, default: "", trim: true, maxlength: 1200 },
    skills: { type: [String], default: [] },
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    bookmarks: [{ type: mongoose.Schema.Types.ObjectId, ref: "Post", index: true }],
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index({ createdAt: -1 });
userSchema.index({ skills: 1 });
userSchema.index({ name: "text", username: "text", headline: "text", skills: "text" });

export default mongoose.models.User || mongoose.model("User", userSchema);
