import mongoose from "mongoose";
import User from "../model/User.js";
import Post from "../model/Post.js";
import Project from "../model/Project.js";
import Question from "../model/Question.js";
import asyncHandler from "../utils/asyncHandler.js";
import { populatePosts, presentPost, publicUserFields } from "../utils/postPopulation.js";
import { presentProject } from "../utils/projectPresenter.js";

const tagGroups = async () => {
  const [posts, questions, projects, skills] = await Promise.all([
    Post.aggregate([
      { $unwind: "$tags" },
      { $group: { _id: { $toLower: "$tags" }, count: { $sum: 1 } } },
    ]),
    Question.aggregate([
      { $unwind: "$tags" },
      { $group: { _id: { $toLower: "$tags" }, count: { $sum: 1 } } },
    ]),
    Project.aggregate([
      { $unwind: "$techStack" },
      { $group: { _id: { $toLower: "$techStack" }, count: { $sum: 1 } } },
    ]),
    User.aggregate([
      { $unwind: "$skills" },
      { $group: { _id: { $toLower: "$skills" }, count: { $sum: 1 } } },
    ]),
  ]);

  const counts = new Map();
  [...posts, ...questions, ...projects, ...skills].forEach(({ _id, count }) => {
    const tag = String(_id || "").trim().toLowerCase();
    if (tag) counts.set(tag, (counts.get(tag) || 0) + count);
  });

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([tag, count]) => ({ tag, count }));
};

const engagementPipeline = (sortByComments = false, limit = 5) => [
  {
    $addFields: {
      likeCount: { $size: { $ifNull: ["$likes", []] } },
      commentCount: { $size: { $ifNull: ["$comments", []] } },
    },
  },
  {
    $addFields: {
      engagement: { $add: ["$likeCount", { $multiply: ["$commentCount", 2] }] },
    },
  },
  { $sort: sortByComments ? { commentCount: -1, engagement: -1, createdAt: -1 } : { engagement: -1, createdAt: -1 } },
  { $limit: limit },
  { $project: { likeCount: 0, commentCount: 0, engagement: 0 } },
];

export const getOverview = asyncHandler(async (req, res) => {
  const viewerId = String(req.user.id);
  const viewerObjectId = new mongoose.Types.ObjectId(viewerId);
  const me = await User.findById(viewerId).select("following skills").lean();
  const excluded = [
    viewerObjectId,
    ...(me?.following || []).map((id) => new mongoose.Types.ObjectId(String(id))),
  ];

  const [
    developerCount,
    postCount,
    projectCount,
    questionCount,
    answerAggregate,
    tags,
    popularDevelopers,
    suggestedDevelopers,
    newMembers,
    popularPosts,
    popularDiscussions,
    featuredProjects,
    popularQuestions,
  ] = await Promise.all([
    User.countDocuments(),
    Post.countDocuments(),
    Project.countDocuments(),
    Question.countDocuments(),
    Question.aggregate([
      { $group: { _id: null, count: { $sum: { $size: { $ifNull: ["$answers", []] } } } } },
    ]),
    tagGroups(),
    User.aggregate([
      { $addFields: { followerCount: { $size: { $ifNull: ["$followers", []] } } } },
      { $sort: { followerCount: -1, createdAt: -1 } },
      { $limit: 5 },
      {
        $project: {
          name: 1, username: 1, avatar: 1, headline: 1,
          skills: 1, followerCount: 1,
        },
      },
    ]),
    User.aggregate([
      { $match: { _id: { $nin: excluded } } },
      { $addFields: { followerCount: { $size: { $ifNull: ["$followers", []] } } } },
      { $sort: { followerCount: -1, createdAt: -1 } },
      { $limit: 5 },
      {
        $project: {
          name: 1, username: 1, avatar: 1, headline: 1,
          skills: 1, followerCount: 1,
        },
      },
    ]),
    User.find()
      .select("name username avatar headline skills createdAt")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Post.aggregate(engagementPipeline(false, 5)),
    Post.aggregate(engagementPipeline(true, 4)),
    Project.find()
      .sort({ createdAt: -1 })
      .limit(4)
      .populate("owner", publicUserFields)
      .lean(),
    Question.aggregate([
      {
        $addFields: {
          voteCount: { $size: { $ifNull: ["$votes", []] } },
          answerCount: { $size: { $ifNull: ["$answers", []] } },
        },
      },
      { $sort: { answerCount: -1, voteCount: -1, createdAt: -1 } },
      { $limit: 5 },
      { $project: { voteCount: 0, answerCount: 0 } },
    ]),
  ]);

  await Promise.all([
    populatePosts(popularPosts),
    populatePosts(popularDiscussions),
    Question.populate(popularQuestions, { path: "author", select: publicUserFields }),
  ]);

  res.set("Cache-Control", "private, max-age=30");
  return res.json({
    stats: {
      developers: developerCount,
      posts: postCount,
      projects: projectCount,
      questions: questionCount,
      answers: answerAggregate[0]?.count || 0,
    },
    trendingTags: tags,
    recommendedTopics: tags.slice(0, 6),
    popularDevelopers,
    suggestedDevelopers,
    newMembers,
    popularPosts: popularPosts.map((post) => presentPost(post, viewerId)),
    popularDiscussions: popularDiscussions.map((post) => presentPost(post, viewerId)),
    featuredProjects: featuredProjects.map((project) => presentProject(project, viewerId)),
    popularQuestions,
  });
});
