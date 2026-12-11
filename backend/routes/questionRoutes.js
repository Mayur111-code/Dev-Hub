import express from "express";
import {
  acceptAnswer,
  addAnswer,
  createQuestion,
  deleteAnswer,
  deleteQuestion,
  getQuestionById,
  getQuestions,
  toggleQuestionVote,
  updateQuestion,
  voteAnswer,
} from "../controllers/questionController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", getQuestions);
router.post("/", createQuestion);

router.put("/:id/vote", toggleQuestionVote);
router.put("/:id", updateQuestion);
router.delete("/:id", deleteQuestion);

router.post("/:id/answers", addAnswer);
router.put("/:id/answers/:answerId/vote", voteAnswer);
router.put("/:id/answers/:answerId/accept", acceptAnswer);
router.delete("/:id/answers/:answerId", deleteAnswer);

router.get("/:id", getQuestionById);

export default router;
