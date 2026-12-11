import Question from "../model/Question.js";
import asyncHandler from "../utils/asyncHandler.js";
import createNotification from "../utils/createNotification.js";
import { notifyMentions } from "../utils/mentions.js";
import { publicUserFields } from "../utils/postPopulation.js";
import {
  clamp,
  cleanText,
  escapeRegex,
  isValidId,
  normalizeTags,
} from "../utils/validation.js";

const questionPopulation = [
  { path: "author", select: publicUserFields },
  { path: "answers.author", select: publicUserFields },
];

const populateQuestion = (document) => Question.populate(document, questionPopulation);

const presentQuestion = (question, viewerId) => {
  if (!question) return question;
  const raw = typeof question.toObject === "function" ? question.toObject() : question;
  const viewer = String(viewerId || "");

  return {
    ...raw,
    answerCount: raw.answers?.length || 0,
    voteCount: raw.votes?.length || 0,
    viewerHasVoted: Boolean(
      viewer && (raw.votes || []).some((id) => String(id?._id || id) === viewer)
    ),
    answers: (raw.answers || []).map((answer) => ({
      ...answer,
      voteCount: answer.votes?.length || 0,
      viewerHasVoted: Boolean(
        viewer && (answer.votes || []).some((id) => String(id?._id || id) === viewer)
      ),
    })),
  };
};

export const getQuestions = asyncHandler(async (req, res) => {
  const { q, tag, unanswered, status } = req.query;
  const page = clamp(req.query.page, 1, 10000, 1);
  const limit = clamp(req.query.limit, 1, 50, 10);
  const requestedSort = req.query.sort === "most_answered" ? "answered" : req.query.sort;
  const sort = ["latest", "popular", "answered", "unanswered"].includes(requestedSort)
    ? requestedSort
    : "latest";

  const and = [];
  if (q) {
    const regex = new RegExp(escapeRegex(cleanText(q, 100)), "i");
    and.push({ $or: [{ title: regex }, { body: regex }, { tags: regex }] });
  }
  if (tag) and.push({ tags: cleanText(tag, 40).replace(/^#/, "").toLowerCase() });
  if (unanswered === "true" || status === "unanswered" || sort === "unanswered") {
    and.push({ "answers.0": { $exists: false } });
  }
  if (status === "solved") and.push({ acceptedAnswer: { $exists: true, $ne: null } });
  const match = and.length ? { $and: and } : {};

  const sortStage = sort === "popular"
    ? { voteCount: -1, answerCount: -1, createdAt: -1 }
    : sort === "answered" || sort === "unanswered"
      ? { answerCount: sort === "answered" ? -1 : 1, createdAt: -1 }
      : { createdAt: -1 };

  const [items, total] = await Promise.all([
    Question.aggregate([
      { $match: match },
      {
        $addFields: {
          voteCount: { $size: { $ifNull: ["$votes", []] } },
          answerCount: { $size: { $ifNull: ["$answers", []] } },
        },
      },
      { $sort: sortStage },
      { $skip: (page - 1) * limit },
      { $limit: limit },
      { $project: { voteCount: 0, answerCount: 0 } },
    ]),
    Question.countDocuments(match),
  ]);

  await populateQuestion(items);
  res.set("Cache-Control", "private, max-age=15");
  return res.json({
    items: items.map((question) => presentQuestion(question, req.user.id)),
    page,
    limit,
    total,
    hasMore: (page - 1) * limit + items.length < total,
  });
});

export const getQuestionById = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid question ID" });
  const question = await Question.findByIdAndUpdate(
    req.params.id,
    { $inc: { views: 1 } },
    { new: true }
  );
  if (!question) return res.status(404).json({ message: "Question not found" });
  await populateQuestion(question);
  return res.json(presentQuestion(question, req.user.id));
});

export const createQuestion = asyncHandler(async (req, res) => {
  const title = cleanText(req.body?.title, 180);
  const body = cleanText(req.body?.body, 12000);
  const tags = normalizeTags(req.body?.tags, 6, 28);

  if (title.length < 10) return res.status(400).json({ message: "Write a descriptive title (10+ characters)" });
  if (body.length < 20) return res.status(400).json({ message: "Add more detail to your question (20+ characters)" });
  if (!tags.length) return res.status(400).json({ message: "Add at least one programming tag" });

  const question = await Question.create({
    author: req.user.id,
    title,
    body,
    tags,
  });

  await populateQuestion(question);
  await notifyMentions({
    text: `${title}\n${body}`,
    sender: req.user.id,
    questionId: question._id,
  });

  return res.status(201).json({
    message: "Question published",
    question: presentQuestion(question, req.user.id),
  });
});

export const updateQuestion = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid question ID" });
  const question = await Question.findById(req.params.id);
  if (!question) return res.status(404).json({ message: "Question not found" });
  if (String(question.author) !== String(req.user.id)) {
    return res.status(403).json({ message: "Only the author can edit this question" });
  }

  if (req.body?.title !== undefined) question.title = cleanText(req.body.title, 180);
  if (req.body?.body !== undefined) question.body = cleanText(req.body.body, 12000);
  if (req.body?.tags !== undefined) question.tags = normalizeTags(req.body.tags, 6, 28);
  await question.save();

  await populateQuestion(question);
  return res.json({ message: "Question updated", question: presentQuestion(question, req.user.id) });
});

export const deleteQuestion = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid question ID" });
  const question = await Question.findById(req.params.id).select("author").lean();
  if (!question) return res.status(404).json({ message: "Question not found" });
  if (String(question.author) !== String(req.user.id)) {
    return res.status(403).json({ message: "Only the author can delete this question" });
  }
  await Question.deleteOne({ _id: question._id });
  return res.json({ message: "Question deleted" });
});

export const toggleQuestionVote = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid question ID" });
  const userId = String(req.user.id);
  const question = await Question.findById(req.params.id).select("votes").lean();
  if (!question) return res.status(404).json({ message: "Question not found" });

  const voted = (question.votes || []).some((id) => String(id) === userId);
  const updated = await Question.findByIdAndUpdate(
    req.params.id,
    voted ? { $pull: { votes: userId } } : { $addToSet: { votes: userId } },
    { new: true }
  ).select("votes").lean();

  return res.json({
    voted: !voted,
    voteCount: updated?.votes?.length || 0,
    votes: updated?.votes || [],
  });
});

export const addAnswer = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid question ID" });
  const body = cleanText(req.body?.body, 12000);
  if (body.length < 10) return res.status(400).json({ message: "Write a more useful answer (10+ characters)" });

  const question = await Question.findById(req.params.id);
  if (!question) return res.status(404).json({ message: "Question not found" });

  question.answers.push({ author: req.user.id, body });
  await question.save();
  await populateQuestion(question);

  await createNotification({
    user: question.author,
    sender: req.user.id,
    type: "answer",
    questionId: question._id,
  });
  await notifyMentions({
    text: body,
    sender: req.user.id,
    questionId: question._id,
  });

  return res.status(201).json({
    message: "Answer posted",
    question: presentQuestion(question, req.user.id),
  });
});

export const voteAnswer = asyncHandler(async (req, res) => {
  const { id, answerId } = req.params;
  const userId = String(req.user.id);
  const question = await Question.findById(id);
  if (!question) return res.status(404).json({ message: "Question not found" });

  const answer = question.answers.id(answerId);
  if (!answer) return res.status(404).json({ message: "Answer not found" });

  const voted = answer.votes.some((vote) => String(vote) === userId);
  if (voted) answer.votes.pull(userId);
  else answer.votes.push(userId);
  await question.save();
  await populateQuestion(question);

  return res.json({
    voted: !voted,
    voteCount: answer.votes.length,
    question: presentQuestion(question, userId),
  });
});

export const acceptAnswer = asyncHandler(async (req, res) => {
  const { id, answerId } = req.params;
  const question = await Question.findById(id);
  if (!question) return res.status(404).json({ message: "Question not found" });
  if (String(question.author) !== String(req.user.id)) {
    return res.status(403).json({ message: "Only the question author can accept an answer" });
  }

  const answer = question.answers.id(answerId);
  if (!answer) return res.status(404).json({ message: "Answer not found" });

  question.acceptedAnswer = answer._id;
  question.answers.forEach((item) => {
    item.isAccepted = String(item._id) === String(answer._id);
  });
  await question.save();
  await populateQuestion(question);

  await createNotification({
    user: answer.author,
    sender: req.user.id,
    type: "accepted_answer",
    questionId: question._id,
  });

  return res.json({
    message: "Answer accepted",
    question: presentQuestion(question, req.user.id),
  });
});

export const deleteAnswer = asyncHandler(async (req, res) => {
  const { id, answerId } = req.params;
  const question = await Question.findById(id);
  if (!question) return res.status(404).json({ message: "Question not found" });

  const answer = question.answers.id(answerId);
  if (!answer) return res.status(404).json({ message: "Answer not found" });
  if (String(answer.author) !== String(req.user.id) && String(question.author) !== String(req.user.id)) {
    return res.status(403).json({ message: "Not allowed" });
  }

  if (String(question.acceptedAnswer) === String(answerId)) {
    question.acceptedAnswer = null;
  }
  answer.deleteOne();
  await question.save();
  await populateQuestion(question);

  return res.json({ message: "Answer deleted", question: presentQuestion(question, req.user.id) });
});
