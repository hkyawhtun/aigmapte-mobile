import React, { useEffect } from 'react';
import { ActivityIndicator, BackHandler, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { font } from '../theme';
import { createStyles, useTheme } from '../lib/theme';
import { Icon, IconButton, IconName } from './premium';

type StackPageProps = {
  title: string; over?: string; onBack: () => void; children: React.ReactNode;
  /** Pull-to-refresh. */
  onRefresh?: () => void; refreshing?: boolean;
  /** Set false when the page renders its own list (FlatList) instead of a ScrollView. */
  scroll?: boolean;
  right?: React.ReactNode;
};

/** Pushed screen with a back button, bold title and Android back handling. */
export function StackPage({ title, over, onBack, children, onRefresh, refreshing = false, scroll = true, right }: StackPageProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const s = useStyles();

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { onBack(); return true; });
    return () => sub.remove();
  }, [onBack]);

  const header = <View style={[s.header, { paddingTop: insets.top + 8 }]}>
    <View style={s.bar}>
      <IconButton icon="chevron-back" label="Back" onPress={onBack} />
      <View style={{ flex: 1 }} />
      {right}
    </View>
    <View style={{ gap: 2 }}>
      {over ? <Text style={s.over}>{over}</Text> : null}
      <Text style={s.title} accessibilityRole="header">{title}</Text>
    </View>
  </View>;

  return <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <StatusBar style={colors.scheme === 'dark' ? 'light' : 'dark'} />
    {header}
    {scroll
      ? <ScrollView contentContainerStyle={[s.body, { paddingBottom: insets.bottom + 32 }]} showsVerticalScrollIndicator={false}
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.gold} colors={[colors.gold]} /> : undefined}>
          {children}
        </ScrollView>
      : <View style={{ flex: 1 }}>{children}</View>}
  </View>;
}

type StateViewProps =
  | { kind: 'loading'; label?: string }
  | { kind: 'error'; message: string; onRetry: () => void }
  | { kind: 'empty'; icon: IconName; title: string; message?: string; action?: { label: string; onPress: () => void } };

/** Shared loading / error / empty state for data-driven screens. */
export function StateView(props: StateViewProps) {
  const { colors } = useTheme();
  const s = useStyles();
  if (props.kind === 'loading') {
    return <View style={s.state} accessibilityLabel={props.label ?? 'Loading'}><ActivityIndicator color={colors.gold} /></View>;
  }
  const icon: IconName = props.kind === 'error' ? 'cloud-offline-outline' : props.icon;
  const title = props.kind === 'error' ? 'Couldn’t load this' : props.title;
  const message = props.kind === 'error' ? props.message : props.message;
  const action = props.kind === 'error' ? { label: 'Try again', onPress: props.onRetry } : props.action;
  return <View style={s.state} accessibilityRole={props.kind === 'error' ? 'alert' : undefined}>
    <View style={s.stateIcon}><Icon name={icon} size={26} color={colors.accent} /></View>
    <Text style={s.stateTitle}>{title}</Text>
    {message ? <Text style={s.stateText}>{message}</Text> : null}
    {action && <Pressable onPress={action.onPress} accessibilityRole="button" style={({ pressed }) => [s.stateBtn, pressed && { opacity: 0.85 }]}>
      <Text style={s.stateBtnText}>{action.label}</Text>
    </Pressable>}
  </View>;
}

const useStyles = createStyles(c => ({
  header: { paddingHorizontal: 24, paddingBottom: 12, gap: 14, backgroundColor: c.bg },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  over: { fontFamily: font.bold, fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase', color: c.mute },
  title: { fontFamily: font.display, fontSize: 30, lineHeight: 36, color: c.text },
  body: { paddingHorizontal: 24, paddingTop: 4, gap: 16 },
  state: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 24, gap: 10 },
  stateIcon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface2, borderWidth: StyleSheet.hairlineWidth, borderColor: c.line },
  stateTitle: { fontFamily: font.display, fontSize: 20, color: c.text, textAlign: 'center' },
  stateText: { fontFamily: font.regular, fontSize: 14, lineHeight: 21, color: c.mute, textAlign: 'center', maxWidth: 300 },
  stateBtn: { marginTop: 6, height: 44, paddingHorizontal: 20, borderRadius: 12, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
  stateBtnText: { fontFamily: font.bold, fontSize: 14, color: c.onPrimary },
}));
