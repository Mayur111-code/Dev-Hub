import express from "express";
import {
  acceptRequest,
  addProjectComment,
  applyToProject,
  createProject,
  deleteProject,
  deleteProjectComment,
  getAllProjects,
  getProjectById,
  rejectRequest,
  removeMember,
  toggleProjectLike,
  updateProject,
} from "../controllers/projectController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import upload from "../middleware/upload.js";

const router = express.Router();

router.use(authMiddleware);

router.post("/create", upload.single("file"), createProject);
router.get("/all", getAllProjects);
router.put("/update/:id", upload.single("file"), updateProject);
router.delete("/delete/:id", deleteProject);

router.post("/apply/:id", applyToProject);
router.put("/accept/:projectId/:requestId", acceptRequest);
router.put("/reject/:projectId/:requestId", rejectRequest);
router.delete("/remove-member/:projectId/:userId", removeMember);

router.put("/like/:id", toggleProjectLike);
router.post("/comment/:id", addProjectComment);
router.delete("/comment/:id/:commentId", deleteProjectComment);

router.get("/:id", getProjectById);

export default router;
