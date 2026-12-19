import { useCallback, useEffect, useState } from 'react';
import { api, DashboardSummary } from '../../../api/client';

export type DashboardState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'success'; data: DashboardSummary };

/**
 * Reads the dashboard summary through the existing API boundary (demo data today).
 * Swap for a TanStack Query hook when the real endpoint is connected.
 */
export function useDashboard(): DashboardState {
  const [state, setState] = useState<DashboardState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt(a => a + 1), []);

  useEffect(() => {
    let alive = true;
    setState({ status: 'loading' });
    api.getDashboard()
      .then(res => { if (alive) setState({ status: 'success', data: res.data }); })
      .catch(() => { if (alive) setState({ status: 'error', retry }); });
    return () => { alive = false; };
  }, [attempt, retry]);

  return state;
}
