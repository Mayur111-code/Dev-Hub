import express from "express";
import upload from "../middleware/upload.js";
import authMiddleware from "../middleware/authMiddleware.js";
import {
  followUser,
  getBookmarks,
  getFollowers,
  getFollowing,
  getUserById,
  toggleBookmark,
  unfollowUser,
  updateProfile,
} from "../controllers/userController.js";

const router = express.Router();

router.use(authMiddleware);

router.put("/update", upload.single("file"), updateProfile);
router.put("/follow/:id", followUser);
router.put("/unfollow/:id", unfollowUser);

router.get("/followers/:id", getFollowers);
router.get("/following/:id", getFollowing);

router.get("/bookmarks", getBookmarks);
router.put("/bookmarks/:postId", toggleBookmark);

router.get("/:id", getUserById);

export default router;
