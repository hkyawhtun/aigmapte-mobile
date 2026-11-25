import React, { useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { AuthError, authService } from '../../../api/auth';
import { isValidEmail, useAuth } from '../AuthContext';
import { AuthScreen, Button, Checkbox, Divider, ErrorBanner, Field, LinkText, s } from '../ui';
import { SocialButtons } from './SocialButtons';
import type { AuthNav } from '../nav';
import { premium as C } from '../../../theme';

export function Login({ nav, initialEmail = '' }: { nav: AuthNav; initialEmail?: string }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [remember, setRemember] = useState(true); // UI only for now — wire to session persistence with the real API
  const pwRef = useRef<TextInput>(null);
  const edit = (k: 'email' | 'password', set: (v: string) => void) => (v: string) => { set(v); setErrors(e => ({ ...e, [k]: undefined, form: undefined })); };

  const submit = async () => {
    const e: typeof errors = {};
    if (!isValidEmail(email.trim())) e.email = 'Enter a valid email address';
    if (!password) e.password = 'Enter your password';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      signIn(await authService.login(email.trim(), password));
    } catch (err) {
      setErrors({ form: err instanceof AuthError ? err.message : 'Something went wrong. Please try again.' });
      setPassword('');
      setBusy(false);
    }
  };

  return <AuthScreen logo title="Welcome back" sub="Sign in to continue your preparation.">
    <ErrorBanner msg={errors.form} />
    <Field label="Email address" icon="mail-outline" value={email} onChangeText={edit('email', setEmail)} error={errors.email}
      placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email"
      textContentType="emailAddress" returnKeyType="next" onSubmitEditing={() => pwRef.current?.focus()} />
    <Field ref={pwRef} label="Password" icon="lock-closed-outline" password value={password} onChangeText={edit('password', setPassword)}
      error={errors.password} placeholder="Enter your password" autoComplete="current-password"
      textContentType="password" returnKeyType="go" onSubmitEditing={submit} />
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}><Checkbox checked={remember} onChange={setRemember}>Remember me</Checkbox></View>
      <LinkText label="Forgot password?" onPress={() => nav.push({ name: 'forgot', email: email.trim() })} />
    </View>
    <Button label="Sign in" busy={busy} busyLabel="Signing in…" onPress={submit} />
    <Divider label="or continue with" />
    <SocialButtons />
    <Text style={s.center}>New to AIGMA? <LinkText label="Create an account" color={C.navy} onPress={() => nav.push({ name: 'register' })} /></Text>
    <Text style={[s.center, { fontSize: 12 }]}>Demo: the password “wrong” shows an error.</Text>
  </AuthScreen>;
}
