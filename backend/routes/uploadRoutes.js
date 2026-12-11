import express from "express";
import upload from "../middleware/upload.js";
import authMiddleware from "../middleware/authMiddleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import uploadBufferToCloudinary from "../utils/uploadToCloudinary.js";

const router = express.Router();

router.use(authMiddleware);

router.post(
  "/file",
  upload.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file?.buffer) return res.status(400).json({ message: "No file uploaded" });
    const url = await uploadBufferToCloudinary(req.file.buffer, "devhub/uploads");
    return res.json({ url });
  })
);

export default router;
