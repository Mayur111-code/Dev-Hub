import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { notifications } from "../../api/services";
import { useCachedQuery } from "../../hooks/useCachedQuery";
import { formatCount } from "../../utils/format";

export default function NotificationBell() {
  const { data } = useCachedQuery("notifications:unread", () => notifications.unreadCount(), {
    ttl: 30_000,
    initialData: { count: 0 },
  });
  const count = Number(data?.count) || 0;

  return (
    <Link
      to="/notifications"
      className="icon-button relative"
      aria-label={count ? `Notifications, ${count} unread` : "Notifications"}
      title="Notifications"
    >
      <Bell size={18} />
      {count > 0 && (
        <span className="absolute right-1 top-1 min-w-[16px] rounded-full bg-danger px-1 text-center text-[9px] font-bold leading-4 text-white">
          {formatCount(count)}
        </span>
      )}
    </Link>
  );
}
