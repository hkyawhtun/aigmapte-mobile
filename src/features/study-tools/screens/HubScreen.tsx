import React from 'react';
import { Text, View } from 'react-native';
import { Card, Icon, IconName, IconTile, usePremiumStyles } from '../../../components/premium';
import { StackPage } from '../../../components/StackPage';
import { createStyles, useTheme } from '../../../lib/theme';
import { font } from '../../../theme';
import type { ToolNav, ToolRoute } from '../nav';

export const TOOLS: { route: ToolRoute; icon: IconName; title: string; sub: string }[] = [
  { route: { name: 'materials', typeName: 'Templates' }, icon: 'document-text-outline', title: 'Templates', sub: 'Answer templates and study materials' },
  { route: { name: 'marking' }, icon: 'podium-outline', title: 'Marking guide', sub: 'How each task adds to your score' },
  { route: { name: 'materials', typeName: 'Predictions' }, icon: 'star-outline', title: 'Predictions', sub: 'Latest prediction files' },
  { route: { name: 'blog' }, icon: 'newspaper-outline', title: 'Blog', sub: 'PTE tips and updates' },
  { route: { name: 'results' }, icon: 'trophy-outline', title: 'Student results', sub: 'Real AIGMA score cards' },
  { route: { name: 'help' }, icon: 'help-buoy-outline', title: 'Help & FAQ', sub: 'Answers and the user guide' },
];

/** Grid of study tool cards — also reused on Home (`compact`). */
export function ToolGrid({ onOpen, compact }: { onOpen: (r: ToolRoute) => void; compact?: boolean }) {
  const { colors } = useTheme();
  const p = usePremiumStyles();
  const s = useStyles();
  const tools = compact ? TOOLS.filter(t => ['Templates', 'Marking guide', 'Blog', 'Help & FAQ'].includes(t.title)) : TOOLS;
  return <View style={s.grid}>
    {tools.map(t => <Card key={t.title} style={s.tile} onPress={() => onOpen(t.route)} label={`${t.title}. ${t.sub}`}>
      <View style={s.tileTop}>
        <IconTile icon={t.icon} size={40} />
        <Icon name="arrow-forward" size={16} color={colors.gold} />
      </View>
      <Text style={s.tileTitle}>{t.title}</Text>
      {!compact && <Text style={p.small} numberOfLines={2}>{t.sub}</Text>}
    </Card>)}
  </View>;
}

export function HubScreen({ nav }: { nav: ToolNav }) {
  const p = usePremiumStyles();
  return <StackPage over="Study tools" title="Learn smarter" onBack={nav.back}>
    <Text style={p.body}>Templates, marking criteria, prediction files and answers to common questions — everything from the AIGMA website, in one place.</Text>
    <ToolGrid onOpen={nav.push} />
  </StackPage>;
}

const useStyles = createStyles(c => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { width: '48%', flexGrow: 1, padding: 14, gap: 8, minHeight: 0 },
  tileTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tileTitle: { fontFamily: font.bold, fontSize: 15, color: c.text },
}));
