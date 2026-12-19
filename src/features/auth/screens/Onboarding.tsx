import React from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../AuthContext';
import { BrandBall, Button, LogoChip, Orbits } from '../ui';
import type { AuthNav } from '../nav';
import { font, premium as C } from '../../../theme';
import { useTheme } from '../../../lib/theme';

/** First-run welcome — Concept 01, Screen 01 "Splash / Welcome". */
export function Onboarding({ nav }: { nav: AuthNav }) {
  const { completeOnboarding } = useAuth();
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const compact = height < 700;
  const finish = (to: 'register' | 'login') => { completeOnboarding(); nav.reset({ name: to }); };

  return <LinearGradient colors={[colors.heroGlow, colors.hero]} locations={[0, 0.6]} style={{ flex: 1 }}>
    <StatusBar style="light" />
    <Orbits cx={width / 2} cy={height * 0.32} radii={[160, 230, 300, 370, 440]} opacity={0.18} />

    <View style={[st.top, { paddingTop: insets.top + 24 }]}>
      <BrandBall size={compact ? 96 : 132} />
      <LogoChip height={compact ? 28 : 34} />
    </View>

    <View style={[st.bottom, { paddingBottom: insets.bottom + 20 }]}>
      <View style={st.kicker}><View style={st.kickerRule} /><Text style={st.kickerText}>PTE ACADEMIC · PTE CORE</Text></View>
      <Text style={[st.headline, compact && { fontSize: 36, lineHeight: 39 }]} accessibilityRole="header">
        Excellence in PTE,{'\n'}<Text style={st.headlineGold}>guided by AI.</Text>
      </Text>
      <Text style={st.body}>Helping PTE aspirants of many nationalities reach their desired scores since 2022.</Text>
      <View style={{ marginTop: 6 }}><Button variant="gold" label="Get started" icon="arrow-forward" onPress={() => finish('register')} /></View>
      <Pressable onPress={() => finish('login')} accessibilityRole="button" style={st.secondary} hitSlop={6}>
        <Text style={st.secondaryText}>I already have an account</Text>
      </Pressable>
    </View>
  </LinearGradient>;
}

const st = StyleSheet.create({
  top: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 26 },
  bottom: { paddingHorizontal: 32, gap: 20 },
  kicker: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  kickerRule: { width: 28, height: 1, backgroundColor: C.gold2 },
  kickerText: { fontFamily: font.bold, fontSize: 11, letterSpacing: 2.2, color: C.gold2 },
  headline: { fontFamily: font.display, fontSize: 42, lineHeight: 45, color: C.white },
  headlineGold: { fontFamily: font.displayAccent, color: C.gold2 },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 24, color: C.onNavy },
  secondary: { height: 44, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontFamily: font.semibold, fontSize: 14, color: '#C9D3E6' },
});
