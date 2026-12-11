import cors from "cors";

const configuredOrigins = (process.env.CLIENT_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = new Set([
  ...configuredOrigins,
  "https://the-dev-hub.vercel.app",
  "http://localhost:5173",
  "http://localhost:4173",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:4173",
]);

const isPreviewOrigin = (origin) =>
  /^https:\/\/[a-z0-9-]+\.e2b\.app$/i.test(origin) ||
  /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin);

export const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin) || isPreviewOrigin(origin)) {
      return callback(null, origin || true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 86400,
};

export default cors(corsOptions);
