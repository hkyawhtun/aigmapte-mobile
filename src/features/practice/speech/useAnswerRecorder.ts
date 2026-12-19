import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { MESSAGES, RECORDING_OPTIONS, beginRecording, finishRecording, isRecordingFailure, type AudioSession, type RecordedAnswer } from './recording';

export type RecorderState =
  | { status: 'idle' }
  | { status: 'starting' }
  | { status: 'recording'; startedAt: number }
  | { status: 'finishing' }
  | { status: 'done'; answer: RecordedAnswer }
  /** `interrupted`: the app left the foreground mid-answer; nothing is scored. */
  | { status: 'error'; message: string; permission: boolean; interrupted?: boolean };

const session: AudioSession = {
  requestPermission: requestRecordingPermissionsAsync,
  enableRecording: on => setAudioModeAsync({ allowsRecording: on, playsInSilentMode: true }),
};

/**
 * Records one spoken answer with expo-audio (works in Expo Go). One recording at a time:
 * `start` while busy is ignored, so a double tap can't open the microphone twice.
 */
export function useAnswerRecorder(): {
  state: RecorderState;
  start: () => Promise<void>;
  stop: () => Promise<void>;
  reset: () => void;
} {
  const [state, setState] = useState<RecorderState>({ status: 'idle' });
  const phase = useRef<'idle' | 'starting' | 'recording' | 'finishing'>('idle');
  const startedAt = useRef(0);
  const recorder = useAudioRecorder(RECORDING_OPTIONS, status => {
    if (status.hasError && phase.current === 'recording') {
      phase.current = 'idle';
      setState({ status: 'error', message: MESSAGES.failed, permission: false });
    }
  });

  /** Stops the microphone and throws the recording away. */
  const discard = useCallback(() => {
    const wasActive = phase.current === 'recording' || phase.current === 'starting';
    phase.current = 'idle';
    if (wasActive) void recorder.stop().catch(() => {}).finally(() => void session.enableRecording(false).catch(() => {}));
  }, [recorder]);

  const start = useCallback(async () => {
    if (phase.current !== 'idle') return;
    // Left the app during the tone: never open the mic in the background.
    if (AppState.currentState !== 'active') {
      setState({ status: 'error', message: MESSAGES.interrupted, permission: false, interrupted: true });
      return;
    }
    phase.current = 'starting';
    setState({ status: 'starting' });
    const failure = await beginRecording(recorder, session);
    if (phase.current !== 'starting') return; // reset while starting
    if (failure) { phase.current = 'idle'; setState({ status: 'error', ...failure }); return; }
    phase.current = 'recording';
    startedAt.current = Date.now();
    setState({ status: 'recording', startedAt: startedAt.current });
  }, [recorder]);

  const stop = useCallback(async () => {
    if (phase.current !== 'recording') return;
    phase.current = 'finishing';
    setState({ status: 'finishing' });
    const result = await finishRecording(recorder, startedAt.current);
    void session.enableRecording(false).catch(() => {});
    if (phase.current !== 'finishing') return; // reset meanwhile
    phase.current = 'idle';
    setState(isRecordingFailure(result) ? { status: 'error', ...result } : { status: 'done', answer: result });
  }, [recorder]);

  const reset = useCallback(() => { discard(); setState({ status: 'idle' }); }, [discard]);

  // A call, the app switcher or the lock screen ends the attempt: a half answer must not be scored.
  useEffect(() => {
    const sub = AppState.addEventListener('change', next => {
      if (next === 'active' || (phase.current !== 'recording' && phase.current !== 'starting')) return;
      discard();
      setState({ status: 'error', message: MESSAGES.interrupted, permission: false, interrupted: true });
    });
    return () => sub.remove();
  }, [discard]);

  // Leaving the screen mid-answer must release the microphone.
  useEffect(() => discard, [discard]);

  return { state, start, stop, reset };
}
