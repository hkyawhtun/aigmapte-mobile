/**
 * The seven PTE speaking tasks. Timings follow the legacy mobile app and the website
 * (`CourseTest/Speaking/*`), which match Pearson's format; `SpeakingTaskScreen` is driven only by these.
 */
import type { SpeakingCategory } from '../scoring/speaking';
import type { IconName } from '../../../components/premium';

export type PromptKind = 'passage' | 'audio' | 'image';

export type SpeakingTask = {
  code: SpeakingCategory;
  title: string;
  icon: IconName;
  prompt: PromptKind;
  /** Seconds of countdown before the audio prompt plays (website `playingCounterCount`). */
  audioDelaySec: number;
  prepSec: (pteCore: boolean) => number;
  recordSec: number;
  /** Exam tone before recording (the website plays it for ra, di, rl, rts, sgd; rs and asq start straight away). */
  tone: boolean;
  /** PTE instructions shown above the prompt. */
  instruction: (pteCore: boolean) => string;
  /** Text shown on screen with the prompt (rts: the situation, which students both hear and read). */
  showsTextWhileAnswering: boolean;
  /** What "Show transcript" reveals after answering (website: rs `content`, asq `title`, others `audio_text`). */
  reveal: 'content' | 'title' | 'audioText' | null;
  /** Wording of the content trait on results. */
  contentLabel: (pteCore: boolean) => string;
  /** Not part of PTE Core (shown with a note for Core students). */
  academicOnly?: boolean;
};

const tasks: Record<SpeakingCategory, SpeakingTask> = {
  ra: {
    code: 'ra', title: 'Read Aloud', icon: 'volume-high', prompt: 'passage', audioDelaySec: 0,
    prepSec: () => 35, recordSec: 40, tone: true,
    instruction: () => 'Look at the text below. You have 35 seconds to prepare, then read it aloud after the tone. You have 40 seconds to answer.',
    showsTextWhileAnswering: true, reveal: null, contentLabel: () => 'Content',
  },
  rs: {
    code: 'rs', title: 'Repeat Sentence', icon: 'repeat', prompt: 'audio', audioDelaySec: 3,
    prepSec: () => 1, recordSec: 15, tone: false,
    instruction: () => 'You will hear a sentence. Repeat the sentence exactly as you hear it. You will hear the sentence only once.',
    showsTextWhileAnswering: false, reveal: 'content', contentLabel: () => 'Content',
  },
  di: {
    code: 'di', title: 'Describe Image', icon: 'image', prompt: 'image', audioDelaySec: 0,
    prepSec: () => 25, recordSec: 40, tone: true,
    instruction: () => 'Look at the image below. You have 25 seconds to study it, then describe in detail what it shows after the tone. You have 40 seconds to answer.',
    showsTextWhileAnswering: false, reveal: 'audioText', contentLabel: () => 'Content',
  },
  rl: {
    code: 'rl', title: 'Retell Lecture', icon: 'school', prompt: 'audio', audioDelaySec: 5,
    prepSec: () => 10, recordSec: 40, tone: true, academicOnly: true,
    instruction: () => 'You will hear a lecture. After it ends you have 10 seconds to prepare, then retell what you heard in your own words after the tone. You have 40 seconds to answer.',
    showsTextWhileAnswering: false, reveal: 'audioText', contentLabel: () => 'Content',
  },
  asq: {
    code: 'asq', title: 'Answer Short Question', icon: 'chatbubble', prompt: 'audio', audioDelaySec: 3,
    prepSec: () => 1, recordSec: 10, tone: false,
    instruction: () => 'You will hear a question. Give a simple and short answer — often just one or a few words is enough.',
    showsTextWhileAnswering: false, reveal: 'title', contentLabel: () => 'Vocabulary',
  },
  rts: {
    code: 'rts', title: 'Respond to a Situation', icon: 'people', prompt: 'audio', audioDelaySec: 5,
    prepSec: core => (core ? 20 : 10), recordSec: 40, tone: true,
    instruction: core => `Listen to and read a description of a situation. You have ${core ? 20 : 10} seconds to think about your answer, then respond after the tone. You have 40 seconds to answer as completely as you can.`,
    showsTextWhileAnswering: true, reveal: 'audioText', contentLabel: core => (core ? 'Appropriacy' : 'Content'),
  },
  sgd: {
    code: 'sgd', title: 'Summarize Group Discussion', icon: 'chatbubbles', prompt: 'audio', audioDelaySec: 5,
    prepSec: () => 10, recordSec: 120, tone: true, academicOnly: true,
    instruction: () => 'You will hear three people having a discussion. After the tone, summarize the whole discussion. You have 10 seconds to prepare and 2 minutes to answer.',
    showsTextWhileAnswering: false, reveal: 'audioText', contentLabel: () => 'Content',
  },
};

export const SPEAKING_TASKS: readonly SpeakingTask[] = [tasks.ra, tasks.rs, tasks.di, tasks.rl, tasks.asq, tasks.rts, tasks.sgd];

export const speakingTask = (code: SpeakingCategory): SpeakingTask => tasks[code];

/** Practice-list titles → task (the list in `src/data.ts` uses these titles). */
export function speakingTaskByTitle(title: string): SpeakingTask | undefined {
  const t = title.trim().toLowerCase();
  return SPEAKING_TASKS.find(task => task.title.toLowerCase() === t || (task.code === 'rl' && t === 're-tell lecture'));
}
