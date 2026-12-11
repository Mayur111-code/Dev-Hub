export function notFoundHandler(req, res) {
  res.status(404).json({ message: "Endpoint not found" });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err?.name === "CastError") {
    return res.status(400).json({ message: "Invalid identifier" });
  }

  if (err?.name === "ValidationError") {
    return res.status(400).json({
      message: Object.values(err.errors || {})[0]?.message || "Invalid input",
    });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    return res.status(409).json({ message: `${field} is already in use` });
  }

  if (err?.name === "MulterError") {
    return res.status(400).json({ message: err.message || "Invalid file upload" });
  }

  if (err?.message === "Unsupported file type") {
    return res.status(400).json({ message: err.message });
  }

  if (err?.statusCode && err.statusCode < 500) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  console.error("Unhandled API error:", err);
  return res.status(500).json({ message: "Something went wrong. Please try again." });
}
