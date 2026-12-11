import CollabRequest from "../model/CollabRequest.js";
import Post from "../model/Post.js";
import User from "../model/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import createNotification from "../utils/createNotification.js";
import { isValidId } from "../utils/validation.js";

export const sendRequest = asyncHandler(async (req, res) => {
  const { postId, to } = req.body || {};
  if (!isValidId(postId) || !isValidId(to)) {
    return res.status(400).json({ message: "Invalid collaboration request" });
  }
  if (String(to) === String(req.user.id)) {
    return res.status(400).json({ message: "You cannot collaborate with yourself" });
  }

  const [postExists, userExists] = await Promise.all([
    Post.exists({ _id: postId }),
    User.exists({ _id: to }),
  ]);
  if (!postExists || !userExists) return res.status(404).json({ message: "Post or developer not found" });

  const existing = await CollabRequest.findOne({
    from: req.user.id,
    to,
    postId,
    status: "pending",
  }).lean();
  if (existing) return res.json({ message: "Request already sent", request: existing });

  const request = await CollabRequest.create({
    from: req.user.id,
    to,
    postId,
  });

  await createNotification({
    user: to,
    sender: req.user.id,
    type: "collab_request",
    postId,
  });

  return res.status(201).json({ message: "Request sent", request });
});

export const acceptRequest = asyncHandler(async (req, res) => {
  const request = await CollabRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: "Request not found" });
  if (String(request.to) !== String(req.user.id)) {
    return res.status(403).json({ message: "Not allowed" });
  }

  request.status = "accepted";
  await request.save();

  await createNotification({
    user: request.from,
    sender: req.user.id,
    type: "collab_accepted",
    postId: request.postId,
  });

  return res.json({ message: "Request accepted", request });
});

export const rejectRequest = asyncHandler(async (req, res) => {
  const request = await CollabRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: "Request not found" });
  if (String(request.to) !== String(req.user.id)) {
    return res.status(403).json({ message: "Not allowed" });
  }

  request.status = "rejected";
  await request.save();
  return res.json({ message: "Request rejected", request });
});

export const myRequests = asyncHandler(async (req, res) => {
  const requests = await CollabRequest.find({ to: req.user.id })
    .populate("from", "name username avatar headline skills")
    .populate("postId", "title content")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return res.json(requests);
});
