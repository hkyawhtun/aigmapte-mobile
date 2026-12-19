import React, { useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { AuthError, authApi } from '../api/auth.api';
import { isValidEmail, passwordScore } from '../AuthContext';
import { useSubmit } from '../useSubmit';
import { AuthScreen, Button, Checkbox, Divider, ErrorBanner, Field, LinkText, StrengthMeter, useAuthStyles } from '../ui';
import { CountryField } from './CountryField';
import { SocialButtons } from './SocialButtons';
import type { AuthNav } from '../nav';

type Errors = { name?: string; email?: string; phone?: string; country?: string; password?: string; terms?: string; form?: string };

/** Server field names (POST /api/register) → form fields, so validation errors show inline. */
const SERVER_FIELD: Record<string, keyof Errors> = { name: 'name', email: 'email', phone: 'phone', country: 'country', password: 'password' };

export function Register({ nav }: { nav: AuthNav }) {
  const s = useAuthStyles();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [password, setPassword] = useState('');
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const { busy, run } = useSubmit();
  const emailRef = useRef<TextInput>(null);
  const phoneRef = useRef<TextInput>(null);
  const pwRef = useRef<TextInput>(null);
  const edit = (k: keyof Errors, set: (v: string) => void) => (v: string) => { set(v); setErrors(e => ({ ...e, [k]: undefined, form: undefined })); };

  const submit = () => run(async () => {
    const e: Errors = {};
    if (name.trim().length < 2) e.name = 'Enter your full name';
    if (!isValidEmail(email.trim())) e.email = 'Enter a valid email address';
    if (phone.replace(/\D/g, '').length < 6) e.phone = 'Enter your phone number';
    if (!country) e.country = 'Select your country';
    if (password.length < 8) e.password = 'Use at least 8 characters';
    if (!terms) e.terms = 'Please accept the terms to continue';
    setErrors(e);
    if (Object.keys(e).length) return;
    try {
      const addr = email.trim();
      await authApi.register({ name: name.trim(), email: addr, phone: phone.trim(), country, password });
      setPassword('');
      nav.push({ name: 'otp', email: addr, purpose: 'register' });
    } catch (err) {
      if (!(err instanceof AuthError)) { setErrors({ form: 'Something went wrong. Please try again.' }); return; }
      if (err.code === 'email_taken') { setErrors({ email: err.message }); return; }
      const inline: Errors = {};
      for (const [field, msgs] of Object.entries(err.fieldErrors ?? {})) {
        const key = SERVER_FIELD[field];
        if (key && msgs[0]) inline[key] = msgs[0];
      }
      setErrors(Object.keys(inline).length ? inline : { form: err.message });
    }
  });

  return <AuthScreen onBack={nav.canGoBack ? nav.back : undefined} logo={!nav.canGoBack} title="Create your account"
    sub="Get 5 free AI speaking tokens and free practice for every other section.">
    <ErrorBanner msg={errors.form} />
    <View style={{ gap: 22 }}>
      <Field label="Full name" icon="person-outline" value={name} onChangeText={edit('name', setName)} error={errors.name}
        placeholder="e.g. Aye Chan" autoComplete="name" textContentType="name" returnKeyType="next" onSubmitEditing={() => emailRef.current?.focus()} />
      <Field ref={emailRef} label="Email" icon="mail-outline" value={email} onChangeText={edit('email', setEmail)} error={errors.email}
        placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email"
        textContentType="emailAddress" returnKeyType="next" onSubmitEditing={() => phoneRef.current?.focus()} />
      <Field ref={phoneRef} label="Phone" icon="call-outline" value={phone} onChangeText={edit('phone', setPhone)} error={errors.phone}
        placeholder="+95 9 …" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber"
        returnKeyType="next" onSubmitEditing={() => pwRef.current?.focus()} />
      <CountryField value={country} onChange={v => { setCountry(v); setErrors(x => ({ ...x, country: undefined, form: undefined })); }}
        error={errors.country} disabled={busy} />
      <Field ref={pwRef} label="Password" icon="lock-closed-outline" password value={password} onChangeText={edit('password', setPassword)}
        error={errors.password} placeholder="At least 8 characters" autoComplete="new-password" textContentType="newPassword"
        footer={<StrengthMeter score={passwordScore(password)} visible={!!password} />} />
      <Checkbox checked={terms} onChange={v => { setTerms(v); setErrors(e => ({ ...e, terms: undefined })); }} error={errors.terms}>
        I agree to the <LinkText label="Terms & Privacy Policy" onPress={() => {}} />
      </Checkbox>
      <Button label="Create account" busy={busy} busyLabel="Creating account…" onPress={submit} />
    </View>
    <Divider label="or" />
    <SocialButtons verb="Sign up" />
    <Text style={s.center}>Already have an account? <LinkText label="Sign in" strong onPress={() => nav.reset({ name: 'login', email: email.trim() })} /></Text>
  </AuthScreen>;
}
