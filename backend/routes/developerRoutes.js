import express from "express";
import {
  getAllDevelopers,
  getDeveloperProfile,
  getDeveloperSuggestions,
} from "../controllers/developerController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/all", getAllDevelopers);
router.get("/suggestions", authMiddleware, getDeveloperSuggestions);
router.get("/profile/:id", getDeveloperProfile);

export default router;
