import { useCallback, useEffect, useState } from 'react';
import { loadResource, snapshotFor, type Snapshot } from './resourceCache';

export { clearResourceCache } from './resourceCache';

export type Resource<T> =
  | { status: 'loading' }
  | { status: 'error'; error: Error; retry: () => void }
  | { status: 'success'; data: T; refresh: () => void; refreshing: boolean };

/**
 * Minimal cached loader for read-only screens (loading → success | error, with retry and refresh).
 * Interim until TanStack Query is installed; keep call sites shaped like `useQuery` so the swap is mechanical.
 */
export function useResource<T>(key: string, load: () => Promise<T>): Resource<T> {
  const [snapshot, setSnapshot] = useState<Snapshot>(() => snapshotFor(key));
  const [retry, setRetry] = useState({ key, n: 0 });
  const attempt = retry.key === key ? retry.n : 0;

  useEffect(
    () => loadResource(key, load, setSnapshot, attempt > 0),
    // `load` is intentionally not a dependency: callers pass inline functions keyed by `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, attempt],
  );

  const again = useCallback(() => setRetry(r => ({ key, n: r.key === key ? r.n + 1 : 1 })), [key]);
  // On the first render after `key` changes the state still belongs to the old key: ignore it.
  const state = snapshot.key === key ? snapshot : snapshotFor(key);
  if (state.data !== undefined) return { status: 'success', data: state.data as T, refresh: again, refreshing: state.loading };
  if (state.error) return { status: 'error', error: state.error, retry: again };
  return { status: 'loading' };
}
