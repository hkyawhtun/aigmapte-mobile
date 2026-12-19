import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LogoChip } from '../ui';
import { font, premium as C } from '../../../theme';

/**
 * Minimum time the splash stays up (covers the intro sequence). Read by App.tsx `Root`.
 * Navigation still waits for the stored session, whichever finishes last.
 */
export const SPLASH_MS = 1900;

const SIDE = 32;
const STAGGER = 140;
const PROGRESS_DELAY = 500;

/**
 * Editorial brand splash — like the cover of an official certificate.
 * Always Midnight Navy (consistent with Welcome and the Login header) in light and dark mode.
 * Sequence: logo → gold rule + kicker → headline lines → story line → progress.
 * The progress line tracks the splash's minimum time, not real loading.
 */
export function Splash() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const bar = width - SIDE * 2;

  const logo = useRef(new Animated.Value(0)).current;
  const rule = useRef(new Animated.Value(0)).current;
  const lines = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  const story = useRef(new Animated.Value(0)).current;
  const footer = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const [pct, setPct] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const id = progress.addListener(({ value }) => setPct(p => { const n = Math.round(value * 100); return n === p ? p : n; }));
    const fade = (v: Animated.Value, duration = 520) =>
      Animated.timing(v, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: true });

    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then(reduce => {
      if (cancelled) return;
      if (reduce) { [logo, rule, ...lines, story, footer, progress].forEach(v => v.setValue(1)); return; }
      Animated.stagger(STAGGER, [fade(logo, 600), fade(rule), ...lines.map(v => fade(v, 620)), fade(story), fade(footer, 400)]).start();
      Animated.timing(progress, {
        toValue: 1, delay: PROGRESS_DELAY, duration: SPLASH_MS - PROGRESS_DELAY,
        easing: Easing.bezier(0.3, 0, 0.2, 1), useNativeDriver: true,
      }).start();
    });
    return () => { cancelled = true; progress.removeListener(id); };
  }, [logo, rule, lines, story, footer, progress]);

  const rise = (v: Animated.Value, from = 18) => ({
    opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }],
  });

  return <View style={s.screen}>
    <StatusBar style="light" />

    <Animated.View style={[{ position: 'absolute', top: insets.top + 24, left: SIDE }, { opacity: logo }]}>
      <LogoChip height={28} />
    </Animated.View>

    <View style={[s.content, { paddingBottom: insets.bottom + 40 }]}>
      <Animated.View style={[s.kicker, rise(rule, 8)]}>
        <Animated.View style={[s.kickerRule, { transform: [{ scaleX: rule }] }]} />
        <Text style={s.kickerText}>PTE ACADEMIC · PTE CORE</Text>
      </Animated.View>

      <View accessible accessibilityRole="header" accessibilityLabel="Excellence in PTE, guided by AI.">
        <Animated.Text style={[s.headline, rise(lines[0]!)]}>Excellence</Animated.Text>
        <Animated.Text style={[s.headline, rise(lines[1]!)]}>in PTE,</Animated.Text>
        <Animated.Text style={[s.headline, s.headlineGold, rise(lines[2]!)]}>guided by AI.</Animated.Text>
      </View>

      <Animated.Text style={[s.story, rise(story, 10)]}>
        Helping PTE aspirants of many nationalities reach their desired scores since 2022.
      </Animated.Text>

      <Animated.View style={[s.footer, { opacity: footer }]} accessibilityRole="progressbar" accessibilityLabel="Loading"
        accessibilityValue={{ min: 0, max: 100, now: pct }}>
        <View style={s.barRow}>
          <View style={[s.track, { width: bar - 52 }]}>
            <Animated.View style={[s.fill, { width: bar - 52, transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-(bar - 52), 0] }) }] }]} />
          </View>
          <Text style={s.pct}>{pct}%</Text>
        </View>
        <Text style={s.status}>Preparing your practice…</Text>
      </Animated.View>
    </View>
  </View>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.navy },
  content: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: SIDE, gap: 22 },
  kicker: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  kickerRule: { width: 28, height: 1, backgroundColor: C.gold2, transformOrigin: 'left' },
  kickerText: { fontFamily: font.bold, fontSize: 11, letterSpacing: 2.2, color: C.gold2 },
  headline: { fontFamily: font.display, fontSize: 48, lineHeight: 52, color: C.white },
  headlineGold: { fontFamily: font.displayAccent, color: C.gold2 },
  story: { fontFamily: font.regular, fontSize: 15, lineHeight: 24, color: C.onNavy, maxWidth: 320 },
  footer: { marginTop: 26, gap: 10 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  track: { height: 2, borderRadius: 1, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.12)' },
  fill: { height: 2, borderRadius: 1, backgroundColor: C.gold },
  pct: { width: 40, textAlign: 'right', fontFamily: font.display, fontSize: 16, color: C.white },
  status: { fontFamily: font.medium, fontSize: 12.5, color: C.onNavy },
});
