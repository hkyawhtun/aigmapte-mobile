import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon, Orbits, Overline, ProgressBar, SectionHeader, usePremiumStyles } from '../../components/premium';
import { courses, currentLesson } from '../../data';
import { font } from '../../theme';
import { createStyles, useTheme } from '../../lib/theme';

const notConnected = () => Alert.alert('Course video', 'Video playback will be connected to the AIGMA course API.');

/** Concept 01 Screen 09 — course player and enrolled courses. */
export function CoursesScreen() {
  const { colors: C } = useTheme();
  const p = usePremiumStyles();
  const c = useLocalStyles();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const course = courses.find(c => c.id === currentLesson.courseId);
  const [completed, setCompleted] = useState(false); // UI only until progress can be saved to the API
  const done = currentLesson.completedLessons + (completed ? 1 : 0);

  return <ScrollView style={{ flex: 1, backgroundColor: C.surface }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
    {/* Cinematic navy player (placeholder until video streaming is connected) */}
    <LinearGradient colors={[C.heroGlow, C.hero]} style={[c.player, { paddingTop: insets.top + 12 }]}>
      <Orbits cx={width / 2} cy={insets.top + 110} radii={[60, 110, 160, 210]} opacity={0.14} />
      <View style={c.playerTop}>
        <Overline color={C.onHeroMute}>{currentLesson.section}</Overline>
        <Pressable onPress={notConnected} hitSlop={8} accessibilityRole="button" accessibilityLabel="Captions" style={c.glassBtn}>
          <Icon name="text-outline" size={18} color={C.onHero} />
        </Pressable>
      </View>
      <Pressable onPress={notConnected} accessibilityRole="button" accessibilityLabel={`Play ${currentLesson.title}`} style={c.playHalo}>
        <View style={c.play}><Icon name="play" size={26} color="#0B1A33" /></View>
      </Pressable>
      <View style={{ gap: 8 }}>
        <View style={c.scrub} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(currentLesson.positionRatio * 100) }}>
          <View style={[c.scrubFill, { width: `${currentLesson.positionRatio * 100}%` }]} />
          <View style={[c.knob, { left: `${currentLesson.positionRatio * 100}%` }]} />
        </View>
        <View style={c.times}><Text style={c.time}>{currentLesson.position}</Text><Text style={c.time}>{currentLesson.length}</Text></View>
      </View>
    </LinearGradient>

    <View style={c.body}>
      {course && <View style={{ gap: 6 }}>
        <Text style={p.small}>{course.title} · Lesson {currentLesson.lessonNumber} of {course.lessons}</Text>
        <Text style={c.lessonTitle} accessibilityRole="header">{currentLesson.title}</Text>
        <View style={c.progressRow}>
          <View style={{ flex: 1 }}><ProgressBar value={done / course.lessons} color={C.gold} /></View>
          <Text style={c.count}>{done} of {course.lessons} lessons</Text>
        </View>
      </View>}

      <View style={c.actions}>
        <Pressable onPress={() => setCompleted(v => !v)} accessibilityRole="button" accessibilityState={{ checked: completed }}
          style={({ pressed }) => [c.primary, completed && c.primaryDone, pressed && { opacity: 0.88 }]}>
          <Icon name={completed ? 'checkmark-circle' : 'checkmark'} size={18} color={completed ? C.green : C.onPrimary} />
          <Text style={[c.primaryText, completed && { color: C.green }]}>{completed ? 'Completed' : 'Mark complete'}</Text>
        </Pressable>
        <Pressable onPress={() => Alert.alert('Lesson PDF', 'Downloads will be available when course materials are connected.')}
          accessibilityRole="button" accessibilityLabel="Download lesson PDF" style={c.square}>
          <Icon name="download-outline" size={20} color={C.text} />
        </Pressable>
      </View>

      <SectionHeader title="My courses" />
      <View>
        {courses.map((co, k) => <Pressable key={co.id} onPress={notConnected} accessibilityRole="button"
          accessibilityLabel={`${co.title}, ${co.lessons} lessons, ${Math.round(co.progress * 100)}% complete`}
          style={({ pressed }) => [c.courseRow, k < courses.length - 1 && c.rule, pressed && { opacity: 0.7 }]}>
          <LinearGradient colors={k === 1 ? ['#8A6A2E', C.gold] : ['#13284F', '#3D6BBA']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={c.thumb}>
            <Icon name={co.icon} size={18} color="#FFFFFF" />
          </LinearGradient>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={p.title} numberOfLines={1}>{co.title}</Text>
            <Text style={p.small}>{co.lessons} lessons · {co.duration}</Text>
          </View>
          <Text style={c.pct}>{Math.round(co.progress * 100)}%</Text>
        </Pressable>)}
      </View>
    </View>
  </ScrollView>;
}

const useLocalStyles = createStyles(c => ({
  player: { paddingHorizontal: 20, paddingBottom: 18, gap: 18, overflow: 'hidden' },
  playerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 4 },
  glassBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  playHalo: { alignSelf: 'center', width: 88, height: 88, borderRadius: 44, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center', marginVertical: 14 },
  play: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#F4F6FA', alignItems: 'center', justifyContent: 'center' },
  scrub: { height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center' },
  scrubFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 2, backgroundColor: c.gold2 },
  knob: { position: 'absolute', width: 12, height: 12, borderRadius: 6, marginLeft: -6, backgroundColor: c.onHero },
  times: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { fontFamily: font.medium, fontSize: 11.5, color: c.onHeroMute },
  body: { paddingHorizontal: 24, paddingTop: 20, gap: 16 },
  lessonTitle: { fontFamily: font.display, fontSize: 26, lineHeight: 31, color: c.text },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  count: { fontFamily: font.bold, fontSize: 12, color: c.text },
  actions: { flexDirection: 'row', gap: 12 },
  primary: { flex: 1, height: 52, borderRadius: 14, backgroundColor: c.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryDone: { backgroundColor: c.greenSoft },
  primaryText: { fontFamily: font.bold, fontSize: 15, color: c.onPrimary },
  square: { width: 52, height: 52, borderRadius: 14, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  courseRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  rule: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line },
  thumb: { width: 52, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  pct: { fontFamily: font.display, fontSize: 20, color: c.text },
}));
