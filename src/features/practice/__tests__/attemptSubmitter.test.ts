/// <reference types="jest" />
import { ApiError } from '../../../api/http';
import { QuotaError, type SaveInput, type SpeakingQuestion } from '../api/speaking.api';
import { createSubmitter, type SubmitApi, type SubmitContext, type SubmitState } from '../hooks/attemptSubmitter';
import type { RecordedAnswer } from '../speech/recording';

const question: SpeakingQuestion = { id: 77, title: 'Vikings', text: 'Invaders pirates warriors the history books taught us' };
const recording: RecordedAnswer = { uri: 'file:///cache/answer.m4a', durationSec: 12 };
const HEARD = 'invaders pirates warriors the history books taught us';
const ctx: SubmitContext = { category: 'ra', question, userId: '42', pteCore: false };

/** Deferred promises let a test hold a request "in flight". */
function deferred<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>(res => { resolve = res; });
  return { promise, resolve };
}
const flush = () => new Promise(r => setTimeout(r, 0));

function setup(api: Partial<SubmitApi> = {}, context: SubmitContext = ctx) {
  const states: SubmitState[] = [];
  const saved: SaveInput[] = [];
  const order: string[] = [];
  const full: SubmitApi = {
    transcribe: api.transcribe ?? (async (_uri, onProgress) => { order.push('transcribe'); onProgress(0.5); onProgress(1); return HEARD; }),
    quota: api.quota ?? (async () => { order.push('quota'); return { remaining: 9 }; }),
    save: api.save ?? (async input => { order.push('save'); saved.push(input); }),
  };
  const onSaved = jest.fn();
  const submitter = createSubmitter(full, () => context, s => states.push(s), onSaved);
  return { submitter, states, saved, order, onSaved, last: () => states.at(-1) };
}

describe('createSubmitter', () => {
  it('transcribes, then spends a score, scores on the device and uploads score + transcript + recording', async () => {
    const t = setup();
    t.submitter.submit(recording);
    await flush();
    expect(t.order).toEqual(['transcribe', 'quota', 'save']);
    expect(t.saved[0]).toMatchObject({ category: 'ra', questionId: 77, userId: '42', transcript: HEARD, audioUri: recording.uri, pteCore: false });
    const last = t.last();
    expect(last?.status).toBe('saved');
    if (last?.status === 'saved') {
      expect(last.score.recognizedWords).toBe(8);
      expect(last.score.durationSec).toBe(12);
      expect(last.answer).toEqual({ transcript: HEARD, durationSec: 12, wordTimesMs: [], audioUri: recording.uri });
      expect(last.remaining).toBe(9);
    }
    expect(t.onSaved).toHaveBeenCalledTimes(1);
  });

  it('reports upload progress, then scoring', async () => {
    const t = setup();
    t.submitter.submit(recording);
    await flush();
    expect(t.states.slice(0, 4)).toEqual([
      { status: 'transcribing', progress: 0 },
      { status: 'transcribing', progress: 0.5 },
      { status: 'transcribing', progress: 1 },
      { status: 'saving' },
    ]);
  });

  it('spends nothing and saves nothing when the service hears nothing (it answers " " to silence)', async () => {
    const t = setup({ transcribe: async () => ' ' });
    t.submitter.submit(recording);
    await flush();
    expect(t.last()).toEqual({ status: 'empty' });
    expect(t.order).toEqual([]);
  });

  it('spends nothing when transcription fails, and Retry transcribes again', async () => {
    let fail = true;
    let calls = 0;
    const t = setup({ transcribe: async () => { calls += 1; if (fail) throw new ApiError('network', 'You appear to be offline.'); return HEARD; } });
    t.submitter.submit(recording);
    await flush();
    const failed = t.last();
    expect(failed).toMatchObject({ status: 'failed', message: 'You appear to be offline.' });
    expect(t.order).toEqual([]); // no quota spent
    fail = false;
    if (failed?.status === 'failed') failed.retry();
    await flush();
    expect(calls).toBe(2);
    expect(t.last()?.status).toBe('saved');
  });

  it('ignores a second submit while the first is in flight (no duplicate upload)', async () => {
    const stt = deferred<string>();
    let transcribes = 0;
    const t = setup({ transcribe: () => { transcribes += 1; return stt.promise; } });
    t.submitter.submit(recording);
    t.submitter.submit(recording);
    await flush();
    t.submitter.submit(recording);
    stt.resolve(HEARD);
    await flush();
    expect(transcribes).toBe(1);
    expect(t.order).toEqual(['quota', 'save']);
  });

  it('reports a blocked plan without saving', async () => {
    const t = setup({ quota: async () => { throw new QuotaError('used_up', 'No scores left.'); } });
    t.submitter.submit(recording);
    await flush();
    expect(t.last()).toEqual({ status: 'blocked', message: 'No scores left.' });
    expect(t.saved).toHaveLength(0);
  });

  it('keeps the score when the upload fails, and Retry saves it without spending or transcribing again', async () => {
    let fail = true;
    let saves = 0;
    const t = setup({ save: async () => { saves += 1; if (fail) throw new ApiError('http', 'Server error.', 500); } });
    t.submitter.submit(recording);
    await flush();
    const unsaved = t.last();
    expect(unsaved?.status).toBe('unsaved');
    if (unsaved?.status !== 'unsaved') return;
    expect(unsaved.message).toBe('Server error.');

    fail = false;
    unsaved.retry();
    unsaved.retry(); // double tap
    await flush();
    expect(saves).toBe(2);
    expect(t.order.filter(s => s === 'quota')).toHaveLength(1);
    expect(t.order.filter(s => s === 'transcribe')).toHaveLength(1);
    expect(t.last()?.status).toBe('saved');
  });

  it('holds the unsaved result while retrying, and ignores a new recording until it is saved', async () => {
    const second = deferred<void>();
    let saves = 0;
    const t = setup({ save: async () => { saves += 1; if (saves === 1) throw new ApiError('timeout', 'Too slow.'); await second.promise; } });
    t.submitter.submit(recording);
    await flush();
    const unsaved = t.last();
    if (unsaved?.status !== 'unsaved') throw new Error('expected an unsaved result');

    t.submitter.submit(recording);
    await flush();
    expect(t.last()).toBe(unsaved);

    unsaved.retry();
    expect(t.last()).toEqual({ status: 'saving', retrying: { score: unsaved.score, answer: unsaved.answer } });
    second.resolve();
    await flush();
    expect(t.last()?.status).toBe('saved');
    expect(t.order.filter(s => s === 'quota')).toHaveLength(1);
  });

  it('discards only on reset; the old retry then does nothing', async () => {
    let saves = 0;
    const t = setup({ save: async () => { saves += 1; throw new ApiError('http', 'Server error.', 500); } });
    t.submitter.submit(recording);
    await flush();
    const unsaved = t.last();
    if (unsaved?.status !== 'unsaved') throw new Error('expected an unsaved result');
    t.submitter.reset();
    unsaved.retry();
    await flush();
    expect(saves).toBe(1);
    expect(t.last()).toEqual({ status: 'idle' });
    t.submitter.submit(recording);
    await flush();
    expect(saves).toBe(2);
  });

  it('does not claim the score is unused when the quota call got no answer', async () => {
    const lost = setup({ quota: async () => { throw new ApiError('timeout', 'Too slow.'); } });
    lost.submitter.submit(recording);
    await flush();
    expect(lost.last()).toMatchObject({ status: 'failed', scoreMayBeUsed: true });

    const stt = setup({ transcribe: async () => { throw new ApiError('network', 'Offline.'); } });
    stt.submitter.submit(recording);
    await flush();
    expect(stt.last()).toMatchObject({ status: 'failed', scoreMayBeUsed: false });
  });

  it('drops a late result after Try again / Next question (reset)', async () => {
    const stt = deferred<string>();
    const t = setup({ transcribe: () => stt.promise });
    t.submitter.submit(recording);
    await flush();
    t.submitter.reset();
    stt.resolve(HEARD);
    await flush();
    expect(t.last()).toEqual({ status: 'idle' });
    expect(t.order).toEqual([]);
    expect(t.onSaved).not.toHaveBeenCalled();
  });

  it('allows a new attempt after reset', async () => {
    const t = setup();
    t.submitter.submit(recording);
    await flush();
    t.submitter.reset();
    t.submitter.submit(recording);
    await flush();
    expect(t.order).toEqual(['transcribe', 'quota', 'save', 'transcribe', 'quota', 'save']);
  });
});
