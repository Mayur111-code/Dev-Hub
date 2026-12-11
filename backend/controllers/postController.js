import Post from "../model/Post.js";
import Question from "../model/Question.js";
import User from "../model/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import createNotification from "../utils/createNotification.js";
import uploadBufferToCloudinary from "../utils/uploadToCloudinary.js";
import { notifyMentions } from "../utils/mentions.js";
import { populatePosts, presentPost } from "../utils/postPopulation.js";
import {
  clamp,
  cleanText,
  escapeRegex,
  extractHashtags,
  isValidId,
  normalizeTags,
  toObjectId,
  validatedHttpUrl,
} from "../utils/validation.js";

const parseMediaFields = (body = {}) => ({
  image: body.image !== undefined ? validatedHttpUrl(body.image, "Image URL") : "",
  video: body.video !== undefined ? validatedHttpUrl(body.video, "Video URL") : "",
  link: body.link !== undefined ? validatedHttpUrl(body.link, "Resource URL") : "",
});

const populateOne = async (post, viewerId) => {
  await populatePosts(post);
  return presentPost(post, viewerId);
};

const buildFeedMatch = async (req) => {
  const { q, tag, kind, author, following } = req.query;
  const match = {};

  if (q) {
    const regex = new RegExp(escapeRegex(cleanText(q, 100)), "i");
    match.$or = [{ title: regex }, { content: regex }, { tags: regex }];
  }

  if (tag) match.tags = cleanText(tag, 40).replace(/^#/, "").toLowerCase();
  if (["post", "resource"].includes(kind)) match.kind = kind;

  if (author) {
    if (!isValidId(author)) {
      const error = new Error("Invalid author ID");
      error.statusCode = 400;
      throw error;
    }
    match.author = toObjectId(author);
  }

  if (following === "true") {
    const me = await User.findById(req.user.id).select("following").lean();
    const ids = [...new Set([...(me?.following || []), req.user.id])]
      .map(toObjectId)
      .filter(Boolean);
    match.author = { $in: ids };
  }

  return match;
};

export const getFeed = asyncHandler(async (req, res) => {
  const page = clamp(req.query.page, 1, 10000, 1);
  const limit = clamp(req.query.limit, 1, 50, 10);
  const sort = ["latest", "popular", "trending"].includes(req.query.sort)
    ? req.query.sort
    : "latest";

  const match = await buildFeedMatch(req);
  const sortStage = sort === "latest"
    ? { createdAt: -1 }
    : sort === "popular"
      ? { likeCount: -1, createdAt: -1 }
      : { engagement: -1, createdAt: -1 };

  const [items, total] = await Promise.all([
    Post.aggregate([
      { $match: match },
      {
        $addFields: {
          likeCount: { $size: { $ifNull: ["$likes", []] } },
          commentCount: { $size: { $ifNull: ["$comments", []] } },
        },
      },
      { $addFields: { engagement: { $add: ["$likeCount", { $multiply: ["$commentCount", 2] }] } } },
      { $sort: sortStage },
      { $skip: (page - 1) * limit },
      { $limit: limit },
      { $project: { likeCount: 0, commentCount: 0, engagement: 0 } },
    ]),
    Post.countDocuments(match),
  ]);

  await populatePosts(items);
  res.set("Cache-Control", "private, max-age=15");
  return res.json({
    items: items.map((post) => presentPost(post, req.user.id)),
    page,
    limit,
    total,
    hasMore: (page - 1) * limit + items.length < total,
  });
});

export const getPosts = asyncHandler(async (req, res) => {
  const posts = await Post.find()
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  await populatePosts(posts);
  res.set("Cache-Control", "private, max-age=15");
  return res.json(posts.map((post) => presentPost(post, req.user.id)));
});

export const getPostsByUser = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid user ID" });
  const posts = await Post.find({ author: req.params.id })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  await populatePosts(posts);
  return res.json(posts.map((post) => presentPost(post, req.user.id)));
});

export const getPostById = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid post ID" });
  const post = await Post.findById(req.params.id).lean();
  if (!post) return res.status(404).json({ message: "Post not found" });
  return res.json(await populateOne(post, req.user.id));
});

export const getTrendingTags = asyncHandler(async (req, res) => {
  const [postTags, questionTags] = await Promise.all([
    Post.aggregate([
      { $unwind: "$tags" },
      { $group: { _id: "$tags", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 20 },
    ]),
    Question.aggregate([
      { $unwind: "$tags" },
      { $group: { _id: "$tags", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 20 },
    ]),
  ]);

  const counts = new Map();
  [...postTags, ...questionTags].forEach(({ _id, count }) => {
    if (_id) counts.set(_id, (counts.get(_id) || 0) + count);
  });

  return res.json(
    [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([tag, count]) => ({ tag, count }))
  );
});

export const createPost = asyncHandler(async (req, res) => {
  const content = cleanText(req.body?.content, 12000);
  const title = cleanText(req.body?.title, 160);
  const kind = req.body?.kind === "resource" ? "resource" : "post";
  const { image, video, link } = parseMediaFields(req.body);
  const tags = req.body?.tags !== undefined
    ? normalizeTags(req.body.tags)
    : [...new Set([...normalizeTags(req.body?.tags), ...extractHashtags(content)])];

  if (!content && !image && !video && !link) {
    return res.status(400).json({ message: "Add content, a resource link, or an attachment" });
  }
  if (kind === "resource" && !link) {
    return res.status(400).json({ message: "Add a valid resource URL" });
  }

  let uploadedImage = image;
  let uploadedVideo = video;
  if (req.file?.buffer) {
    const url = await uploadBufferToCloudinary(req.file.buffer, "devhub/posts");
    if (req.file.mimetype?.startsWith("video/")) uploadedVideo = url;
    else uploadedImage = url;
  }

  const post = await Post.create({
    author: req.user.id,
    title,
    content,
    kind,
    link,
    tags: tags.length ? tags : extractHashtags(content),
    image: uploadedImage,
    video: uploadedVideo,
  });

  await notifyMentions({
    text: `${title}\n${content}`,
    sender: req.user.id,
    postId: post._id,
  });

  return res.status(201).json({
    message: "Post created",
    post: await populateOne(post, req.user.id),
  });
});

export const updatePost = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid post ID" });
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });
  if (String(post.author) !== String(req.user.id)) {
    return res.status(403).json({ message: "You can only edit your own posts" });
  }

  const body = req.body || {};
  const media = parseMediaFields(body);

  if (body.content !== undefined) post.content = cleanText(body.content, 12000);
  if (body.title !== undefined) post.title = cleanText(body.title, 160);
  if (body.tags !== undefined) post.tags = normalizeTags(body.tags);
  else if (body.content !== undefined) post.tags = extractHashtags(post.content);
  if (body.kind !== undefined) post.kind = body.kind === "resource" ? "resource" : "post";
  if (body.link !== undefined) post.link = media.link;
  if (body.image !== undefined) post.image = media.image;
  if (body.video !== undefined) post.video = media.video;

  if (req.file?.buffer) {
    const url = await uploadBufferToCloudinary(req.file.buffer, "devhub/posts");
    if (req.file.mimetype?.startsWith("video/")) {
      post.video = url;
      post.image = "";
    } else {
      post.image = url;
      post.video = "";
    }
  }

  if (!post.content && !post.image && !post.video && !post.link) {
    return res.status(400).json({ message: "A post cannot be empty" });
  }

  await post.save();
  await notifyMentions({
    text: `${post.title}\n${post.content}`,
    sender: req.user.id,
    postId: post._id,
  });

  return res.json({ message: "Post updated", post: await populateOne(post, req.user.id) });
});

export const deletePost = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid post ID" });
  const post = await Post.findById(req.params.id).select("author").lean();
  if (!post) return res.status(404).json({ message: "Post not found" });
  if (String(post.author) !== String(req.user.id)) {
    return res.status(403).json({ message: "You can only delete your own posts" });
  }

  await Promise.all([
    Post.deleteOne({ _id: post._id }),
    User.updateMany({}, { $pull: { bookmarks: post._id } }),
  ]);
  return res.json({ message: "Post deleted" });
});

export const likePost = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid post ID" });
  const userId = String(req.user.id);
  const post = await Post.findById(req.params.id).select("author likes").lean();
  if (!post) return res.status(404).json({ message: "Post not found" });

  const alreadyLiked = (post.likes || []).some((id) => String(id) === userId);
  const operation = alreadyLiked
    ? { $pull: { likes: userId } }
    : { $addToSet: { likes: userId } };

  const updated = await Post.findByIdAndUpdate(req.params.id, operation, { new: true });
  await populatePosts(updated);

  if (!alreadyLiked) {
    await createNotification({
      user: post.author,
      sender: userId,
      type: "like",
      postId: post._id,
    });
  }

  return res.json({
    message: alreadyLiked ? "Like removed" : "Post liked",
    liked: !alreadyLiked,
    post: presentPost(updated, userId),
  });
});

export const addComment = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid post ID" });
  const text = cleanText(req.body?.text, 1200);
  if (!text) return res.status(400).json({ message: "Comment text is required" });

  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });

  const parentId = req.body?.parentId;
  const parent = parentId && isValidId(parentId)
    ? post.comments.id(parentId)
    : null;
  if (parentId && !parent) return res.status(400).json({ message: "Parent comment not found" });

  post.comments.push({
    user: req.user.id,
    text,
    parentId: parent ? parent._id : null,
  });
  await post.save();
  await populatePosts(post);

  const recipients = new Set();
  if (String(post.author) !== String(req.user.id)) {
    recipients.add(String(post.author));
    await createNotification({
      user: post.author,
      sender: req.user.id,
      type: "comment",
      postId: post._id,
    });
  }

  if (parent && String(parent.user) !== String(req.user.id) && !recipients.has(String(parent.user))) {
    recipients.add(String(parent.user));
    await createNotification({
      user: parent.user,
      sender: req.user.id,
      type: "reply",
      postId: post._id,
    });
  }

  await notifyMentions({
    text,
    sender: req.user.id,
    postId: post._id,
  });

  return res.status(201).json({
    message: "Comment added",
    post: presentPost(post, req.user.id),
  });
});

export const updateComment = asyncHandler(async (req, res) => {
  const { id, commentId } = req.params;
  const text = cleanText(req.body?.text, 1200);
  if (!text) return res.status(400).json({ message: "Comment text is required" });

  const post = await Post.findById(id);
  if (!post) return res.status(404).json({ message: "Post not found" });
  const comment = post.comments.id(commentId);
  if (!comment) return res.status(404).json({ message: "Comment not found" });
  if (String(comment.user) !== String(req.user.id)) {
    return res.status(403).json({ message: "You can only edit your own comments" });
  }

  comment.text = text;
  await post.save();
  await populatePosts(post);
  return res.json({ message: "Comment updated", post: presentPost(post, req.user.id) });
});

export const deleteComment = asyncHandler(async (req, res) => {
  const { id, commentId } = req.params;
  const post = await Post.findById(id);
  if (!post) return res.status(404).json({ message: "Post not found" });
  const comment = post.comments.id(commentId);
  if (!comment) return res.status(404).json({ message: "Comment not found" });

  const canDelete = String(comment.user) === String(req.user.id) ||
    String(post.author) === String(req.user.id);
  if (!canDelete) return res.status(403).json({ message: "Not allowed" });

  comment.deleteOne();
  await post.save();
  await populatePosts(post);
  return res.json({ message: "Comment deleted", post: presentPost(post, req.user.id) });
});
