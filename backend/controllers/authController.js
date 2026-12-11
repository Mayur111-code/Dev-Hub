import crypto from "node:crypto";
import User from "../model/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import asyncHandler from "../utils/asyncHandler.js";
import uploadBufferToCloudinary from "../utils/uploadToCloudinary.js";
import { cleanText, emailPattern, safeHttpUrl, slugify } from "../utils/validation.js";

const signToken = (user) => {
  if (!process.env.JWT_SECRET) {
    const error = new Error("Authentication is not configured");
    error.statusCode = 500;
    throw error;
  }

  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

const uniqueUsername = async (name, email) => {
  const base = slugify(name) || slugify(email.split("@")[0]) || "developer";

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const candidate = attempt === 0
      ? base
      : `${base}.${crypto.randomBytes(2).toString("hex")}`;
    const exists = await User.exists({ username: candidate });
    if (!exists) return candidate;
  }

  return `${base}.${crypto.randomBytes(4).toString("hex")}`;
};

export const register = asyncHandler(async (req, res) => {
  const name = cleanText(req.body?.name, 80);
  const email = cleanText(req.body?.email, 180).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const avatar = req.file?.buffer
    ? await uploadBufferToCloudinary(req.file.buffer, "devhub/avatars")
    : safeHttpUrl(req.body?.avatar);

  if (name.length < 2) return res.status(400).json({ message: "Enter your full name" });
  if (!emailPattern.test(email)) return res.status(400).json({ message: "Enter a valid email address" });
  if (password.length < 8) return res.status(400).json({ message: "Password must be at least 8 characters" });

  const exists = await User.exists({ email });
  if (exists) return res.status(409).json({ message: "An account with this email already exists" });

  const hashed = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    username: await uniqueUsername(name, email),
    email,
    password: hashed,
    avatar,
  });

  const token = signToken(user);
  return res.status(201).json({ message: "Account created", user, token });
});

export const login = asyncHandler(async (req, res) => {
  const email = cleanText(req.body?.email, 180).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!emailPattern.test(email) || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const user = await User.findOne({ email }).select("+password");
  if (!user) return res.status(401).json({ message: "Invalid email or password" });

  const matches = await bcrypt.compare(password, user.password);
  if (!matches) return res.status(401).json({ message: "Invalid email or password" });

  const token = signToken(user);
  return res.json({ message: "Login successful", token, user });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: "Account not found" });
  return res.json(user);
});

export const logout = asyncHandler(async (req, res) => {
  // JWTs are stateless; the client clears its local session.
  return res.json({ message: "Logged out" });
});
