import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { EXAM_WHEN_LABELS, ExamType, useAuth } from '../AuthContext';
import { AuthScreen, Button, Icon, Overline } from '../ui';
import { font, radius } from '../../../theme';
import { createStyles, useTheme } from '../../../lib/theme';

const EXAMS: { id: ExamType; title: string; text: string; tags: string[]; icon: 'book-outline' | 'compass-outline' }[] = [
  { id: 'academic', title: 'PTE Academic', text: 'For university admission and visas in Australia, New Zealand and the UK.', tags: ['Study', 'Migration', 'Visa'], icon: 'book-outline' },
  { id: 'core', title: 'PTE Core', text: 'General English test accepted for Canadian economic immigration.', tags: ['Canada', 'Work', 'PR'], icon: 'compass-outline' },
];
const TARGETS = [50, 58, 65, 79];
const WHEN = EXAM_WHEN_LABELS;


/** Shown once after the first sign-in, before the main app. */
export function ExamSetup() {
  const { colors: C } = useTheme();
  const o = useStyles();
  const { completeSetup, user } = useAuth();
  const [exam, setExam] = useState<ExamType>('academic');
  const [target, setTarget] = useState(65);
  const [when, setWhen] = useState(1);
  const first = user?.name.split(' ')[0];

  return <AuthScreen title={first ? `Hi ${first}, which test are you taking?` : 'Which test are you taking?'}
    sub="We’ll tailor question types, mock tests and courses to your exam."
    footer={<Button label="Start learning" icon="arrow-forward" onPress={() => completeSetup({ exam, target, examWhen: when })} />}>
    <Overline>Step 1 of 2 · Exam type</Overline>
    <View style={{ gap: 12 }}>
      {EXAMS.map(e => {
        const on = exam === e.id;
        return <Pressable key={e.id} onPress={() => setExam(e.id)} accessibilityRole="radio" accessibilityState={{ selected: on }}
          style={[o.card, on && o.cardOn]}>
          <View style={[o.tile, { backgroundColor: on ? C.primary : C.surface2 }]}><Icon name={e.icon} color={on ? C.onPrimary : C.accent} /></View>
          <View style={{ flex: 1, gap: 6 }}>
            <View style={o.between}><Text style={o.cardTitle}>{e.title}</Text><View style={[o.radio, on && o.radioOn]}>{on && <View style={o.radioDot} />}</View></View>
            <Text style={o.cardText}>{e.text}</Text>
            <Text style={o.meta}>{e.tags.join('  ·  ')}</Text>
          </View>
        </Pressable>;
      })}
    </View>

    <View style={{ gap: 8 }}><Overline>Step 2 of 2 · Your goal</Overline><Text style={o.h3}>Target overall score</Text></View>
    <View style={{ gap: 8 }}>
      <View style={o.grid}>{TARGETS.map(v => <Pressable key={v} onPress={() => setTarget(v)} accessibilityRole="radio" accessibilityState={{ selected: target === v }}
        style={[o.chip, o.targetChip, target === v && o.chipOn]}><Text style={[o.targetText, target === v && { color: C.onPrimary }]}>{v}</Text></Pressable>)}</View>
      <Text style={o.hint}>65 = Proficient English · 79 = Superior English (Australia)</Text>
    </View>

    <View style={{ gap: 12 }}>
      <Text style={o.h3}>When is your exam?</Text>
      <View style={o.tags}>{WHEN.map((l, k) => <Pressable key={l} onPress={() => setWhen(k)} accessibilityRole="radio" accessibilityState={{ selected: when === k }}
        style={[o.chip, when === k && o.chipOn]}><Text style={[o.chipText, when === k && { color: C.onPrimary }]}>{l}</Text></Pressable>)}</View>
    </View>
  </AuthScreen>;
}

const useStyles = createStyles(c => ({
  h3: { fontFamily: font.bold, fontSize: 17, lineHeight: 23, color: c.text },
  // Same border width in both states so selecting a card doesn't shift its content.
  card: { flexDirection: 'row', gap: 14, padding: 16, borderRadius: radius.lg, borderWidth: 2, borderColor: c.line, backgroundColor: c.surface },
  cardOn: { borderColor: c.accent },
  tile: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontFamily: font.bold, fontSize: 17, lineHeight: 23, color: c.text },
  cardText: { fontFamily: font.regular, fontSize: 14, lineHeight: 21, color: c.text2 },
  meta: { fontFamily: font.semibold, fontSize: 12, color: c.mute },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: c.line2, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: c.accent },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.accent },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  grid: { flexDirection: 'row', gap: 10 },
  chip: { paddingHorizontal: 14, height: 40, borderRadius: radius.pill, borderWidth: 1.5, borderColor: c.line, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface },
  chipOn: { backgroundColor: c.primary, borderColor: c.primary },
  chipText: { fontFamily: font.bold, fontSize: 14, color: c.text2 },
  targetChip: { flex: 1, height: 56, borderRadius: radius.md },
  targetText: { fontFamily: font.extrabold, fontSize: 20, color: c.text },
  hint: { fontFamily: font.regular, fontSize: 12, color: c.mute },
}));
