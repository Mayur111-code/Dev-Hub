import express from "express";
import {
  acceptRequest,
  myRequests,
  rejectRequest,
  sendRequest,
} from "../controllers/collabController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);
router.post("/send", sendRequest);
router.put("/accept/:id", acceptRequest);
router.put("/reject/:id", rejectRequest);
router.get("/my", myRequests);

export default router;
