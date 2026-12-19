import React, { useState } from 'react';
import { ActivityIndicator, Image, Text, View } from 'react-native';
import { Card, Chip, Icon } from '../../../components/premium';
import { font } from '../../../theme';
import { createStyles, useTheme } from '../../../lib/theme';
import type { SpeakingQuestion } from '../api/speaking.api';
import type { SpeakingTask } from '../tasks/speaking';

type SpeakingPromptCardProps = {
  task: SpeakingTask;
  question: SpeakingQuestion;
  pteCore: boolean;
  /** Text selection is off while recording so a tap can't interrupt the student. */
  recording: boolean;
};

/** The question: a passage (ra), an image (di) or an audio prompt (rs, rl, asq, rts, sgd), with the timings. */
export function SpeakingPromptCard({ task, question, pteCore, recording }: SpeakingPromptCardProps) {
  const { colors: C } = useTheme();
  const x = useStyles();
  // asq's title is the question itself — showing it would give the answer away before the audio.
  const showTitle = task.code !== 'asq';

  return <Card style={x.card}>
    <View style={x.titleRow}>
      <View style={x.tag}><Icon name={task.icon} size={13} color={C.accent} /><Text style={x.tagText}>{task.title.toUpperCase()}</Text></View>
      {question.difficulty && <Chip label={question.difficulty} tone={question.difficulty.toLowerCase() === 'hard' ? 'gold' : 'plain'} />}
    </View>
    {showTitle && <Text style={x.qTitle} numberOfLines={2}>{question.title}</Text>}
    <View style={x.divider} />

    {task.prompt === 'passage' && <Text style={x.passage} selectable={!recording}>{question.text}</Text>}
    {task.prompt === 'image' && <PromptImage url={question.mediaUrl} />}
    {task.prompt === 'audio' && <View style={x.audio}>
      <View style={x.audioIcon}><Icon name="headset" size={20} color={C.accent} /></View>
      <Text style={x.audioText}>{question.mediaUrl ? 'Listen to the recording. It plays once, then your preparation time starts.' : 'This question has no audio yet. Try another question.'}</Text>
    </View>}
    {task.showsTextWhileAnswering && task.prompt === 'audio' && question.audioText && <Text style={x.passage} selectable={!recording}>{question.audioText}</Text>}

    <View style={x.meta}>
      <Icon name="time-outline" size={14} color={C.mute} />
      <Text style={x.metaText}>{task.prepSec(pteCore)}s to prepare · {task.recordSec >= 60 ? `${task.recordSec / 60} min` : `${task.recordSec}s`} to answer{task.tone ? ' · speak after the tone' : ''}</Text>
    </View>
  </Card>;
}

function PromptImage({ url }: { url?: string }) {
  const { colors: C } = useTheme();
  const x = useStyles();
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const [ratio, setRatio] = useState(4 / 3);
  if (!url) return <Text style={x.audioText}>This question has no image yet. Try another question.</Text>;
  return <View style={[x.imageBox, { aspectRatio: ratio }]}>
    <Image source={{ uri: url }} style={x.image} resizeMode="contain" accessibilityLabel="Image to describe"
      onLoad={e => { const { width, height } = e.nativeEvent.source; if (width > 0 && height > 0) setRatio(Math.max(0.6, Math.min(2.2, width / height))); setState('ok'); }}
      onError={() => setState('error')} />
    {state === 'loading' && <View style={x.imageOverlay}><ActivityIndicator color={C.gold} /></View>}
    {state === 'error' && <View style={x.imageOverlay}><Icon name="image-outline" size={26} color={C.mute} /><Text style={x.metaText}>The image couldn’t load. Pull down to refresh.</Text></View>}
  </View>;
}

const useStyles = createStyles(c => ({
  card: { padding: 20, gap: 10 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  tagText: { fontFamily: font.bold, fontSize: 10.5, letterSpacing: 1.3, color: c.accent },
  qTitle: { fontFamily: font.display, fontSize: 20, lineHeight: 26, color: c.text },
  divider: { height: 1, backgroundColor: c.line, marginVertical: 2 },
  passage: { fontFamily: font.regular, fontSize: 16.5, lineHeight: 28, color: c.text },
  audio: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  audioIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface2 },
  audioText: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 21, color: c.text2 },
  imageBox: { width: '100%', borderRadius: 12, overflow: 'hidden', backgroundColor: c.surface2 },
  image: { width: '100%', height: '100%' },
  imageOverlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 16 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  metaText: { flex: 1, fontFamily: font.medium, fontSize: 12, color: c.mute, textAlign: 'left' },
}));
