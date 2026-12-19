import { useCallback, useEffect, useRef, useState } from 'react';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';

export type PromptAudioStage = 'none' | 'loading' | 'ready' | 'playing' | 'ended' | 'error';

/** If the file never finishes loading, say so instead of waiting forever. */
const LOAD_TIMEOUT_MS = 20_000;

/**
 * The question's audio prompt (rs, rl, asq, rts, sgd), played once as in the exam.
 * `stage` is 'none' when the task has no audio. `reload` retries a failed load.
 */
export function usePromptAudio(url: string | undefined, resetKey: unknown): {
  stage: PromptAudioStage;
  positionSec: number;
  durationSec: number;
  play: () => void;
  reload: () => void;
} {
  const [attempt, setAttempt] = useState(0);
  const player = useAudioPlayer(url ? { uri: url } : null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const playing = useRef(false);
  /** Bumped on reset and unmount, so a `play` still switching the audio mode never starts afterwards. */
  const generation = useRef(0);

  // New question, new attempt or a reload: back to the start, audio stopped.
  useEffect(() => {
    playing.current = false;
    setStarted(false);
    setEnded(false);
    setTimedOut(false);
    try { player.pause(); void player.seekTo(0); } catch { /* not loaded yet */ }
    return () => { generation.current += 1; };
  }, [player, url, resetKey, attempt]);

  useEffect(() => {
    if (!url || status.isLoaded) return;
    const id = setTimeout(() => setTimedOut(true), LOAD_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [url, status.isLoaded, attempt]);

  useEffect(() => {
    if (!started || ended) return;
    const finished = status.didJustFinish || (status.duration > 0 && !status.playing && status.currentTime >= status.duration - 0.25);
    if (finished) { playing.current = false; setEnded(true); }
  }, [started, ended, status.didJustFinish, status.playing, status.currentTime, status.duration]);

  const play = useCallback(() => {
    if (playing.current || !status.isLoaded) return;
    playing.current = true;
    setStarted(true);
    const started = generation.current;
    void setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false })
      .catch(() => {})
      .finally(() => {
        if (generation.current !== started) return;
        void player.seekTo(0).finally(() => { if (generation.current === started) player.play(); });
      });
  }, [player, status.isLoaded]);

  const reload = useCallback(() => {
    player.replace(url ? { uri: url } : null);
    setAttempt(n => n + 1);
  }, [player, url]);

  const stage: PromptAudioStage = !url ? 'none'
    : ended ? 'ended'
    : started ? 'playing'
    : status.isLoaded ? 'ready'
    : timedOut ? 'error'
    : 'loading';

  return {
    stage,
    positionSec: Math.min(Math.floor(status.currentTime), Math.floor(status.duration)),
    durationSec: Math.ceil(status.duration),
    play,
    reload,
  };
}
