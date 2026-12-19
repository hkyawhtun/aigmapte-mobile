/**
 * Speaking task screen rules, free of React so they can be unit-tested.
 * `SpeakingTaskScreen` derives everything it shows (phase, navigation, leave guard) from these.
 *
 *   audio tasks:   audio loads → countdown → audio plays once → prepare → (tone) → record → score
 *   passage/image: prepare → tone → record → score
 */
import type { PromptAudioStage } from '../speech/usePromptAudio';
import type { RecorderState } from '../speech/useAnswerRecorder';
import type { SubmitState } from './attemptSubmitter';

export type RecorderPhase = 'audio-loading' | 'audio-countdown' | 'audio-playing' | 'prep' | 'starting' | 'recording' | 'finishing';

/** What the recorder panel shows; `null` hides it (a result or a message is showing instead). */
export function recorderPhase(rec: RecorderState['status'], submit: SubmitState['status'], beeping: boolean, audio: PromptAudioStage = 'none')
  : RecorderPhase | null {
  if (submit === 'transcribing' || submit === 'saving') return 'finishing';
  if (submit !== 'idle') return null;
  if (beeping || rec === 'starting') return 'starting';
  if (rec === 'recording') return 'recording';
  if (rec === 'finishing' || rec === 'done') return 'finishing';
  if (rec !== 'idle') return null;
  if (audio === 'loading') return 'audio-loading';
  if (audio === 'ready') return 'audio-countdown';
  if (audio === 'playing') return 'audio-playing';
  if (audio === 'error') return null;
  return 'prep';
}

/** Preparation starts once the audio prompt has finished (or straight away when there is none). */
export const prepCanRun = (audio: PromptAudioStage): boolean => audio === 'none' || audio === 'ended';

/** Why leaving now would lose something. */
export type Busy = 'recording' | 'saving' | 'unsaved' | null;

export function busyReason(rec: RecorderState['status'], submit: SubmitState['status'], beeping: boolean): Busy {
  if (submit === 'transcribing' || submit === 'saving' || rec === 'finishing' || rec === 'done' && submit === 'idle') return 'saving';
  if (submit === 'unsaved') return 'unsaved';
  if (beeping || rec === 'starting' || rec === 'recording') return 'recording';
  return null;
}

export type LeaveWarning = { title: string; message: string; canLeave: boolean };

/** `null` = leave freely. While a score is being saved the student must wait: leaving would lose a spent score. */
export function leaveWarning(busy: Busy): LeaveWarning | null {
  switch (busy) {
    case 'recording': return { title: 'Stop recording?', message: 'Your answer will be discarded and won’t be scored. No AI score will be used.', canLeave: true };
    case 'saving': return { title: 'Saving your score', message: 'Please wait a moment — we’re scoring and saving your answer.', canLeave: false };
    case 'unsaved': return { title: 'Score not saved', message: 'This score hasn’t been saved yet. If you leave now, it will be lost. Tap Retry to save it first.', canLeave: true };
    default: return null;
  }
}

/** Shown before an unsaved result is thrown away. */
export const DISCARD_WARNING = {
  title: 'Discard this result?',
  message: 'This score hasn’t been saved and will be lost. The AI score used for it is not given back.',
} as const;

/** Buttons under a finished attempt. An unsaved result offers only an explicit retry or discard. */
export function resultActions(submit: SubmitState['status']): 'retry-or-discard' | 'again-or-next' | null {
  if (submit === 'unsaved') return 'retry-or-discard';
  return submit === 'saved' || submit === 'empty' || submit === 'blocked' ? 'again-or-next' : null;
}

/** Previous/next question pages; navigation is off while recording, saving or holding an unsaved result. */
export function questionNav(page: number, total: number, busy: Busy): { prev?: number; next?: number } {
  const locked = busy !== null;
  return {
    prev: !locked && page > 1 ? page - 1 : undefined,
    next: !locked && page < total ? page + 1 : undefined,
  };
}
