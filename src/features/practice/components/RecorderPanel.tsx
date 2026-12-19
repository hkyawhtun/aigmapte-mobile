import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, Text, View } from 'react-native';
import { Icon, NavyCard, ProgressBar, type IconName } from '../../../components/premium';
import { font } from '../../../theme';
import { createStyles, useTheme } from '../../../lib/theme';
import { mmss } from '../speech/timing';

import type { RecorderPhase } from '../hooks/speakingSession';

export type { RecorderPhase };

type RecorderPanelProps = {
  phase: RecorderPhase;
  /** Countdown seconds left (prep, audio countdown, recording) or audio seconds left while it plays. */
  secondsLeft: number;
  totalSeconds: number;
  /** Adds a "Listen" step for tasks with an audio prompt. */
  listenStep?: boolean;
  /** Replaces the phase's default hint (e.g. upload progress while scoring). */
  hint?: string;
  onStartNow: () => void;
  onStop: () => void;
};

const COPY: Record<RecorderPhase, { label: string; hint: string }> = {
  'audio-loading': { label: 'Loading audio', hint: 'Getting the recording ready…' },
  'audio-countdown': { label: 'Audio starts in', hint: 'Listen carefully — it plays only once.' },
  'audio-playing': { label: 'Playing', hint: 'Listen carefully — it plays only once.' },
  prep: { label: 'Preparation', hint: 'Get ready to speak. Tap the mic to start early.' },
  starting: { label: 'Get ready', hint: 'Start speaking after the tone.' },
  recording: { label: 'Recording', hint: 'Speak clearly into the microphone. Tap to finish.' },
  finishing: { label: 'Scoring', hint: 'Checking content, pronunciation and fluency…' },
};

const STEP: Record<RecorderPhase, 'Listen' | 'Prepare' | 'Record' | 'Score'> = {
  'audio-loading': 'Listen', 'audio-countdown': 'Listen', 'audio-playing': 'Listen',
  prep: 'Prepare', starting: 'Record', recording: 'Record', finishing: 'Score',
};

/** Navy exam console: step tracker, countdown/elapsed time and one big mic/stop control. */
export function RecorderPanel({ phase, secondsLeft, totalSeconds, listenStep, hint, onStartNow, onStop }: RecorderPanelProps) {
  const { colors: C } = useTheme();
  const x = useStyles();
  const recording = phase === 'recording';
  const playing = phase === 'audio-playing';
  const busy = phase === 'starting' || phase === 'finishing' || phase === 'audio-loading';
  const listening = phase === 'audio-loading' || phase === 'audio-countdown' || playing;
  const steps = listenStep ? (['Listen', 'Prepare', 'Record', 'Score'] as const) : (['Prepare', 'Record', 'Score'] as const);
  const step = steps.findIndex(s => s === STEP[phase]);
  const copy = COPY[phase];
  const countsUp = recording || playing;

  const action: { icon: IconName; label: string; onPress?: () => void } = recording
    ? { icon: 'stop', label: 'Finish answer', onPress: onStop }
    : phase === 'prep' ? { icon: 'mic', label: 'Start recording now', onPress: onStartNow }
    : listening ? { icon: 'volume-high', label: copy.label }
    : { icon: 'mic', label: copy.label };

  return <NavyCard style={{ gap: 18 }}>
    <View style={x.steps}>
      {steps.map((s, i) => <View key={s} style={x.step}>
        <View style={[x.stepDot, i < step && { backgroundColor: C.gold2 }, i === step && { backgroundColor: recording ? C.red : C.gold2, borderColor: C.onHero }]} />
        <Text style={[x.stepText, i === step && { color: C.onHero }]}>{s}</Text>
      </View>)}
    </View>

    <View style={x.row}>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={x.labelRow}>
          {recording && <LiveDot />}
          <Text style={[x.label, recording && { color: C.onHero }]}>{copy.label.toUpperCase()}</Text>
        </View>
        <Text style={x.time} accessibilityLiveRegion="polite"
          accessibilityLabel={busy ? copy.label : countsUp ? `${totalSeconds - secondsLeft} of ${totalSeconds} seconds` : `${secondsLeft} seconds left`}>
          {busy ? '··' : countsUp ? mmss(Math.max(0, totalSeconds - secondsLeft)) : mmss(secondsLeft)}
          {countsUp && <Text style={x.timeOf}> / {mmss(totalSeconds)}</Text>}
        </Text>
      </View>
      <MicButton icon={action.icon} label={action.label} onPress={action.onPress} recording={recording} busy={busy} />
    </View>

    <ProgressBar value={busy ? (phase === 'finishing' ? 1 : 0) : totalSeconds > 0 ? 1 - secondsLeft / totalSeconds : 0}
      color={recording ? C.red : C.gold2} track={C.heroTrack} height={4} />

    <Text style={x.hint} accessibilityLiveRegion="polite">{hint ?? copy.hint}</Text>
  </NavyCard>;
}

type MicButtonProps = { icon: IconName; label: string; onPress?: () => void; recording: boolean; busy: boolean };
function MicButton({ icon, label, onPress, recording, busy }: MicButtonProps) {
  const { colors: C } = useTheme();
  const x = useStyles();
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!recording) { pulse.setValue(0); return; }
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [recording, pulse]);

  return <View style={x.micWrap}>
    {recording && <Animated.View pointerEvents="none" style={[x.ring, { borderColor: C.red,
      opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
      transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] }) }] }]} />}
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ busy, disabled: !onPress }}
      style={({ pressed }) => [x.mic, { backgroundColor: recording ? C.red : C.gold }, busy && x.micOff, pressed && { transform: [{ scale: 0.95 }] }]}>
      {busy ? <ActivityIndicator color={C.onHero} /> : <Icon name={icon} size={30} color={C.onHero} />}
    </Pressable>
  </View>;
}

function LiveDot() {
  const { colors: C } = useTheme();
  const blink = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(blink, { toValue: 0.25, duration: 600, useNativeDriver: true }),
      Animated.timing(blink, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [blink]);
  return <Animated.View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.red, opacity: blink }} />;
}

const MIC = 72;
const useStyles = createStyles(c => ({
  steps: { flexDirection: 'row', gap: 18 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  stepDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.heroTrack, borderWidth: 1, borderColor: 'transparent' },
  stepText: { fontFamily: font.bold, fontSize: 11.5, letterSpacing: 0.6, color: c.onHeroMute },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontFamily: font.bold, fontSize: 11, letterSpacing: 1.4, color: c.onHeroMute },
  time: { fontFamily: font.display, fontSize: 44, lineHeight: 52, color: c.onHero },
  timeOf: { fontFamily: font.medium, fontSize: 16, color: c.onHeroMute },
  hint: { fontFamily: font.regular, fontSize: 13.5, lineHeight: 20, color: c.onHeroMute },
  micWrap: { width: MIC, height: MIC, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: MIC, height: MIC, borderRadius: MIC / 2, borderWidth: 2 },
  mic: { width: MIC, height: MIC, borderRadius: MIC / 2, alignItems: 'center', justifyContent: 'center' },
  micOff: { backgroundColor: c.heroTrack },
}));
