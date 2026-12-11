import express from "express";
import {
  addComment,
  createPost,
  deleteComment,
  deletePost,
  getFeed,
  getPostById,
  getPosts,
  getPostsByUser,
  getTrendingTags,
  likePost,
  updateComment,
  updatePost,
} from "../controllers/postController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import upload from "../middleware/upload.js";

const router = express.Router();

router.use(authMiddleware);

router.post("/create", upload.single("file"), createPost);
router.put("/update/:id", upload.single("file"), updatePost);
router.delete("/delete/:id", deletePost);

router.get("/all", getPosts);
router.get("/feed", getFeed);
router.get("/tags/trending", getTrendingTags);
router.get("/user/:id", getPostsByUser);

router.put("/like/:id", likePost);
router.put("/comment/:id", addComment);
router.put("/comment/:id/:commentId", updateComment);
router.delete("/comment/:id/:commentId", deleteComment);

router.get("/:id", getPostById);

export default router;
