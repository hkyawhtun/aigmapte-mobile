import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, StyleSheet, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { BrandBall, LogoChip, Orbits } from '../ui';
import { premium as C } from '../../../theme';

/** Loading screen while the stored session is read. Concept 01 navy canvas with gold orbits. */
export function Splash() {
  const { width, height } = useWindowDimensions();
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(pop, { toValue: 1, useNativeDriver: true, friction: 6 }).start(); }, [pop]);
  return <LinearGradient colors={[C.navyGlow, C.navy]} locations={[0, 0.6]} style={st.screen}>
    <StatusBar style="light" />
    <Orbits cx={width / 2} cy={height * 0.42} radii={[160, 230, 300, 370, 440]} opacity={0.18} />
    <Animated.View style={{ alignItems: 'center', gap: 26, opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }}>
      <BrandBall />
      <LogoChip height={32} />
    </Animated.View>
    <ActivityIndicator color={C.gold2} style={{ position: 'absolute', bottom: 64 }} />
  </LinearGradient>;
}

const st = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
