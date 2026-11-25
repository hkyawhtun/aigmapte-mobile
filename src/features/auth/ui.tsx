import React, { forwardRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, Image, KeyboardAvoidingView, Modal, Pressable, ScrollView,
  StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { font, premium as C, radius } from '../../theme';

// Visual language: Concept 01 — Premium Professional (see src/theme.ts `premium`).

type IconName = React.ComponentProps<typeof Ionicons>['name'];
export const Icon = ({ name, size = 20, color = C.ink }: { name: IconName; size?: number; color?: string }) =>
  <Ionicons name={name} size={size} color={color} />;

export const Logo = ({ height = 40 }: { height?: number }) =>
  <Image source={require('../../../assets/logo.png')} style={{ height, width: height * (2032 / 566) }} resizeMode="contain" accessibilityLabel="AIGMA PTE Ai" />;

/** Logo on a white chip, for navy surfaces. */
export const LogoChip = ({ height = 26 }: { height?: number }) =>
  <View style={s.logoChip}><Logo height={height} /></View>;

/** AIGMA "AI" mark in a white disc with a fine gold ring. */
export const BrandBall = ({ size = 132 }: { size?: number }) =>
  <View style={[s.ballHalo, { width: size + 20, height: size + 20, borderRadius: (size + 20) / 2 }]}>
    <View style={[s.ball, { width: size, height: size, borderRadius: size / 2 }]}>
      <Image source={require('../../../assets/icon.png')} style={{ width: size * 0.79, height: size * 0.79 }} resizeMode="contain" accessibilityIgnoresInvertColors />
    </View>
  </View>;

/** Fine gold concentric rings used on navy surfaces. Purely decorative. */
export function Orbits({ cx, cy, radii, opacity = 0.16 }: { cx: number; cy: number; radii: number[]; opacity?: number }) {
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity, overflow: 'hidden' }]} importantForAccessibility="no-hide-descendants">
    {radii.map(r => <View key={r} style={{ position: 'absolute', left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: r, borderWidth: 1, borderColor: C.gold2 }} />)}
  </View>;
}

/** Fades and lifts content in on mount. Don't wrap TextInputs in it (Android can drop focus). */
export function FadeIn({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: ViewStyle }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 320, delay, useNativeDriver: true }).start(); }, [v, delay]);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}>{children}</Animated.View>;
}

type AuthScreenProps = {
  title: string; sub?: React.ReactNode; onBack?: () => void; logo?: boolean;
  footer?: React.ReactNode; children: React.ReactNode;
};

/** Navy header band with serif title, then a white rounded sheet holding the form. */
export function AuthScreen({ title, sub, onBack, logo, footer, children }: AuthScreenProps) {
  const insets = useSafeAreaInsets();
  return <View style={s.screen}>
    <StatusBar style="light" />
    {/* Android is edge-to-edge since SDK 54: the window no longer resizes for the keyboard, so pad on both platforms. */}
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="none" bounces={false} overScrollMode="never"
        contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={[C.navy2, C.navy]} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }}
          style={[s.band, { paddingTop: insets.top + 12 }]}>
          <Orbits cx={360} cy={40} radii={[120, 180, 240]} />
          {(onBack || logo) && <View style={s.bandTop}>
            {onBack && <Pressable onPress={onBack} style={s.backDark} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back">
              <Icon name="chevron-back" size={20} color={C.white} /></Pressable>}
            {logo && <LogoChip />}
          </View>}
          <View style={{ gap: 10, marginTop: onBack || logo ? 34 : 24 }}>
            <Text style={[s.bandTitle, title.length > 22 && { fontSize: 32, lineHeight: 37 }]} accessibilityRole="header">{title}</Text>
            {sub ? <Text style={s.bandSub}>{sub}</Text> : null}
          </View>
        </LinearGradient>
        {/* No animated/transformed wrapper around inputs: it can make Android drop TextInput focus. */}
        <View style={[s.sheet, !footer && { paddingBottom: insets.bottom + 28 }]}>{children}</View>
      </ScrollView>
      {footer && <View style={[s.footer, { paddingBottom: insets.bottom + 12 }]}>{footer}</View>}
    </KeyboardAvoidingView>
  </View>;
}

/** Serif section heading inside the white sheet. */
export const Title = ({ title, sub }: { title: string; sub?: React.ReactNode }) =>
  <View style={{ gap: 6 }}><Text style={s.h2} accessibilityRole="header">{title}</Text>{sub ? <Text style={s.sub}>{sub}</Text> : null}</View>;

export const Overline = ({ children, color = C.mute }: { children: React.ReactNode; color?: string }) =>
  <Text style={[s.over, { color }]}>{children}</Text>;

export const Bold = ({ children }: { children: React.ReactNode }) => <Text style={{ fontFamily: font.bold, color: C.ink }}>{children}</Text>;

type ButtonVariant = 'primary' | 'gold' | 'outline' | 'ghost';
export function Button({ label, onPress, busy, busyLabel, variant = 'primary', icon, disabled }: {
  label: string; onPress: () => void; busy?: boolean; busyLabel?: string; variant?: ButtonVariant; icon?: IconName | React.ReactNode; disabled?: boolean;
}) {
  const color = variant === 'primary' ? C.white : variant === 'gold' ? C.navy : variant === 'outline' ? C.ink : C.blue;
  return <Pressable
    onPress={onPress} disabled={busy || disabled} accessibilityRole="button" accessibilityState={{ busy, disabled }}
    style={({ pressed }) => [s.btn, variant === 'primary' && s.btnNavy, variant === 'outline' && s.btnOutline, variant === 'ghost' && s.btnGhost,
      (pressed || busy) && { opacity: 0.86 }, disabled && { opacity: 0.5 }]}>
    {variant === 'gold' && <LinearGradient colors={[C.gold2, C.gold]} style={StyleSheet.absoluteFill} />}
    {busy ? <ActivityIndicator color={color} /> : typeof icon === 'string' ? null : icon}
    <Text style={[s.btnText, { color }]}>{busy ? busyLabel ?? label : label}</Text>
    {!busy && typeof icon === 'string' && <Icon name={icon as IconName} size={18} color={color} />}
  </Pressable>;
}

export const LinkText = ({ label, onPress, color = C.blue }: { label: string; onPress: () => void; color?: string }) =>
  <Text style={[s.link, { color }]} onPress={onPress} accessibilityRole="link" suppressHighlighting>{label}</Text>;

export const ErrorText = ({ msg }: { msg?: string }) => msg
  ? <View style={s.errRow}><Icon name="alert-circle" size={16} color={C.red} /><Text style={s.errText}>{msg}</Text></View> : null;

export const ErrorBanner = ({ msg }: { msg?: string }) => msg
  ? <FadeIn style={s.banner}><Icon name="alert-circle" color={C.red} /><Text style={s.bannerText} accessibilityLiveRegion="polite">{msg}</Text></FadeIn> : null;

export const InfoBanner = ({ children }: { children: React.ReactNode }) =>
  <View style={s.info}><Icon name="information-circle-outline" color={C.navy} /><Text style={s.infoText}>{children}</Text></View>;

type FieldProps = TextInputProps & { label: string; icon: IconName; error?: string; password?: boolean; footer?: React.ReactNode };
/** Underlined field with an uppercase overline label. */
export const Field = forwardRef<TextInput, FieldProps>(function Field({ label, icon, error, password, footer, style, ...rest }, ref) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  return <View style={{ gap: 10 }}>
    <Text style={s.over}>{label}</Text>
    <View style={[s.inputRow, focused && s.inputFocus, !!error && s.inputErr]}>
      <Icon name={icon} color={error ? C.red : focused ? C.navy : C.mute} />
      <TextInput
        ref={ref} autoCorrect={false} {...(password ? { autoCapitalize: 'none' as const, spellCheck: false } : {})} {...rest} secureTextEntry={password && hidden} placeholderTextColor="#A3A9B6"
        onFocus={e => { setFocused(true); rest.onFocus?.(e); }} onBlur={e => { setFocused(false); rest.onBlur?.(e); }}
        style={[s.input, style]} accessibilityLabel={label} />
      {password && <Pressable onPress={() => setHidden(h => !h)} hitSlop={12} accessibilityRole="button" accessibilityLabel={hidden ? 'Show password' : 'Hide password'}>
        <Icon name={hidden ? 'eye-outline' : 'eye-off-outline'} color={C.mute} />
      </Pressable>}
    </View>
    {footer}
    <ErrorText msg={error} />
  </View>;
});

export function StrengthMeter({ score, visible }: { score: number; visible: boolean }) {
  const colors = [C.red, C.red, '#B26B00', C.blue, C.green];
  const label = ['Weak', 'Weak', 'Fair', 'Good', 'Strong'][score];
  return <View style={s.meter} accessibilityLabel={visible ? `Password strength ${label}` : undefined}>
    {[0, 1, 2, 3].map(k => <View key={k} style={[s.meterBar, visible && k < score && { backgroundColor: colors[score] }]} />)}
    <Text style={s.meterText}>{visible ? label : ''}</Text>
  </View>;
}

export const Divider = ({ label }: { label: string }) =>
  <View style={s.divRow}><View style={s.divLine} /><Text style={s.divText}>{label}</Text><View style={s.divLine} /></View>;

export function Checkbox({ checked, onChange, children, error }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode; error?: string }) {
  return <View style={{ gap: 8 }}>
    <View style={s.checkRow}>
      <Pressable onPress={() => onChange(!checked)} hitSlop={12} accessibilityRole="checkbox" accessibilityState={{ checked }}
        style={[s.check, checked && s.checkOn, !!error && !checked && { borderColor: C.red }]}>
        {checked && <Icon name="checkmark" size={14} color={C.white} />}
      </Pressable>
      <Text style={s.checkText} onPress={() => onChange(!checked)} suppressHighlighting>{children}</Text>
    </View>
    <ErrorText msg={error} />
  </View>;
}

/** Bottom sheet used for demo social sign-in and confirmations. */
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <Pressable style={s.scrim} onPress={onClose} accessibilityLabel="Close" />
    <SafeAreaView edges={['bottom']} style={s.modalSheet}><View style={s.grabber} />{children}</SafeAreaView>
  </Modal>;
}

/** Centered result dialog (e.g. "Password updated"). */
export function Dialog({ visible, icon, title, body, action, onAction }: { visible: boolean; icon: IconName; title: string; body: string; action: string; onAction: () => void }) {
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onAction}>
    <View style={s.dialogScrim}><View style={s.dialog}>
      <View style={[s.tileLg, { backgroundColor: C.green50, borderColor: C.green50 }]}><Icon name={icon} size={30} color={C.green} /></View>
      <Text style={[s.h2, { textAlign: 'center' }]}>{title}</Text>
      <Text style={[s.sub, { textAlign: 'center' }]}>{body}</Text>
      <View style={{ alignSelf: 'stretch', marginTop: 8 }}><Button label={action} onPress={onAction} /></View>
    </View></View>
  </Modal>;
}

export const IconTile = ({ name, color = C.navy, bg = C.paper }: { name: IconName; color?: string; bg?: string }) =>
  <View style={[s.tileLg, { backgroundColor: bg }]}><Icon name={name} size={26} color={color} /></View>;

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.white },
  band: { paddingHorizontal: 24, paddingBottom: 58, overflow: 'hidden' },
  bandTop: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 44 },
  backDark: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  ballHalo: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(217,191,134,0.08)' },
  ball: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#F4F6FA', borderWidth: 1, borderColor: 'rgba(217,191,134,0.6)',
    shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 30, shadowOffset: { width: 0, height: 20 }, elevation: 12 },
  logoChip: { alignSelf: 'flex-start', backgroundColor: C.white, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 },
  bandTitle: { fontFamily: font.serif, fontSize: 38, lineHeight: 42, color: C.white },
  bandSub: { fontFamily: font.regular, fontSize: 14, lineHeight: 21, color: C.onNavy },
  sheet: { flexGrow: 1, marginTop: -38, backgroundColor: C.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 34, gap: 22 },
  footer: { paddingHorizontal: 24, paddingTop: 12, gap: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line, backgroundColor: C.white },
  h2: { fontFamily: font.serif, fontSize: 26, lineHeight: 31, color: C.ink },
  h3: { fontFamily: font.serif, fontSize: 22, lineHeight: 27, color: C.ink },
  sub: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: C.mute },
  over: { fontFamily: font.bold, fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase', color: C.mute },
  inputRow: { height: 52, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1.5, borderBottomColor: C.line },
  // Focus changes colours only — toggling shadow/elevation re-creates the native view on Android and drops focus.
  inputFocus: { borderBottomColor: C.navy },
  inputErr: { borderBottomColor: C.red },
  input: { flex: 1, height: '100%', fontFamily: font.medium, fontSize: 16, color: C.ink, paddingVertical: 0 },
  btn: { height: 54, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 20, overflow: 'hidden' },
  btnNavy: { backgroundColor: C.navy },
  btnOutline: { borderWidth: 1.5, borderColor: C.line, backgroundColor: C.white },
  btnGhost: { backgroundColor: 'transparent', height: 46 },
  btnText: { fontFamily: font.bold, fontSize: 16 },
  link: { fontFamily: font.bold, fontSize: 13.5 },
  errRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  errText: { flex: 1, fontFamily: font.semibold, fontSize: 13, color: C.red },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: radius.md, backgroundColor: C.red50, borderWidth: 1, borderColor: '#F1C9D0' },
  bannerText: { flex: 1, fontFamily: font.semibold, fontSize: 14, color: C.red },
  info: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: radius.md, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line },
  infoText: { flex: 1, fontFamily: font.regular, fontSize: 14, color: C.ink2 },
  meter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meterBar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: C.track },
  meterText: { width: 52, textAlign: 'right', fontFamily: font.bold, fontSize: 12, color: C.mute },
  divRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  divLine: { flex: 1, height: 1, backgroundColor: C.line },
  divText: { fontFamily: font.regular, fontSize: 12, color: C.mute },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  check: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: '#CFC8B8', alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: C.navy, borderColor: C.navy },
  checkText: { flex: 1, fontFamily: font.semibold, fontSize: 13.5, lineHeight: 20, color: C.ink },
  scrim: { flex: 1, backgroundColor: 'rgba(11,26,51,0.5)' },
  modalSheet: { backgroundColor: C.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingBottom: 16, gap: 16 },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: C.line, marginTop: 10 },
  dialogScrim: { flex: 1, backgroundColor: 'rgba(11,26,51,0.5)', alignItems: 'center', justifyContent: 'center', padding: 28 },
  dialog: { width: '100%', maxWidth: 360, backgroundColor: C.white, borderRadius: 24, padding: 24, alignItems: 'center', gap: 10 },
  tileLg: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line },
  center: { textAlign: 'center', fontFamily: font.regular, fontSize: 14, color: C.mute },
});
