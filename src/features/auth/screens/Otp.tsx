import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, Text, TextInput, View } from 'react-native';
import { AuthError, authApi, CodePurpose } from '../api/auth.api';
import { useAuth } from '../AuthContext';
import { useSubmit } from '../useSubmit';
import { AuthScreen, Bold, Button, ErrorText, InfoBanner, LinkText, useAuthStyles } from '../ui';
import type { AuthNav } from '../nav';
import { font } from '../../../theme';
import { createStyles, useTheme } from '../../../lib/theme';

const LEN = 6;
const RESEND_SECONDS = 30;

export function Otp({ nav, email, purpose, initialNotice }: { nav: AuthNav; email: string; purpose: CodePurpose; initialNotice?: string }) {
  const s = useAuthStyles();
  const o = useStyles();
  const { colors: C } = useTheme();
  const { signIn } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const { busy, run } = useSubmit();
  const [left, setLeft] = useState(RESEND_SECONDS);
  const [notice, setNotice] = useState<string | undefined>(initialNotice);
  const input = useRef<TextInput>(null);
  const shake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft(l => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const runShake = () => Animated.sequence([10, -10, 6, -6, 0].map(toValue =>
    Animated.timing(shake, { toValue, duration: 60, useNativeDriver: true }))).start();

  const verify = (value = code) => run(async () => {
    if (value.length < LEN) { setError(`Enter all ${LEN} digits`); runShake(); return; }
    setError(undefined);
    // Reset: the backend has no standalone check for this code — it is verified with the new password.
    if (purpose === 'reset') { nav.replace({ name: 'newPassword', email, code: value }); return; }
    try {
      const { token } = await authApi.verifyEmail(email, value);
      await signIn(token, { remember: true });
    } catch (err) {
      setError(err instanceof AuthError ? err.message : 'Something went wrong. Please try again.');
      setCode(''); runShake(); input.current?.focus();
    }
  });

  const onChange = (v: string) => {
    const digits = v.replace(/\D/g, '').slice(0, LEN);
    setCode(digits); setError(undefined);
    if (digits.length === LEN) verify(digits);
  };

  const resend = async () => {
    setLeft(RESEND_SECONDS); setCode(''); setError(undefined); setNotice(undefined);
    try {
      await (purpose === 'reset' ? authApi.requestReset(email) : authApi.resendVerification(email));
      setNotice('A new code has been sent. Check your inbox and spam folder.');
    } catch (err) {
      setLeft(0); // let them try again straight away
      setError(err instanceof AuthError ? err.message : 'Couldn’t send a new code. Please try again.');
    }
  };

  const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;

  return <AuthScreen onBack={nav.back} title="Verify your email" sub={<>Enter the 6-digit code we sent to <Text style={{ fontFamily: font.bold, color: C.onHero }}>{email}</Text></>}>

    <Pressable onPress={() => input.current?.focus()} accessibilityLabel={`Verification code, ${code.length} of ${LEN} digits entered`}>
      <Animated.View style={[o.row, { transform: [{ translateX: shake }] }]}>
        {Array.from({ length: LEN }, (_, k) => {
          const active = k === code.length && !busy;
          return <View key={k} style={[o.box, active && o.boxActive, !!code[k] && o.boxFilled, !!error && o.boxErr]}>
            <Text style={o.digit}>{code[k] ?? ''}</Text>
          </View>;
        })}
      </Animated.View>
      {/* One hidden input drives all six boxes: supports paste and SMS/email autofill. */}
      <TextInput
        ref={input} value={code} onChangeText={onChange} maxLength={LEN} autoFocus
        keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code"
        style={o.hidden} caretHidden importantForAutofill="yes" />
    </Pressable>

    {error ? <ErrorText msg={error} /> : <InfoBanner>Can’t find it? Check your <Bold>spam</Bold> folder — codes come from AIGMA PTE.</InfoBanner>}
    <Button label={purpose === 'reset' ? 'Continue' : 'Verify'} busy={busy} busyLabel="Verifying…" onPress={() => verify()} />
    {notice && <Text style={[s.center, { color: C.green, fontFamily: font.semibold }]} accessibilityLiveRegion="polite">{notice}</Text>}
    <Text style={[s.center, { color: C.mute }]}>
      {left > 0 ? <>Resend code in <Bold>{mmss}</Bold></> : <>Didn’t get it? <LinkText label="Resend code" onPress={resend} /></>}
    </Text>
  </AuthScreen>;
}

const useStyles = createStyles(c => ({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  box: { flex: 1, maxWidth: 52, height: 60, borderRadius: 14, borderWidth: 1.5, borderColor: c.line, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface },
  boxActive: { borderColor: c.accent },
  boxFilled: { backgroundColor: c.surface2 },
  boxErr: { borderColor: c.red, backgroundColor: c.redSoft },
  digit: { fontFamily: font.display, fontSize: 28, color: c.text },
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0 },
}));
