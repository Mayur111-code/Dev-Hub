import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AtSign,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  CircleHelp,
  FolderGit2,
  Heart,
  MessageCircle,
  Reply,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { notifications as notificationsService } from "../api/services";
import { invalidateQueries } from "../api/queryCache";
import { useCachedQuery } from "../hooks/useCachedQuery";
import { getErrorMessage } from "../utils/apiError";
import { cx } from "../utils/cx";
import timeAgo from "../utils/timeAgo";
import Avatar from "../components/ui/Avatar";
import { Badge } from "../components/ui/Badge";
import { Button, IconButton } from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import Tabs from "../components/ui/Tabs";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";

const meta = {
  like: { icon: Heart, label: "liked your post", tone: "text-danger" },
  comment: { icon: MessageCircle, label: "commented on your post", tone: "text-brand" },
  reply: { icon: Reply, label: "replied to your comment", tone: "text-brand" },
  mention: { icon: AtSign, label: "mentioned you", tone: "text-warning" },
  follow: { icon: UserPlus, label: "started following you", tone: "text-brand" },
  answer: { icon: CircleHelp, label: "answered your question", tone: "text-brand" },
  accepted_answer: { icon: CheckCircle2, label: "accepted your answer", tone: "text-success" },
  project_like: { icon: Heart, label: "liked your project", tone: "text-danger" },
  project_comment: { icon: MessageCircle, label: "commented on your project", tone: "text-brand" },
  collab_request: { icon: Users, label: "sent a collaboration request", tone: "text-brand" },
  collab_accepted: { icon: CheckCircle2, label: "accepted your collaboration request", tone: "text-success" },
  removed_from_project: { icon: FolderGit2, label: "updated your project membership", tone: "text-warning" },
};

const targetFor = (notification) => {
  if (notification.questionId?._id) return `/questions/${notification.questionId._id}`;
  if (notification.projectId?._id) return `/projects/${notification.projectId._id}`;
  if (notification.postId?._id) return `/post/${notification.postId._id}`;
  if (notification.type === "follow" && notification.sender?._id) return `/profile/${notification.sender._id}`;
  return "/notifications";
};

export default function Notifications() {
  const [filter, setFilter] = useState("all");
  const { data, loading, error, refresh, setData } = useCachedQuery(
    "notifications:my",
    () => notificationsService.my(),
    { ttl: 30_000, initialData: [] }
  );
  const list = Array.isArray(data) ? data : [];
  const unreadCount = list.filter((notification) => !notification.isRead).length;
  const visible = filter === "unread" ? list.filter((notification) => !notification.isRead) : list;

  const markOne = useCallback(async (id) => {
    try {
      await notificationsService.markRead(id);
      setData((previous) => (previous || []).map((item) => item._id === id ? { ...item, isRead: true } : item));
      invalidateQueries("notifications:unread");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not mark notification as read"));
    }
  }, [setData]);

  const markAll = useCallback(async () => {
    try {
      await notificationsService.markAllRead();
      setData((previous) => (previous || []).map((item) => ({ ...item, isRead: true })));
      invalidateQueries("notifications:unread");
      toast.success("All caught up");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update notifications"));
    }
  }, [setData]);

  const deleteOne = useCallback(async (id) => {
    try {
      await notificationsService.remove(id);
      setData((previous) => (previous || []).filter((item) => item._id !== id));
      invalidateQueries("notifications:unread");
      toast.info("Notification removed");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not remove notification"));
    }
  }, [setData]);

  const tabs = useMemo(() => [
    { id: "all", label: `All (${list.length})` },
    { id: "unread", label: `Unread (${unreadCount})` },
  ], [list.length, unreadCount]);

  return (
    <div className="page-container-narrow">
      <PageHeader
        eyebrow="Activity"
        title="Notifications"
        subtitle="Follow interactions with your posts, questions, projects, and profile."
        actions={unreadCount > 0 && (
          <Button variant="secondary" onClick={markAll}><CheckCheck size={15} /> Mark all as read</Button>
        )}
      />

      <Tabs items={tabs} value={filter} onChange={setFilter} className="mb-5" />

      {loading ? (
        <LoadingState label="Loading notifications…" />
      ) : error ? (
        <ErrorState onRetry={refresh} description="Your activity could not be loaded." />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === "unread" ? "You're all caught up" : "No notifications yet"}
          description={filter === "unread" ? "New interactions will appear here." : "Likes, comments, follows, answers, and project activity will appear here."}
        />
      ) : (
        <div className="space-y-2.5">
          {visible.map((notification) => {
            const type = meta[notification.type] || { icon: Bell, label: "interacted with your work", tone: "text-brand" };
            const Icon = type.icon;
            const sender = notification.sender || {};
            const target = targetFor(notification);

            return (
              <article
                key={notification._id}
                className={cx("panel flex items-start gap-3 p-3 sm:p-4", !notification.isRead && "notification-unread")}
              >
                <Link to={sender._id ? `/profile/${sender._id}` : "/notifications"} className="shrink-0">
                  <Avatar src={sender.avatar} name={sender.name} size={40} />
                </Link>

                <Link
                  to={target}
                  onClick={() => !notification.isRead && markOne(notification._id)}
                  className="min-w-0 flex-1"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Icon size={15} className={type.tone} />
                    <span className="text-sm font-bold text-ink">{sender.name || "A developer"}</span>
                    <span className="text-sm text-muted">{type.label}</span>
                    {!notification.isRead && <Badge tone="brand">New</Badge>}
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {notification.postId?.title || notification.projectId?.title || notification.questionId?.title || "Open activity"} · {timeAgo(notification.createdAt)}
                  </p>
                </Link>

                <div className="flex shrink-0 items-center gap-0.5">
                  {!notification.isRead && (
                    <IconButton label="Mark as read" onClick={() => markOne(notification._id)} className="h-8 w-8">
                      <Check size={15} />
                    </IconButton>
                  )}
                  <IconButton label="Delete notification" onClick={() => deleteOne(notification._id)} className="h-8 w-8 hover:text-danger">
                    <Trash2 size={15} />
                  </IconButton>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
