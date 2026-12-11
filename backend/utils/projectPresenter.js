export function presentProject(project, viewerId = null) {
  if (!project) return project;
  const raw = typeof project.toObject === "function" ? project.toObject() : project;
  const ownerId = String(raw.owner?._id || raw.owner || "");
  const isOwner = Boolean(viewerId && ownerId === String(viewerId));
  const requests = raw.requests || [];
  const likes = raw.likes || [];
  const comments = raw.comments || [];

  return {
    ...raw,
    requests: isOwner ? requests : [],
    viewerHasApplied: Boolean(
      viewerId &&
        requests.some((request) =>
          String(request.user?._id || request.user || "") === String(viewerId)
        )
    ),
    viewerHasLiked: Boolean(
      viewerId &&
        likes.some((like) => String(like?._id || like || "") === String(viewerId))
    ),
    likeCount: likes.length,
    commentCount: comments.length,
  };
}
