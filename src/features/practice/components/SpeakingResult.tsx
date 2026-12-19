import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Card, Icon, NavyCard, ProgressBar, ScoreRing } from '../../../components/premium';
import { font } from '../../../theme';
import { createStyles, useTheme } from '../../../lib/theme';
import { words, type SpeakingCategory, type SpeakingScore } from '../scoring/speaking';

type SpeakingResultProps = {
  category: SpeakingCategory;
  score: SpeakingScore;
  /** What the answer was scored against (`content`). */
  reference: string;
  transcript: string;
  /** Name of the content trait ("Content", "Appropriacy", "Vocabulary"). */
  contentLabel: string;
  /** Audio transcript / question text the student may reveal after answering. */
  reveal?: { label: string; text: string };
  /** Local recording to replay. */
  audioUri?: string;
  playing: boolean;
  onPlay?: () => void;
  remaining?: number | 'unlimited';
};

/** Splits the reference into display tokens and flags the ones that weren't heard. */
export function markMissed(reference: string, transcript: string): { token: string; missed: boolean }[] {
  const heard = new Map<string, number>();
  for (const w of words(transcript)) heard.set(w, (heard.get(w) ?? 0) + 1);
  return reference.split(/\s+/).filter(Boolean).map(token => {
    const w = words(token)[0];
    if (!w) return { token, missed: false };
    const n = heard.get(w) ?? 0;
    if (n > 0) heard.set(w, n - 1);
    return { token, missed: n === 0 };
  });
}

/** ra/rs are scored on saying the text itself; the others on covering a model answer's key words. */
const SAYS_THE_TEXT: ReadonlySet<SpeakingCategory> = new Set(['ra', 'rs']);

export function SpeakingResult({ category, score, reference, transcript, contentLabel, reveal, audioUri, playing, onPlay, remaining }: SpeakingResultProps) {
  const { colors: C } = useTheme();
  const x = useStyles();
  const [revealed, setRevealed] = useState(false);
  const tokens = useMemo(() => markMissed(reference, transcript), [reference, transcript]);
  const missed = tokens.filter(t => t.missed).length;
  const asq = category === 'asq';
  const traits = asq
    ? [{ label: contentLabel, value: score.content === 1 ? 90 : 10, text: `${score.content}/1` }]
    : [
        { label: contentLabel, value: score.content90, text: String(score.content90) },
        { label: 'Pronunciation', value: score.pronunciation90, text: String(score.pronunciation90) },
        { label: 'Oral fluency', value: score.fluency90, text: String(score.fluency90) },
      ];
  const pauses = score.shortPauses + score.longPauses;
  const referenceTitle = asq ? 'Accepted answer'
    : SAYS_THE_TEXT.has(category) ? (missed ? `Missed words (${missed})` : 'Every word recognised')
    : 'Model answer';

  return <>
    <NavyCard>
      <View style={x.heroRow}>
        <ScoreRing value={score.overall90} label={asq ? (score.content === 1 ? 'Correct' : 'Try again') : 'Score'} size={92} />
        <View style={{ flex: 1, gap: 10 }}>
          {traits.map(t => <View key={t.label} style={{ gap: 4 }} accessible accessibilityLabel={asq ? `${t.label} ${t.text}` : `${t.label} ${t.value} out of 90`}>
            <View style={x.between}>
              <Text style={x.traitLabel}>{t.label}</Text>
              <Text style={x.traitValue}>{t.text}</Text>
            </View>
            <ProgressBar value={t.value / 90} color={C.gold2} track={C.heroTrack} />
          </View>)}
        </View>
      </View>
      <Text style={x.heroNote}>
        {asq ? `${score.durationSec}s` : `${score.recognizedWords} of ${score.wordsInReference} ${SAYS_THE_TEXT.has(category) ? 'words recognised' : 'key words covered'} · ${score.durationSec}s`}
        {pauses > 0 ? ` · ${pauses} pause${pauses > 1 ? 's' : ''}` : ''}
      </Text>
      {remaining !== undefined && remaining !== 'unlimited' && <Text style={x.heroNote}>{remaining} AI score{remaining === 1 ? '' : 's'} left in your plan</Text>}
    </NavyCard>

    <Card style={{ padding: 20, gap: 12 }}>
      <View style={x.between}>
        <Text style={x.cardTitle}>{referenceTitle}</Text>
        {audioUri && onPlay && <Pressable onPress={onPlay} accessibilityRole="button" accessibilityLabel={playing ? 'Pause your recording' : 'Play your recording'} hitSlop={8} style={x.play}>
          <Icon name={playing ? 'pause' : 'play'} size={16} color={C.onPrimary} />
          <Text style={x.playText}>{playing ? 'Pause' : 'Replay'}</Text>
        </Pressable>}
      </View>
      {!SAYS_THE_TEXT.has(category) && !asq && <Text style={x.hint}>Key words you didn’t use are underlined in red.</Text>}
      <Text style={x.passage}>
        {asq ? reference : tokens.map((t, i) => <Text key={i} style={t.missed ? x.missed : undefined}>{t.token}{i < tokens.length - 1 ? ' ' : ''}</Text>)}
      </Text>
      <Text style={x.label}>WHAT WE HEARD</Text>
      <Text style={x.heard}>{transcript}</Text>
      {reveal && <>
        <Pressable onPress={() => setRevealed(v => !v)} accessibilityRole="button" accessibilityState={{ expanded: revealed }} hitSlop={8} style={x.revealBtn}>
          <Icon name={revealed ? 'eye-off-outline' : 'eye-outline'} size={16} color={C.link} />
          <Text style={x.revealText}>{revealed ? `Hide ${reveal.label.toLowerCase()}` : `Show ${reveal.label.toLowerCase()}`}</Text>
        </Pressable>
        {revealed && <Text style={x.heard}>{reveal.text}</Text>}
      </>}
    </Card>
  </>;
}

const useStyles = createStyles(c => ({
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  traitLabel: { fontFamily: font.medium, fontSize: 12.5, color: c.onHeroMute },
  traitValue: { fontFamily: font.bold, fontSize: 13, color: c.onHero },
  heroNote: { marginTop: 14, fontFamily: font.regular, fontSize: 12, color: c.onHeroMute },
  cardTitle: { fontFamily: font.bold, fontSize: 15, color: c.text },
  hint: { fontFamily: font.regular, fontSize: 12.5, color: c.mute },
  play: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 12, borderRadius: 10, backgroundColor: c.primary },
  playText: { fontFamily: font.bold, fontSize: 12.5, color: c.onPrimary },
  passage: { fontFamily: font.regular, fontSize: 15, lineHeight: 24, color: c.text },
  missed: { color: c.red, textDecorationLine: 'underline' },
  label: { marginTop: 4, fontFamily: font.bold, fontSize: 10.5, letterSpacing: 1.2, color: c.mute },
  heard: { fontFamily: font.regular, fontSize: 14, lineHeight: 21, color: c.text2 },
  revealBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 4 },
  revealText: { fontFamily: font.bold, fontSize: 13, color: c.link },
}));
