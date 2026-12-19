import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { useResource } from '../../../lib/useResource';
import { createStyles, useTheme } from '../../../lib/theme';
import { font } from '../../../theme';
import { authApi } from '../api/auth.api';
import { Button, ErrorText, Field, Icon, Sheet, useAuthStyles } from '../ui';

type CountryFieldProps = { value: string; onChange: (name: string) => void; error?: string; disabled?: boolean };

/** Country is required by `POST /api/register`; options come from `GET /api/country`. */
export function CountryField({ value, onChange, error, disabled }: CountryFieldProps) {
  const [open, setOpen] = useState(false);
  return <>
    <Pressable onPress={() => setOpen(true)} disabled={disabled} accessibilityRole="button"
      accessibilityLabel={`Country, ${value || 'not selected'}`} accessibilityHint="Opens the country list">
      <View pointerEvents="none">
        <Field label="Country" icon="globe-outline" value={value} placeholder="Select your country" editable={false} error={error} />
      </View>
    </Pressable>
    <Sheet visible={open} onClose={() => setOpen(false)}>
      {open && <CountryList selected={value} onPick={name => { onChange(name); setOpen(false); }} />}
    </Sheet>
  </>;
}

function CountryList({ selected, onPick }: { selected: string; onPick: (name: string) => void }) {
  const s = useAuthStyles();
  const o = useStyles();
  const { colors: C } = useTheme();
  const countries = useResource('auth.countries', authApi.countries);
  const [query, setQuery] = useState('');
  const items = useMemo(() => {
    if (countries.status !== 'success') return [];
    const q = query.trim().toLowerCase();
    return q ? countries.data.filter(c => c.name.toLowerCase().includes(q)) : countries.data;
  }, [countries, query]);

  if (countries.status === 'loading') {
    return <View style={o.state}><ActivityIndicator color={C.accent} /><Text style={s.center}>Loading countries…</Text></View>;
  }
  if (countries.status === 'error') {
    return <View style={o.state}><ErrorText msg={countries.error.message} /><Button variant="outline" label="Try again" onPress={countries.retry} /></View>;
  }
  return <View style={{ gap: 12 }}>
    <Text style={s.h3}>Select your country</Text>
    <Field label="Search" icon="search-outline" value={query} onChangeText={setQuery} placeholder="Type to filter" autoCapitalize="none" />
    <FlatList
      style={o.list} data={items} keyExtractor={c => String(c.id)} keyboardShouldPersistTaps="handled"
      ListEmptyComponent={<Text style={[s.center, { paddingVertical: 24 }]}>No countries match “{query}”.</Text>}
      renderItem={({ item }) => {
        const on = item.name === selected;
        return <Pressable onPress={() => onPick(item.name)} accessibilityRole="radio" accessibilityState={{ selected: on }}
          style={({ pressed }) => [o.row, pressed && { backgroundColor: C.surface2 }]}>
          <Text style={[o.rowText, on && { fontFamily: font.bold }]}>{item.name}</Text>
          {on && <Icon name="checkmark" size={18} color={C.accent} />}
        </Pressable>;
      }} />
  </View>;
}

const useStyles = createStyles(c => ({
  state: { alignItems: 'center', gap: 12, paddingVertical: 28 },
  list: { maxHeight: 360 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: c.line },
  rowText: { flex: 1, fontFamily: font.medium, fontSize: 16, color: c.text },
}));
