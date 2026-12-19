/**
 * Submit flow for one recorded answer, free of React so it can be unit-tested. Same order as the website:
 *   1. transcribe — upload the recording to the Python STT service (`api/stt.api.ts`)
 *   2. nothing heard → stop here: no AI score spent, nothing saved
 *   3. spend one practice score (`checking-score-count`, checking=0) — the server's gate
 *   4. score on the device (the backend does not score speech)
 *   5. save score + transcript + recording (`scores-{cat}`)
 * One submission at a time. A failed step 1/3 retries from the start; a failed step 5 retries the save only, so an
 * ordinary save retry never spends a second score. An unsaved result is held until it is saved or `reset` (discard).
 *
 * Server limits (no idempotency key on either call): if the response to step 3 is lost, the score may already be spent
 * and retrying can spend another; if the response to step 5 is lost, retrying can store the attempt twice.
 */
import { QuotaError, storedAsCore, type Quota, type SaveInput, type SpeakingQuestion } from '../api/speaking.api';
import { scoreSpeaking, type SpeakingCategory, type SpeakingScore } from '../scoring/speaking';
import { isScorable, type RecordedAnswer, type SpokenAnswer } from '../speech/recording';

export const OFFLINE = 'You appear to be offline. Check your internet connection and try again.';

export type SubmitState =
  | { status: 'idle' }
  /** Uploading the recording to speech-to-text; `progress` 0–1 while uploading, then 1 while it is processed. */
  | { status: 'transcribing'; progress: number }
  /** `retrying`: a held result is being saved again; keep showing it. */
  | { status: 'saving'; retrying?: { score: SpeakingScore; answer: SpokenAnswer } }
  /** Nothing was recognised: not scored, no quota spent, nothing saved. */
  | { status: 'empty' }
  /** The plan doesn't allow scoring; nothing was spent. */
  | { status: 'blocked'; message: string }
  | { status: 'saved'; score: SpeakingScore; answer: SpokenAnswer; remaining: Quota['remaining'] }
  /** Transcription or the quota call failed (offline, timeout…). `scoreMayBeUsed`: the quota call got no usable answer. */
  | { status: 'failed'; message: string; scoreMayBeUsed?: boolean; retry: () => void }
  /** Scored and the score spent, but saving failed — `retry` saves again without spending. */
  | { status: 'unsaved'; score: SpeakingScore; answer: SpokenAnswer; message: string; retry: () => void };

export type SubmitContext = {
  category: SpeakingCategory;
  question: SpeakingQuestion | undefined;
  userId: string | undefined;
  /** The student's exam is PTE Core (changes the di/rts content scale and how the attempt is stored). */
  pteCore: boolean;
};

export type SubmitApi = {
  transcribe: (uri: string, onProgress: (fraction: number) => void) => Promise<string>;
  quota: (userId: string, category: SpeakingCategory, questionId: number, spend: boolean) => Promise<Quota>;
  save: (input: SaveInput) => Promise<void>;
};

export type Submitter = {
  /** Ignored while a submission is in flight or a result is waiting to be saved. */
  submit: (recording: RecordedAnswer) => void;
  /** Drops any in-flight or unsaved result (new attempt, new question, or the student chose to discard). */
  reset: () => void;
};

export function createSubmitter(
  api: SubmitApi,
  context: () => SubmitContext,
  onState: (s: SubmitState) => void,
  onSaved?: () => void,
): Submitter {
  let run = 0;
  let inFlight = false;
  let unsaved = false;
  const message = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

  async function save(id: number, ctx: SubmitContext & { userId: string; question: SpeakingQuestion },
    answer: SpokenAnswer, score: SpeakingScore, remaining: Quota['remaining'], retrying = false): Promise<void> {
    inFlight = true;
    onState(retrying ? { status: 'saving', retrying: { score, answer } } : { status: 'saving' });
    try {
      await api.save({
        category: ctx.category, questionId: ctx.question.id, userId: ctx.userId, transcript: answer.transcript,
        score, pteCore: storedAsCore(ctx.category, ctx.pteCore), audioUri: answer.audioUri,
      });
      if (run !== id) return;
      unsaved = false;
      onState({ status: 'saved', score, answer, remaining });
      onSaved?.();
    } catch (e) {
      if (run !== id) return;
      unsaved = true;
      onState({ status: 'unsaved', score, answer, message: message(e, 'Couldn’t save your score.'),
        retry: () => { if (!inFlight && run === id) void save(id, ctx, answer, score, remaining, true); } });
    } finally {
      if (run === id) inFlight = false;
    }
  }

  async function submitNow(id: number, recording: RecordedAnswer): Promise<void> {
    const ctx = context();
    const retry = () => submit(recording);
    const { userId, question } = ctx;
    if (!userId || !question) { onState({ status: 'failed', message: OFFLINE, retry }); return; }
    const stopFailed = (e: unknown, scoreMayBeUsed = false) => {
      if (run !== id) return;
      inFlight = false;
      if (e instanceof QuotaError) onState({ status: 'blocked', message: e.message });
      else onState({ status: 'failed', message: message(e, OFFLINE), scoreMayBeUsed, retry });
    };

    inFlight = true;
    onState({ status: 'transcribing', progress: 0 });
    let transcript: string;
    try {
      transcript = await api.transcribe(recording.uri, p => { if (run === id) onState({ status: 'transcribing', progress: p }); });
    } catch (e) { stopFailed(e); return; }
    if (run !== id) return;

    const answer: SpokenAnswer = { transcript, durationSec: recording.durationSec, wordTimesMs: [], audioUri: recording.uri };
    if (!isScorable(answer)) { inFlight = false; onState({ status: 'empty' }); return; }

    onState({ status: 'saving' });
    let remaining: Quota['remaining'];
    try {
      remaining = (await api.quota(userId, ctx.category, question.id, true)).remaining;
    } catch (e) { stopFailed(e, true); return; }
    if (run !== id) return;

    const score = scoreSpeaking({
      category: ctx.category, reference: question.text, transcript, durationSec: answer.durationSec,
      wordTimesMs: answer.wordTimesMs, keywordLength: question.keywordLength, pteCore: ctx.pteCore,
    });
    await save(id, { ...ctx, userId, question }, answer, score, remaining);
  }

  function submit(recording: RecordedAnswer): void {
    if (inFlight || unsaved) return;
    const id = ++run;
    void submitNow(id, recording);
  }

  return {
    submit,
    reset: () => { run += 1; inFlight = false; unsaved = false; onState({ status: 'idle' }); },
  };
}
