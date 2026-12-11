import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { invalidateQueries } from "../api/queryCache";
import { useCachedQuery } from "./useCachedQuery";

const idOf = (item) => String(item?._id || item?.id || "");

export function usePaginatedQuery({ key, loader, enabled = true, ttl = 60_000 }) {
  const [state, setState] = useState({ key, page: 1, pages: {} });
  const loaderRef = useRef(loader);

  useEffect(() => {
    loaderRef.current = loader;
  }, [loader]);

  useEffect(() => {
    setState({ key, page: 1, pages: {} });
  }, [key]);

  const active = state.key === key ? state : { key, page: 1, pages: {} };
  const activePage = active.page;
  const queryKey = `${key}:page:${activePage}`;

  const {
    data: queryData,
    loading: queryLoading,
    error,
    refresh: queryRefresh,
  } = useCachedQuery(queryKey, () => loaderRef.current(activePage), { ttl, enabled });

  useEffect(() => {
    if (!queryData) return;
    setState((previous) => {
      if (previous.key !== key || previous.pages[activePage] === queryData) return previous;
      return {
        ...previous,
        pages: { ...previous.pages, [activePage]: queryData },
      };
    });
  }, [queryData, key, activePage]);

  const items = useMemo(() => {
    const pages = Object.entries(active.pages)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([, pageData]) => pageData?.items || []);
    return pages.flat();
  }, [active.pages]);

  const currentPageData = active.pages[activePage];
  const hasMore = Boolean(currentPageData?.hasMore);
  const total = currentPageData?.total || 0;
  const loading = queryLoading && activePage === 1 && items.length === 0;
  const loadingMore = queryLoading && activePage > 1;

  const loadMore = useCallback(() => {
    if (!hasMore || queryLoading) return;
    setState((previous) =>
      previous.key === key ? { ...previous, page: previous.page + 1 } : previous
    );
  }, [hasMore, key, queryLoading]);

  const refresh = useCallback(() => {
    invalidateQueries(key);
    setState({ key, page: 1, pages: {} });
    queryRefresh();
  }, [key, queryRefresh]);

  const updateItem = useCallback(
    (id, updater) => {
      setState((previous) => {
        if (previous.key !== key) return previous;
        const pages = Object.fromEntries(
          Object.entries(previous.pages).map(([pageNumber, pageData]) => [
            pageNumber,
            {
              ...pageData,
              items: (pageData.items || []).map((item) => {
                if (idOf(item) !== String(id)) return item;
                const patch = typeof updater === "function" ? updater(item) : updater;
                return { ...item, ...patch };
              }),
            },
          ])
        );
        return { ...previous, pages };
      });
    },
    [key]
  );

  const removeItem = useCallback(
    (id) => {
      setState((previous) => {
        if (previous.key !== key) return previous;
        const pages = Object.fromEntries(
          Object.entries(previous.pages).map(([pageNumber, pageData]) => [
            pageNumber,
            {
              ...pageData,
              items: (pageData.items || []).filter((item) => idOf(item) !== String(id)),
              total: Math.max(0, (pageData.total || 0) - 1),
            },
          ])
        );
        return { ...previous, pages };
      });
    },
    [key]
  );

  return {
    items,
    loading,
    loadingMore,
    error,
    hasMore,
    total,
    page: activePage,
    loadMore,
    refresh,
    updateItem,
    removeItem,
  };
}

export default usePaginatedQuery;
