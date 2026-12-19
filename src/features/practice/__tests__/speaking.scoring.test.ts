/// <reference types="jest" />
import { contentMax, countPauses, numberWords, scoreSpeaking, words, type SpeakingInput } from '../scoring/speaking';

const PASSAGE = 'The ability to communicate clearly is one of the most valuable skills in a changing world';
const steady = (n: number, gapMs = 300) => Array.from({ length: n }, (_, i) => i * gapMs);
const base = (over: Partial<SpeakingInput>): SpeakingInput =>
  ({ category: 'ra', reference: PASSAGE, transcript: PASSAGE, durationSec: 40, wordTimesMs: steady(10), ...over });

describe('words', () => {
  it('lower-cases, strips punctuation and normalises numbers and percent', () => {
    expect(words('Hello, World; it’s 1,000 (50%)!')).toEqual(['hello', 'world', "it's", 'one', 'thousand', 'fifty', 'percent']);
    expect(words('‘quoted’')).toEqual(['quoted']);
  });
});

describe('countPauses', () => {
  it('ignores the first gap and classifies the rest as short (≥1.5 s) or long (≥3 s)', () => {
    expect(countPauses([0, 5000, 7000, 10500, 10600])).toEqual({ short: 1, long: 1 });
    expect(countPauses([])).toEqual({ short: 0, long: 0 });
  });
});

describe('scoreSpeaking (Read Aloud)', () => {
  it('scores a complete, fluent reading at 90', () => {
    const s = scoreSpeaking(base({}));
    expect(s).toMatchObject({ content90: 90, pronunciation90: 90, fluency90: 90, overall90: 90, overallPoints: 15, recognizedWords: 16, wordsInReference: 16 });
  });

  it('matches regardless of case and punctuation', () => {
    expect(scoreSpeaking(base({ reference: 'Hello, World;', transcript: 'hello world' })).recognizedWords).toBe(2);
  });

  it('gives half credit bands for half the passage', () => {
    const half = PASSAGE.split(' ').slice(0, 8).join(' ');
    const s = scoreSpeaking(base({ transcript: half }));
    expect(s.recognizedWords).toBe(8);
    expect(s.pronunciation).toBe(2); // 50 % → band (30, 50]
    expect(s.content).toBeCloseTo(2.7); // 50 % × 5 + 0.2
    expect(s.content90).toBe(49);
  });

  it('uses each spoken word once for ra, but not for rl', () => {
    expect(scoreSpeaking(base({ reference: 'the the the', transcript: 'the' })).recognizedWords).toBe(1);
    expect(scoreSpeaking(base({ category: 'rl', reference: 'the the the', transcript: 'the' })).recognizedWords).toBe(3);
  });

  it('caps fluency when it runs far ahead of content', () => {
    // 3 of 10 words in 6 s → content 1.7, raw fluency 5 → gap 3.3 → −2.0 (website band [3, 3.5)).
    const s = scoreSpeaking(base({ reference: 'a b c d e f g h i j', transcript: 'a b c', durationSec: 6, wordTimesMs: [] }));
    expect(s.content).toBeCloseTo(1.7);
    expect(s.fluency).toBeCloseTo(3);
  });

  it('deducts 0.3 per short and 0.6 per long pause', () => {
    const s = scoreSpeaking(base({ wordTimesMs: [0, 100, 2000, 6000, 6100] }));
    expect(s.shortPauses).toBe(1);
    expect(s.longPauses).toBe(1);
    expect(s.fluency).toBeCloseTo(5 - 0.9);
  });

  it('returns floor scores (not NaN) for silence and zero-length recordings', () => {
    const s = scoreSpeaking(base({ transcript: '', durationSec: 0, wordTimesMs: [] }));
    expect(s).toMatchObject({ recognizedWords: 0, pronunciation: 0, fluency: 0, content90: 10, fluency90: 10, pronunciation90: 10, overall90: 10 });
    expect(Number.isFinite(scoreSpeaking(base({ reference: '', durationSec: 0 })).overall90)).toBe(true);
  });

  it('uses keyword_length as the word count when the question sets it', () => {
    expect(scoreSpeaking(base({ keywordLength: 32 })).wordsInReference).toBe(32);
  });
});

describe('matching what speech-to-text actually writes (found with the real STT service)', () => {
  it('spells numbers the way they are spoken', () => {
    expect(numberWords(400)).toBe('four hundred');
    expect(numberWords(1250)).toBe('one thousand two hundred fifty');
    expect(numberWords(2026)).toBe('two thousand twenty six');
    expect(numberWords(0)).toBe('zero');
    expect(numberWords(3_000_000)).toBe('three million');
  });

  it('matches "400" in the passage with a spoken "four hundred"', () => {
    const s = scoreSpeaking(base({ reference: 'more than 400 Viking skeletons', transcript: 'more than four hundred viking skeletons' }));
    expect(s.recognizedWords).toBe(s.wordsInReference);
  });

  it('matches hyphenated words read as two words', () => {
    expect(scoreSpeaking(base({ reference: 'cutting-edge DNA', transcript: 'cutting edge dna' })).recognizedWords).toBe(3);
  });

  it('accepts US spelling of a UK-spelled passage (and the reverse)', () => {
    expect(scoreSpeaking(base({ reference: 'travelled by sea to organise', transcript: 'traveled by sea to organize' })).recognizedWords).toBe(5);
    expect(scoreSpeaking(base({ reference: 'the organization analyzed it', transcript: 'the organisation analysed it' })).recognizedWords).toBe(4);
  });

  it('still counts a genuinely different word as missed', () => {
    expect(scoreSpeaking(base({ reference: 'travelled by sea', transcript: 'travelled by see' })).recognizedWords).toBe(2);
  });

  it('treats the service whitespace-only reply to silence as nothing heard', () => {
    expect(scoreSpeaking(base({ transcript: ' ', durationSec: 10, wordTimesMs: [] })).recognizedWords).toBe(0);
  });
});

describe('scoreSpeaking — every speaking task (website CalculatorScore scales)', () => {
  const ANSWER = 'the graph shows a steady rise in sales from january to june';
  const all = (category: SpeakingInput['category'], over: Partial<SpeakingInput> = {}) =>
    scoreSpeaking({ category, reference: ANSWER, transcript: ANSWER, durationSec: 30, wordTimesMs: [], ...over });

  it('uses the right content scale per task and exam', () => {
    expect(contentMax('ra')).toBe(5);
    expect(contentMax('rs')).toBe(3);
    expect(contentMax('rl')).toBe(5);
    expect(contentMax('asq')).toBe(1);
    expect(contentMax('sgd')).toBe(6);
    expect(contentMax('di')).toBe(6);
    expect(contentMax('di', true)).toBe(5);
    expect(contentMax('rts')).toBe(6);
    expect(contentMax('rts', true)).toBe(3);
  });

  it('gives full content marks for a complete answer on every task', () => {
    for (const c of ['ra', 'rs', 'di', 'rl', 'rts'] as const) {
      expect(all(c, { durationSec: c === 'rs' ? 5 : 30 }).content90).toBe(90);
    }
  });

  it('scales half an answer by the task scale (rs 0-3, di Academic 0-6, di Core 0-5)', () => {
    const half = 'the graph shows a steady rise';
    expect(all('rs', { transcript: half }).content).toBeCloseTo(50 * 3 / 100 + 0.2);
    expect(all('di', { transcript: half }).content).toBeCloseTo(50 * 6 / 100 + 0.2);
    expect(all('di', { transcript: half, pteCore: true }).content).toBeCloseTo(50 * 5 / 100 + 0.2);
    expect(all('rts', { transcript: half, pteCore: true }).contentMax).toBe(3);
  });

  it('marks Answer Short Question right or wrong (content 0/1, stored as overall points)', () => {
    const right = scoreSpeaking({ category: 'asq', reference: 'thermometer', transcript: 'a thermometer', durationSec: 3, wordTimesMs: [] });
    expect(right).toMatchObject({ content: 1, content90: 1, overallPoints: 1, overall90: 90 });
    const wrong = scoreSpeaking({ category: 'asq', reference: 'thermometer', transcript: 'a clock', durationSec: 3, wordTimesMs: [] });
    expect(wrong).toMatchObject({ content: 0, overallPoints: 0, overall90: 10 });
  });

  it('scores Summarize Group Discussion fluency by words per minute (150 wpm = full)', () => {
    const words150 = Array.from({ length: 150 }, () => 'word').join(' ');
    expect(scoreSpeaking({ category: 'sgd', reference: 'word', transcript: words150, durationSec: 60, wordTimesMs: [] }).fluency).toBe(5);
    const words75 = Array.from({ length: 75 }, () => 'word').join(' ');
    const s = scoreSpeaking({ category: 'sgd', reference: 'word', transcript: words75, durationSec: 60, wordTimesMs: [] });
    expect(s.content).toBe(6); // capped at 100 % of the key words
    expect(s.fluency).toBeCloseTo(2.5); // 75 wpm / 30
  });

  it('uses each spoken word once for sgd too', () => {
    expect(scoreSpeaking({ category: 'sgd', reference: 'the the the', transcript: 'the', durationSec: 10, wordTimesMs: [] }).recognizedWords).toBe(1);
  });
});
