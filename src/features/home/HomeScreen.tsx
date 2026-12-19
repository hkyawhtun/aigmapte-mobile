import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Avatar, Card, Chip, Icon, IconButton, IconTile, NavyCard, Overline, ProgressBar, ScoreRing, SectionHeader, TabPage, usePremiumStyles,
} from '../../components/premium';
import { EXAM_WHEN_LABELS, useAuth } from '../auth';
import { currentPlan, plans, recentActivity, Skill, skills, taskGroups, todayPlan } from '../../data';
import { font } from '../../theme';
import { createStyles, useTheme } from '../../lib/theme';
import { useDashboard } from './hooks/useDashboard';
import { ToolGrid, ToolRoute } from '../study-tools';

const MAX_SCORE = 90;

const greeting = (h: number) => (h < 12 ? 'Good morning,' : h < 18 ? 'Good afternoon,' : 'Good evening,');
export const initialsOf = (name = '') => name.split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();

type HomeProps = { goPractice: () => void; goPlans: () => void; onTask: (skill: Skill, title: string) => void; openTools: (r: ToolRoute) => void };

export function HomeScreen({ goPractice, goPlans, onTask, openTools }: HomeProps) {
  const { colors: C } = useTheme();
  const p = usePremiumStyles();
  const h = useLocalStyles();
  const { user, profile } = useAuth();
  const dash = useDashboard();
  const target = profile?.target ?? (dash.status === 'success' ? dash.data.targetScore : undefined);
  const weakest = [...skills].sort((a, b) => a.score - b.score)[0];
  const recommended = weakest ? taskGroups[weakest.name][0] : undefined;

  return <TabPage>
    {/* Greeting */}
    <View style={h.headRow}>
      <Avatar initials={initialsOf(user?.name)} />
      <View style={{ flex: 1 }}>
        <Text style={p.small}>{greeting(new Date().getHours())}</Text>
        <Text style={h.name} numberOfLines={1}>{user?.name ?? 'Student'}</Text>
      </View>
      <IconButton icon="notifications-outline" label="Notifications" />
    </View>
    <View style={h.chips}>
      <Chip tone="gold" icon="ribbon-outline" label={currentPlan.name} />
      <Chip label={profile?.exam === 'core' ? 'PTE Core' : 'PTE Academic'} />
    </View>

    {/* Overall score — presented like a certificate */}
    {dash.status === 'loading' && <NavyCard style={h.scoreLoading}><ActivityIndicator color={C.gold2} accessibilityLabel="Loading your score" /></NavyCard>}
    {dash.status === 'error' && <Card style={h.errorCard}>
      <Text style={p.title}>We couldn’t load your score.</Text>
      <Text style={p.link} onPress={dash.retry} accessibilityRole="button" suppressHighlighting>Try again</Text>
    </Card>}
    {dash.status === 'success' && <NavyCard>
      <View style={h.scoreRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <Overline color={C.gold2}>Overall score</Overline>
          <Text style={h.bigScore} accessibilityLabel={`Overall score ${dash.data.overallScore} out of ${MAX_SCORE}`}>
            {dash.data.overallScore}<Text style={h.outOf}> / {MAX_SCORE}</Text>
          </Text>
          <Text style={h.onNavySmall}>Estimated from your recent practice</Text>
        </View>
        {target !== undefined && <ScoreRing value={target} label="Target" />}
      </View>
      <View style={h.navyRule} />
      <View style={h.scoreFoot}>
        <Text style={h.onNavyText}>
          {target === undefined ? 'Set a target in your profile'
            : dash.data.overallScore >= target ? 'Target reached — keep it steady'
              : <><Text style={{ fontFamily: font.bold, color: C.onHero }}>{target - dash.data.overallScore} points</Text> to target</>}
        </Text>
        {profile && <View style={h.inline}><Icon name="calendar-outline" size={14} color={C.onHeroMute} /><Text style={h.onNavySmall}>Exam: {EXAM_WHEN_LABELS[profile.examWhen] ?? '—'}</Text></View>}
      </View>
    </NavyCard>}

    {/* Skills report card */}
    <Card style={h.skills}>
      {skills.map(s => {
        const reached = target !== undefined && s.score >= target;
        return <Pressable key={s.name} onPress={goPractice} style={h.skill} accessibilityRole="button"
          accessibilityLabel={`${s.name} ${s.score} out of ${MAX_SCORE}${reached ? ', at or above target' : ''}`}>
          <View style={h.skillTop}>
            <Icon name={s.icon} size={15} color={C.mute} />
            <Text style={h.skillName}>{s.name}</Text>
            <Text style={h.skillScore}>{s.score}</Text>
          </View>
          <ProgressBar value={s.score / MAX_SCORE} color={reached ? C.gold : C.accent} />
        </Pressable>;
      })}
    </Card>

    {/* Daily goal + continue */}
    <View style={h.duo}>
      <Card style={h.goal} onPress={goPractice} label={`Daily goal, ${todayPlan.done} of ${todayPlan.total} tasks done`}>
        <ScoreRing value={`${todayPlan.done}/${todayPlan.total}`} size={44} stroke={2.5} color={C.gold} onHero={false} />
        <View style={{ flex: 1 }}>
          <Text style={p.title}>Daily goal</Text>
          <Text style={p.small}>{todayPlan.total - todayPlan.done} left today</Text>
        </View>
      </Card>
      <Card style={h.goal} onPress={goPractice} label={`Continue ${todayPlan.title}, ${Math.round(todayPlan.progress * 100)}%`}>
        <IconTile icon="play" filled size={40} />
        <View style={{ flex: 1 }}>
          <Text style={h.continueOver}>CONTINUE · {Math.round(todayPlan.progress * 100)}%</Text>
          <Text style={p.title} numberOfLines={1}>{todayPlan.title}</Text>
        </View>
      </Card>
    </View>

    {/* Recommended */}
    {weakest && recommended && <>
      <SectionHeader title="Recommended for you" action="See all" onAction={goPractice} />
      <Card style={h.rec} onPress={() => onTask(weakest.name, recommended.title)} label={`${recommended.title}, ${weakest.name}`}>
        <IconTile icon={recommended.icon} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={p.title}>{recommended.title}</Text>
          <Text style={p.small}>Lift your {weakest.name.toLowerCase()} score · {recommended.count} questions</Text>
        </View>
        <Icon name="arrow-forward" size={18} color={C.gold} />
      </Card>
    </>}

    {/* Recent activity */}
    {/* Study tools */}
    <SectionHeader title="Study tools" action="See all" onAction={() => openTools({ name: 'hub' })} />
    <ToolGrid compact onOpen={openTools} />

    <SectionHeader title="Recent activity" />
    <View>
      {recentActivity.map((a, k) => <View key={a.task + a.topic} style={[h.activity, k < recentActivity.length - 1 && h.rule]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={p.title}>{a.task}</Text>
          <Text style={p.small}>{a.topic} · {a.when}</Text>
        </View>
        <Text style={h.activityScore} accessibilityLabel={`Score ${a.score}`}>{a.score}</Text>
      </View>)}
    </View>

    {/* Plans (unchanged entry point) */}
    <Card style={h.rec} onPress={goPlans} label="See plans">
      <IconTile icon="ribbon-outline" />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={p.title}>Unlock unlimited practice</Text>
        <Text style={p.small}>Plans from A${plans[0]?.price ?? '—'}</Text>
      </View>
      <Icon name="chevron-forward" size={18} color={C.mute} />
    </Card>
  </TabPage>;
}

const useLocalStyles = createStyles(c => ({
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontFamily: font.display, fontSize: 24, lineHeight: 28, color: c.text },
  chips: { flexDirection: 'row', gap: 8, marginTop: -4 },
  scoreLoading: { height: 168, alignItems: 'center', justifyContent: 'center' },
  errorCard: { padding: 20, gap: 8 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  bigScore: { fontFamily: font.display, fontSize: 52, lineHeight: 58, color: c.onHero },
  outOf: { fontFamily: font.regular, fontSize: 16, color: c.onHeroMute },
  onNavyText: { fontFamily: font.regular, fontSize: 13, color: c.onHeroMute },
  onNavySmall: { fontFamily: font.regular, fontSize: 12, color: c.onHeroMute },
  navyRule: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.18)', marginVertical: 14 },
  scoreFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  skills: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, paddingVertical: 6 },
  skill: { width: '50%', paddingHorizontal: 6, paddingVertical: 12, gap: 8 },
  skillTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  skillName: { flex: 1, fontFamily: font.medium, fontSize: 13, color: c.text2 },
  skillScore: { fontFamily: font.display, fontSize: 20, color: c.text },
  duo: { flexDirection: 'row', gap: 12 },
  goal: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  continueOver: { fontFamily: font.bold, fontSize: 10, letterSpacing: 1, color: c.goldText },
  rec: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  activity: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  rule: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line },
  activityScore: { fontFamily: font.display, fontSize: 24, color: c.text },
}));
