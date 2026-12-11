import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { pluralize } from "../../utils/format";
import Avatar from "../ui/Avatar";
import Modal from "../ui/Modal";
import { EmptyState } from "../ui/States";

export default function LikesModal({ likes = [], close }) {
  const users = likes.filter(Boolean);

  return (
    <Modal
      open
      onClose={close}
      title="Liked by"
      description={pluralize(users.length, "developer")}
      size="sm"
      bodyClassName="p-2"
    >
      {users.length ? (
        <div className="divide-y divide-line">
          {users.map((user) => (
            <Link key={user._id} to={`/profile/${user._id}`} onClick={close} className="flex items-center gap-3 rounded-xl px-3 py-3 hover:bg-surface2">
              <Avatar src={user.avatar} name={user.name} size={38} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                <p className="truncate text-xs text-muted">{user.headline || user.bio || "Developer"}</p>
              </div>
              <Heart size={15} className="text-danger" fill="currentColor" />
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Heart}
          title="No likes yet"
          description="Developers who appreciate this post will appear here."
          className="my-4 min-h-[180px] border-0 bg-transparent"
        />
      )}
    </Modal>
  );
}
