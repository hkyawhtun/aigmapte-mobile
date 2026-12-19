import { useEffect, useRef, useState } from 'react';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { mmss, startCountdown } from './countdown';

/** Bundled asset id (Metro resolves `require` of media to a number). */
const BEEP: number = require('../../../../assets/sounds/beep.wav');
const BEEP_MS = 400;

/**
 * Counts down from `seconds` while `running`; calls `onDone` once at zero.
 * Restarts whenever `resetKey` changes. Pausing (`running` false) keeps the seconds left.
 */
export function useCountdown(seconds: number, running: boolean, onDone: () => void, resetKey: unknown): number {
  const [left, setLeft] = useState(seconds);
  const leftRef = useRef(seconds);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => { leftRef.current = seconds; setLeft(seconds); }, [seconds, resetKey]);

  useEffect(() => {
    if (!running) return;
    return startCountdown(leftRef.current, {
      onTick: s => { leftRef.current = s; setLeft(s); },
      onDone: () => done.current(),
    });
  }, [running, resetKey]);

  return left;
}

export { mmss };

/** Plays the exam "start speaking" tone; resolves once it has finished so the mic doesn't catch it. */
export function usePlayBeep(): () => Promise<void> {
  const player = useRef<AudioPlayer | null>(null);
  useEffect(() => () => { player.current?.remove(); player.current = null; }, []);
  return async () => {
    try {
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
      player.current ??= createAudioPlayer(BEEP);
      await player.current.seekTo(0);
      player.current.play();
    } catch { /* a missing beep must never block the answer */ }
    await new Promise(resolve => setTimeout(resolve, BEEP_MS));
  };
}
