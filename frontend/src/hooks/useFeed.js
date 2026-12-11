import { useMemo } from "react";
import { posts as postsService } from "../api/services";
import { usePaginatedQuery } from "./usePaginatedQuery";

export function useFeed(params = {}, options = {}) {
  const { limit = 10, enabled = true, ttl = 60_000 } = options;
  const serialized = useMemo(
    () => JSON.stringify(Object.entries(params).sort(([a], [b]) => a.localeCompare(b))),
    [params]
  );
  const stableParams = useMemo(() => JSON.parse(serialized), [serialized]);
  const key = `posts:feed:${serialized}:limit:${limit}`;

  const result = usePaginatedQuery({
    key,
    enabled,
    ttl,
    loader: (page) => postsService.feed({ ...stableParams, page, limit }),
  });

  return {
    ...result,
    updatePost: result.updateItem,
    removePost: result.removeItem,
  };
}

export default useFeed;
