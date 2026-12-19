import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Card, Chip, Icon, usePremiumStyles } from '../../../components/premium';
import { StackPage, StateView } from '../../../components/StackPage';
import { createStyles, useTheme } from '../../../lib/theme';
import { useResource } from '../../../lib/useResource';
import { font } from '../../../theme';
import { fetchMaterials, fetchMaterialTypes, Material, MaterialType } from '../api/content';
import { formatDate, openExternal } from '../utils';
import type { ToolNav } from '../nav';

/** Display order for known material types; unknown types follow in API order. */
const ORDER = ['Templates', 'Predictions', 'Tips', 'PTE Vocabulary', 'User Guide'];
const ICON: Record<string, React.ComponentProps<typeof Icon>['name']> = {
  Templates: 'document-text-outline', Predictions: 'star-outline', Tips: 'bulb-outline', 'PTE Vocabulary': 'book-outline', 'User Guide': 'help-circle-outline',
};

/**
 * VIP files: the website unlocks them only for accounts whose `aigma_user_type` isn't "Normal".
 * Real accounts aren't connected in the app yet, so VIP files stay locked until they are.
 */
const CAN_ACCESS_VIP = false;

const load = () => Promise.all([fetchMaterials(), fetchMaterialTypes()]).then(([items, types]) => ({ items, types }));

export function MaterialsScreen({ nav, typeName }: { nav: ToolNav; typeName?: string }) {
  const res = useResource('materials', load);
  const title = typeName === 'Predictions' ? 'Prediction files' : typeName === 'Templates' ? 'Templates & materials' : 'Study materials';
  return <StackPage over="Study tools" title={title} onBack={nav.back}
    onRefresh={res.status === 'success' ? res.refresh : undefined} refreshing={res.status === 'success' && res.refreshing}>
    {res.status === 'loading' && <StateView kind="loading" label="Loading materials" />}
    {res.status === 'error' && <StateView kind="error" message={res.error.message} onRetry={res.retry} />}
    {res.status === 'success' && <MaterialList items={res.data.items} types={res.data.types} initial={typeName} onPlans={nav.openPlans} />}
  </StackPage>;
}

function MaterialList({ items, types, initial, onPlans }: { items: Material[]; types: MaterialType[]; initial?: string; onPlans: () => void }) {
  const { colors } = useTheme();
  const p = usePremiumStyles();
  const s = useStyles();
  const sorted = useMemo(() => [...types].sort((a, b) => rank(a.name) - rank(b.name)), [types]);
  const [typeId, setTypeId] = useState(() => sorted.find(t => t.name === initial)?.id ?? sorted[0]?.id);
  const list = items.filter(i => i.typeId === typeId);
  const typeLabel = sorted.find(t => t.id === typeId)?.name ?? 'materials';

  const open = (m: Material) => {
    if (m.vipOnly && !CAN_ACCESS_VIP) {
      Alert.alert('VIP material', `“${m.name}” is available to VIP members. Sign in with a VIP account, or see the plans.`,
        [{ text: 'Not now', style: 'cancel' }, { text: 'See plans', onPress: onPlans }]);
      return;
    }
    openExternal(m.fileUrl);
  };

  return <>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips} style={{ marginHorizontal: -24 }}
      accessibilityRole="tablist">
      {sorted.map(t => {
        const on = t.id === typeId;
        const count = items.filter(i => i.typeId === t.id).length;
        return <Pressable key={t.id} onPress={() => setTypeId(t.id)} accessibilityRole="tab" accessibilityState={{ selected: on }}
          style={[s.chip, on && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
          <Text style={[s.chipText, { color: on ? colors.onPrimary : colors.text2 }]}>{t.name}</Text>
          <Text style={[s.chipCount, { color: on ? colors.onPrimary : colors.mute }]}>{count}</Text>
        </Pressable>;
      })}
    </ScrollView>

    {list.length === 0
      ? <StateView kind="empty" icon="folder-open-outline" title="Nothing here yet" message={`New ${typeLabel.toLowerCase()} will appear here when AIGMA publishes them.`} />
      : <Card style={s.card}>
        {list.map((m, k) => {
          const locked = m.vipOnly && !CAN_ACCESS_VIP;
          return <Pressable key={m.id} onPress={() => open(m)} accessibilityRole="button"
            accessibilityLabel={`${m.name}${m.vipOnly ? ', VIP' : ''}${locked ? ', locked' : ', opens PDF'}`}
            style={({ pressed }) => [s.row, k < list.length - 1 && s.rule, pressed && { opacity: 0.7 }]}>
            <View style={s.fileIcon}><Icon name={ICON[typeLabel] ?? 'document-outline'} size={18} color={colors.accent} /></View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={s.name} numberOfLines={2}>{m.name}</Text>
              <View style={s.meta}>
                <Text style={p.small}>PDF{formatDate(m.createdAt) ? ` · ${formatDate(m.createdAt)}` : ''}</Text>
                {m.vipOnly && <Chip tone="gold" icon="ribbon-outline" label="VIP" />}
              </View>
            </View>
            <Icon name={locked ? 'lock-closed-outline' : 'open-outline'} size={18} color={colors.mute} />
          </Pressable>;
        })}
      </Card>}
    <Text style={[p.small, { textAlign: 'center' }]}>Files open in your browser.</Text>
  </>;
}

const rank = (name: string) => { const i = ORDER.indexOf(name); return i === -1 ? ORDER.length : i; };

const useStyles = createStyles(c => ({
  chips: { paddingHorizontal: 24, gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface },
  chipText: { fontFamily: font.bold, fontSize: 13 },
  chipCount: { fontFamily: font.semibold, fontSize: 12 },
  card: { paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, minHeight: 64 },
  rule: { borderBottomWidth: 0.5, borderBottomColor: c.line },
  fileIcon: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface2, borderWidth: 1, borderColor: c.line },
  name: { fontFamily: font.semibold, fontSize: 14.5, lineHeight: 20, color: c.text },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
}));
