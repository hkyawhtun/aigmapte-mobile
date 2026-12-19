import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Card, Icon, SectionHeader } from '../../../components/premium';
import { storageUrl } from '../../../lib/env';
import type { Resource } from '../../../lib/useResource';
import { font } from '../../../theme';
import { createStyles, useTheme } from '../../../lib/theme';
import type { AttemptPage } from '../api/speaking.api';
import { attemptSummary } from './attemptSummary';

type AttemptListProps = {
  res: Resource<AttemptPage>;
  playingUri: string | null;
  onPlay: (uri: string) => void;
};

const when = (iso: string) => {
  const d = new Date(iso.replace(' ', 'T'));
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

/** The student's previous attempts at this question (latest 10), with playback when audio was saved. */
export function AttemptList({ res, playingUri, onPlay }: AttemptListProps) {
  const { colors: C } = useTheme();
  const x = useStyles();

  let body: React.ReactNode;
  if (res.status === 'loading') body = <ActivityIndicator color={C.gold} style={{ paddingVertical: 18 }} />;
  else if (res.status === 'error') {
    body = <View style={x.inline} accessibilityRole="alert">
      <Text style={x.muted}>Couldn’t load your attempts.</Text>
      <Text style={x.link} onPress={res.retry} accessibilityRole="button" suppressHighlighting>Retry</Text>
    </View>;
  } else if (res.data.attempts.length === 0) body = <Text style={[x.muted, { paddingVertical: 14 }]}>No attempts yet. Your scores will appear here.</Text>;
  else {
    const list = res.data.attempts;
    body = list.map((a, i) => {
      const uri = a.audioPath ? storageUrl(a.audioPath) : undefined;
      const playing = !!uri && playingUri === uri;
      const summary = attemptSummary(a);
      return <View key={a.id} style={[x.row, i < list.length - 1 && x.rule]}>
        <View style={x.score}><Text style={x.scoreText}>{summary.score}</Text></View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={x.title}>{when(a.createdAt)}</Text>
          <Text style={x.muted} numberOfLines={1}>{summary.detail}</Text>
        </View>
        {uri && <Pressable onPress={() => onPlay(uri)} hitSlop={10} accessibilityRole="button" accessibilityLabel={playing ? 'Pause attempt' : `Play attempt from ${when(a.createdAt)}`} style={x.play}>
          <Icon name={playing ? 'pause' : 'play'} size={15} color={C.accent} />
        </Pressable>}
      </View>;
    });
  }

  return <View style={{ gap: 10 }}>
    <SectionHeader title="My attempts" />
    <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>{body}</Card>
  </View>;
}

const useStyles = createStyles(c => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rule: { borderBottomWidth: 1, borderBottomColor: c.line },
  score: { width: 42, height: 42, borderRadius: 21, borderWidth: 2, borderColor: c.gold, alignItems: 'center', justifyContent: 'center' },
  scoreText: { fontFamily: font.bold, fontSize: 14, color: c.text },
  title: { fontFamily: font.semibold, fontSize: 14, color: c.text },
  muted: { fontFamily: font.regular, fontSize: 12.5, color: c.mute },
  play: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface2, borderWidth: 1, borderColor: c.line },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 },
  link: { fontFamily: font.bold, fontSize: 13, color: c.link },
}));
