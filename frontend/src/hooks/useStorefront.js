import { useCallback, useEffect, useRef, useState } from 'react';
import storefrontApi from '../services/storefrontApi';

/**
 * Tiny data hook with an in-memory cache (stale-while-revalidate).
 * `key` identifies the request; pass null to skip fetching.
 * Cached data is shown immediately while a fresh copy loads in the background.
 */
const cache = new Map();

/*
 * Requests in flight, shared by key: components that ask for the same data at the same time
 * (e.g. header, footer and stats all reading settings) share one network request. The request is
 * aborted only when no component still needs it; the check is deferred a tick so React's dev
 * StrictMode mount → unmount → mount doesn't abort and restart it.
 */
const inflight = new Map();

function subscribe(key, fetcher) {
  let entry = inflight.get(key);
  if (!entry) {
    const controller = new AbortController();
    entry = { controller, users: 0, promise: null };
    const current = entry;
    entry.promise = fetcher({ signal: controller.signal })
      .then((data) => {
        cache.set(key, data);
        return data;
      })
      .finally(() => {
        if (inflight.get(key) === current) inflight.delete(key);
      });
    inflight.set(key, entry);
  }
  const shared = entry;
  shared.users += 1;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    shared.users -= 1;
    setTimeout(() => {
      if (shared.users === 0 && inflight.get(key) === shared) {
        inflight.delete(key);
        shared.controller.abort();
      }
    }, 0);
  };
  return { promise: shared.promise, release };
}

export function useFetch(key, fetcher) {
  const [result, setResult] = useState({ key: null, data: undefined, error: null });
  const [attempt, setAttempt] = useState(0);
  const fetcherRef = useRef(fetcher);

  // Keep the latest fetcher without re-triggering the request (runs before the fetch effect).
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  useEffect(() => {
    if (!key) return undefined;
    const { promise, release } = subscribe(key, fetcherRef.current);
    let active = true;
    promise
      .then((data) => {
        if (active) setResult({ key, data, error: null });
      })
      .catch((error) => {
        if (active && error.name !== 'AbortError') setResult({ key, data: cache.get(key), error });
      });
    return () => {
      active = false;
      release();
    };
  }, [key, attempt]);

  const reload = useCallback(() => {
    setResult((r) => ({ ...r, key: null, error: null }));
    setAttempt((n) => n + 1);
  }, []);

  const settled = result.key === key;
  const data = settled ? result.data : cache.get(key);
  return {
    data,
    error: settled ? result.error : null,
    loading: Boolean(key) && !settled && data === undefined,
    reload,
  };
}

export const useSiteSettings = () => useFetch('settings', (o) => storefrontApi.getSettings(o));
export const useCollections = () => useFetch('collections', (o) => storefrontApi.getCollections(o));
export const useTestimonials = () => useFetch('testimonials', (o) => storefrontApi.getTestimonials(o));
