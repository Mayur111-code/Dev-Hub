import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { globalSearch, searchUsers } from "../controllers/searchController.js";

const router = express.Router();

router.use(authMiddleware);
router.get("/", globalSearch);
router.get("/users", searchUsers);

export default router;
