import React, { useState } from 'react';
import { LayoutAnimation, Pressable, Text, View } from 'react-native';
import { Card, Icon, IconTile, ListRow, SectionHeader, Segmented, usePremiumStyles } from '../../../components/premium';
import { StackPage } from '../../../components/StackPage';
import { createStyles, useTheme } from '../../../lib/theme';
import { useResource } from '../../../lib/useResource';
import { font } from '../../../theme';
import { fetchUserGuide } from '../api/content';
import { FAQS, FaqLang } from '../data/faq';
import { openExternal } from '../utils';
import type { ToolNav } from '../nav';

const LANGS: { value: FaqLang; label: string }[] = [{ value: 'en', label: 'English' }, { value: 'my', label: 'မြန်မာ' }];

/** Help & FAQ: PTE questions (English / Burmese), the AIGMA user guide and shortcuts to other tools. */
export function HelpScreen({ nav }: { nav: ToolNav }) {
  const { colors } = useTheme();
  const p = usePremiumStyles();
  const s = useStyles();
  const [lang, setLang] = useState<FaqLang>('en');
  const [open, setOpen] = useState<string | null>(FAQS[0]?.id ?? null);
  const guide = useResource('user-guide', fetchUserGuide);

  const toggle = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen(o => (o === id ? null : id));
  };

  return <StackPage over="Study tools" title="Help & FAQ" onBack={nav.back}>
    <Card style={s.guide} onPress={guide.status === 'success' && guide.data ? () => openExternal(guide.data?.fileUrl ?? '') : undefined}
      label="AIGMA user guide, opens PDF">
      <IconTile icon="book-outline" filled />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={p.title}>AIGMA user guide</Text>
        <Text style={p.small}>
          {guide.status === 'loading' ? 'Loading…' : guide.status === 'error' ? 'Couldn’t load the guide' : guide.data ? 'How to use AIGMA PTE · PDF' : 'Not available right now'}
        </Text>
      </View>
      {guide.status === 'error'
        ? <Text style={p.link} onPress={guide.retry} suppressHighlighting accessibilityRole="button">Retry</Text>
        : <Icon name="open-outline" size={18} color={colors.mute} />}
    </Card>

    <View style={s.faqHead}>
      <SectionHeader title="PTE questions" />
    </View>
    <Segmented label="FAQ language" options={LANGS} value={lang} onChange={setLang} />

    <Card style={s.list}>
      {FAQS.map((f, k) => {
        const expanded = open === f.id;
        return <View key={f.id} style={k < FAQS.length - 1 && s.rule}>
          <Pressable onPress={() => toggle(f.id)} accessibilityRole="button" accessibilityState={{ expanded }} style={s.q}>
            <Text style={s.qText}>{f.q[lang]}</Text>
            <Icon name={expanded ? 'remove' : 'add'} size={18} color={colors.accent} />
          </Pressable>
          {expanded && <View style={s.a}>
            <Text style={s.aText}>{f.a[lang]}</Text>
            {f.link && <Text style={p.link} onPress={() => openExternal(f.link ?? '')} accessibilityRole="link" suppressHighlighting>
              {f.id === 'price' ? 'Test centres and fees (Pearson)' : 'How to book your exam (Pearson)'} ↗
            </Text>}
          </View>}
        </View>;
      })}
    </Card>

    <SectionHeader title="More help" />
    <Card style={s.list}>
      <ListRow icon="podium-outline" title="How PTE marking works" sub="Marking guide" onPress={() => nav.push({ name: 'marking' })} />
      <ListRow icon="document-text-outline" title="Answer templates" sub="Templates & materials" onPress={() => nav.push({ name: 'materials', typeName: 'Templates' })} last />
    </Card>
  </StackPage>;
}

const useStyles = createStyles(c => ({
  guide: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  faqHead: { marginBottom: -6 },
  list: { paddingHorizontal: 16 },
  rule: { borderBottomWidth: 0.5, borderBottomColor: c.line },
  q: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 12 },
  qText: { flex: 1, fontFamily: font.bold, fontSize: 15, lineHeight: 21, color: c.text },
  a: { paddingBottom: 16, gap: 10 },
  aText: { fontFamily: font.regular, fontSize: 14.5, lineHeight: 23, color: c.text2 },
}));
