import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchCached,
  setCachedData,
  subscribeToInvalidations,
} from "../api/queryCache";

export function useCachedQuery(key, loader, options = {}) {
  const { ttl = 60_000, enabled = true, initialData = null } = options;
  const [state, setState] = useState({
    data: initialData,
    loading: enabled,
    error: null,
  });
  const loaderRef = useRef(loader);
  const initialDataRef = useRef(initialData);
  const aliveRef = useRef(true);

  useEffect(() => {
    loaderRef.current = loader;
  }, [loader]);

  useEffect(() => {
    initialDataRef.current = initialData;
  }, [initialData]);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  useEffect(() => {
    setState({ data: initialDataRef.current, loading: enabled, error: null });
  }, [key, enabled]);

  const load = useCallback(
    async (force = false) => {
      if (!enabled) {
        setState({ data: initialDataRef.current, loading: false, error: null });
        return;
      }

      setState((previous) => ({ ...previous, loading: true, error: null }));
      try {
        const data = await fetchCached(key, () => loaderRef.current(), { ttl, force });
        if (aliveRef.current) setState({ data, loading: false, error: null });
      } catch (error) {
        if (aliveRef.current) {
          setState((previous) => ({ ...previous, loading: false, error }));
        }
      }
    },
    [key, enabled, ttl]
  );

  useEffect(() => {
    load(false);
  }, [load]);

  useEffect(
    () =>
      subscribeToInvalidations((prefix) => {
        if (!prefix || key.startsWith(prefix)) load(true);
      }),
    [key, load]
  );

  const refresh = useCallback(() => load(true), [load]);

  const setData = useCallback(
    (updater) => {
      setState((previous) => {
        const data = typeof updater === "function" ? updater(previous.data) : updater;
        setCachedData(key, data, ttl);
        return { ...previous, data };
      });
    },
    [key, ttl]
  );

  return { ...state, refresh, setData };
}

export default useCachedQuery;
