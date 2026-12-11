import jwt from "jsonwebtoken";

export default function authMiddleware(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) return res.status(401).json({ message: "Authentication required" });

  try {
    if (!process.env.JWT_SECRET) throw new Error("JWT secret missing");
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded?.id) throw new Error("Invalid token payload");
    req.user = { id: decoded.id };
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired session" });
  }
}
