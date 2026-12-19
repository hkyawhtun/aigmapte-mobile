import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, ViewStyle, StyleProp } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { font } from '../theme';
import { createStyles, ThemeMode, useTheme } from '../lib/theme';

/**
 * Shared Concept 01 "Premium Professional" primitives, light and dark aware.
 * Feature-agnostic: no data fetching, no imports from src/features.
 */

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color?: string }) {
  const { colors } = useTheme();
  return <Ionicons name={name} size={size} color={color ?? colors.text} />;
}

/** Fine gold concentric rings for hero (navy) surfaces. Decorative only. */
export function Orbits({ cx, cy, radii, opacity = 0.16 }: { cx: number; cy: number; radii: number[]; opacity?: number }) {
  const { colors } = useTheme();
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity, overflow: 'hidden' }]} importantForAccessibility="no-hide-descendants">
    {radii.map(r => <View key={r} style={{ position: 'absolute', left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: r, borderWidth: 1, borderColor: colors.gold2 }} />)}
  </View>;
}

export function Overline({ children, color }: { children: React.ReactNode; color?: string }) {
  const p = usePremiumStyles();
  return <Text style={[p.over, color ? { color } : null]}>{children}</Text>;
}

/** Scrollable tab page on the app background with 24 pt margins; handles the top safe area. */
export function TabPage({ children, gap = 16 }: { children: React.ReactNode; gap?: number }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  return <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} showsVerticalScrollIndicator={false}
    contentContainerStyle={{ paddingHorizontal: 24, paddingTop: insets.top + 16, paddingBottom: 32, gap }}>
    {children}
  </ScrollView>;
}

/** Overline + display page title, as on the Practice and Mock Test designs. */
export function PageTitle({ over, title, sub }: { over: string; title: string; sub?: string }) {
  const p = usePremiumStyles();
  return <View style={{ gap: 4 }}>
    <Overline>{over}</Overline>
    <Text style={p.pageTitle} accessibilityRole="header">{title}</Text>
    {sub ? <Text style={p.body}>{sub}</Text> : null}
  </View>;
}

export function Card({ children, style, onPress, label }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string }) {
  const p = usePremiumStyles();
  return onPress
    ? <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
        style={({ pressed }) => [p.card, style, pressed && { opacity: 0.9 }]}>{children}</Pressable>
    : <View style={[p.card, style]}>{children}</View>;
}

/** Navy hero surface (score card, player, profile header). Navy in both modes. */
export function NavyCard({ children, style, orbits = true }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; orbits?: boolean }) {
  const { colors } = useTheme();
  return <LinearGradient colors={[colors.hero2, colors.hero]} start={{ x: 0, y: 0 }} end={{ x: 0.8, y: 1 }} style={[{ borderRadius: 20, padding: 20, overflow: 'hidden' }, style]}>
    {orbits && <Orbits cx={300} cy={40} radii={[60, 100, 140]} opacity={0.18} />}
    {children}
  </LinearGradient>;
}

export function ProgressBar({ value, color, track, height = 4 }: { value: number; color?: string; track?: string; height?: number }) {
  const { colors } = useTheme();
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return <View style={{ height, borderRadius: height / 2, backgroundColor: track ?? colors.track, overflow: 'hidden' }}
    accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}>
    <View style={{ width: `${pct}%`, height: '100%', borderRadius: height / 2, backgroundColor: color ?? colors.accent }} />
  </View>;
}

/** Ring with a large numeral. `onHero` = drawn on a navy surface. */
export function ScoreRing({ value, label, size = 76, color, onHero = true, stroke = 3 }: {
  value: string | number; label?: string; size?: number; color?: string; onHero?: boolean; stroke?: number;
}) {
  const { colors } = useTheme();
  const textColor = onHero ? colors.onHero : colors.text;
  return <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: stroke, borderColor: color ?? colors.gold2, alignItems: 'center', justifyContent: 'center' }}
    accessible accessibilityLabel={label ? `${label} ${value}` : String(value)}>
    {label ? <Text style={{ fontFamily: font.bold, fontSize: 9, letterSpacing: 1.2, textTransform: 'uppercase', color: onHero ? colors.onHeroMute : colors.mute }}>{label}</Text> : null}
    <Text style={{ fontFamily: font.display, fontSize: size * 0.34, lineHeight: size * 0.4, color: textColor }}>{value}</Text>
  </View>;
}

type ChipTone = 'gold' | 'primary' | 'plain';
export function Chip({ label, icon, tone = 'plain' }: { label: string; icon?: IconName; tone?: ChipTone }) {
  const { colors } = useTheme();
  const p = usePremiumStyles();
  const fg = tone === 'primary' ? colors.onPrimary : tone === 'gold' ? colors.goldText : colors.text;
  return <View style={[p.chip, tone === 'gold' && { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }, tone === 'primary' && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
    {icon && <Icon name={icon} size={13} color={tone === 'gold' ? colors.gold : fg} />}
    <Text style={[p.chipText, { color: fg }]}>{label}</Text>
  </View>;
}

export function IconButton({ icon, label, onPress, dot, onHero }: { icon: IconName; label: string; onPress?: () => void; dot?: boolean; onHero?: boolean }) {
  const { colors } = useTheme();
  const p = usePremiumStyles();
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
    style={[p.iconBtn, onHero && { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.18)' }]}>
    <Icon name={icon} size={20} color={onHero ? colors.onHero : colors.text} />
    {dot && <View style={p.dot} />}
  </Pressable>;
}

/** Navy-to-blue initials disc with a fine gold ring. */
export function Avatar({ initials, size = 46 }: { initials: string; size?: number }) {
  const { colors } = useTheme();
  return <View style={{ width: size + 7, height: size + 7, borderRadius: (size + 7) / 2, borderWidth: 1.5, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface }}>
    <LinearGradient colors={['#13284F', '#3D6BBA']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: font.bold, fontSize: size * 0.33, color: '#FFFFFF' }}>{initials}</Text>
    </LinearGradient>
  </View>;
}

/** Small square icon tile; `filled` = primary, otherwise subtle surface with hairline border. */
export function IconTile({ icon, filled, size = 44 }: { icon: IconName; filled?: boolean; size?: number }) {
  const { colors } = useTheme();
  const p = usePremiumStyles();
  return <View style={[p.tile, { width: size, height: size }, filled && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
    <Icon name={icon} size={size * 0.45} color={filled ? colors.onPrimary : colors.accent} />
  </View>;
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const p = usePremiumStyles();
  return <View style={p.sectionRow}>
    <Overline>{title}</Overline>
    {action && onAction ? <Text style={p.link} onPress={onAction} accessibilityRole="link" suppressHighlighting>{action}</Text> : null}
  </View>;
}

/** Row inside a card, separated by hairline rules. */
export function ListRow({ icon, title, sub, value, onPress, last, chevron = true }: {
  icon?: IconName; title: string; sub?: string; value?: React.ReactNode; onPress?: () => void; last?: boolean; chevron?: boolean;
}) {
  const { colors } = useTheme();
  const p = usePremiumStyles();
  return <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined}
    style={({ pressed }) => [p.row, !last && p.rowRule, pressed && { opacity: 0.7 }]}>
    {icon && <Icon name={icon} size={20} color={colors.accent} />}
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={p.rowTitle} numberOfLines={1}>{title}</Text>
      {sub ? <Text style={p.small} numberOfLines={1}>{sub}</Text> : null}
    </View>
    {typeof value === 'string' ? <Text style={p.small}>{value}</Text> : value}
    {onPress && chevron && <Icon name="chevron-forward" size={16} color={colors.mute} />}
  </Pressable>;
}

/** Segmented choice, e.g. Light / Dark / System. */
export function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string; icon?: IconName }[]; value: T; onChange: (v: T) => void; label: string }) {
  const { colors } = useTheme();
  const p = usePremiumStyles();
  return <View style={p.segment} accessibilityRole="radiogroup" accessibilityLabel={label}>
    {options.map(o => {
      const on = o.value === value;
      return <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="radio" accessibilityState={{ selected: on }}
        style={[p.segItem, on && { backgroundColor: colors.primary }]}>
        {o.icon && <Icon name={o.icon} size={15} color={on ? colors.onPrimary : colors.mute} />}
        <Text style={[p.segText, { color: on ? colors.onPrimary : colors.text2 }]}>{o.label}</Text>
      </Pressable>;
    })}
  </View>;
}

export const THEME_OPTIONS: { value: ThemeMode; label: string; icon: IconName }[] = [
  { value: 'light', label: 'Light', icon: 'sunny-outline' },
  { value: 'dark', label: 'Dark', icon: 'moon-outline' },
  { value: 'system', label: 'System', icon: 'phone-portrait-outline' },
];

export const usePremiumStyles = createStyles(c => ({
  over: { fontFamily: font.bold, fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase', color: c.mute },
  pageTitle: { fontFamily: font.display, fontSize: 32, lineHeight: 38, color: c.text },
  serif: { fontFamily: font.display, color: c.text },
  body: { fontFamily: font.regular, fontSize: 14, lineHeight: 21, color: c.mute },
  small: { fontFamily: font.regular, fontSize: 12.5, lineHeight: 17, color: c.mute },
  title: { fontFamily: font.bold, fontSize: 15, color: c.text },
  link: { fontFamily: font.bold, fontSize: 13, color: c.link },
  card: { backgroundColor: c.surface, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, borderColor: c.line,
    shadowColor: c.shadow, shadowOpacity: c.shadowOpacity, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: c.scheme === 'dark' ? 0 : 2 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 28, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, alignSelf: 'flex-start' },
  chipText: { fontFamily: font.bold, fontSize: 12 },
  iconBtn: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.line },
  dot: { position: 'absolute', top: 10, right: 11, width: 7, height: 7, borderRadius: 4, backgroundColor: c.red, borderWidth: 1.5, borderColor: c.surface },
  tile: { borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface2, borderWidth: 1, borderColor: c.line },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingVertical: 10 },
  rowRule: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line },
  rowTitle: { fontFamily: font.semibold, fontSize: 14.5, color: c.text },
  segment: { flexDirection: 'row', padding: 4, borderRadius: 14, backgroundColor: c.surface2, borderWidth: 1, borderColor: c.line, gap: 4 },
  segItem: { flex: 1, height: 40, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  segText: { fontFamily: font.bold, fontSize: 13 },
}));
