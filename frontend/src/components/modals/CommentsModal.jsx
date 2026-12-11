import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import { CornerDownRight, MessageSquare, Pencil, Reply, Send, Trash2 } from "lucide-react";
import { posts as postsService } from "../../api/services";
import { getErrorMessage } from "../../utils/apiError";
import { getId } from "../../utils/postHelpers";
import timeAgo from "../../utils/timeAgo";
import Avatar from "../ui/Avatar";
import { Button } from "../ui/Button";
import { Input } from "../ui/Field";
import Modal from "../ui/Modal";
import { EmptyState } from "../ui/States";
import MarkdownContent from "../feed/MarkdownContent";

const byDate = (a, b) => new Date(a.createdAt) - new Date(b.createdAt);

function CommentsModal({ post, initialComments = [], onCommentsChange, onPostUpdate, close }) {
  const authUser = useSelector((state) => state.user.user);
  const [comments, setComments] = useState(initialComments);
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [updating, setUpdating] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => setComments(initialComments || []), [post._id, initialComments]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [comments]);

  const sync = useCallback(
    (updated) => {
      if (!updated?.comments) return;
      setComments(updated.comments);
      if (onPostUpdate) onPostUpdate(updated);
      else onCommentsChange?.(updated.comments);
    },
    [onCommentsChange, onPostUpdate]
  );

  const { roots, repliesByParent } = useMemo(() => {
    const ids = new Set((comments || []).map((comment) => String(comment._id)));
    const nextRoots = [];
    const nextReplies = new Map();

    (comments || []).forEach((comment) => {
      const parentId = comment.parentId ? String(comment.parentId) : "";
      if (parentId && ids.has(parentId)) {
        if (!nextReplies.has(parentId)) nextReplies.set(parentId, []);
        nextReplies.get(parentId).push(comment);
      } else {
        nextRoots.push(comment);
      }
    });

    return {
      roots: [...nextRoots].sort(byDate),
      repliesByParent: nextReplies,
    };
  }, [comments]);

  const submit = useCallback(async () => {
    const value = text.trim();
    if (!value || submitting) return;
    setSubmitting(true);
    try {
      const result = await postsService.addComment(post._id, {
        text: value,
        parentId: replyTo?.id || undefined,
      });
      sync(result.post);
      setText("");
      setReplyTo(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not post comment"));
    } finally {
      setSubmitting(false);
      inputRef.current?.focus();
    }
  }, [post._id, replyTo?.id, submitting, sync, text]);

  const remove = useCallback(async (commentId) => {
    if (!window.confirm("Delete this comment?")) return;
    try {
      const result = await postsService.deleteComment(post._id, commentId);
      sync(result.post);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not delete comment"));
    }
  }, [post._id, sync]);

  const saveEdit = useCallback(async (commentId) => {
    const value = editingText.trim();
    if (!value || updating) return;
    setUpdating(true);
    try {
      const result = await postsService.updateComment(post._id, commentId, { text: value });
      sync(result.post);
      setEditingId(null);
      setEditingText("");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update comment"));
    } finally {
      setUpdating(false);
    }
  }, [editingText, post._id, sync, updating]);

  const startReply = (comment) => {
    setReplyTo({ id: String(comment._id), name: comment.user?.name || "this comment" });
    inputRef.current?.focus();
  };

  const renderComment = (comment, depth = 0) => {
    const author = comment.user || { name: "Deleted user" };
    const authorId = getId(author);
    const isCommentOwner = authorId && authorId === String(authUser?._id);
    const isPostOwner = String(post.author?._id || post.author || "") === String(authUser?._id);
    const canDelete = isCommentOwner || isPostOwner;
    const replies = (repliesByParent.get(String(comment._id)) || []).sort(byDate);

    return (
      <div key={comment._id} className={depth > 0 ? "ml-5 border-l border-line pl-4 sm:ml-7" : ""}>
        <div className="flex gap-3 py-3">
          {authorId ? (
            <Link to={`/profile/${authorId}`} onClick={close} className="shrink-0">
              <Avatar src={author.avatar} name={author.name} size={34} />
            </Link>
          ) : (
            <Avatar name={author.name} size={34} />
          )}

          <div className="min-w-0 flex-1">
            <div className="rounded-xl border border-line bg-surface2 px-3 py-2.5">
              <div className="mb-1 flex items-center justify-between gap-2">
                {authorId ? (
                  <Link to={`/profile/${authorId}`} onClick={close} className="truncate text-xs font-bold text-ink hover:text-brand">
                    {author.name}
                  </Link>
                ) : (
                  <span className="text-xs font-bold text-ink">{author.name}</span>
                )}
                <span className="shrink-0 text-[10px] text-faint">{timeAgo(comment.createdAt)}</span>
              </div>

              {editingId === String(comment._id) ? (
                <div className="space-y-2">
                  <Input
                    autoFocus
                    value={editingText}
                    onChange={(event) => setEditingText(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") saveEdit(comment._id);
                      if (event.key === "Escape") setEditingId(null);
                    }}
                  />
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>Cancel</Button>
                    <Button size="sm" variant="primary" loading={updating} onClick={() => saveEdit(comment._id)}>Save</Button>
                  </div>
                </div>
              ) : (
                <MarkdownContent content={comment.text} compact />
              )}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-3 pl-1 text-[11px] font-semibold text-muted">
              <button type="button" onClick={() => startReply(comment)} className="inline-flex items-center gap-1 hover:text-brand">
                <Reply size={12} /> Reply
              </button>
              {isCommentOwner && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(String(comment._id));
                    setEditingText(comment.text);
                  }}
                  className="inline-flex items-center gap-1 hover:text-brand"
                >
                  <Pencil size={12} /> Edit
                </button>
              )}
              {canDelete && (
                <button type="button" onClick={() => remove(comment._id)} className="inline-flex items-center gap-1 hover:text-danger">
                  <Trash2 size={12} /> Delete
                </button>
              )}
              {depth > 0 && <span className="inline-flex items-center gap-1 text-faint"><CornerDownRight size={12} /> Reply</span>}
            </div>
          </div>
        </div>

        {replies.length > 0 && (
          <div className="space-y-1">
            {replies.map((reply) => renderComment(reply, Math.min(depth + 1, 2)))}
          </div>
        )}
      </div>
    );
  };

  const footer = (
    <div className="w-full">
      {replyTo && (
        <div className="mb-2 flex items-center justify-between rounded-lg bg-brandsoft px-3 py-1.5 text-xs text-brand">
          <span>Replying to {replyTo.name}</span>
          <button type="button" onClick={() => setReplyTo(null)} className="font-bold">Cancel</button>
        </div>
      )}
      <div className="flex items-center gap-2">
        <Avatar src={authUser?.avatar} name={authUser?.name} size={32} className="hidden sm:inline-flex" />
        <Input
          ref={inputRef}
          data-autofocus
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            }
          }}
          placeholder={replyTo ? "Write a reply…" : "Add to the discussion…"}
          maxLength={1200}
          aria-label="Write a comment"
        />
        <Button variant="primary" onClick={submit} disabled={!text.trim() || submitting} loading={submitting} className="px-3">
          {!submitting && <Send size={16} />}
          <span className="sr-only">Send comment</span>
        </Button>
      </div>
    </div>
  );

  return (
    <Modal
      open
      onClose={close}
      title="Discussion"
      description={`${comments.length} ${comments.length === 1 ? "comment" : "comments"}`}
      size="md"
      bodyClassName="p-0"
      footer={footer}
      className="min-h-[520px]"
    >
      <div ref={scrollRef} className="scrollbar-thin max-h-[58vh] overflow-y-auto px-4 sm:px-5">
        {roots.length ? (
          <div className="divide-y divide-line">{roots.map((comment) => renderComment(comment))}</div>
        ) : (
          <EmptyState
            icon={MessageSquare}
            title="No comments yet"
            description="Be the first to add context, ask a follow-up, or share an alternative approach."
            className="my-6 min-h-[180px] border-0 bg-transparent"
          />
        )}
      </div>
    </Modal>
  );
}

export default memo(CommentsModal);
