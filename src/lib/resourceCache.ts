/**
 * Cache and loading rules behind `useResource`, free of React so they can be unit-tested.
 * Every snapshot carries the key it belongs to: data for one key is never shown for another.
 */
export type Snapshot = { key: string; data?: unknown; error?: Error; loading: boolean };

const CACHE_MS = 5 * 60 * 1000;
const cache = new Map<string, { at: number; data: unknown }>();
/** Latest request per key, so a slow earlier one can't overwrite a newer result in the cache. */
const latest = new Map<string, number>();
let requests = 0;

/** What to show for `key` before (or without) a request: its own cached data, or loading. */
export function snapshotFor(key: string): Snapshot {
  const hit = cache.get(key);
  return hit ? { key, data: hit.data, loading: Date.now() - hit.at >= CACHE_MS } : { key, loading: true };
}

/**
 * Loads `key`, reporting each state to `onChange`. A fresh cached value is used unless `force`.
 * Returns a cancel function: after it, nothing more is reported (superseded key or unmounted screen).
 */
export function loadResource(key: string, load: () => Promise<unknown>, onChange: (s: Snapshot) => void, force = false): () => void {
  const current = snapshotFor(key);
  if (!force && !current.loading) { onChange(current); return () => {}; }

  let alive = true;
  const id = ++requests;
  latest.set(key, id);
  onChange({ key, data: current.data, loading: true });
  load()
    .then(data => {
      // A request that finishes after sign-out (`clearResourceCache`) or after a newer one is not cached.
      if (latest.get(key) === id) cache.set(key, { at: Date.now(), data });
      if (alive) onChange({ key, data, loading: false });
    })
    .catch((e: unknown) => {
      const error = e instanceof Error ? e : new Error('Something went wrong');
      if (alive) onChange({ key, data: cache.get(key)?.data, error, loading: false });
    });
  return () => { alive = false; };
}

/** Clears cached server data (call on sign-out). */
export function clearResourceCache(): void {
  cache.clear();
  latest.clear();
}
