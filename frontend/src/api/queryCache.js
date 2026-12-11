const cache = new Map();
const inFlight = new Map();
const listeners = new Set();

const pruneExpired = () => {
  const now = Date.now();
  for (const [key, entry] of cache.entries()) {
    if (entry.expiresAt <= now) cache.delete(key);
  }
};

export function fetchCached(key, loader, { ttl = 60_000, force = false } = {}) {
  const now = Date.now();
  const existing = cache.get(key);

  if (!force && existing && existing.expiresAt > now) {
    return Promise.resolve(existing.data);
  }

  if (inFlight.has(key)) return inFlight.get(key);

  pruneExpired();
  const request = Promise.resolve()
    .then(loader)
    .then((data) => {
      cache.set(key, { data, expiresAt: Date.now() + ttl });
      return data;
    })
    .finally(() => inFlight.delete(key));

  inFlight.set(key, request);
  return request;
}

export function setCachedData(key, data, ttl = 60_000) {
  cache.set(key, { data, expiresAt: Date.now() + ttl });
}

export function subscribeToInvalidations(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function invalidateQueries(prefix = "") {
  if (!prefix) {
    cache.clear();
  } else {
    for (const key of cache.keys()) {
      if (key.startsWith(prefix)) cache.delete(key);
    }
  }
  listeners.forEach((listener) => {
    try {
      listener(prefix);
    } catch {
      // A failing subscriber must not block cache invalidation.
    }
  });
}

export function clearQueryCache() {
  invalidateQueries("");
}
