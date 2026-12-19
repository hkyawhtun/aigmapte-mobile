import React, { useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { AuthError, authApi } from '../api/auth.api';
import { isValidEmail, passwordScore } from '../AuthContext';
import { useSubmit } from '../useSubmit';
import { AuthScreen, Button, Dialog, ErrorBanner, Field, StrengthMeter } from '../ui';
import type { AuthNav } from '../nav';

const messageOf = (err: unknown) => (err instanceof AuthError ? err.message : 'Something went wrong. Please try again.');

export function ForgotPassword({ nav, initialEmail = '' }: { nav: AuthNav; initialEmail?: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const { busy, run } = useSubmit();

  const submit = () => run(async () => {
    const v = email.trim();
    if (!isValidEmail(v)) { setError('Enter a valid email address'); return; }
    setError(undefined); setFormError(undefined);
    try {
      await authApi.requestReset(v);
      nav.push({ name: 'otp', email: v, purpose: 'reset' });
    } catch (err) {
      if (err instanceof AuthError && err.code === 'not_registered') setError(err.message);
      else setFormError(messageOf(err));
    }
  });

  return <AuthScreen onBack={nav.back} title="Forgot password?" sub="Enter the email you registered with. We’ll send you a 6-digit verification code.">
    <ErrorBanner msg={formError} />
    <Field label="Email address" icon="mail-outline" value={email} onChangeText={v => { setEmail(v); setError(undefined); setFormError(undefined); }} error={error}
      placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email"
      textContentType="emailAddress" returnKeyType="send" onSubmitEditing={submit} editable={!busy} />
    <Button label="Send code" busy={busy} busyLabel="Sending…" onPress={submit} />
  </AuthScreen>;
}

export function NewPassword({ nav, email, code }: { nav: AuthNav; email: string; code: string }) {
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ pw?: string; confirm?: string; form?: string }>({});
  const { busy, run } = useSubmit();
  const [done, setDone] = useState(false);
  const confirmRef = useRef<TextInput>(null);

  const submit = () => run(async () => {
    const e: typeof errors = {};
    if (pw.length < 8) e.pw = 'Use at least 8 characters';
    else if (pw !== confirm) e.confirm = 'Passwords do not match';
    setErrors(e);
    if (Object.keys(e).length) return;
    try {
      await authApi.resetPassword(email, code, pw);
      setPw(''); setConfirm('');
      setDone(true);
    } catch (err) {
      setErrors({ form: messageOf(err) });
    }
  });

  return <AuthScreen onBack={nav.back} title="Create a new password" sub="Your new password must be different from the previous one.">
    <ErrorBanner msg={errors.form} />
    <View style={{ gap: 22 }}>
      <Field label="New password" icon="lock-closed-outline" password value={pw} onChangeText={v => { setPw(v); setErrors({}); }} error={errors.pw}
        placeholder="At least 8 characters" autoComplete="new-password" textContentType="newPassword"
        returnKeyType="next" onSubmitEditing={() => confirmRef.current?.focus()}
        footer={<StrengthMeter score={passwordScore(pw)} visible={!!pw} />} />
      <Field ref={confirmRef} label="Confirm password" icon="lock-closed-outline" password value={confirm} onChangeText={v => { setConfirm(v); setErrors(e => ({ ...e, confirm: undefined, form: undefined })); }}
        error={errors.confirm} placeholder="Re-enter your password" autoComplete="new-password" textContentType="newPassword"
        returnKeyType="done" onSubmitEditing={submit} />
    </View>
    <Button label="Reset password" busy={busy} busyLabel="Saving…" onPress={submit} />
    <Dialog visible={done} icon="checkmark-circle" title="Password updated" body="You can now sign in with your new password."
      action="Back to sign in" onAction={() => { setDone(false); nav.reset({ name: 'login', email }); }} />
  </AuthScreen>;
}
