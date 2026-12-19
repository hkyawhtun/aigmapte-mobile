import { useCallback, useRef, useState } from 'react';

/**
 * Runs one async submit at a time. The ref blocks a second tap that lands before
 * React re-renders the disabled/busy button (prevents duplicate login/register requests).
 */
export function useSubmit(): { busy: boolean; run: (task: () => Promise<void>) => Promise<void> } {
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (task: () => Promise<void>) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try { await task(); } finally { inFlight.current = false; setBusy(false); }
  }, []);
  return { busy, run };
}
