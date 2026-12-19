import React, { useState } from 'react';
import { Image, Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, Icon, usePremiumStyles } from '../../../components/premium';
import { StackPage, StateView } from '../../../components/StackPage';
import { createStyles } from '../../../lib/theme';
import { useResource } from '../../../lib/useResource';
import { font } from '../../../theme';
import { fetchScoreCards, ScoreCard } from '../api/content';
import type { ToolNav } from '../nav';

/** Student results — score cards published by AIGMA (`GET /api/student-feedback-list`). */
export function ResultsScreen({ nav }: { nav: ToolNav }) {
  const res = useResource('score-cards', fetchScoreCards);
  const p = usePremiumStyles();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [viewing, setViewing] = useState<ScoreCard | null>(null);

  return <StackPage over="Study tools" title="Student results" onBack={nav.back}
    onRefresh={res.status === 'success' ? res.refresh : undefined} refreshing={res.status === 'success' && res.refreshing}>
    {res.status === 'loading' && <StateView kind="loading" label="Loading results" />}
    {res.status === 'error' && <StateView kind="error" message={res.error.message} onRetry={res.retry} />}
    {res.status === 'success' && (res.data.length === 0
      ? <StateView kind="empty" icon="trophy-outline" title="No results yet" message="Score cards from AIGMA students will appear here." />
      : <>
        <Text style={p.body}>Official score reports shared by AIGMA students. Tap a card to view it full screen.</Text>
        <View style={s.grid}>
          {res.data.map(card => <Card key={card.id} style={s.tile} onPress={() => setViewing(card)} label={`${card.name}, view full screen`}>
            <Image source={{ uri: card.imageUrl }} style={s.thumb} resizeMode="cover" accessibilityIgnoresInvertColors />
          </Card>)}
        </View>
      </>)}

    <Modal visible={!!viewing} transparent animationType="fade" onRequestClose={() => setViewing(null)}>
      <View style={s.viewer}>
        {viewing && <Image source={{ uri: viewing.imageUrl }} style={s.full} resizeMode="contain" accessibilityLabel={viewing.name} />}
        <Pressable onPress={() => setViewing(null)} accessibilityRole="button" accessibilityLabel="Close" hitSlop={10}
          style={[s.close, { top: insets.top + 12 }]}>
          <Icon name="close" size={22} color="#FFFFFF" />
        </Pressable>
        {viewing?.description && <Text style={[s.caption, { bottom: insets.bottom + 20 }]}>{viewing.description}</Text>}
      </View>
    </Modal>
  </StackPage>;
}

const useStyles = createStyles(c => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { width: '47%', flexGrow: 1, overflow: 'hidden', padding: 0 },
  thumb: { width: '100%', aspectRatio: 3 / 4, backgroundColor: c.surface2 },
  viewer: { flex: 1, backgroundColor: 'rgba(5,10,20,0.96)', alignItems: 'center', justifyContent: 'center' },
  full: { width: '100%', height: '80%' },
  close: { position: 'absolute', right: 20, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)' },
  caption: { position: 'absolute', left: 24, right: 24, fontFamily: font.regular, fontSize: 14, color: '#FFFFFF', textAlign: 'center' },
}));
