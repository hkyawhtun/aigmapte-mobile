import { useEffect, useState } from 'react';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';

/** One player for a list of recordings: tapping another one switches, tapping the same one pauses. */
export function usePlayback(): { playingUri: string | null; toggle: (uri: string) => void } {
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => { if (status.didJustFinish) setCurrent(null); }, [status.didJustFinish]);

  const toggle = (uri: string) => {
    if (current === uri && status.playing) { player.pause(); setCurrent(null); return; }
    // After recording, iOS may still be in record mode (quiet earpiece output) — switch to playback.
    void setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => {}).then(() => {
      if (current !== uri) player.replace({ uri });
      else void player.seekTo(0);
      player.play();
      setCurrent(uri);
    });
  };

  return { playingUri: current && (status.playing || !status.isLoaded) ? current : null, toggle };
}
