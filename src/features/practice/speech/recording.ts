/**
 * Microphone recording logic (expo-audio), free of React so it can be unit-tested.
 * `useAnswerRecorder` wires it to an `AudioRecorder` and to screen state.
 *
 * expo-audio ships inside Expo Go, so recording works there; speech-to-text runs on the AIGMA
 * Python service (`api/stt.api.ts`), as on the website.
 */
// Type-only: the enum values below are written out (`IOSOutputFormat.LINEARPCM` = 'lpcm', `AudioQuality.HIGH` = 96)
// so this module stays free of native code and unit-testable.
import type { RecordingOptions } from 'expo-audio';

/** One finished recording, before transcription. */
export type RecordedAnswer = { uri: string; durationSec: number };

/** A recording after speech-to-text — what is scored, saved and shown. */
export type SpokenAnswer = {
  transcript: string;
  durationSec: number;
  /** Times between words, for pause detection. The STT service returns none, so this is empty (as on the website). */
  wordTimesMs: number[];
  /** Local recording file, uploaded with the score and used for Replay. */
  audioUri?: string;
};

/**
 * 16 kHz mono speech: the STT service transcribes it about 2.5× faster than 44.1 kHz stereo, with the same text.
 * iOS records WAV (the format the service is verified with); Android cannot record WAV, so it records AAC in M4A.
 */
export const RECORDING_OPTIONS: RecordingOptions = {
  extension: '.m4a',
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 64000,
  android: { extension: '.m4a', outputFormat: 'mpeg4', audioEncoder: 'aac', sampleRate: 16000 },
  ios: {
    extension: '.wav', outputFormat: 'lpcm', audioQuality: 96, sampleRate: 16000,
    linearPCMBitDepth: 16, linearPCMIsBigEndian: false, linearPCMIsFloat: false,
  },
  web: { mimeType: 'audio/webm', bitsPerSecond: 64000 },
};

export const MESSAGES = {
  permission: 'Microphone access is off. Allow it in Settings to record your answer.',
  start: 'We couldn’t start the microphone. Close other apps using it and try again.',
  failed: 'The recording didn’t save. Please try again.',
  interrupted: 'Recording was interrupted, so this answer wasn’t scored. No AI score was used.',
} as const;

export type RecordingFailure = { message: string; permission: boolean };

/** The parts of expo-audio a recording uses (fakes in tests). */
export type RecorderLike = {
  prepareToRecordAsync: () => Promise<void>;
  record: () => void;
  stop: () => Promise<void>;
  readonly uri: string | null;
  getStatus: () => { durationMillis: number };
};
export type AudioSession = {
  requestPermission: () => Promise<{ granted: boolean }>;
  /** Switch the audio session to recording (iOS needs this; harmless on Android). */
  enableRecording: (on: boolean) => Promise<void>;
};

/** Permission → recording mode → prepare → record. Never throws. */
export async function beginRecording(recorder: RecorderLike, session: AudioSession): Promise<RecordingFailure | null> {
  try {
    const perm = await session.requestPermission();
    if (!perm.granted) return { message: MESSAGES.permission, permission: true };
    await session.enableRecording(true);
    await recorder.prepareToRecordAsync();
    recorder.record();
    return null;
  } catch {
    return { message: MESSAGES.start, permission: false };
  }
}

/**
 * Stops and returns the file. Duration prefers the recorder's own clock, else start → stop wall time.
 * A missing file or a zero-length recording is a failure, never an answer.
 */
export async function finishRecording(recorder: RecorderLike, startedAt: number, now: () => number = Date.now)
  : Promise<RecordedAnswer | RecordingFailure> {
  let measured = 0;
  try { measured = recorder.getStatus().durationMillis; } catch { /* fall back to wall time */ }
  const stoppedAt = now();
  try {
    await recorder.stop();
  } catch {
    return { message: MESSAGES.failed, permission: false };
  }
  const uri = recorder.uri;
  const ms = measured > 0 ? measured : stoppedAt - startedAt;
  const durationSec = Math.round(ms / 1000);
  if (!uri || durationSec < 1) return { message: MESSAGES.failed, permission: false };
  return { uri, durationSec };
}

export const isRecordingFailure = (r: RecordedAnswer | RecordingFailure): r is RecordingFailure => 'message' in r;

/** An answer worth scoring and uploading: words were recognised over a real duration. */
export const isScorable = (a: SpokenAnswer): boolean => a.transcript.trim().length > 0 && a.durationSec > 0;
