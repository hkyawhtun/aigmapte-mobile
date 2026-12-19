/**
 * Speaking practice endpoints — verified against aigma-backend `sta_dev` (routes/admin.php).
 *
 *   question   GET  admin/get-test-post-{cat}?page=N        auth:api. One active question per page, newest first
 *   quota      GET  admin/checking-score-count/{user_id}     ?scoring_type=1&activity_id={post}&category={cat}&checking=0|1
 *                                                             status 1 ok · 2 plan rejected · 3 no scores left · 4 plan awaiting approval
 *                                                             `checking=0` spends one practice score; `checking=1` only checks
 *   save       POST admin/scores-ra                          auth:api, multipart, every speaking task (the `category` field says which;
 *                                                             the website does the same). Optional `audio` is converted to mp3 server-side
 *   history    GET  admin/record_scores/{user_id}/{post_id}  auth:api. `?pte_core=true|false`, 10 per page
 *
 * The backend does not score speech; the app sends the scores it computed (see `scoring/speaking.ts`).
 */
import { ApiError, request } from '../../../api/http';
import { each, isRecord, num, optStr, record, str } from '../../../api/guards';
import { storageUrl } from '../../../lib/env';
import type { SpeakingCategory, SpeakingScore } from '../scoring/speaking';

export type SpeakingQuestion = {
  id: number;
  title: string;
  /** Reference text the answer is scored against (`content`). */
  text: string;
  keywordLength?: number;
  difficulty?: string;
  /** Image (di) or audio prompt (rs, rl, asq, rts, sgd), as a full URL. */
  mediaUrl?: string;
  /** Transcript of the audio / description of the situation (`audio_text`). */
  audioText?: string;
};
export type QuestionPage = { question: SpeakingQuestion; page: number; total: number };

export type Quota = { remaining: number | 'unlimited' };
export type QuotaErrorCode = 'rejected' | 'used_up' | 'pending' | 'unknown';
export class QuotaError extends Error {
  constructor(public code: QuotaErrorCode, message: string) { super(message); }
}

export type Attempt = {
  id: number;
  createdAt: string;
  overall90: number;
  content90: number;
  fluency90: number;
  pronunciation90: number;
  transcript: string;
  durationSec: number;
  /** Absolute storage path of the recording, when one was uploaded. */
  audioPath?: string;
  /**
   * Answer Short Question only: right (1) or wrong (0), `null` if the row holds neither. It is stored without
   * pronunciation or fluency, so the 10–90 fields above don't apply to these attempts.
   */
  shortAnswer?: { point: 0 | 1 | null };
};
export type AttemptPage = { attempts: Attempt[]; page: number; lastPage: number };

export type SaveInput = {
  category: SpeakingCategory;
  questionId: number;
  userId: string;
  transcript: string;
  score: SpeakingScore;
  pteCore: boolean;
  /** Local recording (`.m4a` on Android, `.wav` on iOS). */
  audioUri?: string;
};

/**
 * Whether an attempt is stored (and listed) as PTE Core. The website marks only Describe Image and Respond to a
 * Situation as Core for Core students; every other speaking attempt is stored as Academic. Matching it keeps
 * web and mobile attempts in the same history list.
 */
export const storedAsCore = (category: SpeakingCategory, examIsCore: boolean): boolean =>
  examIsCore && (category === 'di' || category === 'rts');

const invalid = () => new ApiError('invalid', 'Unexpected response from the server.');

/** Laravel paginator → first item + page numbers. Exported for tests. */
/** `media_type` "1" = `media` is already a URL; otherwise it is a file under `storage/{category}/` (website rule). */
function mediaUrlOf(r: Record<string, unknown>, category: SpeakingCategory): string | undefined {
  const media = optStr(r.media)?.trim();
  if (!media) return undefined;
  if (String(r.media_type ?? '') === '1' || /^https?:\/\//i.test(media)) return media;
  return storageUrl(`${category}/${media}`);
}

export function parseQuestionPage(body: Record<string, unknown>, category: SpeakingCategory = 'ra'): QuestionPage | null {
  const p = record(body.data);
  const first = (Array.isArray(p.data) ? p.data : [])[0];
  if (first === undefined) return null;
  const r = record(first);
  const keywordLength = r.keyword_length == null ? undefined : num(r.keyword_length);
  return {
    question: {
      id: num(r.id),
      title: optStr(r.title) ?? `Question ${num(p.current_page)}`,
      text: str(r.content),
      keywordLength: keywordLength && keywordLength > 0 ? keywordLength : undefined,
      difficulty: optStr(r.difficulty_level),
      mediaUrl: mediaUrlOf(r, category),
      audioText: optStr(r.audio_text)?.trim() || undefined,
    },
    page: num(p.current_page),
    total: num(p.last_page),
  };
}

/** `points` is stored as a JSON string `{ content | appropriacy, pronunciation, fluency }` on the 10–90 scale. */
function parsePoints(v: unknown): { content: number; fluency: number; pronunciation: number } {
  let raw: unknown = v;
  if (typeof v === 'string') { try { raw = JSON.parse(v); } catch { raw = null; } }
  const r = isRecord(raw) ? raw : {};
  const n = (x: unknown) => { try { return num(x); } catch { return 0; } };
  return { content: n(r.content ?? r.appropriacy), fluency: n(r.fluency), pronunciation: n(r.pronunciation) };
}

/** asq: `points.content` (0/1, as web and mobile save it), else the row's `overall_point`. */
function shortAnswerPoint(points: unknown, overall: unknown): 0 | 1 | null {
  let raw: unknown = points;
  if (typeof points === 'string') { try { raw = JSON.parse(points); } catch { raw = null; } }
  for (const candidate of [isRecord(raw) ? raw.content : undefined, overall]) {
    if (candidate === 0 || candidate === '0') return 0;
    if (candidate === 1 || candidate === '1') return 1;
  }
  return null;
}

export function parseAttempt(v: unknown): Attempt {
  const r = record(v);
  const p = parsePoints(r.points);
  return {
    id: num(r.id),
    createdAt: str(r.created_at),
    content90: p.content, fluency90: p.fluency, pronunciation90: p.pronunciation,
    overall90: Math.round((p.content + p.fluency + p.pronunciation) / 3),
    transcript: optStr(r.user_transcript) ?? '',
    durationSec: (() => { try { return num(r.length_of_recording_in_sec); } catch { return 0; } })(),
    audioPath: optStr(r.ai_reading),
    shortAnswer: r.category === 'asq' ? { point: shortAnswerPoint(r.points, r.overall_point) } : undefined,
  };
}

export function parseAttempts(body: Record<string, unknown>): AttemptPage {
  const p = record(body.user_record_scores);
  return { attempts: each(p.data, parseAttempt), page: num(p.current_page), lastPage: num(p.last_page) };
}

function quotaError(e: unknown): Error {
  if (!(e instanceof ApiError)) return e instanceof Error ? e : new Error('Something went wrong. Please try again.');
  switch (e.apiStatus) {
    case 2: return new QuotaError('rejected', 'Your subscription plan was not approved. Contact AIGMA support or choose another plan.');
    case 3: return new QuotaError('used_up', 'You’ve used all the AI scores in your plan. Upgrade your plan to keep scoring.');
    case 4: return new QuotaError('pending', 'Your subscription is being checked by our team. Scoring unlocks once it’s approved.');
  }
  // A user without any plan makes the backend throw (HTTP 400, generic message).
  if (e.kind === 'http' && e.httpStatus === 400) return new QuotaError('unknown', 'We couldn’t find an active plan for scoring. Check your plan in Profile.');
  return e;
}

/** Website shapes: asq has content only; Core rts calls content "appropriacy". */
function pointsOf({ category, score, pteCore }: SaveInput): Record<string, number | null> {
  if (category === 'asq') return { content: score.content, pronunciation: null, fluency: null };
  if (category === 'rts' && pteCore) return { appropriacy: score.content90, pronunciation: score.pronunciation90, fluency: score.fluency90 };
  return { content: score.content90, pronunciation: score.pronunciation90, fluency: score.fluency90 };
}

const mimeOf = (uri: string) => (/\.caf$/i.test(uri) ? 'audio/x-caf' : /\.m4a$/i.test(uri) ? 'audio/mp4' : 'audio/wav');

/** React Native's FormData accepts `{ uri, name, type }` for files; the DOM typings don't model it. */
type NativeFile = { uri: string; name: string; type: string };
function appendFile(form: FormData, key: string, file: NativeFile): void {
  // Typings gap only: React Native's FormData reads `{ uri, name, type }` and streams the file.
  form.append(key, file as unknown as Blob, file.name);
}

export const speakingApi = {
  /** `page` is 1-based. Resolves `null` when there are no active questions. */
  async question(category: SpeakingCategory, page: number): Promise<QuestionPage | null> {
    const body = await request(`admin/get-test-post-${category}?page=${page}`, { auth: true });
    try { return parseQuestionPage(body, category); } catch { throw invalid(); }
  },

  /** `spend: false` only checks; `true` uses up one practice score. Throws `QuotaError` for plan problems. */
  async quota(userId: string, category: SpeakingCategory, questionId: number, spend: boolean): Promise<Quota> {
    const qs = `scoring_type=1&activity_id=${questionId}&category=${category}&checking=${spend ? 0 : 1}`;
    let body: Record<string, unknown>;
    try {
      body = await request(`admin/checking-score-count/${encodeURIComponent(userId)}?${qs}`, { auth: true });
    } catch (e) {
      throw quotaError(e);
    }
    const c = body.scoring_count;
    if (c === 'unlimited') return { remaining: 'unlimited' };
    try { return { remaining: num(c) }; } catch { return { remaining: 'unlimited' }; }
  },

  async save(input: SaveInput): Promise<void> {
    const send = async (withAudio: boolean) => {
      const { score } = input;
      const form = new FormData();
      const fields: Record<string, string> = {
        category: input.category,
        post_id: String(input.questionId),
        user_id: input.userId,
        user_recording_transcript: input.transcript,
        overall_points: String(input.category === 'asq' ? score.content : score.overallPoints),
        length_of_recording_in_sec: String(score.durationSec),
        number_of_recognized_words: String(score.recognizedWords),
        number_of_words_in_post: String(score.wordsInReference),
        points: JSON.stringify(pointsOf(input)),
        pte_core: input.pteCore ? '1' : '0',
      };
      for (const [k, v] of Object.entries(fields)) form.append(k, v);
      if (withAudio && input.audioUri) {
        const ext = input.audioUri.split('.').pop() ?? 'wav';
        appendFile(form, 'audio', { uri: input.audioUri, name: `answer.${ext}`, type: mimeOf(input.audioUri) });
      }
      await request('admin/scores-ra', { method: 'POST', form, auth: true, timeoutMs: 60000 });
    };
    try {
      await send(true);
    } catch (e) {
      // The server converts audio with ffmpeg *outside* its error handling, so a conversion failure is
      // a bare 5xx. Save the score without the recording rather than lose the attempt.
      if (input.audioUri && e instanceof ApiError && e.kind === 'http' && (e.httpStatus ?? 0) >= 500) await send(false);
      else throw e;
    }
  },

  async history(userId: string, questionId: number, pteCore: boolean, page = 1): Promise<AttemptPage> {
    const body = await request(
      `admin/record_scores/${encodeURIComponent(userId)}/${questionId}?pte_core=${pteCore}&page=${page}`, { auth: true });
    try { return parseAttempts(body); } catch { throw invalid(); }
  },
};
