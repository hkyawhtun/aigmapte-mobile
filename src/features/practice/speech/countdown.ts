/**
 * Wall-clock countdown (no React). Ticks from the real time left, so a slow JS thread or a dropped
 * interval never stretches the exam timer, and `onDone` fires exactly once.
 * Returns a function that stops it without firing `onDone`.
 */
export function startCountdown(
  seconds: number,
  handlers: { onTick: (secondsLeft: number) => void; onDone: () => void },
  now: () => number = Date.now,
): () => void {
  const endAt = now() + seconds * 1000;
  let finished = false;
  const id = setInterval(() => {
    if (finished) return;
    const left = Math.max(0, Math.ceil((endAt - now()) / 1000));
    handlers.onTick(left);
    if (left === 0) { finished = true; clearInterval(id); handlers.onDone(); }
  }, 250);
  return () => { finished = true; clearInterval(id); };
}

export const mmss = (sec: number): string =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
