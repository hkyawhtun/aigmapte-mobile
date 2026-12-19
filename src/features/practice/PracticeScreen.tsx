import React, { useMemo, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Card, Chip, Icon, IconButton, IconTile, ListRow, PageTitle, ProgressBar, TabPage, usePremiumStyles } from '../../components/premium';
import type { ToolRoute } from '../study-tools';
import { Skill, skills } from '../../data';
import { font } from '../../theme';
import { createStyles, useTheme } from '../../lib/theme';
import { TASKS, type TaskType } from './tasks';
import { usePracticeProgress } from './hooks/usePracticeProgress';
import type { PracticeProgress } from './api/practice.api';

const fmt = (n: number) => n.toLocaleString('en-US');

/** Sums total and practised questions over a skill's task types. */
function skillTotals(skill: Skill, progress: PracticeProgress) {
  return TASKS[skill].reduce((acc, t) => {
    const p = progress[t.code];
    return { total: acc.total + (p?.total ?? 0), practised: acc.practised + (p?.practised ?? 0) };
  }, { total: 0, practised: 0 });
}

function taskSub(t: TaskType, progress: PracticeProgress | undefined): string {
  if (!progress) return t.detail;
  const total = progress[t.code]?.total ?? 0;
  if (total === 0) return `${t.detail} · No questions yet`;
  const done = progress[t.code]?.practised ?? 0;
  return `${t.detail} · ${fmt(total)} questions${done ? ` · ${fmt(done)} done` : ''}`;
}

/** Concept 01 Screen 04 — choose a skill, then a question type. Counts come from `admin/student_status`. */
export function PracticeScreen({ onTask, openTools }: { onTask: (skill: Skill, title: string) => void; openTools?: (r: ToolRoute) => void }) {
  const { colors: C } = useTheme();
  const p = usePremiumStyles();
  const x = useLocalStyles();
  const [skill, setSkill] = useState<Skill | null>(null);
  const [query, setQuery] = useState('');
  const res = usePracticeProgress();
  const progress = res.status === 'success' ? res.data : undefined;

  // Android back closes the task-type list before leaving the tab.
  React.useEffect(() => {
    if (!skill) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setSkill(null); return true; });
    return () => sub.remove();
  }, [skill]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return skills.flatMap(s => TASKS[s.name].filter(t => t.title.toLowerCase().includes(q)).map(t => ({ skill: s.name, task: t })));
  }, [query]);

  const errorBanner = res.status === 'error' && <View style={x.error} accessibilityRole="alert">
    <Icon name="cloud-offline-outline" size={18} color={C.red} />
    <Text style={x.errorText}>Couldn’t load question counts. {res.error.message}</Text>
    <Pressable onPress={res.retry} hitSlop={8} accessibilityRole="button"><Text style={x.retry}>Retry</Text></Pressable>
  </View>;

  if (skill) {
    const info = skills.find(s => s.name === skill);
    const tasks = TASKS[skill];
    return <TabPage>
      <View style={x.backRow}>
        <IconButton icon="chevron-back" label="Back to skills" onPress={() => setSkill(null)} />
        <View style={{ flex: 1 }}>
          <Text style={x.skillTitle}>{skill}</Text>
          <Text style={p.small}>{info?.subtitle}</Text>
        </View>
      </View>
      {errorBanner}
      <Card style={x.listCard}>
        {tasks.map((t, k) => <ListRow key={t.code} icon={t.icon} title={t.title} sub={taskSub(t, progress)}
          value={t.tag ? <Chip tone={t.tag === 'Popular' ? 'gold' : 'plain'} label={t.tag} /> : undefined}
          onPress={() => onTask(skill, t.title)} last={k === tasks.length - 1} />)}
      </Card>
    </TabPage>;
  }

  return <TabPage>
    <PageTitle over="AI practice" title="Choose a skill" sub="Every answer is scored by AI in seconds." />

    <View style={x.search}>
      <Icon name="search-outline" size={18} color={C.mute} />
      <TextInput value={query} onChangeText={setQuery} placeholder="Search question type" placeholderTextColor={C.placeholder} keyboardAppearance={C.scheme}
        style={x.searchInput} autoCorrect={false} returnKeyType="search" accessibilityLabel="Search question type" />
      {!!query && <Pressable onPress={() => setQuery('')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Clear search"><Icon name="close-circle" size={18} color={C.mute} /></Pressable>}
    </View>

    {query.trim() ? <Card style={x.listCard}>
      {matches.length === 0
        ? <Text style={[p.body, { paddingVertical: 18 }]}>No question types match “{query.trim()}”.</Text>
        : matches.map((m, k) => <ListRow key={m.skill + m.task.code} icon={m.task.icon} title={m.task.title} sub={m.skill}
          onPress={() => onTask(m.skill, m.task.title)} last={k === matches.length - 1} />)}
    </Card> : <>
      <Pressable onPress={() => openTools?.({ name: 'materials', typeName: 'Predictions' })} disabled={!openTools}
        accessibilityRole="button" accessibilityHint="Opens prediction files" style={({ pressed }) => [x.notice, pressed && { opacity: 0.85 }]}>
        <Icon name="star-outline" size={18} color={C.gold} />
        <Text style={x.noticeText}><Text style={{ fontFamily: font.bold }}>Prediction files</Text> — open the latest predictions for every skill.</Text>
        {openTools && <Icon name="chevron-forward" size={16} color={C.goldText} />}
      </Pressable>

      {errorBanner}

      {skills.map((s, k) => {
        const types = TASKS[s.name].length;
        const t = progress ? skillTotals(s.name, progress) : undefined;
        const label = t ? `${s.name}, ${types} task types, ${t.practised} of ${t.total} questions practised` : `${s.name}, ${types} task types`;
        return <Card key={s.name} style={x.skillCard} onPress={() => setSkill(s.name)} label={label}>
          <IconTile icon={s.icon} filled={k === 0} size={48} />
          <View style={{ flex: 1, gap: 4 }}>
            <View style={x.between}>
              <Text style={x.skillName}>{s.name}</Text>
              <Text style={p.small}>{types} task types</Text>
            </View>
            <Text style={p.small} numberOfLines={1}>{TASKS[s.name].map(task => task.title).join(' · ')}</Text>
            <View style={x.progressRow}>
              <View style={{ flex: 1 }}><ProgressBar value={t && t.total ? t.practised / t.total : 0} color={k === 0 ? C.gold : C.accent} /></View>
              <Text style={x.count}>{t ? (t.total ? `${fmt(t.practised)} / ${fmt(t.total)}` : 'No questions yet') : res.status === 'loading' ? 'Loading…' : '— / —'}</Text>
            </View>
          </View>
        </Card>;
      })}
    </>}
  </TabPage>;
}

const useLocalStyles = createStyles(c => ({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 14, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line },
  searchInput: { flex: 1, height: '100%', fontFamily: font.medium, fontSize: 14.5, color: c.text, paddingVertical: 0 },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 14, borderRadius: 14, backgroundColor: c.goldSoft, borderWidth: 1, borderColor: c.goldBorder },
  noticeText: { flex: 1, fontFamily: font.regular, fontSize: 13, lineHeight: 19, color: c.goldText },
  skillCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  between: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  skillName: { fontFamily: font.display, fontSize: 22, color: c.text },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  count: { fontFamily: font.bold, fontSize: 11.5, color: c.text },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  skillTitle: { fontFamily: font.display, fontSize: 28, lineHeight: 32, color: c.text },
  listCard: { paddingHorizontal: 16 },
  error: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 14, backgroundColor: c.redSoft, borderWidth: 1, borderColor: c.redBorder },
  errorText: { flex: 1, fontFamily: font.medium, fontSize: 13, lineHeight: 19, color: c.text },
  retry: { fontFamily: font.bold, fontSize: 13, color: c.link },
}));
