import React, { useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { AuthError, authApi } from '../api/auth.api';
import { isValidEmail, useAuth } from '../AuthContext';
import { useSubmit } from '../useSubmit';
import { AuthScreen, Button, Checkbox, Divider, ErrorBanner, Field, InfoBanner, LinkText, useAuthStyles } from '../ui';
import { SocialButtons } from './SocialButtons';
import type { AuthNav } from '../nav';

export function Login({ nav, initialEmail = '' }: { nav: AuthNav; initialEmail?: string }) {
  const { signIn, notice } = useAuth();
  const s = useAuthStyles();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const { busy, run } = useSubmit();
  /** Off: the token is kept in memory only and the student signs in again after a restart. */
  const [remember, setRemember] = useState(true);
  const pwRef = useRef<TextInput>(null);
  const edit = (k: 'email' | 'password', set: (v: string) => void) => (v: string) => { set(v); setErrors(e => ({ ...e, [k]: undefined, form: undefined })); };

  const submit = () => run(async () => {
    const addr = email.trim();
    const e: typeof errors = {};
    if (!isValidEmail(addr)) e.email = 'Enter a valid email address';
    if (!password) e.password = 'Enter your password';
    setErrors(e);
    if (Object.keys(e).length) return;
    try {
      const { token } = await authApi.login(addr, password);
      await signIn(token, { remember });
    } catch (err) {
      setPassword('');
      if (err instanceof AuthError && err.code === 'unverified') {
        // Account exists but the email was never verified: send a fresh code and finish verification.
        let sent = true;
        try { await authApi.resendVerification(addr); } catch { sent = false; }
        nav.push({ name: 'otp', email: addr, purpose: 'register',
          notice: sent ? 'Your email isn’t verified yet — we’ve sent you a new code.' : undefined });
        return;
      }
      setErrors({ form: err instanceof AuthError ? err.message : 'Something went wrong. Please try again.' });
    }
  });

  return <AuthScreen logo title="Welcome back" sub="Sign in to continue your preparation.">
    {notice && !errors.form ? <InfoBanner>{notice}</InfoBanner> : null}
    <ErrorBanner msg={errors.form} />
    <Field label="Email address" icon="mail-outline" value={email} onChangeText={edit('email', setEmail)} error={errors.email}
      placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email"
      textContentType="emailAddress" returnKeyType="next" onSubmitEditing={() => pwRef.current?.focus()} editable={!busy} />
    <Field ref={pwRef} label="Password" icon="lock-closed-outline" password value={password} onChangeText={edit('password', setPassword)}
      error={errors.password} placeholder="Enter your password" autoComplete="current-password"
      textContentType="password" returnKeyType="go" onSubmitEditing={submit} editable={!busy} />
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}><Checkbox checked={remember} onChange={setRemember}>Remember me</Checkbox></View>
      <LinkText label="Forgot password?" onPress={() => nav.push({ name: 'forgot', email: email.trim() })} />
    </View>
    <Button label="Sign in" busy={busy} busyLabel="Signing in…" onPress={submit} />
    <Divider label="or continue with" />
    <SocialButtons />
    <Text style={s.center}>New to AIGMA? <LinkText label="Create an account" strong onPress={() => nav.push({ name: 'register' })} /></Text>
  </AuthScreen>;
}
