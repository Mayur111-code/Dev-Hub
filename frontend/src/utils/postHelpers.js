export const getId = (value) => String(value?._id || value || "");

export const normalizeLikeIds = (likes = []) =>
  likes.map(getId).filter(Boolean);

export const normalizeLikedUsers = (likes = [], fallback = []) => {
  const users = likes.filter((like) => like && typeof like === "object" && like._id);
  return users.length ? users : fallback;
};

export const isPostLiked = (likes = [], userId) =>
  Boolean(userId) && normalizeLikeIds(likes).includes(String(userId));

export const postExcerpt = (post = {}, length = 180) => {
  const text = String(post.title || post.content || "").replace(/```[\s\S]*?```/g, " ").replace(/[#*_>`~]/g, "");
  return text.length > length ? `${text.slice(0, length - 1).trimEnd()}…` : text;
};
