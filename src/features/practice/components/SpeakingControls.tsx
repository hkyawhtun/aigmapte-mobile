import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon, type IconName } from '../../../components/premium';
import { font } from '../../../theme';
import { createStyles, useTheme } from '../../../lib/theme';

type QuestionNavProps = { page: number; total: number; onPrev?: () => void; onNext?: () => void };

/** "‹  QUESTION 3 / 334  ›" — arrows are disabled when their handler is missing. */
export function QuestionNav({ page, total, onPrev, onNext }: QuestionNavProps) {
  const x = useStyles();
  return <View style={x.nav}>
    <NavButton icon="chevron-back" label="Previous question" onPress={onPrev} />
    <View style={x.navMid}>
      <Text style={x.navOver}>QUESTION</Text>
      <Text style={x.navCount}>{page}<Text style={x.navTotal}> / {total}</Text></Text>
    </View>
    <NavButton icon="chevron-forward" label="Next question" onPress={onNext} />
  </View>;
}

function NavButton({ icon, label, onPress }: { icon: IconName; label: string; onPress?: () => void }) {
  const { colors: C } = useTheme();
  const x = useStyles();
  return <Pressable onPress={onPress} disabled={!onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !onPress }}
    style={({ pressed }) => [x.navBtn, !onPress && { opacity: 0.35 }, pressed && { opacity: 0.7 }]}>
    <Icon name={icon} size={20} color={C.text} />
  </Pressable>;
}

type BannerProps = { tone: 'red' | 'gold' | 'plain'; icon: IconName; text: string; action?: { label: string; onPress: () => void } };

export function Banner({ tone, icon, text, action }: BannerProps) {
  const { colors: C } = useTheme();
  const x = useStyles();
  const look = tone === 'red' ? { backgroundColor: C.redSoft, borderColor: C.redBorder }
    : tone === 'gold' ? { backgroundColor: C.goldSoft, borderColor: C.goldBorder }
    : { backgroundColor: C.surface, borderColor: C.line };
  return <View style={[x.banner, look]} accessibilityRole={tone === 'plain' ? undefined : 'alert'}>
    <Icon name={icon} size={18} color={tone === 'red' ? C.red : tone === 'gold' ? C.gold : C.accent} />
    <Text style={x.bannerText}>{text}</Text>
    {action && <Pressable onPress={action.onPress} hitSlop={8} accessibilityRole="button"><Text style={x.link}>{action.label}</Text></Pressable>}
  </View>;
}

type ActionButtonProps = { label: string; icon: IconName; onPress: () => void; secondary?: boolean };

export function ActionButton({ label, icon, onPress, secondary }: ActionButtonProps) {
  const { colors: C } = useTheme();
  const x = useStyles();
  return <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [x.action, secondary && x.actionSecondary, pressed && { opacity: 0.85 }]}>
    <Text style={[x.actionText, secondary && { color: C.text }]}>{label}</Text>
    <Icon name={icon} size={17} color={secondary ? C.text : C.onPrimary} />
  </Pressable>;
}

const useStyles = createStyles(c => ({
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 6, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line },
  navBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface2 },
  navMid: { alignItems: 'center' },
  navOver: { fontFamily: font.bold, fontSize: 9.5, letterSpacing: 1.4, color: c.mute },
  navCount: { fontFamily: font.bold, fontSize: 17, color: c.text },
  navTotal: { fontFamily: font.medium, fontSize: 13, color: c.mute },
  banner: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 14, borderRadius: 14, borderWidth: 1 },
  bannerText: { flex: 1, fontFamily: font.medium, fontSize: 13, lineHeight: 19, color: c.text },
  link: { fontFamily: font.bold, fontSize: 13, color: c.link },
  action: { flex: 1, height: 50, borderRadius: 14, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
  actionSecondary: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.line2 },
  actionText: { fontFamily: font.bold, fontSize: 14.5, color: c.onPrimary },
}));
