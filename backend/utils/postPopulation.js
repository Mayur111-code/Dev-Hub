import Post from "../model/Post.js";

export const publicUserFields = "name username avatar headline skills";

const population = [
  { path: "author", select: publicUserFields },
  { path: "comments.user", select: publicUserFields },
  { path: "likes", select: publicUserFields },
];

export async function populatePosts(documents) {
  if (!documents || (Array.isArray(documents) && documents.length === 0)) return documents;
  return Post.populate(documents, population);
}

export function presentPost(post, viewerId = null) {
  if (!post) return post;
  const raw = typeof post.toObject === "function" ? post.toObject() : post;
  const likes = raw.likes || [];
  return {
    ...raw,
    likedUsers: likes.filter((like) => like && typeof like === "object"),
    viewerHasLiked: viewerId
      ? likes.some((like) => String(like?._id || like) === String(viewerId))
      : false,
  };
}
