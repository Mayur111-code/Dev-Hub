import express from "express";
import { getOverview } from "../controllers/metaController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/overview", authMiddleware, getOverview);

export default router;
