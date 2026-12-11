import { useCallback } from "react";
import { Code2, Heart, MessageCircle, Pencil, Play, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { posts as postsService } from "../../api/services";
import { invalidateQueries } from "../../api/queryCache";
import { getErrorMessage } from "../../utils/apiError";
import { formatCount, safeExternalUrl } from "../../utils/format";
import { postExcerpt } from "../../utils/postHelpers";
import timeAgo from "../../utils/timeAgo";
import { Badge } from "../ui/Badge";
import { IconButton } from "../ui/Button";
import TagList from "../feed/TagList";

export default function PostGridItem({ post, onOpen, isOwner, refresh, onPostDelete }) {
  const mediaUrl = safeExternalUrl(post.video || post.image);
  const isVideo = Boolean(post.video || (typeof post.image === "string" && /\.mp4($|\?)/i.test(post.image)));
  const hasCode = String(post.content || "").includes("```");

  const handleDelete = useCallback(async (event) => {
    event.stopPropagation();
    if (!window.confirm("Remove this post permanently?")) return;
    try {
      await postsService.remove(post._id);
      onPostDelete?.(post._id);
      if (!onPostDelete) refresh?.(true);
      invalidateQueries("posts:feed");
      invalidateQueries("meta:");
      toast.success("Post removed");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not delete post"));
    }
  }, [onPostDelete, post._id, refresh]);

  const handleEdit = (event) => {
    event.stopPropagation();
    onOpen?.();
  };

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen?.();
        }
      }}
      className="panel panel-hover group flex min-h-[230px] cursor-pointer flex-col overflow-hidden"
      aria-label={`Open post: ${post.title || postExcerpt(post, 60)}`}
    >
      {mediaUrl ? (
        <div className="relative h-32 overflow-hidden border-b border-line bg-surface2">
          {isVideo ? (
            <>
              <video src={mediaUrl} muted preload="metadata" playsInline className="h-full w-full object-cover" />
              <span className="absolute left-3 top-3 rounded-lg bg-surface p-1.5 text-ink shadow-sm"><Play size={13} /></span>
            </>
          ) : (
            <img src={mediaUrl} alt={post.title || "Post attachment"} loading="lazy" decoding="async" className="h-full w-full object-cover" />
          )}
        </div>
      ) : (
        <div className="cover-pattern flex h-20 shrink-0 items-center justify-center border-b border-line">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-brand">
            {hasCode ? <Code2 size={17} /> : <MessageCircle size={17} />}
          </span>
        </div>
      )}

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {post.kind === "resource" && <Badge tone="brand">Resource</Badge>}
            <span className="text-[11px] text-faint">{timeAgo(post.createdAt)}</span>
          </div>
          {isOwner && (
            <div className="flex gap-0.5 opacity-70 transition-opacity group-hover:opacity-100">
              <IconButton label="Open post editor" onClick={handleEdit} className="h-8 w-8"><Pencil size={14} /></IconButton>
              <IconButton label="Delete post" onClick={handleDelete} className="h-8 w-8 hover:text-danger"><Trash2 size={14} /></IconButton>
            </div>
          )}
        </div>

        {post.title && <h3 className="line-clamp-2 text-sm font-bold text-ink">{post.title}</h3>}
        <p className="mt-1 line-clamp-3 text-sm leading-6 text-muted">{postExcerpt(post, 190)}</p>

        {post.tags?.length > 0 && <TagList tags={post.tags} limit={3} basePath="/community" className="mt-3" />}

        <div className="mt-auto flex items-center gap-4 border-t border-line pt-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1"><Heart size={13} /> {formatCount(post.likes?.length)}</span>
          <span className="inline-flex items-center gap-1"><MessageCircle size={13} /> {formatCount(post.comments?.length)}</span>
          <span className="ml-auto text-brand">Open →</span>
        </div>
      </div>
    </article>
  );
}
