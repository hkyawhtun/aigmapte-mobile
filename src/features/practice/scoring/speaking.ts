/**
 * Speaking scorer — ported from the AIGMA website (`CourseTest/Speaking/CalculatorScore.js`, the current
 * version; the legacy mobile app has an older copy). The backend does not score speech: the app compares the
 * transcript with the question's reference text and saves the result to `admin/scores-ra`. Keep the bands and
 * scales in step with the website so mobile and web scores are the same.
 *
 * Reference text is the question's `content` for every task: the passage (ra), the sentence (rs), the accepted
 * answer(s) (asq) or the model answer / key words (di, rl, rts, sgd; `keyword_length` overrides the count).
 *
 * Deliberate differences from the website (each one only removes a false mismatch):
 *   - Punctuation such as `; : ! ? "` is stripped from both texts (the website kept it attached, so
 *     "world;" never matched a spoken "world").
 *   - For ra/rs/sgd, a matched spoken word is removed by exact match (the website removed the first word
 *     that merely *contained* it, e.g. "there" for "the").
 *   - Empty questions and zero-length recordings return zero instead of NaN/Infinity.
 *   - Numbers, hyphens and UK/US spelling compare equal ("400" = "four hundred", "cutting-edge" =
 *     "cutting edge", "travelled" = "traveled"): recognisers write them the US/spoken way, and PTE accepts both spellings.
 *   - sgd fluency counts every recognised word as a dictionary word: the Vosk recogniser only outputs words from
 *     its English vocabulary, which is what the website's spell-check filter approximates.
 */
export type SpeakingCategory = 'ra' | 'rs' | 'di' | 'rl' | 'asq' | 'rts' | 'sgd';

export type SpeakingInput = {
  category: SpeakingCategory;
  /** The question's reference text (`content`). */
  reference: string;
  /** What the speech recogniser heard. */
  transcript: string;
  /** Seconds the student actually recorded for. */
  durationSec: number;
  /** Times between recognised words — gaps are pauses. Empty when the recogniser gives no timings. */
  wordTimesMs: readonly number[];
  /** Overrides the reference word count when the question defines key words (`posts.keyword_length`). */
  keywordLength?: number;
  /** PTE Core scales: di content 0–5 (Academic 0–6), rts content 0–3 "appropriacy" (Academic 0–6). */
  pteCore?: boolean;
};

export type SpeakingScore = {
  /** Raw trait scores: content on its task scale (`contentMax`), fluency and pronunciation 0–5. */
  content: number;
  fluency: number;
  pronunciation: number;
  contentMax: number;
  /** Trait scores on the PTE 10–90 scale (asq content stays 0–1, as on the website). */
  content90: number;
  fluency90: number;
  pronunciation90: number;
  overall90: number;
  /** Sum of the raw traits, rounded — stored as `scores.overall_points` (asq stores `content`). */
  overallPoints: number;
  recognizedWords: number;
  wordsInReference: number;
  durationSec: number;
  shortPauses: number;
  longPauses: number;
};

const SHORT_PAUSE_MS = 1500;
const LONG_PAUSE_MS = 3000;
/** Expected speaking window for the words-per-window fluency estimate (sgd uses words per minute instead). */
const WINDOW_SEC: Record<SpeakingCategory, number> = { ra: 40, rs: 10, asq: 10, rl: 40, di: 40, rts: 40, sgd: 120 };

/** Content scale per task (and exam). */
export function contentMax(category: SpeakingCategory, pteCore = false): number {
  switch (category) {
    case 'asq': return 1;
    case 'rs': return 3;
    case 'rts': return pteCore ? 3 : 6;
    case 'di': return pteCore ? 5 : 6;
    case 'sgd': return 6;
    default: return 5;
  }
}

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** 400 → "four hundred", 1250 → "one thousand two hundred fifty" (how speech-to-text writes spoken numbers). */
export function numberWords(n: number): string {
  if (n < 20) return ONES.at(n) ?? String(n);
  if (n < 100) return `${TENS.at(Math.floor(n / 10))}${n % 10 ? ` ${ONES.at(n % 10)}` : ''}`;
  for (const [size, name] of [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand'], [100, 'hundred']] as const) {
    if (n >= size) {
      const rest = n % size;
      return `${numberWords(Math.floor(n / size))} ${name}${rest ? ` ${numberWords(rest)}` : ''}`;
    }
  }
  return String(n);
}

/**
 * British and American spellings compare equal (PTE accepts both; recognisers write US spelling):
 * travelled/traveled, organise/organize, organisation/organization.
 */
function spellingKey(w: string): string {
  return w
    .replace(/([aeiou])ll(ed|ing|er)$/, '$1l$2')
    .replace(/is(e|es|ed|ing|ation|ations)$/, 'iz$1')
    .replace(/ys(e|es|ed|ing)$/, 'yz$1');
}

/**
 * Lower-cases and splits text into comparable words, the same way for the passage and for what was heard:
 * "1,000" → "one thousand", "400" → "four hundred", "%" → "percent", "cutting-edge" → "cutting edge".
 */
export function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/(\d),(?=\d)/g, '$1')
    .replace(/%/g, ' percent')
    .replace(/[‘’]/g, "'")
    .replace(/[.!?;:"“”…]/g, ' ')
    .replace(/[-–—]/g, ' ')
    .split(/[(),\s]+/)
    .map(w => w.replace(/^'+|'+$/g, '').trim())
    .filter(Boolean)
    .flatMap(w => (/^\d{1,12}$/.test(w) ? numberWords(Number(w)).split(' ') : [w]))
    .map(spellingKey);
}

/** Counts gaps between consecutive results. The first gap (reaction time) is ignored, as in the legacy app. */
export function countPauses(times: readonly number[]): { short: number; long: number } {
  let short = 0;
  let long = 0;
  for (let i = 1; i < times.length - 1; i++) {
    const next = times[i + 1];
    const cur = times[i];
    if (next === undefined || cur === undefined) continue;
    const gap = next - cur;
    if (gap >= LONG_PAUSE_MS) long += 1;
    else if (gap >= SHORT_PAUSE_MS) short += 1;
  }
  return { short, long };
}

function pronunciationBand(pct: number): number {
  if (pct > 85) return 5;
  if (pct > 70) return 4;
  if (pct > 50) return 3;
  if (pct > 30) return 2;
  if (pct > 10) return 1;
  return 0;
}

/** Fluency can't run far ahead of content: the bigger the gap, the bigger the deduction (website bands). */
function fluencyCap(fluency: number, content: number, category: SpeakingCategory): number {
  if (fluency <= content) return fluency;
  const gap = fluency - content;
  // [gap from, deduction], checked from the largest gap down.
  const steps: [number, number][] = category === 'rs'
    ? [[4, 2], [3.5, 1.5], [3, 1]]
    : [[4, 3], [3.5, 2.5], [3, 2], [2.5, 1.8], [2, 1.2], [1.5, 0.8], [1, 0.3]];
  const hit = steps.find(([from]) => gap >= from);
  return hit ? fluency - hit[1] : fluency;
}

const to90 = (value: number, max: number) => Math.max(10, (value / max) * 90);

export function scoreSpeaking(input: SpeakingInput): SpeakingScore {
  const { category, durationSec } = input;
  const pteCore = input.pteCore ?? false;
  const reference = words(input.reference);
  const spoken = words(input.transcript);
  const spokenCount = spoken.length;
  const wordsInReference = input.keywordLength && input.keywordLength > 0 ? input.keywordLength : reference.length;
  const pauses = countPauses(input.wordTimesMs);

  // Each reference word counts once if it was heard. For ra/rs/sgd a heard word is used up, so
  // repeating "the" once can't match every "the" in the passage.
  const consumes = category === 'ra' || category === 'rs' || category === 'sgd';
  let recognizedWords = 0;
  for (const word of reference) {
    const at = spoken.indexOf(word);
    if (at === -1) continue;
    recognizedWords += 1;
    if (consumes) spoken.splice(at, 1);
  }

  const matchPct = wordsInReference > 0 ? Math.trunc((recognizedWords / wordsInReference) * 100) : 0;
  const pronunciation = pronunciationBand(matchPct);

  const max = contentMax(category, pteCore);
  const contentPct = category === 'sgd' ? Math.min(100, matchPct) : matchPct;
  const content = category === 'asq' ? (matchPct >= 50 ? 1 : 0) : Math.min(max, (contentPct * max) / 100 + 0.2);

  // Fluency: words per expected window against the reference length; sgd: words per minute against 150 wpm.
  let fluencyPct = 0;
  if (durationSec > 0) {
    if (category === 'sgd') {
      fluencyPct = (Math.trunc((spokenCount * 60) / durationSec) / 150) * 100;
    } else if (wordsInReference > 0) {
      fluencyPct = (Math.trunc((recognizedWords * WINDOW_SEC[category]) / durationSec) / wordsInReference) * 100;
    }
  }
  let fluency = Math.min(5, (fluencyPct * 5) / 100);
  fluency = fluencyCap(fluency, content, category);
  fluency = Math.max(0, fluency - (pauses.short * 0.3 + pauses.long * 0.6));
  fluency = Math.min(5, fluency);

  const pronunciation90 = to90(pronunciation, 5);
  const content90 = category === 'asq' ? content : to90(content, max);
  const fluency90 = to90(fluency, 5);

  return {
    content, fluency, pronunciation, contentMax: max,
    content90: Math.round(content90),
    fluency90: Math.round(fluency90),
    pronunciation90: Math.round(pronunciation90),
    // asq is right or wrong: show it as 90 or 10 on the shared result card.
    overall90: category === 'asq' ? (content === 1 ? 90 : 10) : Math.round((pronunciation90 + content90 + fluency90) / 3),
    overallPoints: category === 'asq' ? content : Math.round(pronunciation + content + fluency),
    recognizedWords,
    wordsInReference,
    durationSec,
    shortPauses: pauses.short,
    longPauses: pauses.long,
  };
}
