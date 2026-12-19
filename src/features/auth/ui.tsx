import React, { forwardRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, Image, KeyboardAvoidingView, Modal, Pressable, ScrollView,
  StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { font, radius } from '../../theme';
import { createStyles, useTheme } from '../../lib/theme';
import { Icon, IconName, Orbits } from '../../components/premium';

export { Icon, Orbits, Overline } from '../../components/premium';

// Visual language: Concept 01 — Premium Professional, light and dark aware (src/lib/theme.tsx).

export const Logo = ({ height = 40 }: { height?: number }) =>
  <Image source={require('../../../assets/logo.png')} style={{ height, width: height * (2032 / 566) }} resizeMode="contain" accessibilityLabel="AIGMA PTE Ai" />;

/** Logo on a white chip — the logo artwork needs a white ground in both modes. */
export const LogoChip = ({ height = 26 }: { height?: number }) =>
  <View style={{ alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 }}><Logo height={height} /></View>;

/** AIGMA "AI" mark in a white disc with a fine gold ring. */
export const BrandBall = ({ size = 132 }: { size?: number }) =>
  <View style={{ width: size + 20, height: size + 20, borderRadius: (size + 20) / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(217,191,134,0.10)' }}>
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F4F6FA', borderWidth: 1, borderColor: 'rgba(217,191,134,0.6)',
      shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 30, shadowOffset: { width: 0, height: 20 }, elevation: 12 }}>
      <Image source={require('../../../assets/icon.png')} style={{ width: size * 0.79, height: size * 0.79 }} resizeMode="contain" accessibilityIgnoresInvertColors />
    </View>
  </View>;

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

/** Navy header band with bold title, then a rounded sheet holding the form. */
export function AuthScreen({ title, sub, onBack, logo, footer, children }: AuthScreenProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const s = useAuthStyles();
  return <View style={s.screen}>
    <StatusBar style="light" />
    {/* Android is edge-to-edge since SDK 54: the window no longer resizes for the keyboard, so pad on both platforms. */}
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="none" bounces={false} overScrollMode="never"
        contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={[colors.hero2, colors.hero]} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }}
          style={[s.band, { paddingTop: insets.top + 12 }]}>
          <Orbits cx={360} cy={40} radii={[120, 180, 240]} />
          {(onBack || logo) && <View style={s.bandTop}>
            {onBack && <Pressable onPress={onBack} style={s.backDark} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back">
              <Icon name="chevron-back" size={20} color={colors.onHero} /></Pressable>}
            {logo && <LogoChip />}
          </View>}
          <View style={{ gap: 10, marginTop: onBack || logo ? 34 : 24 }}>
            <Text style={[s.bandTitle, title.length > 22 && { fontSize: 26, lineHeight: 32 }]} accessibilityRole="header">{title}</Text>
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

/** Serif section heading inside the sheet. */
export function Title({ title, sub }: { title: string; sub?: React.ReactNode }) {
  const s = useAuthStyles();
  return <View style={{ gap: 6 }}><Text style={s.h2} accessibilityRole="header">{title}</Text>{sub ? <Text style={s.sub}>{sub}</Text> : null}</View>;
}

export function Bold({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  return <Text style={{ fontFamily: font.bold, color: colors.text }}>{children}</Text>;
}

type ButtonVariant = 'primary' | 'gold' | 'outline' | 'ghost';
export function Button({ label, onPress, busy, busyLabel, variant = 'primary', icon, disabled }: {
  label: string; onPress: () => void; busy?: boolean; busyLabel?: string; variant?: ButtonVariant; icon?: IconName | React.ReactNode; disabled?: boolean;
}) {
  const { colors } = useTheme();
  const s = useAuthStyles();
  const color = variant === 'primary' ? colors.onPrimary : variant === 'gold' ? '#0B1A33' : variant === 'outline' ? colors.text : colors.link;
  return <Pressable
    onPress={onPress} disabled={busy || disabled} accessibilityRole="button" accessibilityState={{ busy, disabled }}
    style={({ pressed }) => [s.btn, variant === 'primary' && s.btnPrimary, variant === 'outline' && s.btnOutline, variant === 'ghost' && s.btnGhost,
      (pressed || busy) && { opacity: 0.86 }, disabled && { opacity: 0.5 }]}>
    {variant === 'gold' && <LinearGradient colors={[colors.gold2, colors.gold]} style={StyleSheet.absoluteFill} />}
    {busy ? <ActivityIndicator color={color} /> : typeof icon === 'string' ? null : icon}
    <Text style={[s.btnText, { color }]}>{busy ? busyLabel ?? label : label}</Text>
    {!busy && typeof icon === 'string' && <Icon name={icon as IconName} size={18} color={color} />}
  </Pressable>;
}

/** Inline link. `strong` uses the main text colour (e.g. "Create an account"). */
export function LinkText({ label, onPress, strong }: { label: string; onPress: () => void; strong?: boolean }) {
  const { colors } = useTheme();
  const s = useAuthStyles();
  return <Text style={[s.link, { color: strong ? colors.text : colors.link }]} onPress={onPress} accessibilityRole="link" suppressHighlighting>{label}</Text>;
}

export function ErrorText({ msg }: { msg?: string }) {
  const { colors } = useTheme();
  const s = useAuthStyles();
  return msg ? <View style={s.errRow}><Icon name="alert-circle" size={16} color={colors.red} /><Text style={s.errText}>{msg}</Text></View> : null;
}

export function ErrorBanner({ msg }: { msg?: string }) {
  const { colors } = useTheme();
  const s = useAuthStyles();
  return msg ? <FadeIn style={s.banner}><Icon name="alert-circle" color={colors.red} /><Text style={s.bannerText} accessibilityLiveRegion="polite">{msg}</Text></FadeIn> : null;
}

export function InfoBanner({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const s = useAuthStyles();
  return <View style={s.info}><Icon name="information-circle-outline" color={colors.accent} /><Text style={s.infoText}>{children}</Text></View>;
}

type FieldProps = TextInputProps & { label: string; icon: IconName; error?: string; password?: boolean; footer?: React.ReactNode };
/** Underlined field with an uppercase overline label. */
export const Field = forwardRef<TextInput, FieldProps>(function Field({ label, icon, error, password, footer, style, ...rest }, ref) {
  const { colors } = useTheme();
  const s = useAuthStyles();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  return <View style={{ gap: 10 }}>
    <Text style={s.over}>{label}</Text>
    <View style={[s.inputRow, focused && s.inputFocus, !!error && s.inputErr]}>
      <Icon name={icon} color={error ? colors.red : focused ? colors.accent : colors.mute} />
      <TextInput
        ref={ref} autoCorrect={false} {...(password ? { autoCapitalize: 'none' as const, spellCheck: false } : {})} {...rest} secureTextEntry={password && hidden}
        placeholderTextColor={colors.placeholder} keyboardAppearance={colors.scheme}
        onFocus={e => { setFocused(true); rest.onFocus?.(e); }} onBlur={e => { setFocused(false); rest.onBlur?.(e); }}
        style={[s.input, style]} accessibilityLabel={label} />
      {password && <Pressable onPress={() => setHidden(h => !h)} hitSlop={12} accessibilityRole="button" accessibilityLabel={hidden ? 'Show password' : 'Hide password'}>
        <Icon name={hidden ? 'eye-outline' : 'eye-off-outline'} color={colors.mute} />
      </Pressable>}
    </View>
    {footer}
    <ErrorText msg={error} />
  </View>;
});

export function StrengthMeter({ score, visible }: { score: number; visible: boolean }) {
  const { colors } = useTheme();
  const s = useAuthStyles();
  const tones = [colors.red, colors.red, colors.gold, colors.link, colors.green];
  const label = ['Weak', 'Weak', 'Fair', 'Good', 'Strong'][score];
  return <View style={s.meter} accessibilityLabel={visible ? `Password strength ${label}` : undefined}>
    {[0, 1, 2, 3].map(k => <View key={k} style={[s.meterBar, visible && k < score && { backgroundColor: tones[score] }]} />)}
    <Text style={s.meterText}>{visible ? label : ''}</Text>
  </View>;
}

export function Divider({ label }: { label: string }) {
  const s = useAuthStyles();
  return <View style={s.divRow}><View style={s.divLine} /><Text style={s.divText}>{label}</Text><View style={s.divLine} /></View>;
}

export function Checkbox({ checked, onChange, children, error }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode; error?: string }) {
  const { colors } = useTheme();
  const s = useAuthStyles();
  return <View style={{ gap: 8 }}>
    <View style={s.checkRow}>
      <Pressable onPress={() => onChange(!checked)} hitSlop={12} accessibilityRole="checkbox" accessibilityState={{ checked }}
        style={[s.check, checked && s.checkOn, !!error && !checked && { borderColor: colors.red }]}>
        {checked && <Icon name="checkmark" size={14} color={colors.onPrimary} />}
      </Pressable>
      <Text style={s.checkText} onPress={() => onChange(!checked)} suppressHighlighting>{children}</Text>
    </View>
    <ErrorText msg={error} />
  </View>;
}

/** Bottom sheet used for demo social sign-in and confirmations. */
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  const s = useAuthStyles();
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <Pressable style={s.scrim} onPress={onClose} accessibilityLabel="Close" />
    <SafeAreaView edges={['bottom']} style={s.modalSheet}><View style={s.grabber} />{children}</SafeAreaView>
  </Modal>;
}

/** Centered result dialog (e.g. "Password updated"). */
export function Dialog({ visible, icon, title, body, action, onAction }: { visible: boolean; icon: IconName; title: string; body: string; action: string; onAction: () => void }) {
  const { colors } = useTheme();
  const s = useAuthStyles();
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onAction}>
    <View style={s.dialogScrim}><View style={s.dialog}>
      <View style={[s.tileLg, { backgroundColor: colors.greenSoft, borderColor: colors.greenSoft }]}><Icon name={icon} size={30} color={colors.green} /></View>
      <Text style={[s.h2, { textAlign: 'center' }]}>{title}</Text>
      <Text style={[s.sub, { textAlign: 'center' }]}>{body}</Text>
      <View style={{ alignSelf: 'stretch', marginTop: 8 }}><Button label={action} onPress={onAction} /></View>
    </View></View>
  </Modal>;
}

export const useAuthStyles = createStyles(c => ({
  screen: { flex: 1, backgroundColor: c.surface },
  band: { paddingHorizontal: 24, paddingBottom: 58, overflow: 'hidden' },
  bandTop: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 44 },
  backDark: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  bandTitle: { fontFamily: font.display, fontSize: 30, lineHeight: 36, letterSpacing: -0.5, color: c.onHero },
  bandSub: { fontFamily: font.regular, fontSize: 14, lineHeight: 21, color: c.onHeroMute },
  sheet: { flexGrow: 1, marginTop: -38, backgroundColor: c.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 34, gap: 22 },
  footer: { paddingHorizontal: 24, paddingTop: 12, gap: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line, backgroundColor: c.surface },
  h2: { fontFamily: font.display, fontSize: 24, lineHeight: 30, letterSpacing: -0.3, color: c.text },
  h3: { fontFamily: font.display, fontSize: 19, lineHeight: 25, color: c.text },
  sub: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: c.mute },
  over: { fontFamily: font.bold, fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase', color: c.mute },
  inputRow: { height: 52, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1.5, borderBottomColor: c.line },
  // Focus changes colours only — toggling shadow/elevation re-creates the native view on Android and drops focus.
  inputFocus: { borderBottomColor: c.accent },
  inputErr: { borderBottomColor: c.red },
  input: { flex: 1, height: '100%', fontFamily: font.medium, fontSize: 16, color: c.text, paddingVertical: 0 },
  btn: { height: 54, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 20, overflow: 'hidden' },
  btnPrimary: { backgroundColor: c.primary },
  btnOutline: { borderWidth: 1.5, borderColor: c.line, backgroundColor: c.surface },
  btnGhost: { backgroundColor: 'transparent', height: 46 },
  btnText: { fontFamily: font.bold, fontSize: 16 },
  link: { fontFamily: font.bold, fontSize: 13.5, color: c.link },
  errRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  errText: { flex: 1, fontFamily: font.semibold, fontSize: 13, color: c.red },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: radius.md, backgroundColor: c.redSoft, borderWidth: 1, borderColor: c.redBorder },
  bannerText: { flex: 1, fontFamily: font.semibold, fontSize: 14, color: c.red },
  info: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: radius.md, backgroundColor: c.surface2, borderWidth: 1, borderColor: c.line },
  infoText: { flex: 1, fontFamily: font.regular, fontSize: 14, color: c.text2 },
  meter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meterBar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: c.track },
  meterText: { width: 52, textAlign: 'right', fontFamily: font.bold, fontSize: 12, color: c.mute },
  divRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  divLine: { flex: 1, height: 1, backgroundColor: c.line },
  divText: { fontFamily: font.regular, fontSize: 12, color: c.mute },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  check: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: c.line2, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: c.primary, borderColor: c.primary },
  checkText: { flex: 1, fontFamily: font.semibold, fontSize: 13.5, lineHeight: 20, color: c.text },
  scrim: { flex: 1, backgroundColor: c.scrim },
  modalSheet: { backgroundColor: c.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingBottom: 16, gap: 16 },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: c.line2, marginTop: 10 },
  dialogScrim: { flex: 1, backgroundColor: c.scrim, alignItems: 'center', justifyContent: 'center', padding: 28 },
  dialog: { width: '100%', maxWidth: 360, backgroundColor: c.surface, borderRadius: 24, padding: 24, alignItems: 'center', gap: 10 },
  tileLg: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.line },
  center: { textAlign: 'center', fontFamily: font.regular, fontSize: 14, color: c.mute },
}));
