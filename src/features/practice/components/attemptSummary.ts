import type { Attempt } from '../api/speaking.api';

/** Badge and detail line for one past attempt. Answer Short Question is out of 1, as on the website. */
export function attemptSummary(a: Attempt): { score: string; detail: string } {
  const time = a.durationSec ? ` · ${a.durationSec}s` : '';
  if (!a.shortAnswer) return { score: String(a.overall90), detail: `C ${a.content90} · P ${a.pronunciation90} · F ${a.fluency90}${time}` };
  const { point } = a.shortAnswer;
  if (point === null) return { score: '—', detail: `No score${time}` };
  return { score: `${point}/1`, detail: `${point === 1 ? 'Correct' : 'Incorrect'}${time}` };
}
