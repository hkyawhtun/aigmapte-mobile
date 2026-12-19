import React, { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import type { SocialProvider } from '../api/auth.api';
import { Button, Icon, Sheet, useAuthStyles } from '../ui';
import { useTheme } from '../../../lib/theme';

const LABEL: Record<SocialProvider, string> = { google: 'Google', facebook: 'Facebook', apple: 'Apple' };

/**
 * Social sign-in is not connected yet. `/api/social-login` exists, but for Google it trusts the client-sent
 * `social_id` without verifying a Google token, so it must be hardened server-side before the app relies on it.
 * The app also needs Google/Facebook OAuth client IDs (expo-auth-session), and Sign in with Apple has no
 * backend endpoint. The buttons stay (design), but they no longer fake a session.
 */
export function SocialButtons({ verb = 'Continue' }: { verb?: 'Continue' | 'Sign up' }) {
  const s = useAuthStyles();
  const { colors: C } = useTheme();
  const [provider, setProvider] = useState<SocialProvider | null>(null);
  const providers: SocialProvider[] = Platform.OS === 'ios' ? ['apple', 'google', 'facebook'] : ['google', 'facebook'];

  return <View style={{ gap: 12 }}>
    {providers.map(p => <Button
      key={p} variant="outline" label={`${verb} with ${LABEL[p]}`} onPress={() => setProvider(p)}
      icon={<Icon name={p === 'google' ? 'logo-google' : p === 'facebook' ? 'logo-facebook' : 'logo-apple'} size={20}
        color={p === 'google' ? '#DB4437' : p === 'facebook' ? '#1877F2' : C.text} />} />)}

    <Sheet visible={!!provider} onClose={() => setProvider(null)}>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Text style={s.h3}>{verb} with {provider ? LABEL[provider] : ''}</Text>
        <Text style={[s.sub, { fontSize: 14, textAlign: 'center' }]}>
          {provider ? LABEL[provider] : ''} sign-in is coming soon. Please use your email and password for now.
        </Text>
      </View>
      <Button variant="ghost" label="OK" onPress={() => setProvider(null)} />
    </Sheet>
  </View>;
}
