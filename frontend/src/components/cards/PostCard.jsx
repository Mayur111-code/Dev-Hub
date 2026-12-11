import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import {
  Bookmark,
  ExternalLink,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Share2,
  Trash2,
} from "lucide-react";
import { posts as postsService } from "../../api/services";
import { invalidateQueries } from "../../api/queryCache";
import { useBookmarks } from "../../context/BookmarksContext";
import { useOutsideClick } from "../../hooks/useOutsideClick";
import { cx } from "../../utils/cx";
import { formatCount, getUsername, hostnameFromUrl, safeExternalUrl } from "../../utils/format";
import { getErrorMessage } from "../../utils/apiError";
import { getId, isPostLiked, normalizeLikedUsers, postExcerpt } from "../../utils/postHelpers";
import timeAgo from "../../utils/timeAgo";
import Avatar from "../ui/Avatar";
import { Badge } from "../ui/Badge";
import { IconButton } from "../ui/Button";
import CommentsModal from "../modals/CommentsModal";
import EditPostModal from "../modals/EditPostModal";
import LikesModal from "../modals/LikesModal";
import MarkdownContent from "../feed/MarkdownContent";
import TagList from "../feed/TagList";

function PostCard({ post, refresh, onPostUpdate, onPostDelete }) {
  const authUser = useSelector((state) => state.user.user);
  const { isBookmarked, toggleBookmark } = useBookmarks();

  const [likes, setLikes] = useState(post.likes || []);
  const [likedUsers, setLikedUsers] = useState(() => normalizeLikedUsers(post.likes, post.likedUsers));
  const [comments, setComments] = useState(post.comments || []);
  const [liked, setLiked] = useState(
    () => post.viewerHasLiked ?? isPostLiked(post.likes, authUser?._id)
  );
  const [liking, setLiking] = useState(false);
  const [bookmarking, setBookmarking] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [modals, setModals] = useState({ likes: false, comments: false, edit: false });
  const optionsRef = useRef(null);

  const closeOptions = useCallback(() => setOptionsOpen(false), []);
  useOutsideClick(optionsRef, closeOptions, optionsOpen);

  useEffect(() => {
    const nextLikes = post.likes || [];
    setLikes(nextLikes);
    setLikedUsers(normalizeLikedUsers(nextLikes, post.likedUsers));
    setComments(post.comments || []);
    setLiked(post.viewerHasLiked ?? isPostLiked(nextLikes, authUser?._id));
  }, [post._id, post.likes, post.likedUsers, post.comments, post.viewerHasLiked, authUser?._id]);

  const author = post.author || { name: "Community member", headline: "Developer" };
  const authorId = author._id && author._id !== "unknown" ? author._id : null;
  const isOwner = Boolean(authUser?._id && authorId === String(authUser._id));
  const saved = isBookmarked(post._id);
  const mediaUrl = safeExternalUrl(post.video || post.image);
  const isVideo = Boolean(post.video || (typeof post.image === "string" && /\.mp4($|\?)/i.test(post.image)));
  const resourceUrl = safeExternalUrl(post.link);

  const displayTags = useMemo(() => {
    if (post.tags?.length) return post.tags;
    return [...new Set([...String(post.content || "").matchAll(/(?:^|\s)#([\p{L}\p{N}._+-]{2,28})/gu)].map((match) => match[1]))].slice(0, 6);
  }, [post.tags, post.content]);

  const toggleModal = useCallback((name, value) => {
    setModals((previous) => ({ ...previous, [name]: value }));
  }, []);

  const handleLike = useCallback(async () => {
    if (liking || !authUser?._id) return;
    const previous = { likes, likedUsers, liked };
    const nextLiked = !liked;
    const optimisticLikes = nextLiked
      ? [...likes, authUser._id]
      : likes.filter((like) => getId(like) !== String(authUser._id));

    setLiking(true);
    setLiked(nextLiked);
    setLikes(optimisticLikes);

    try {
      const result = await postsService.like(post._id);
      const updated = result.post || {};
      const nextLikes = updated.likes || optimisticLikes;
      setLikes(nextLikes);
      setLikedUsers(normalizeLikedUsers(nextLikes, likedUsers));
      setLiked(Boolean(result.liked ?? updated.viewerHasLiked ?? nextLiked));
      onPostUpdate?.({ ...post, likes: nextLikes, viewerHasLiked: result.liked ?? nextLiked });
    } catch (error) {
      setLikes(previous.likes);
      setLikedUsers(previous.likedUsers);
      setLiked(previous.liked);
      toast.error(getErrorMessage(error, "Could not update like"));
    } finally {
      setLiking(false);
    }
  }, [authUser?._id, liked, likedUsers, liking, likes, onPostUpdate, post]);

  const syncUpdatedPost = useCallback(
    (updated) => {
      if (!updated) return;
      const nextLikes = updated.likes || likes;
      setLikes(nextLikes);
      setLikedUsers(normalizeLikedUsers(nextLikes, likedUsers));
      setLiked(updated.viewerHasLiked ?? isPostLiked(nextLikes, authUser?._id));
      if (updated.comments) setComments(updated.comments);
      onPostUpdate?.({ ...post, ...updated });
    },
    [authUser?._id, likedUsers, likes, onPostUpdate, post]
  );

  const handleCommentsChange = useCallback(
    (nextComments) => {
      setComments(nextComments);
      onPostUpdate?.({ ...post, comments: nextComments });
    },
    [onPostUpdate, post]
  );

  const handleDelete = useCallback(async () => {
    if (!window.confirm("Remove this post permanently?")) return;
    try {
      await postsService.remove(post._id);
      onPostDelete?.(post._id);
      if (!onPostDelete) refresh?.();
      invalidateQueries("posts:feed");
      invalidateQueries("posts:saved");
      invalidateQueries("meta:");
      toast.success("Post removed");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not delete post"));
    }
  }, [onPostDelete, post._id, refresh]);

  const handleBookmark = useCallback(async () => {
    if (bookmarking) return;
    setBookmarking(true);
    try {
      await toggleBookmark(post._id);
    } finally {
      setBookmarking(false);
    }
  }, [bookmarking, post._id, toggleBookmark]);

  const handleShare = useCallback(async () => {
    const url = `${window.location.origin}/post/${post._id}`;
    const title = post.title || postExcerpt(post, 70) || "DevHub post";
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        toast.success("Post link copied");
      } else {
        window.prompt("Copy this post link", url);
      }
    } catch (error) {
      if (error?.name !== "AbortError") toast.error("Could not share this post");
    }
  }, [post]);

  return (
    <article className="post-card">
      <header className="flex items-start justify-between gap-3 p-4 pb-3">
        <div className="flex min-w-0 items-center gap-3">
          {authorId ? (
            <Link to={`/profile/${authorId}`} aria-label={`View ${author.name}'s profile`}>
              <Avatar src={author.avatar} name={author.name} size={40} />
            </Link>
          ) : (
            <Avatar name={author.name} size={40} />
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2">
              {authorId ? (
                <Link to={`/profile/${authorId}`} className="truncate text-sm font-bold text-ink hover:text-brand">
                  {author.name}
                </Link>
              ) : (
                <span className="text-sm font-bold text-ink">{author.name}</span>
              )}
              {post.kind === "resource" && <Badge tone="brand">Resource</Badge>}
            </div>
            <p className="truncate text-xs text-muted">
              {author.headline || author.skills?.[0] || "Developer"} · {getUsername(author)} · {timeAgo(post.createdAt)}
            </p>
          </div>
        </div>

        {isOwner && (
          <div ref={optionsRef} className="relative shrink-0">
            <IconButton label="Post options" onClick={() => setOptionsOpen((value) => !value)} aria-expanded={optionsOpen}>
              <MoreHorizontal size={18} />
            </IconButton>
            {optionsOpen && (
              <div className="dropdown right-0 top-[calc(100%+6px)] w-40">
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    setOptionsOpen(false);
                    toggleModal("edit", true);
                  }}
                >
                  <Pencil size={15} /> Edit post
                </button>
                <button
                  type="button"
                  className="dropdown-item dropdown-item-danger"
                  onClick={() => {
                    setOptionsOpen(false);
                    handleDelete();
                  }}
                >
                  <Trash2 size={15} /> Delete post
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      <div className="px-4 pb-3">
        {post.title && <h2 className="mb-2 text-lg font-bold tracking-[-0.015em] text-ink">{post.title}</h2>}
        {post.content && <MarkdownContent content={post.content} />}

        {resourceUrl && (
          <a
            href={resourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-line bg-surface2 p-3 transition-colors hover:border-brandborder"
          >
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-ink">Shared resource</span>
              <span className="block truncate text-xs text-muted">{hostnameFromUrl(resourceUrl)}</span>
            </span>
            <ExternalLink size={16} className="shrink-0 text-brand" />
          </a>
        )}

        {displayTags.length > 0 && <TagList tags={displayTags} basePath="/community" className="mt-3" />}
      </div>

      {mediaUrl && (
        <div className="border-y border-line bg-surface2">
          {isVideo ? (
            <video src={mediaUrl} controls preload="metadata" playsInline className="max-h-[520px] w-full bg-black object-contain" />
          ) : (
            <img
              src={mediaUrl}
              alt={post.title || "Post attachment"}
              loading="lazy"
              decoding="async"
              className="max-h-[520px] w-full object-cover"
            />
          )}
        </div>
      )}

      <footer className="p-3">
        <div className="mb-2 flex items-center justify-between px-1 text-xs text-muted">
          <button type="button" onClick={() => toggleModal("likes", true)} className="hover:text-brand">
            {formatCount(likes.length)} {likes.length === 1 ? "like" : "likes"}
          </button>
          <button type="button" onClick={() => toggleModal("comments", true)} className="hover:text-brand">
            {formatCount(comments.length)} {comments.length === 1 ? "comment" : "comments"}
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-1 border-t border-line pt-2">
          <button
            type="button"
            onClick={handleLike}
            disabled={liking}
            aria-pressed={liked}
            className={cx("post-action flex-1", liked && "post-action-active")}
          >
            <Heart size={17} fill={liked ? "currentColor" : "none"} />
            <span className="hidden sm:inline">{liked ? "Liked" : "Like"}</span>
          </button>
          <button type="button" onClick={() => toggleModal("comments", true)} className="post-action flex-1">
            <MessageCircle size={17} />
            <span className="hidden sm:inline">Comment</span>
          </button>
          <button type="button" onClick={handleShare} className="post-action flex-1">
            <Share2 size={17} />
            <span className="hidden sm:inline">Share</span>
          </button>
          <button
            type="button"
            onClick={handleBookmark}
            disabled={bookmarking}
            aria-pressed={saved}
            title={saved ? "Remove bookmark" : "Save post"}
            className={cx("post-action", saved && "post-action-active")}
          >
            <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
            <span className="sr-only">{saved ? "Remove bookmark" : "Save post"}</span>
          </button>
        </div>
      </footer>

      {modals.likes && (
        <LikesModal likes={likedUsers} close={() => toggleModal("likes", false)} />
      )}
      {modals.comments && (
        <CommentsModal
          post={post}
          initialComments={comments}
          onCommentsChange={handleCommentsChange}
          onPostUpdate={syncUpdatedPost}
          close={() => toggleModal("comments", false)}
        />
      )}
      {modals.edit && (
        <EditPostModal
          post={post}
          close={() => toggleModal("edit", false)}
          onSaved={(updated) => {
            syncUpdatedPost(updated);
            toggleModal("edit", false);
          }}
        />
      )}
    </article>
  );
}

export default memo(PostCard);
