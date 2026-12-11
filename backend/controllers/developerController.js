import mongoose from "mongoose";
import User from "../model/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import { clamp, cleanText, escapeRegex, isValidId } from "../utils/validation.js";

export const getAllDevelopers = asyncHandler(async (req, res) => {
  const { search, skill } = req.query;
  const page = req.query.page ? clamp(req.query.page, 1, 10000, 1) : 1;
  const limit = clamp(req.query.limit, 1, 50, 20);
  const match = {};

  if (search) {
    const regex = new RegExp(escapeRegex(cleanText(search, 100)), "i");
    match.$or = [
      { name: regex },
      { username: regex },
      { headline: regex },
      { skills: regex },
    ];
  }
  if (skill) match.skills = new RegExp(escapeRegex(cleanText(skill, 50)), "i");

  const pipeline = [
    { $match: match },
    { $addFields: { followerCount: { $size: { $ifNull: ["$followers", []] } } } },
    { $sort: { followerCount: -1, createdAt: -1 } },
    { $skip: req.query.page ? (page - 1) * limit : 0 },
    { $limit: req.query.page ? limit : 100 },
    {
      $project: {
        name: 1,
        username: 1,
        avatar: 1,
        headline: 1,
        bio: 1,
        location: 1,
        skills: 1,
        followers: 1,
        following: 1,
        createdAt: 1,
        followerCount: 1,
      },
    },
  ];

  const [developers, total] = await Promise.all([
    User.aggregate(pipeline),
    User.countDocuments(match),
  ]);

  if (!req.query.page) return res.json(developers);

  return res.json({
    items: developers,
    page,
    limit,
    total,
    hasMore: (page - 1) * limit + developers.length < total,
  });
});

export const getDeveloperProfile = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid developer ID" });
  const developer = await User.findById(req.params.id)
    .select("name username avatar headline bio location website github linkedin coverImage experience skills followers following createdAt")
    .lean();
  if (!developer) return res.status(404).json({ message: "Developer not found" });
  return res.json(developer);
});

export const getDeveloperSuggestions = asyncHandler(async (req, res) => {
  const me = await User.findById(req.user.id).select("following").lean();
  const excluded = [...(me?.following || []), new mongoose.Types.ObjectId(String(req.user.id))];

  const suggestions = await User.aggregate([
    { $match: { _id: { $nin: excluded } } },
    { $addFields: { followerCount: { $size: { $ifNull: ["$followers", []] } } } },
    { $sort: { skills: 1, followerCount: -1, createdAt: -1 } },
    { $limit: 8 },
    {
      $project: {
        name: 1,
        username: 1,
        avatar: 1,
        headline: 1,
        skills: 1,
        followerCount: 1,
      },
    },
  ]);
  return res.json(suggestions);
});
