import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Card, Chip, NavyCard, Overline, ProgressBar, Segmented, usePremiumStyles } from '../../../components/premium';
import { StackPage } from '../../../components/StackPage';
import { createStyles, useTheme } from '../../../lib/theme';
import { font } from '../../../theme';
import { MARKING, MARKING_TOTALS, MarkingSkill } from '../data/marking';
import type { ToolNav } from '../nav';

const SKILLS: { value: MarkingSkill; label: string }[] = [
  { value: 'speaking', label: 'Speaking' }, { value: 'writing', label: 'Writing' },
  { value: 'reading', label: 'Reading' }, { value: 'listening', label: 'Listening' },
];
const LABEL: Record<MarkingSkill, string> = { speaking: 'Speaking', writing: 'Writing', reading: 'Reading', listening: 'Listening' };
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, ''));

/** Marking guide: which tasks feed each skill score, and by how much. */
export function MarkingScreen({ nav }: { nav: ToolNav }) {
  const { colors } = useTheme();
  const p = usePremiumStyles();
  const s = useStyles();
  const [skill, setSkill] = useState<MarkingSkill>('speaking');
  const rows = MARKING.filter(r => r.marks[skill] > 0).sort((a, b) => b.marks[skill] - a.marks[skill]);
  const top = rows[0]?.marks[skill] ?? 1;
  const top3 = rows.slice(0, 3).reduce((sum, r) => sum + r.marks[skill], 0);

  return <StackPage over="Study tools" title="Marking guide" onBack={nav.back}>
    <Text style={p.body}>See which tasks build each skill score, so you can spend practice time where it counts.</Text>
    <Segmented label="Skill" options={SKILLS} value={skill} onChange={setSkill} />

    <NavyCard>
      <Overline color={colors.gold2}>{LABEL[skill]} score</Overline>
      <Text style={s.heroNum}>{fmt(MARKING_TOTALS[skill])}<Text style={s.heroOf}> marks</Text></Text>
      <Text style={s.heroText}>
        {rows.length} tasks contribute. The top three — {rows.slice(0, 3).map(r => r.task).join(', ')} — make up {Math.round((top3 / MARKING_TOTALS[skill]) * 100)}%.
      </Text>
    </NavyCard>

    <Card style={s.list}>
      {rows.map((r, k) => {
        const others = (Object.keys(r.marks) as MarkingSkill[]).filter(x => x !== skill && r.marks[x] > 0);
        return <View key={r.task} style={[s.row, k < rows.length - 1 && s.rule]} accessible
          accessibilityLabel={`${r.task}: ${fmt(r.marks[skill])} ${LABEL[skill]} marks. ${r.questions} questions.${others.length ? ` Also counts for ${others.map(o => LABEL[o]).join(' and ')}.` : ''}`}>
          <View style={s.rowTop}>
            <Text style={s.task} numberOfLines={2}>{r.task}</Text>
            <Text style={s.value}>{fmt(r.marks[skill])}</Text>
          </View>
          <ProgressBar value={r.marks[skill] / top} color={k < 3 ? colors.gold : colors.accent} />
          <View style={s.meta}>
            <Text style={p.small}>{r.questions} questions · score per question {r.scorePerQuestion}</Text>
            {others.length > 0 && <Chip label={`+ ${others.map(o => LABEL[o]).join(', ')}`} />}
          </View>
        </View>;
      })}
    </Card>

    <Text style={[p.small, { textAlign: 'center' }]}>
      AIGMA’s estimate of each task’s mark contribution, from the aigmapte.com marking table. Pearson does not publish exact weightings.
    </Text>
  </StackPage>;
}

const useStyles = createStyles(c => ({
  heroNum: { fontFamily: font.display, fontSize: 44, lineHeight: 50, color: c.onHero, marginTop: 2 },
  heroOf: { fontFamily: font.regular, fontSize: 15, color: c.onHeroMute },
  heroText: { fontFamily: font.regular, fontSize: 13, lineHeight: 20, color: c.onHeroMute, marginTop: 6 },
  list: { paddingHorizontal: 16 },
  row: { paddingVertical: 14, gap: 8 },
  rule: { borderBottomWidth: 0.5, borderBottomColor: c.line },
  rowTop: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  task: { flex: 1, fontFamily: font.bold, fontSize: 14.5, color: c.text },
  value: { fontFamily: font.display, fontSize: 22, color: c.text },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
}));
