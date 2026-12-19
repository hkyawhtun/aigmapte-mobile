import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Card, Chip, Icon, IconTile, NavyCard, Overline, PageTitle, ProgressBar, SectionHeader, TabPage, usePremiumStyles } from '../../components/premium';
import { useAuth } from '../auth';
import { useDashboard } from '../home';
import { currentPlan, mockTests } from '../../data';
import { font } from '../../theme';
import { createStyles, useTheme } from '../../lib/theme';

type MockTest = (typeof mockTests)[number];
type Category = 'full' | 'section';

const CATEGORIES: { id: Category; title: string; text: string; level: string; icon: 'clipboard-outline' | 'layers-outline' }[] = [
  { id: 'full', title: 'Full Mock Test', text: 'Complete exam with a graded score card', level: 'Exam simulation', icon: 'clipboard-outline' },
  { id: 'section', title: 'Sectional Tests', text: 'Practise one skill under exam timing', level: 'Section test', icon: 'layers-outline' },
];

// Same behaviour as before the redesign: the test runner waits for backend question data.
const openTest = (test: MockTest) => Alert.alert(
  test.locked ? 'Premium test' : 'Mock test',
  test.locked ? 'Upgrade a plan to unlock this test.' : 'The complete test runner is ready for backend question data.',
);

/** Concept 01 Screen 08 — exam simulation dashboard. */
export function MockTestScreen() {
  const { colors: C } = useTheme();
  const p = usePremiumStyles();
  const m = useLocalStyles();
  const { profile } = useAuth();
  const dash = useDashboard();
  const [category, setCategory] = useState<Category>('full');
  const paused = mockTests.find(t => t.progress > 0 && !t.locked);
  const nextFull = mockTests.find(t => t.level === 'Exam simulation' && !t.locked && t.progress === 0);
  const cat = CATEGORIES.find(c => c.id === category);
  const list = mockTests.filter(t => t.level === cat?.level);
  const target = profile?.target ?? (dash.status === 'success' ? dash.data.targetScore : undefined);

  return <TabPage>
    <PageTitle over="Mock test" title="Exam simulation" />

    <NavyCard>
      {dash.status === 'loading' ? <ActivityIndicator color={C.gold2} style={{ height: 80 }} accessibilityLabel="Loading estimated score" />
        : <View style={m.estRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <Overline color={C.gold2}>Estimated score</Overline>
            <Text style={m.big}>{dash.status === 'success' ? dash.data.overallScore : '—'}<Text style={m.outOf}> / 90</Text></Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 6 }}>
            {target !== undefined && <Text style={m.onNavy}>Target <Text style={m.goldNum}>{target}</Text></Text>}
            <Text style={m.onNavy}>Credits <Text style={m.whiteNum}>{currentPlan.creditsLeft}</Text></Text>
          </View>
        </View>}
      {dash.status === 'error' && <Text style={[m.onNavy, { marginTop: 6 }]} onPress={dash.retry} suppressHighlighting>Couldn’t load the estimate. Tap to retry.</Text>}
      {paused && <>
        <View style={m.navyRule} />
        <View style={m.resumeRow}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={m.resumeTitle}>{paused.title}</Text>
            <Text style={m.onNavySmall}>{paused.progress}% complete · {paused.duration}</Text>
            <ProgressBar value={paused.progress / 100} color={C.gold2} track="rgba(255,255,255,0.15)" height={3} />
          </View>
          <Pressable onPress={() => openTest(paused)} accessibilityRole="button" accessibilityLabel={`Resume ${paused.title}`} style={m.resumeBtn}>
            <LinearGradient colors={[C.gold2, C.gold]} style={StyleSheet.absoluteFill} />
            <Text style={m.resumeText}>Resume</Text>
          </Pressable>
        </View>
      </>}
    </NavyCard>

    <SectionHeader title="Test categories" />
    {CATEGORIES.map(c => {
      const count = mockTests.filter(t => t.level === c.level).length;
      const on = c.id === category;
      return <Card key={c.id} onPress={() => setCategory(c.id)} label={`${c.title}, ${count} tests${on ? ', selected' : ''}`}
        style={[m.catCard, on && { borderColor: C.accent, borderWidth: 1.5 }]}>
        <IconTile icon={c.icon} filled={on} />
        <View style={{ flex: 1, gap: 3 }}>
          <View style={m.between}><Text style={p.title}>{c.title}</Text><Chip label={`${count} ${count === 1 ? 'test' : 'tests'}`} /></View>
          <Text style={p.small}>{c.text}</Text>
        </View>
      </Card>;
    })}

    <SectionHeader title={cat ? `${cat.title} · available` : 'Available tests'} />
    <Card style={{ paddingHorizontal: 16 }}>
      {list.length === 0 && <Text style={[p.body, { paddingVertical: 18 }]}>No tests in this category yet.</Text>}
      {list.map((t, k) => <Pressable key={t.id} onPress={() => openTest(t)} accessibilityRole="button"
        accessibilityLabel={`${t.title}, ${t.questions} questions, ${t.duration}${t.locked ? ', locked' : ''}`}
        style={({ pressed }) => [m.testRow, k < list.length - 1 && m.rule, pressed && { opacity: 0.7 }]}>
        <Text style={m.testNum}>{String(t.id).padStart(2, '0')}</Text>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={p.title}>{t.title}</Text>
          <View style={m.meta}>
            <Icon name="time-outline" size={13} color={C.mute} /><Text style={p.small}>{t.duration}</Text>
            <Icon name="list-outline" size={13} color={C.mute} /><Text style={p.small}>{t.questions} questions</Text>
          </View>
        </View>
        <Text style={[m.action, t.locked && { color: C.mute }]}>{t.locked ? 'Unlock' : t.progress ? 'Resume' : 'Start'}</Text>
        <Icon name={t.locked ? 'lock-closed-outline' : 'chevron-forward'} size={16} color={C.mute} />
      </Pressable>)}
    </Card>

    {nextFull && <Pressable onPress={() => openTest(nextFull)} accessibilityRole="button" style={({ pressed }) => [m.primary, pressed && { opacity: 0.88 }]}>
      <Icon name="play" size={16} color={C.onPrimary} />
      <Text style={m.primaryText}>Start a new full mock test</Text>
    </Pressable>}
  </TabPage>;
}

const useLocalStyles = createStyles(c => ({
  estRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  big: { fontFamily: font.display, fontSize: 48, lineHeight: 54, color: c.onHero },
  outOf: { fontFamily: font.regular, fontSize: 15, color: c.onHeroMute },
  onNavy: { fontFamily: font.regular, fontSize: 13, color: c.onHeroMute },
  onNavySmall: { fontFamily: font.regular, fontSize: 12, color: c.onHeroMute },
  goldNum: { fontFamily: font.display, fontSize: 18, color: c.gold2 },
  whiteNum: { fontFamily: font.display, fontSize: 18, color: c.onHero },
  navyRule: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.18)', marginVertical: 14 },
  resumeRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  resumeTitle: { fontFamily: font.bold, fontSize: 14, color: c.onHero },
  resumeBtn: { height: 40, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  resumeText: { fontFamily: font.bold, fontSize: 14, color: '#0B1A33' },
  catCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  testRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 12 },
  rule: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line },
  testNum: { fontFamily: font.display, fontSize: 22, color: c.goldText, width: 30 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  action: { fontFamily: font.bold, fontSize: 13, color: c.link },
  primary: { height: 54, borderRadius: 14, backgroundColor: c.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryText: { fontFamily: font.bold, fontSize: 16, color: c.onPrimary },
}));
