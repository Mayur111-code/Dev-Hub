import Project from "../model/Project.js";
import asyncHandler from "../utils/asyncHandler.js";
import createNotification from "../utils/createNotification.js";
import uploadBufferToCloudinary from "../utils/uploadToCloudinary.js";
import { notifyMentions } from "../utils/mentions.js";
import { publicUserFields } from "../utils/postPopulation.js";
import { presentProject } from "../utils/projectPresenter.js";
import {
  clamp,
  cleanText,
  escapeRegex,
  isValidId,
  normalizeList,
  validatedHttpUrl,
} from "../utils/validation.js";

const projectPopulation = [
  { path: "owner", select: publicUserFields },
  { path: "team", select: publicUserFields },
  { path: "requests.user", select: publicUserFields },
  { path: "comments.user", select: publicUserFields },
  { path: "likes", select: publicUserFields },
];

const populateProject = (document) => Project.populate(document, projectPopulation);

const parseProjectFields = (body = {}) => {
  const tags = body.tags !== undefined ? normalizeList(body.tags, 10, 30) : undefined;
  const techStack = body.techStack !== undefined
    ? normalizeList(body.techStack, 12, 30)
    : tags;
  const rolesRequired = body.rolesRequired !== undefined
    ? normalizeList(body.rolesRequired, 10, 40)
    : body.lookingFor !== undefined
      ? normalizeList(body.lookingFor, 10, 40)
      : undefined;

  return {
    title: body.title !== undefined ? cleanText(body.title, 140) : undefined,
    description: body.description !== undefined ? cleanText(body.description, 5000) : undefined,
    tags,
    techStack,
    rolesRequired,
    githubUrl: body.githubUrl !== undefined ? validatedHttpUrl(body.githubUrl, "GitHub URL") : undefined,
    liveUrl: body.liveUrl !== undefined ? validatedHttpUrl(body.liveUrl, "Live demo URL") : undefined,
    image: body.image !== undefined ? validatedHttpUrl(body.image, "Cover image URL") : undefined,
    teamSize: body.teamSize !== undefined ? clamp(body.teamSize, 1, 100, 1) : undefined,
    status: ["open", "in-progress", "completed"].includes(body.status) ? body.status : undefined,
  };
};

const assignProjectFields = (project, fields) => {
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined) project[key] = value;
  });
};

const buildProjectFilter = (query = {}) => {
  const and = [];

  if (query.q) {
    const regex = new RegExp(escapeRegex(cleanText(query.q, 100)), "i");
    and.push({ $or: [{ title: regex }, { description: regex }, { tags: regex }, { techStack: regex }] });
  }

  if (query.tag) {
    const tagRegex = new RegExp(`^${escapeRegex(cleanText(query.tag, 40))}$`, "i");
    and.push({ $or: [{ tags: tagRegex }, { techStack: tagRegex }] });
  }

  if (["open", "in-progress", "completed"].includes(query.status)) {
    and.push({ status: query.status });
  }

  if (query.owner && isValidId(query.owner)) {
    and.push({ owner: query.owner });
  }

  if (query.lookingFor === "true") {
    and.push({
      $expr: {
        $or: [
          { $gt: [{ $size: { $ifNull: ["$rolesRequired", []] } }, 0] },
          { $gt: ["$teamSize", { $size: { $ifNull: ["$team", []] } }] },
        ],
      },
    });
  }

  return and.length ? { $and: and } : {};
};

export const createProject = asyncHandler(async (req, res) => {
  const fields = parseProjectFields(req.body);
  const title = fields.title || "";
  const description = fields.description || "";

  if (title.length < 3) return res.status(400).json({ message: "Project title is too short" });
  if (description.length < 10) return res.status(400).json({ message: "Add a more detailed description" });

  if (req.file?.buffer) {
    fields.image = await uploadBufferToCloudinary(req.file.buffer, "devhub/projects");
  }

  const project = await Project.create({
    owner: req.user.id,
    title,
    description,
    tags: fields.tags || [],
    techStack: fields.techStack || fields.tags || [],
    rolesRequired: fields.rolesRequired || [],
    githubUrl: fields.githubUrl || "",
    liveUrl: fields.liveUrl || "",
    image: fields.image || "",
    teamSize: fields.teamSize || 1,
    status: fields.status || "open",
    team: [req.user.id],
  });

  await populateProject(project);
  return res.status(201).json({
    message: "Project created",
    project: presentProject(project, req.user.id),
  });
});

export const getAllProjects = asyncHandler(async (req, res) => {
  const filter = buildProjectFilter(req.query);
  const popular = req.query.sort === "popular";
  const page = req.query.page ? clamp(req.query.page, 1, 10000, 1) : 1;
  const limit = clamp(req.query.limit, 1, 50, 12);
  const skip = req.query.page ? (page - 1) * limit : 0;
  const effectiveLimit = req.query.page ? limit : 100;

  let projects;
  let total;

  if (popular) {
    const pipeline = [
      { $match: filter },
      {
        $addFields: {
          likeCount: { $size: { $ifNull: ["$likes", []] } },
          commentCount: { $size: { $ifNull: ["$comments", []] } },
        },
      },
      { $sort: { likeCount: -1, commentCount: -1, createdAt: -1 } },
      { $skip: skip },
      { $limit: effectiveLimit },
      { $project: { likeCount: 0, commentCount: 0 } },
    ];
    [projects, total] = await Promise.all([
      Project.aggregate(pipeline),
      Project.countDocuments(filter),
    ]);
    await Project.populate(projects, projectPopulation);
  } else {
    [projects, total] = await Promise.all([
      Project.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(effectiveLimit)
        .populate(projectPopulation)
        .lean(),
      Project.countDocuments(filter),
    ]);
  }

  const presented = projects.map((project) => presentProject(project, req.user.id));
  res.set("Cache-Control", "private, max-age=15");

  if (!req.query.page) return res.json(presented);

  return res.json({
    items: presented,
    page,
    limit,
    total,
    hasMore: skip + presented.length < total,
  });
});

export const getProjectById = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid project ID" });
  const project = await Project.findById(req.params.id)
    .populate(projectPopulation)
    .lean();
  if (!project) return res.status(404).json({ message: "Project not found" });
  return res.json(presentProject(project, req.user.id));
});

export const updateProject = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid project ID" });
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json({ message: "Project not found" });
  if (String(project.owner) !== String(req.user.id)) {
    return res.status(403).json({ message: "Only the project owner can edit it" });
  }

  const fields = parseProjectFields(req.body);
  if (req.file?.buffer) {
    fields.image = await uploadBufferToCloudinary(req.file.buffer, "devhub/projects");
  }
  assignProjectFields(project, fields);
  if (fields.teamSize !== undefined && fields.teamSize < project.team.length) {
    return res.status(400).json({ message: "Team size cannot be smaller than the current team" });
  }

  await project.save();
  await populateProject(project);
  return res.json({ message: "Project updated", project: presentProject(project, req.user.id) });
});

export const deleteProject = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid project ID" });
  const project = await Project.findById(req.params.id).select("owner").lean();
  if (!project) return res.status(404).json({ message: "Project not found" });
  if (String(project.owner) !== String(req.user.id)) {
    return res.status(403).json({ message: "Only the project owner can delete it" });
  }
  await Project.deleteOne({ _id: project._id });
  return res.json({ message: "Project deleted" });
});

export const applyToProject = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid project ID" });
  const userId = String(req.user.id);
  const message = cleanText(req.body?.message, 500);
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json({ message: "Project not found" });
  if (String(project.owner) === userId) {
    return res.status(400).json({ message: "You cannot apply to your own project" });
  }
  if (project.team.some((id) => String(id) === userId)) {
    return res.status(400).json({ message: "You are already on this team" });
  }
  if (project.requests.some((request) => String(request.user) === userId && request.status === "pending")) {
    return res.status(400).json({ message: "You already applied" });
  }
  if (project.team.length >= project.teamSize) {
    return res.status(400).json({ message: "This project team is full" });
  }

  project.requests.push({ user: req.user.id, message, status: "pending" });
  await project.save();

  await createNotification({
    user: project.owner,
    sender: userId,
    type: "collab_request",
    projectId: project._id,
  });

  await populateProject(project);
  return res.status(201).json({
    message: "Application sent",
    project: presentProject(project, userId),
  });
});

export const acceptRequest = asyncHandler(async (req, res) => {
  const { projectId, requestId } = req.params;
  if (!isValidId(projectId) || !isValidId(requestId)) {
    return res.status(400).json({ message: "Invalid identifier" });
  }
  const project = await Project.findById(projectId);
  if (!project) return res.status(404).json({ message: "Project not found" });
  if (String(project.owner) !== String(req.user.id)) {
    return res.status(403).json({ message: "Not allowed" });
  }

  const request = project.requests.id(requestId);
  if (!request) return res.status(404).json({ message: "Request not found" });
  if (request.status === "accepted") return res.status(400).json({ message: "Request already accepted" });
  if (project.team.length >= project.teamSize) {
    return res.status(400).json({ message: "This project team is full" });
  }

  request.status = "accepted";
  if (!project.team.some((id) => String(id) === String(request.user))) {
    project.team.push(request.user);
  }
  await project.save();

  await createNotification({
    user: request.user,
    sender: req.user.id,
    type: "collab_accepted",
    projectId: project._id,
  });

  await populateProject(project);
  return res.json({ message: "Request accepted", project: presentProject(project, req.user.id) });
});

export const rejectRequest = asyncHandler(async (req, res) => {
  const { projectId, requestId } = req.params;
  const project = await Project.findById(projectId);
  if (!project) return res.status(404).json({ message: "Project not found" });
  if (String(project.owner) !== String(req.user.id)) {
    return res.status(403).json({ message: "Not allowed" });
  }

  const request = project.requests.id(requestId);
  if (!request) return res.status(404).json({ message: "Request not found" });
  request.status = "rejected";
  await project.save();

  await populateProject(project);
  return res.json({ message: "Request rejected", project: presentProject(project, req.user.id) });
});

export const removeMember = asyncHandler(async (req, res) => {
  const { projectId, userId } = req.params;
  const project = await Project.findById(projectId);
  if (!project) return res.status(404).json({ message: "Project not found" });
  if (String(project.owner) !== String(req.user.id)) {
    return res.status(403).json({ message: "Not allowed" });
  }
  if (String(project.owner) === String(userId)) {
    return res.status(400).json({ message: "The owner cannot be removed" });
  }

  project.team = project.team.filter((id) => String(id) !== String(userId));
  await project.save();

  await createNotification({
    user: userId,
    sender: req.user.id,
    type: "removed_from_project",
    projectId: project._id,
  });

  await populateProject(project);
  return res.json({ message: "Member removed", project: presentProject(project, req.user.id) });
});

export const toggleProjectLike = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid project ID" });
  const userId = String(req.user.id);
  const project = await Project.findById(req.params.id).select("owner likes").lean();
  if (!project) return res.status(404).json({ message: "Project not found" });

  const alreadyLiked = (project.likes || []).some((id) => String(id) === userId);
  const operation = alreadyLiked
    ? { $pull: { likes: userId } }
    : { $addToSet: { likes: userId } };
  const updated = await Project.findByIdAndUpdate(req.params.id, operation, { new: true })
    .populate("likes", publicUserFields)
    .lean();

  if (!alreadyLiked) {
    await createNotification({
      user: project.owner,
      sender: userId,
      type: "project_like",
      projectId: project._id,
    });
  }

  return res.json({
    liked: !alreadyLiked,
    likeCount: updated?.likes?.length || 0,
    likes: updated?.likes || [],
  });
});

export const addProjectComment = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid project ID" });
  const text = cleanText(req.body?.text, 1200);
  if (!text) return res.status(400).json({ message: "Comment text is required" });

  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json({ message: "Project not found" });

  project.comments.push({ user: req.user.id, text });
  await project.save();
  await populateProject(project);

  await createNotification({
    user: project.owner,
    sender: req.user.id,
    type: "project_comment",
    projectId: project._id,
  });
  await notifyMentions({
    text,
    sender: req.user.id,
    projectId: project._id,
  });

  return res.status(201).json({
    message: "Comment added",
    project: presentProject(project, req.user.id),
  });
});

export const deleteProjectComment = asyncHandler(async (req, res) => {
  const { id, commentId } = req.params;
  const project = await Project.findById(id);
  if (!project) return res.status(404).json({ message: "Project not found" });
  const comment = project.comments.id(commentId);
  if (!comment) return res.status(404).json({ message: "Comment not found" });

  if (String(comment.user) !== String(req.user.id) && String(project.owner) !== String(req.user.id)) {
    return res.status(403).json({ message: "Not allowed" });
  }

  comment.deleteOne();
  await project.save();
  await populateProject(project);
  return res.json({ message: "Comment deleted", project: presentProject(project, req.user.id) });
});
