import User from "../model/User.js";
import Post from "../model/Post.js";
import asyncHandler from "../utils/asyncHandler.js";
import createNotification from "../utils/createNotification.js";
import uploadBufferToCloudinary from "../utils/uploadToCloudinary.js";
import { populatePosts, presentPost } from "../utils/postPopulation.js";
import {
  cleanText,
  isValidId,
  normalizeList,
  safeHttpUrl,
} from "../utils/validation.js";

const usernamePattern = /^[a-z0-9._-]{3,30}$/;

export const updateProfile = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const updates = {};

  if (body.name !== undefined) {
    const name = cleanText(body.name, 80);
    if (name.length < 2) return res.status(400).json({ message: "Name is too short" });
    updates.name = name;
  }

  if (body.username !== undefined) {
    const username = cleanText(body.username, 30).toLowerCase();
    if (username && !usernamePattern.test(username)) {
      return res.status(400).json({ message: "Use 3–30 letters, numbers, dots, dashes or underscores" });
    }
    if (username) {
      const taken = await User.exists({ username, _id: { $ne: req.user.id } });
      if (taken) return res.status(409).json({ message: "Username is already taken" });
    }
    updates.username = username || undefined;
  }

  const textFields = {
    headline: 120,
    bio: 500,
    location: 100,
    experience: 1200,
  };

  Object.entries(textFields).forEach(([field, maxLength]) => {
    if (body[field] !== undefined) updates[field] = cleanText(body[field], maxLength);
  });

  const urlFields = ["website", "github", "linkedin", "avatar", "coverImage"];
  urlFields.forEach((field) => {
    if (body[field] !== undefined) updates[field] = safeHttpUrl(body[field]);
  });

  if (body.skills !== undefined) updates.skills = normalizeList(body.skills, 20, 40);

  if (req.file?.buffer) {
    updates.avatar = await uploadBufferToCloudinary(req.file.buffer, "devhub/avatars");
  }

  if (updates.username === undefined) delete updates.username;

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!user) return res.status(404).json({ message: "User not found" });
  return res.json({ message: "Profile updated", user });
});

export const getUserById = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid user ID" });
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  return res.json(user);
});

export const followUser = asyncHandler(async (req, res) => {
  const meId = String(req.user.id);
  const targetId = String(req.params.id);

  if (!isValidId(targetId)) return res.status(400).json({ message: "Invalid user ID" });
  if (meId === targetId) return res.status(400).json({ message: "You cannot follow yourself" });

  const target = await User.findById(targetId).select("followers").lean();
  if (!target) return res.status(404).json({ message: "User not found" });

  const alreadyFollowing = (target.followers || []).some((id) => String(id) === meId);

  const [, updatedTarget] = await Promise.all([
    User.findByIdAndUpdate(meId, { $addToSet: { following: targetId } }),
    User.findByIdAndUpdate(
      targetId,
      { $addToSet: { followers: meId } },
      { new: true }
    ).select("followers"),
  ]);

  if (!alreadyFollowing) {
    await createNotification({
      user: targetId,
      sender: meId,
      type: "follow",
    });
  }

  return res.json({
    message: alreadyFollowing ? "Already following" : "Following",
    following: true,
    followersCount: updatedTarget?.followers?.length || 0,
  });
});

export const unfollowUser = asyncHandler(async (req, res) => {
  const meId = String(req.user.id);
  const targetId = String(req.params.id);

  if (!isValidId(targetId)) return res.status(400).json({ message: "Invalid user ID" });
  if (meId === targetId) return res.status(400).json({ message: "You cannot unfollow yourself" });

  const [updatedTarget] = await Promise.all([
    User.findByIdAndUpdate(
      targetId,
      { $pull: { followers: meId } },
      { new: true }
    ).select("followers"),
    User.findByIdAndUpdate(meId, { $pull: { following: targetId } }),
  ]);

  return res.json({
    message: "Unfollowed",
    following: false,
    followersCount: updatedTarget?.followers?.length || 0,
  });
});

export const getFollowers = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid user ID" });
  const user = await User.findById(req.params.id)
    .populate("followers", "name username avatar headline skills")
    .select("followers")
    .lean();
  if (!user) return res.status(404).json({ message: "User not found" });
  return res.json(user.followers || []);
});

export const getFollowing = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid user ID" });
  const user = await User.findById(req.params.id)
    .populate("following", "name username avatar headline skills")
    .select("following")
    .lean();
  if (!user) return res.status(404).json({ message: "User not found" });
  return res.json(user.following || []);
});

export const getBookmarks = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select("bookmarks").lean();
  if (!user) return res.status(404).json({ message: "User not found" });

  const posts = await Post.find({ _id: { $in: user.bookmarks || [] } })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  await populatePosts(posts);
  return res.json(posts.map((post) => presentPost(post, req.user.id)));
});

export const toggleBookmark = asyncHandler(async (req, res) => {
  const postId = String(req.params.postId);
  if (!isValidId(postId)) return res.status(400).json({ message: "Invalid post ID" });

  const postExists = await Post.exists({ _id: postId });
  if (!postExists) return res.status(404).json({ message: "Post not found" });

  const user = await User.findById(req.user.id).select("bookmarks").lean();
  const ids = (user?.bookmarks || []).map(String);
  const bookmarked = ids.includes(postId);
  const operation = bookmarked
    ? { $pull: { bookmarks: postId } }
    : { $addToSet: { bookmarks: postId } };

  await User.findByIdAndUpdate(req.user.id, operation);
  const nextIds = bookmarked
    ? ids.filter((id) => id !== postId)
    : [...ids, postId];

  return res.json({ bookmarked: !bookmarked, bookmarkIds: nextIds });
});
