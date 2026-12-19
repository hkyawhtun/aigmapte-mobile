import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Avatar, Card, Icon, ListRow, Orbits, SectionHeader, usePremiumStyles, Segmented, THEME_OPTIONS } from '../../components/premium';
import { EXAM_WHEN_LABELS, useAuth } from '../auth';
import { initialsOf, useDashboard } from '../home';
import type { ToolRoute } from '../study-tools';
import { currentPlan, learningStats } from '../../data';
import { font } from '../../theme';
import { createStyles, useTheme } from '../../lib/theme';

const hm = (minutes: number) => (minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`);

/** Concept 01 Screen 10 — student profile. */
export function ProfileScreen({ goPlans, logout, openTools }: { goPlans: () => void; logout: () => void; openTools: (r: ToolRoute) => void }) {
  const { colors: C, mode, setMode } = useTheme();
  const p = usePremiumStyles();
  const r = useLocalStyles();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { user, profile } = useAuth();
  const dash = useDashboard();
  const examLabel = profile?.exam === 'core' ? 'Core' : 'Academic';
  const stats: { value: string; label: string }[] = [
    { value: String(learningStats.questions), label: 'Questions' },
    { value: dash.status === 'success' ? hm(dash.data.studyMinutesThisWeek) : '—', label: 'This week' },
    { value: String(learningStats.mockTestsTaken), label: 'Mock tests' },
    { value: dash.status === 'success' ? `${dash.data.streakDays}d` : '—', label: 'Streak' },
  ];

  return <ScrollView style={{ flex: 1, backgroundColor: C.bg }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
    <LinearGradient colors={[C.hero2, C.hero]} style={[r.header, { paddingTop: insets.top + 20 }]}>
      <Orbits cx={width / 2} cy={insets.top + 70} radii={[70, 120, 170, 220]} opacity={0.14} />
      <Avatar initials={initialsOf(user?.name)} size={64} />
      <Text style={r.name} accessibilityRole="header">{user?.name ?? 'Student'}</Text>
      {user?.email ? <Text style={r.email}>{user.email}</Text> : null}
    </LinearGradient>

    <View style={r.body}>
      <Card style={r.examCard}>
        {[
          { v: profile ? String(profile.target) : '—', l: 'Target score' },
          { v: examLabel, l: 'Exam type' },
          { v: profile ? (EXAM_WHEN_LABELS[profile.examWhen] ?? '—') : '—', l: 'Exam date', small: true },
        ].map((x, k) => <View key={x.l} style={[r.examCol, k > 0 && r.colRule]} accessible accessibilityLabel={`${x.l}: ${x.v}`}>
          <Text style={[r.examValue, x.small && { fontSize: 15, lineHeight: 22 }]} numberOfLines={2}>{x.v}</Text>
          <Text style={p.small}>{x.l}</Text>
        </View>)}
      </Card>

      <View style={r.stats}>
        {stats.map(s => <Card key={s.label} style={r.stat}>
          <View accessible accessibilityLabel={`${s.label}: ${s.value}`} style={{ alignItems: 'center' }}>
            <Text style={r.statValue}>{s.value}</Text>
            <Text style={r.statLabel}>{s.label}</Text>
          </View>
        </Card>)}
      </View>

      <Pressable onPress={goPlans} accessibilityRole="button" accessibilityLabel={`${currentPlan.name}. ${currentPlan.detail}. Upgrade`}
        style={({ pressed }) => [r.plan, pressed && { opacity: 0.9 }]}>
        <View style={r.crown}><Icon name="ribbon-outline" size={20} color={C.gold2} /></View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={p.title}>{currentPlan.name}</Text>
          <Text style={[p.small, { color: C.goldText }]}>{currentPlan.detail}</Text>
        </View>
        <Text style={r.upgrade}>Upgrade</Text>
      </Pressable>

      <SectionHeader title="Account" />
      <Card style={r.list}>
        <ListRow icon="person-outline" title="Personal details" />
        <ListRow icon="notifications-outline" title="Notifications" />
        <ListRow icon="locate-outline" title="Exam & target" value={profile ? `${examLabel} · ${profile.target}` : undefined} />
        <ListRow icon="card-outline" title="Payments & purchases" last />
      </Card>

      <SectionHeader title="Appearance" />
      <Segmented label="Appearance" options={THEME_OPTIONS} value={mode} onChange={setMode} />
      <Text style={[p.small, { marginTop: -6 }]}>System follows your phone’s light or dark setting.</Text>

      <SectionHeader title="Support" />
      <Card style={r.list}>
        <ListRow icon="help-circle-outline" title="Help centre" sub="FAQ and user guide" onPress={() => openTools({ name: 'help' })} />
        <ListRow icon="chatbubble-ellipses-outline" title="Contact support" />
        <ListRow icon="shield-checkmark-outline" title="Privacy & terms" last />
      </Card>

      <Pressable onPress={logout} accessibilityRole="button" style={({ pressed }) => [r.signOut, pressed && { opacity: 0.8 }]}>
        <Icon name="log-out-outline" size={20} color={C.red} />
        <Text style={r.signOutText}>Sign out</Text>
      </Pressable>
      <Text style={[p.small, { textAlign: 'center' }]}>AIGMA PTE · Version 1.0.0</Text>
    </View>
  </ScrollView>;
}

const useLocalStyles = createStyles(c => ({
  header: { alignItems: 'center', gap: 8, paddingBottom: 56, overflow: 'hidden' },
  name: { fontFamily: font.display, fontSize: 26, lineHeight: 31, color: c.onHero, marginTop: 6 },
  email: { fontFamily: font.regular, fontSize: 13, color: c.onHeroMute },
  body: { paddingHorizontal: 24, gap: 14, marginTop: -36 },
  examCard: { flexDirection: 'row', paddingVertical: 16 },
  examCol: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, paddingHorizontal: 6 },
  colRule: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: c.line },
  examValue: { fontFamily: font.display, fontSize: 21, lineHeight: 26, color: c.text, textAlign: 'center' },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, paddingVertical: 12, borderRadius: 16 },
  statValue: { fontFamily: font.display, fontSize: 20, color: c.text },
  statLabel: { fontFamily: font.regular, fontSize: 11, color: c.mute, marginTop: 2 },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: c.goldSoft, borderWidth: 1, borderColor: c.goldBorder },
  crown: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#0B1A33', alignItems: 'center', justifyContent: 'center' },
  upgrade: { fontFamily: font.bold, fontSize: 14, color: c.text },
  list: { paddingHorizontal: 16 },
  signOut: { height: 52, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 6 },
  signOutText: { fontFamily: font.bold, fontSize: 15, color: c.red },
}));
