import User from "../model/User.js";
import Post from "../model/Post.js";
import Project from "../model/Project.js";
import Question from "../model/Question.js";
import asyncHandler from "../utils/asyncHandler.js";
import { populatePosts, presentPost, publicUserFields } from "../utils/postPopulation.js";
import { presentProject } from "../utils/projectPresenter.js";
import { clamp, cleanText, escapeRegex } from "../utils/validation.js";

export const globalSearch = asyncHandler(async (req, res) => {
  const query = cleanText(req.query.q, 100);
  const limit = clamp(req.query.limit, 1, 20, 5);

  if (!query) {
    return res.json({ query, users: [], posts: [], projects: [], questions: [] });
  }

  const regex = new RegExp(escapeRegex(query), "i");
  const [users, posts, projects, questions] = await Promise.all([
    User.find({
      $or: [
        { name: regex },
        { username: regex },
        { headline: regex },
        { skills: regex },
      ],
    })
      .select("name username avatar headline skills followers createdAt")
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean(),
    Post.find({ $or: [{ title: regex }, { content: regex }, { tags: regex }] })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean(),
    Project.find({
      $or: [{ title: regex }, { description: regex }, { tags: regex }, { techStack: regex }],
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean(),
    Question.find({ $or: [{ title: regex }, { body: regex }, { tags: regex }] })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean(),
  ]);

  await Promise.all([
    populatePosts(posts),
    Project.populate(projects, { path: "owner", select: publicUserFields }),
    Question.populate(questions, { path: "author", select: publicUserFields }),
  ]);

  res.set("Cache-Control", "private, max-age=15");
  return res.json({
    query,
    users,
    posts: posts.map((post) => presentPost(post, req.user.id)),
    projects: projects.map((project) => presentProject(project, req.user.id)),
    questions,
  });
});

// Backward-compatible alias for older clients that expect a user array.
export const searchUsers = asyncHandler(async (req, res) => {
  const query = cleanText(req.query.q, 100);
  if (!query) return res.json([]);
  const regex = new RegExp(escapeRegex(query), "i");
  const users = await User.find({
    $or: [{ name: regex }, { username: regex }, { skills: regex }, { headline: regex }],
  })
    .select("name username avatar headline skills")
    .limit(20)
    .lean();
  return res.json(users);
});
