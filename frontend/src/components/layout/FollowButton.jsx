import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { UserCheck, UserPlus } from "lucide-react";
import { users } from "../../api/services";
import { invalidateQueries } from "../../api/queryCache";
import { setUser } from "../../redux/userSlice";
import { getErrorMessage } from "../../utils/apiError";
import Button from "../ui/Button";

const idOf = (value) => String(value?._id || value || "");

export default function FollowButton({
  targetId,
  size = "sm",
  className = "",
  initialFollowing = false,
  onChange,
}) {
  const dispatch = useDispatch();
  const authUser = useSelector((state) => state.user.user);
  const token = useSelector((state) => state.user.token);
  const [following, setFollowing] = useState(initialFollowing);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const ids = (authUser?.following || []).map(idOf);
    setFollowing(Boolean(targetId && ids.includes(String(targetId))));
  }, [authUser?.following, targetId]);

  const toggle = useCallback(async () => {
    if (!targetId || loading || !token) return;
    const next = !following;
    setLoading(true);
    setFollowing(next);

    try {
      const result = next ? await users.follow(targetId) : await users.unfollow(targetId);
      const currentIds = (authUser?.following || []).map(idOf);
      const updatedIds = next
        ? [...new Set([...currentIds, String(targetId)])]
        : currentIds.filter((id) => id !== String(targetId));

      dispatch(setUser({
        user: { ...authUser, following: updatedIds },
        token,
      }));
      invalidateQueries("meta:");
      invalidateQueries("profile:");
      onChange?.(Boolean(result.following), result.followersCount);
      toast.success(next ? "Following developer" : "Unfollowed developer");
    } catch (error) {
      setFollowing(!next);
      toast.error(getErrorMessage(error, "Could not update follow"));
    } finally {
      setLoading(false);
    }
  }, [authUser, dispatch, following, loading, onChange, targetId, token]);

  if (!token || !targetId || String(authUser?._id) === String(targetId)) return null;

  return (
    <Button
      variant={following ? "secondary" : "primary"}
      size={size}
      loading={loading}
      onClick={toggle}
      className={className}
      aria-pressed={following}
    >
      {!loading && (following ? <UserCheck size={15} /> : <UserPlus size={15} />)}
      {following ? "Following" : "Follow"}
    </Button>
  );
}
