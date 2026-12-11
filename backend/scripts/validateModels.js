import assert from "node:assert/strict";
import mongoose from "mongoose";
import User from "../model/User.js";
import Post from "../model/Post.js";
import Project from "../model/Project.js";
import Question from "../model/Question.js";
import Notification from "../model/Notification.js";
import CollabRequest from "../model/CollabRequest.js";
import { presentPost } from "../utils/postPopulation.js";
import { presentProject } from "../utils/projectPresenter.js";
import {
  clamp,
  emailPattern,
  escapeRegex,
  normalizeTags,
  safeHttpUrl,
  validatedHttpUrl,
} from "../utils/validation.js";

const id = new mongoose.Types.ObjectId();
const otherId = new mongoose.Types.ObjectId();

const validUser = new User({
  name: "Ada Lovelace",
  username: "ada.lovelace",
  email: "ada@example.com",
  password: "hashed-password",
  skills: ["JavaScript", "Algorithms"],
});
assert.equal(validUser.validateSync(), undefined, "valid user should pass schema validation");

const incompleteUser = new User({ name: "A", email: "not-an-email" });
assert.ok(incompleteUser.validateSync()?.errors.password, "a user without a password should be rejected");
assert.equal(emailPattern.test("not-an-email"), false, "controller email validation should reject malformed addresses");
assert.ok(!validUser.toJSON().password, "password must not be serialized");

const validPost = new Post({
  author: id,
  title: "Profiling React renders",
  content: "Use the profiler before optimizing.",
  kind: "post",
  tags: ["react", "performance"],
});
assert.equal(validPost.validateSync(), undefined, "valid post should pass schema validation");
assert.ok(new Post({ author: id, content: "x", kind: "unknown" }).validateSync()?.errors.kind, "invalid post kind should be rejected");

const validProject = new Project({
  owner: id,
  title: "Open source dashboard",
  description: "A project with enough detail to validate.",
  techStack: ["React", "Node.js"],
  status: "open",
  team: [id],
  teamSize: 3,
});
assert.equal(validProject.validateSync(), undefined, "valid project should pass schema validation");
assert.ok(new Project({ owner: id, title: "Bad", description: "Too short", status: "idea" }).validateSync()?.errors.status, "invalid project status should be rejected");

const validQuestion = new Question({
  author: id,
  title: "Why does this effect run twice?",
  body: "In development, the effect appears to run twice after mount.",
  tags: ["react"],
});
assert.equal(validQuestion.validateSync(), undefined, "valid question should pass schema validation");
assert.equal(validQuestion.acceptedAnswer, null, "new questions should have no accepted answer");

const validNotification = new Notification({
  user: id,
  sender: otherId,
  type: "answer",
  questionId: new mongoose.Types.ObjectId(),
});
assert.equal(validNotification.validateSync(), undefined, "valid notification should pass schema validation");
assert.ok(new Notification({ user: id, sender: otherId, type: "unknown" }).validateSync()?.errors.type, "unknown notification type should be rejected");

const validCollabRequest = new CollabRequest({
  from: id,
  to: otherId,
  postId: new mongoose.Types.ObjectId(),
});
assert.equal(validCollabRequest.validateSync(), undefined, "valid collaboration request should pass schema validation");
assert.equal(validCollabRequest.status, "pending", "collaboration requests should default to pending");

const presentedPost = presentPost({ toObject: () => ({ likes: [{ _id: id, name: "Ada" }] }) }, String(id));
assert.equal(presentedPost.viewerHasLiked, true, "presentPost should detect viewer likes");
assert.equal(presentedPost.likedUsers.length, 1, "presentPost should expose populated like users");

const presentedProject = presentProject({
  toObject: () => ({
    owner: { _id: otherId },
    requests: [{ user: { _id: id }, message: "I can help", status: "pending" }],
    likes: [{ _id: id }],
    comments: [],
  }),
}, String(id));
assert.equal(presentedProject.requests.length, 0, "private project requests should be hidden from non-owners");
assert.equal(presentedProject.viewerHasApplied, true, "viewer application state should be exposed");
assert.equal(presentedProject.viewerHasLiked, true, "viewer like state should be exposed");

assert.deepEqual(normalizeTags("React, #Node, react"), ["react", "node"]);
assert.equal(safeHttpUrl("javascript:alert(1)"), "");
assert.equal(safeHttpUrl("https://example.com/guide"), "https://example.com/guide");
assert.throws(() => validatedHttpUrl("ftp://example.com", "Link"), /must be a valid http or https URL/);
assert.equal(clamp("999", 1, 50, 10), 50);
assert.equal(escapeRegex("a.b"), "a\\.b");

console.log("Backend model, presenter, and validation checks passed.");
