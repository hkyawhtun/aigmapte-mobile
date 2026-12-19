/// <reference types="jest" />
import { mockFetch } from '../../../test-utils/mocks';
import { setAuthToken } from '../../../api/http';
import { env } from '../../../lib/env';
import { QuotaError, parseAttempts, parseQuestionPage, speakingApi, storedAsCore, type SaveInput } from '../api/speaking.api';
import { attemptSummary } from '../components/attemptSummary';
import { scoreSpeaking } from '../scoring/speaking';

// Jest runs on Node's FormData (Blob-only); the app runs on React Native's, which takes `{ uri, name, type }` files.
const nodeFormData = globalThis.FormData;
beforeAll(() => {
  globalThis.FormData = (jest.requireActual('react-native/Libraries/Network/FormData') as { default: typeof FormData }).default;
});
afterAll(() => { globalThis.FormData = nodeFormData; });

beforeEach(() => setAuthToken('tok'));
afterEach(() => setAuthToken(null));

const paginator = (rows: unknown[], page = 3, last = 120) => ({ status: 1, data: { current_page: page, last_page: last, data: rows } });

/** Reads fields back out of the FormData the client sent (RN and DOM FormData both expose one of these). */
function formFields(raw: unknown): Record<string, unknown> {
  const f = raw as { getParts?: () => { fieldName: string; string?: string; uri?: string }[]; entries?: () => Iterable<[string, unknown]> };
  if (f.getParts) return Object.fromEntries(f.getParts().map(p => [p.fieldName, p.string ?? p]));
  if (f.entries) return Object.fromEntries(f.entries());
  throw new Error('not a FormData');
}

describe('parseQuestionPage', () => {
  it('maps the one-per-page paginator', () => {
    expect(parseQuestionPage(paginator([{ id: '77', title: 'RA #77', content: 'Some text.', keyword_length: null, difficulty_level: 'easy' }]))).toEqual({
      question: { id: 77, title: 'RA #77', text: 'Some text.', keywordLength: undefined, difficulty: 'easy' }, page: 3, total: 120,
    });
  });

  it('returns null when there are no active questions', () => {
    expect(parseQuestionPage(paginator([], 1, 1))).toBeNull();
  });
});

describe('speakingApi.question', () => {
  it('GETs admin/get-test-post-ra?page=N with the Bearer token', async () => {
    const { calls } = mockFetch({ status: 200, body: paginator([{ id: 1, title: 't', content: 'c' }]) });
    await speakingApi.question('ra', 3);
    expect(calls[0]?.url).toBe(`${env.backendUrl}/admin/get-test-post-ra?page=3`);
    expect(calls[0]?.headers.Authorization).toBe('Bearer tok');
  });

  it('turns a malformed body into a friendly error', async () => {
    mockFetch({ status: 200, body: { status: 1, data: { data: [{ id: 1 }] } } });
    await expect(speakingApi.question('ra', 1)).rejects.toThrow('Unexpected response from the server.');
  });
});

describe('speakingApi.quota', () => {
  it('checks without spending, and spends with checking=0', async () => {
    const { calls } = mockFetch(
      { status: 200, body: { status: 1, scoring_count: 'unlimited' } },
      { status: 200, body: { status: 1, scoring_count: 4 } },
    );
    await expect(speakingApi.quota('42', 'ra', 77, false)).resolves.toEqual({ remaining: 'unlimited' });
    await expect(speakingApi.quota('42', 'ra', 77, true)).resolves.toEqual({ remaining: 4 });
    expect(calls[0]?.url).toBe(`${env.backendUrl}/admin/checking-score-count/42?scoring_type=1&activity_id=77&category=ra&checking=1`);
    expect(calls[1]?.url).toContain('checking=0');
  });

  it.each([[2, 'rejected'], [3, 'used_up'], [4, 'pending']])('maps status %i to QuotaError %s', async (status, code) => {
    mockFetch({ status: 200, body: { status, message: 'x' } });
    const err = await speakingApi.quota('42', 'ra', 77, true).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(QuotaError);
    expect((err as QuotaError).code).toBe(code);
  });

  it('reports a missing plan (backend 400) as a QuotaError', async () => {
    mockFetch({ status: 400, body: { status: 0, message: 'Exception Error!' } });
    await expect(speakingApi.quota('42', 'ra', 77, true)).rejects.toBeInstanceOf(QuotaError);
  });

  it('passes offline errors through so the caller can retry', async () => {
    mockFetch('offline');
    const err = await speakingApi.quota('42', 'ra', 77, true).catch((e: unknown) => e);
    expect(err).not.toBeInstanceOf(QuotaError);
  });
});

describe('speakingApi.save', () => {
  const score = scoreSpeaking({ category: 'ra', reference: 'hello world', transcript: 'hello world', durationSec: 5, wordTimesMs: [] });
  const input: SaveInput = { category: 'ra', questionId: 77, userId: '42', transcript: 'hello world', score, pteCore: false, audioUri: 'file:///cache/rec.wav' };

  it('POSTs the score and recording as multipart to admin/scores-ra', async () => {
    const { calls } = mockFetch({ status: 200, body: { status: 1, message: 'Created Successfully!' } });
    await speakingApi.save(input);
    expect(calls[0]?.url).toBe(`${env.backendUrl}/admin/scores-ra`);
    expect(calls[0]?.method).toBe('POST');
    expect(calls[0]?.headers['Content-Type']).toBeUndefined(); // fetch adds the multipart boundary
    const f = formFields(calls[0]?.raw);
    expect(f).toMatchObject({
      category: 'ra', post_id: '77', user_id: '42', user_recording_transcript: 'hello world', pte_core: '0',
      number_of_recognized_words: '2', number_of_words_in_post: '2', length_of_recording_in_sec: '5',
      overall_points: String(score.overallPoints),
    });
    expect(JSON.parse(String(f.points))).toEqual({ content: score.content90, pronunciation: score.pronunciation90, fluency: score.fluency90 });
    expect(f.audio).toBeDefined();
  });

  it('retries without audio when the server fails to convert it (5xx)', async () => {
    const { calls } = mockFetch({ status: 500, body: {} }, { status: 200, body: { status: 1 } });
    await speakingApi.save(input);
    expect(calls).toHaveLength(2);
    expect(formFields(calls[1]?.raw).audio).toBeUndefined();
  });

  it('does not retry validation errors', async () => {
    mockFetch({ status: 422, body: { status: 0, errors: { user_recording_transcript: ['required'] } } });
    await expect(speakingApi.save(input)).rejects.toThrow('required');
  });
});

describe('parseAttempts', () => {
  it('parses the stored points JSON and keeps the recording path', () => {
    const out = parseAttempts({
      status: 1,
      user_record_scores: { current_page: 1, last_page: 1, data: [
        { id: 9, created_at: '2026-11-20T10:00:00.000000Z', points: '{"content":80,"pronunciation":70,"fluency":60}', user_transcript: 'hi', length_of_recording_in_sec: '12', ai_reading: '/recording/ra/a.mp3' },
        { id: 10, created_at: '2026-11-21T10:00:00.000000Z', points: 'not json', user_transcript: null, ai_reading: null },
      ] },
    });
    expect(out.attempts[0]).toEqual({ id: 9, createdAt: '2026-11-20T10:00:00.000000Z', content90: 80, pronunciation90: 70, fluency90: 60, overall90: 70, transcript: 'hi', durationSec: 12, audioPath: '/recording/ra/a.mp3' });
    expect(out.attempts[1]).toMatchObject({ overall90: 0, transcript: '', audioPath: undefined });
  });
});

describe('Answer Short Question history (M3)', () => {
  // Row shape of `admin/record_scores`: `category`, `points` (JSON string) and `overall_point` (= scores.overall_points).
  const history = (row: Record<string, unknown>) => {
    const [attempt] = parseAttempts({ user_record_scores: { current_page: 1, last_page: 1, data: [
      { id: 1, category: 'asq', created_at: 'x', length_of_recording_in_sec: 3, ...row },
    ] } }).attempts;
    if (!attempt) throw new Error('no attempt parsed');
    return attemptSummary(attempt);
  };
  const points = (content: number) => JSON.stringify({ content, pronunciation: null, fluency: null });

  it('shows a correct answer as 1/1 and a wrong one as 0/1', () => {
    expect(history({ points: points(1), overall_point: 1 })).toEqual({ score: '1/1', detail: 'Correct · 3s' });
    expect(history({ points: points(0), overall_point: 0 })).toEqual({ score: '0/1', detail: 'Incorrect · 3s' });
  });

  it('falls back to overall_point when the row has no points, and shows a dash when it has neither', () => {
    expect(history({ points: null, overall_point: '1' })).toMatchObject({ score: '1/1' });
    expect(history({ points: null, overall_point: null })).toEqual({ score: '—', detail: 'No score · 3s' });
  });

  it('round-trips what the app saves', async () => {
    const { calls } = mockFetch({ status: 200, body: { status: 1 } });
    const s = scoreSpeaking({ category: 'asq', reference: 'thermometer', transcript: 'thermometer', durationSec: 3, wordTimesMs: [] });
    await speakingApi.save({ category: 'asq', questionId: 9, userId: '42', transcript: 'thermometer', score: s, pteCore: false });
    const f = formFields(calls[0]?.raw);
    expect(history({ points: f.points, overall_point: f.overall_points })).toMatchObject({ score: '1/1' });
  });

  it('leaves other tasks on the 10–90 scale', () => {
    expect(history({ category: 'ra', points: '{"content":80,"pronunciation":70,"fluency":60}' })).toEqual({ score: '70', detail: 'C 80 · P 70 · F 60 · 3s' });
  });
});

describe('all speaking tasks', () => {
  const row = (over: Record<string, unknown>) => paginator([{ id: 5, title: 't', content: 'c', ...over }]);

  it('builds media URLs the website way (media_type "1" = full URL, else storage/{category}/{file})', () => {
    expect(parseQuestionPage(row({ media: 'rs_12.mp3', media_type: '0' }), 'rs')?.question.mediaUrl).toBe(`${env.backendUrl}/storage/rs/rs_12.mp3`);
    expect(parseQuestionPage(row({ media: 'https://cdn.example.test/a.mp3', media_type: '1' }), 'rl')?.question.mediaUrl).toBe('https://cdn.example.test/a.mp3');
    expect(parseQuestionPage(row({ media: null }), 'ra')?.question.mediaUrl).toBeUndefined();
    expect(parseQuestionPage(row({ audio_text: '  You are at a library.  ' }), 'rts')?.question.audioText).toBe('You are at a library.');
  });

  it('stores only Describe Image and Respond to a Situation as Core, like the website', () => {
    expect(storedAsCore('di', true)).toBe(true);
    expect(storedAsCore('rts', true)).toBe(true);
    for (const c of ['ra', 'rs', 'rl', 'asq', 'sgd'] as const) expect(storedAsCore(c, true)).toBe(false);
    expect(storedAsCore('rts', false)).toBe(false);
  });

  it('saves every task through scores-ra with its own category', async () => {
    const { calls } = mockFetch({ status: 200, body: { status: 1 } });
    const s = scoreSpeaking({ category: 'rl', reference: 'a b', transcript: 'a b', durationSec: 20, wordTimesMs: [] });
    await speakingApi.save({ category: 'rl', questionId: 9, userId: '42', transcript: 'a b', score: s, pteCore: false });
    expect(calls[0]?.url).toBe(`${env.backendUrl}/admin/scores-ra`);
    expect(formFields(calls[0]?.raw)).toMatchObject({ category: 'rl', post_id: '9' });
  });

  it('sends Core Respond to a Situation content as "appropriacy"', async () => {
    const { calls } = mockFetch({ status: 200, body: { status: 1 } });
    const s = scoreSpeaking({ category: 'rts', reference: 'a b', transcript: 'a b', durationSec: 20, wordTimesMs: [], pteCore: true });
    await speakingApi.save({ category: 'rts', questionId: 9, userId: '42', transcript: 'a b', score: s, pteCore: true });
    const f = formFields(calls[0]?.raw);
    expect(JSON.parse(String(f.points))).toEqual({ appropriacy: 90, pronunciation: s.pronunciation90, fluency: s.fluency90 });
    expect(f.pte_core).toBe('1');
  });

  it('sends Answer Short Question as content only (0/1)', async () => {
    const { calls } = mockFetch({ status: 200, body: { status: 1 } });
    const s = scoreSpeaking({ category: 'asq', reference: 'thermometer', transcript: 'thermometer', durationSec: 3, wordTimesMs: [] });
    await speakingApi.save({ category: 'asq', questionId: 9, userId: '42', transcript: 'thermometer', score: s, pteCore: false });
    const f = formFields(calls[0]?.raw);
    expect(JSON.parse(String(f.points))).toEqual({ content: 1, pronunciation: null, fluency: null });
    expect(f.overall_points).toBe('1');
  });

  it('reads "appropriacy" back as content in history', () => {
    const out = parseAttempts({ user_record_scores: { current_page: 1, last_page: 1, data: [
      { id: 1, created_at: 'x', points: '{"appropriacy":60,"pronunciation":70,"fluency":80}' },
    ] } });
    expect(out.attempts[0]).toMatchObject({ content90: 60, overall90: 70 });
  });
});
