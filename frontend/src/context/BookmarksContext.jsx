import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import { users } from "../api/services";
import { invalidateQueries } from "../api/queryCache";
import { getErrorMessage } from "../utils/apiError";
import { useCachedQuery } from "../hooks/useCachedQuery";

const BookmarksContext = createContext(null);

export function BookmarksProvider({ children }) {
  const token = useSelector((state) => state.user.token);
  const { data, refresh } = useCachedQuery("user:bookmarks", () => users.bookmarks(), {
    enabled: Boolean(token),
    ttl: 120_000,
  });
  const [override, setOverride] = useState(null);

  const serverIds = useMemo(
    () => (Array.isArray(data) ? data.map((post) => String(post._id)) : []),
    [data]
  );
  const bookmarkIds = useMemo(
    () => (token ? (override?.token === token ? override.ids : serverIds) : []),
    [token, override, serverIds]
  );

  const isBookmarked = useCallback(
    (postId) => bookmarkIds.includes(String(postId)),
    [bookmarkIds]
  );

  const toggleBookmark = useCallback(
    async (postId) => {
      const id = String(postId);
      if (!token) {
        toast.error("Sign in to save posts");
        return false;
      }

      const previous = bookmarkIds;
      const next = previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id];
      setOverride({ token, ids: next });

      try {
        const result = await users.toggleBookmark(id);
        const confirmed = (result.bookmarkIds || []).map(String);
        setOverride({ token, ids: confirmed });
        invalidateQueries("posts:saved");
        toast.success(result.bookmarked ? "Saved to bookmarks" : "Removed from bookmarks");
        return Boolean(result.bookmarked);
      } catch (error) {
        setOverride({ token, ids: previous });
        toast.error(getErrorMessage(error, "Could not update bookmark"));
        return previous.includes(id);
      }
    },
    [bookmarkIds, token]
  );

  const value = useMemo(
    () => ({
      bookmarkIds,
      isBookmarked,
      toggleBookmark,
      refreshBookmarks: refresh,
    }),
    [bookmarkIds, isBookmarked, toggleBookmark, refresh]
  );

  return <BookmarksContext.Provider value={value}>{children}</BookmarksContext.Provider>;
}

export function useBookmarks() {
  const context = useContext(BookmarksContext);
  if (!context) throw new Error("useBookmarks must be used inside BookmarksProvider");
  return context;
}

export default BookmarksProvider;
