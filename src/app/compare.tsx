import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { api } from '@/lib/api';
import { CONCERNS } from '@/shared/constants';
import type { Analysis, Product } from '@/shared/types';
import { Failed, Loading, ProductImage, Screen, ScoreRing, Txt, VerdictPill } from '@/ui/kit';
import { color } from '@/ui/theme';

type Item = { product: Product; analysis: Analysis };
const unique = (items: string[]) => [...new Set(items)];
const ROWS: { label: string; values: (a: Analysis) => string[]; none: string; tint: string }[] = [
  { label: 'Contains ingredients you avoid', values: (a) => unique(a.sensitivityMatches.map((m) => m.ingredient)), none: 'None found', tint: color.coral },
  {
    label: 'Potential irritants',
    values: (a) => unique(a.irritants.filter((i) => i.severity > 1).map((i) => i.ingredient)),
    none: 'None found',
    tint: color.amber,
  },
  { label: 'Supports your goals', values: (a) => unique(a.benefits.flatMap((b) => b.concerns.map((c) => CONCERNS[c]))), none: 'None', tint: color.teal },
  { label: 'Helpful ingredients', values: (a) => unique(a.benefits.map((b) => b.ingredient)), none: 'None', tint: color.teal },
  { label: 'Ingredients recognized', values: (a) => [`${a.recognized} of ${a.total}`], none: '', tint: color.ink },
];

export default function Compare() {
  const { ids } = useLocalSearchParams<{ ids: string }>();
  const [available, setAvailable] = useState(0);
  const query = useQuery({ queryKey: ['compare', ids], queryFn: () => api<Item[]>('GET', `/compare?ids=${encodeURIComponent(ids ?? '')}`) });
  if (!query.data) {
    return (
      <Screen wide back title="Compare">
        {query.error ? <Failed error={query.error} retry={() => query.refetch()} /> : <Loading label="Comparing" />}
      </Screen>
    );
  }
  const items = query.data;
  // Three columns do not fit a small phone, so the table scrolls sideways instead of squeezing.
  const tableWidth = Math.max(available, items.length * 120 - 10);
  const best = [...items].filter((i) => i.analysis.verdict !== 'avoid' && i.analysis.score !== null).sort((a, b) => b.analysis.score! - a.analysis.score!);
  const winner = best.length && (best.length === 1 || best[0].analysis.score! > best[1].analysis.score!) ? best[0] : null;

  return (
    <Screen wide back title="Compare">
      <Txt kind="title">
        {winner ? `${winner.product.name} fits your profile best` : best.length ? 'These score the same for you' : 'None of these are a good fit'}
      </Txt>
      <ScrollView horizontal onLayout={(e) => setAvailable(e.nativeEvent.layout.width)} style={{ flexGrow: 0 }}>
        <View style={{ width: tableWidth, gap: 16 }}>
          <View style={s.columns}>
            {items.map(({ product, analysis }) => (
              <Pressable key={product.id} accessibilityRole="button" onPress={() => router.push(`/product/${product.id}`)} style={s.card}>
                <ProductImage uri={product.imageUrl} size={64} />
                <Txt kind="label" numberOfLines={3} style={{ textAlign: 'center' }}>
                  {product.name}
                </Txt>
                <View style={{ flexGrow: 1 }} />
                <ScoreRing score={analysis.score} verdict={analysis.verdict} size={76} />
                <View style={{ alignItems: 'center' }}>
                  <VerdictPill verdict={analysis.verdict} />
                </View>
              </Pressable>
            ))}
          </View>
          {ROWS.map((row) => (
            <View key={row.label} style={{ gap: 6 }}>
              <Txt kind="heading">{row.label}</Txt>
              <View style={s.columns}>
                {items.map(({ product, analysis }) => {
                  const values = analysis.verdict === 'unknown' && row.none ? ['Not enough data'] : row.values(analysis);
                  return (
                    <View key={product.id} accessible accessibilityLabel={`${product.name}: ${values.join(', ') || row.none}`} style={s.cell}>
                      {values.length ? (
                        values.map((v) => (
                          <Txt key={v} kind="small" tint={row.tint}>
                            {v}
                          </Txt>
                        ))
                      ) : (
                        <Txt kind="small">{row.none}</Txt>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  columns: { flexDirection: 'row', gap: 10 },
  card: {
    flex: 1,
    alignItems: 'center',
    gap: 10,
    backgroundColor: color.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: color.line,
    paddingVertical: 12,
    paddingHorizontal: 6,
  },
  cell: { flex: 1, gap: 4, backgroundColor: color.card, borderRadius: 12, borderWidth: 1, borderColor: color.line, padding: 12 },
});
