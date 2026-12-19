import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from './premium';
import { font } from '../theme';
import { createStyles, useTheme } from '../lib/theme';

export type TabItem<T extends string> = { key: T; label: string; icon: IconName; activeIcon: IconName };

/** Five-tab bar with a subtle gold indicator above the active tab (Concept 01). */
export function TabBar<T extends string>({ tabs, active, onChange }: { tabs: TabItem<T>[]; active: T; onChange: (key: T) => void }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const t = useStyles();
  return <View style={[t.bar, { paddingBottom: Math.max(insets.bottom, 8) }]} accessibilityRole="tablist">
    {tabs.map(tab => {
      const on = tab.key === active;
      return <Pressable key={tab.key} onPress={() => onChange(tab.key)} style={t.item}
        accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={tab.label}>
        <View style={[t.indicator, on && t.indicatorOn]} />
        <Icon name={on ? tab.activeIcon : tab.icon} size={23} color={on ? colors.accent : colors.mute} />
        <Text style={[t.label, on && t.labelOn]} numberOfLines={1}>{tab.label}</Text>
      </Pressable>;
    })}
  </View>;
}

const useStyles = createStyles(c => ({
  bar: { flexDirection: 'row', backgroundColor: c.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line, paddingHorizontal: 8 },
  item: { flex: 1, alignItems: 'center', gap: 4, paddingTop: 10, minHeight: 56 },
  indicator: { position: 'absolute', top: 0, width: 24, height: 2, borderRadius: 1, backgroundColor: 'transparent' },
  indicatorOn: { backgroundColor: c.gold },
  label: { fontFamily: font.semibold, fontSize: 10.5, color: c.mute },
  labelOn: { fontFamily: font.bold, color: c.accent },
}));
