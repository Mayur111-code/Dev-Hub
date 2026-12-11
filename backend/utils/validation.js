import mongoose from "mongoose";

export const clamp = (value, min, max, fallback = min) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(Math.max(Math.trunc(number), min), max);
};

export const escapeRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const cleanText = (value, maxLength = 5000) =>
  typeof value === "string" ? value.trim().slice(0, maxLength) : "";

export const normalizeTags = (value, maxTags = 8, maxLength = 28) => {
  const parts = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/[,\n]/)
      : [];

  return [
    ...new Set(
      parts
        .map((tag) => cleanText(tag, maxLength).replace(/^#+/, "").toLowerCase())
        .filter(Boolean)
    ),
  ].slice(0, maxTags);
};

export const normalizeList = (value, maxItems = 20, maxLength = 40) => {
  const parts = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/[,\n]/)
      : [];

  return [
    ...new Set(
      parts
        .map((item) => cleanText(item, maxLength))
        .filter(Boolean)
    ),
  ].slice(0, maxItems);
};

export const extractHashtags = (content = "") =>
  normalizeTags(
    [...String(content).matchAll(/(?:^|\s)#([\p{L}\p{N}._+-]{2,28})/gu)].map((match) => match[1]),
    8,
    28
  );

export const safeHttpUrl = (value, maxLength = 500) => {
  const text = cleanText(value, maxLength);
  if (!text) return "";
  try {
    const url = new URL(text);
    return ["http:", "https:"].includes(url.protocol) ? url.toString() : "";
  } catch {
    return "";
  }
};

export const validatedHttpUrl = (value, field = "URL", maxLength = 500) => {
  const text = cleanText(value, maxLength);
  if (!text) return "";
  const url = safeHttpUrl(text, maxLength);
  if (!url) {
    const error = new Error(`${field} must be a valid http or https URL`);
    error.statusCode = 400;
    throw error;
  }
  return url;
};

export const isValidId = (value) => mongoose.Types.ObjectId.isValid(String(value || ""));

export const toObjectId = (value) =>
  isValidId(value) ? new mongoose.Types.ObjectId(String(value)) : null;

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const slugify = (value = "") =>
  String(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9_]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .replace(/\.{2,}/g, ".")
    .slice(0, 24);
