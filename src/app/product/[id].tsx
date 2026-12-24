import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, View } from 'react-native';

import { api } from '@/lib/api';
import { useMe } from '@/lib/session';
import { CATEGORIES, CONCERNS } from '@/shared/constants';
import type { Alternative, AnalyzedIngredient, Explanation, ProductCheck } from '@/shared/types';
import {
  Button,
  Card,
  Chip,
  ErrorText,
  Failed,
  IconButton,
  Grid,
  Loading,
  Message,
  ProductImage,
  ProductRow,
  Screen,
  ScoreRing,
  Split,
  Txt,
  VerdictPill,
} from '@/ui/kit';
import { color, ratingTone, verdictTone } from '@/ui/theme';

const TABS = ['Compatibility', 'Ingredients', 'Alternatives'] as const;

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const client = useQueryClient();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Compatibility');
  const [copied, setCopied] = useState(false);
  const check = useQuery({
    queryKey: ['check', id],
    queryFn: async () => {
      const result = await api<ProductCheck>('POST', '/checks', { productId: id });
      // Opening a product logs a check, so the history and monthly count have changed.
      void client.invalidateQueries({ queryKey: ['checks'] });
      void client.invalidateQueries({ queryKey: ['me'] });
      return result;
    },
  });
  const save = useMutation({
    mutationFn: (saved: boolean) => api(saved ? 'PUT' : 'DELETE', `/saved/${id}`),
    onSuccess: (_, saved) => {
      client.setQueryData<ProductCheck>(['check', id], (old) => (old ? { ...old, saved } : old));
      void client.invalidateQueries({ queryKey: ['saved'] });
      void client.invalidateQueries({ queryKey: ['me'] });
    },
  });

  if (!check.data) {
    return (
      <Screen wide back title="Result">
        {check.error ? <Failed error={check.error} retry={() => check.refetch()} /> : <Loading label="Checking the ingredients" />}
      </Screen>
    );
  }
  const { product, analysis, saved } = check.data;
  const share = async () => {
    const message = [
      `${product.name}${product.brand ? ` by ${product.brand}` : ''}`,
      `DermaWise result: ${verdictTone[analysis.verdict].label}${analysis.score === null ? '' : ` (${analysis.score}/100)`}`,
      `${analysis.recognized} of ${analysis.total} ingredients recognized`,
      'Based on my own skin profile. Not medical advice.',
    ].join('\n');
    if (Platform.OS === 'web' && !navigator.share) {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } else {
      await Share.share({ message }).catch(() => {}); // Closing the share sheet rejects on web.
    }
  };

  return (
    <Screen
      wide
      back
      title="Result"
      actions={
        <>
          <IconButton icon="share" label="Share result" onPress={share} />
          <IconButton icon="saved" label={saved ? 'Remove from saved' : 'Save product'} active={saved} onPress={() => save.mutate(!saved)} />
        </>
      }>
      {copied ? (
        <Txt kind="small" accessibilityLiveRegion="polite">
          Result copied to your clipboard.
        </Txt>
      ) : null}
      <ErrorText>{save.error?.message}</ErrorText>
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
        <ProductImage uri={product.imageUrl} size={84} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt kind="title">{product.name}</Txt>
          <Txt tint={color.muted}>{[product.brand, CATEGORIES[product.category]].filter(Boolean).join(', ')}</Txt>
        </View>
      </View>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 6 }}>
        {TABS.map((t) => (
          <Chip key={t} role="tab" fill label={t} selected={tab === t} onPress={() => setTab(t)} />
        ))}
      </View>
      {tab === 'Compatibility' ? <Compatibility {...check.data} /> : tab === 'Ingredients' ? <Ingredients {...check.data} /> : <Alternatives id={id} />}
    </Screen>
  );
}

const EnterList = ({ product }: ProductCheck) => (
  <Button
    title="Enter the ingredient list"
    onPress={() =>
      router.push({
        pathname: '/product/new',
        params: {
          name: product.name,
          category: product.category,
          ...(product.brand && { brand: product.brand }),
          ...(product.barcode && { barcode: product.barcode }),
        },
      })
    }
  />
);

const Line = ({ label, value, tint }: { label: string; value: string; tint: string }) => (
  <View style={s.line}>
    <Txt style={{ flex: 1 }}>{label}</Txt>
    <Txt kind="strong" tint={tint}>
      {value}
    </Txt>
  </View>
);

function Compatibility(check: ProductCheck) {
  const { product, analysis: a } = check;
  const [showSteps, setShowSteps] = useState(false);
  const ai = useMe().data?.aiEnabled;
  const explain = useMutation({ mutationFn: () => api<Explanation>('POST', `/products/${product.id}/explain`) });
  const strong = a.irritants.filter((i) => i.severity > 1);

  if (a.verdict === 'unknown') {
    return (
      <Card>
        <Message
          icon="warning"
          title="Not enough data to score this"
          body={
            a.total
              ? `We recognized only ${a.recognized} of ${a.total} ingredients, which is too few for a fair result.`
              : 'This product has no ingredient list in the database yet.'
          }
          action={<EnterList {...check} />}
        />
      </Card>
    );
  }
  return (
    <Split
      left={
        <>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
            <ScoreRing score={a.score} verdict={a.verdict} />
            <View style={{ flex: 1, gap: 6 }}>
              <Txt kind="title" tint={verdictTone[a.verdict].fg}>
                {verdictTone[a.verdict].label}
              </Txt>
              <Txt kind="small">
                {a.recognized} of {a.total} ingredients recognized{a.confidence === 'low' ? '. Treat this as a rough guide.' : ''}
              </Txt>
            </View>
          </Card>

          {a.sensitivityMatches.length ? (
            <View style={s.alert}>
              <Txt kind="heading" tint={color.coral}>
                Contains ingredients you avoid
              </Txt>
              {[...new Set(a.sensitivityMatches.map((m) => m.sensitivity))].map((sensitivity) => (
                <Txt key={sensitivity}>
                  <Txt kind="strong">{sensitivity}: </Txt>
                  {[...new Set(a.sensitivityMatches.filter((m) => m.sensitivity === sensitivity).map((m) => m.ingredient))].join(', ')}
                </Txt>
              ))}
            </View>
          ) : null}

          <Card style={{ paddingVertical: 4 }}>
            <Line
              label="Known sensitivities"
              value={a.sensitivityMatches.length ? `${a.sensitivityMatches.length} found` : a.confidence === 'high' ? 'None found' : 'None recognized'}
              tint={a.sensitivityMatches.length ? color.coral : color.teal}
            />
            <View style={s.rule} />
            <Line
              label="Potential irritants"
              value={strong.length ? `Review ${strong.length}` : a.irritants.length ? 'Minor only' : 'None found'}
              tint={strong.length ? color.amber : color.teal}
            />
            <View style={s.rule} />
            <Line
              label="Helpful for your goals"
              value={String(new Set(a.benefits.map((b) => b.ingredient)).size)}
              tint={a.benefits.length ? color.teal : color.muted}
            />
          </Card>

          {explain.data ? (
            <Card style={{ gap: 8, backgroundColor: color.mint, borderColor: color.mint }}>
              <Txt kind="heading">What this means for you</Txt>
              <Txt>{explain.data.text}</Txt>
              <Txt kind="small">
                {explain.data.source === 'ai'
                  ? 'Written by AI from the findings on this page. AI can make mistakes.'
                  : 'Written from the findings on this page.'}
              </Txt>
            </Card>
          ) : (
            <>
              <Button title="Explain this result" busy={explain.isPending} onPress={() => explain.mutate()} />
              {ai ? (
                <Txt kind="small">Uses AI. Your skin type, goals and ingredients to avoid are sent to Anthropic’s Claude, without your name or email.</Txt>
              ) : null}
              <ErrorText>{explain.error?.message}</ErrorText>
            </>
          )}
        </>
      }
      right={
        <>
          {strong.length ? (
            <Card style={{ gap: 10 }}>
              <Txt kind="heading">Potential irritants</Txt>
              {strong.map((i, n) => (
                <View key={n}>
                  <Txt kind="label">{i.ingredient}</Txt>
                  <Txt kind="small">{i.reason}</Txt>
                </View>
              ))}
            </Card>
          ) : null}
          {a.benefits.length ? (
            <Card style={{ gap: 10 }}>
              <Txt kind="heading">Helpful for your goals</Txt>
              {a.benefits.map((b, n) => (
                <View key={n}>
                  <Txt kind="label">{b.ingredient}</Txt>
                  <Txt kind="small">{b.concerns.map((c) => CONCERNS[c]).join(', ')}</Txt>
                </View>
              ))}
            </Card>
          ) : null}

          <Card style={{ gap: 8 }}>
            <Pressable
              accessibilityRole="button"
              aria-expanded={showSteps}
              onPress={() => setShowSteps(!showSteps)}
              style={{ minHeight: 44, marginVertical: -8, justifyContent: 'center' }}>
              <Txt kind="heading">{showSteps ? 'Hide score steps' : 'See how the score was made'}</Txt>
            </Pressable>
            {showSteps
              ? a.scoreSteps.map((step, i) => (
                  <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
                    <Txt kind="small" style={{ flex: 1 }}>
                      {step.label}
                    </Txt>
                    <Txt kind="label" tint={i === 0 ? color.ink : step.delta > 0 ? color.teal : color.coral}>
                      {i > 0 && step.delta > 0 ? '+' : ''}
                      {step.delta}
                    </Txt>
                  </View>
                ))
              : null}
          </Card>
          <Txt kind="small">Patch test new products. This check does not replace advice from a dermatologist.</Txt>
        </>
      }
    />
  );
}

function IngredientRow({ item, first }: { item: AnalyzedIngredient; first: boolean }) {
  const [open, setOpen] = useState(false);
  const tone = ratingTone[item.rating];
  return (
    <Pressable
      accessibilityRole="button"
      aria-expanded={open}
      onPress={() => setOpen(!open)}
      style={[{ paddingVertical: 12, gap: 6 }, !first && { borderTopWidth: 1, borderTopColor: color.line }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Txt kind="label">{item.name}</Txt>
          {item.role ? <Txt kind="small">{item.role}</Txt> : null}
        </View>
        <View style={{ borderRadius: 10, backgroundColor: tone.bg, paddingHorizontal: 9, paddingVertical: 2 }}>
          <Txt kind="label" tint={tone.fg} style={{ fontSize: 12.5 }}>
            {tone.label}
          </Txt>
        </View>
      </View>
      {open ? (
        <>
          <Txt kind="small" tint={color.ink}>
            {item.description ?? 'This ingredient is not in our database yet, so it was not scored.'}
          </Txt>
          {item.notes.map((n, i) => (
            <Txt key={i} kind="small" tint={tone.fg}>
              {n}
            </Txt>
          ))}
        </>
      ) : null}
    </Pressable>
  );
}

function Ingredients(check: ProductCheck) {
  const items = check.analysis.ingredients;
  if (!items.length)
    return (
      <Card>
        <Message title="No ingredient list" body="Nobody has added the ingredients for this product yet." action={<EnterList {...check} />} />
      </Card>
    );
  return (
    <>
      <Txt tint={color.muted}>In label order, usually from most to least. Tap one to learn more.</Txt>
      <Card style={{ paddingVertical: 2 }}>
        {items.map((item, i) => (
          <IngredientRow key={item.position} item={item} first={i === 0} />
        ))}
      </Card>
    </>
  );
}

function Alternatives({ id }: { id: string }) {
  const query = useQuery({ queryKey: ['alternatives', id], queryFn: () => api<Alternative[]>('GET', `/products/${id}/alternatives`) });
  if (query.error) return <Failed error={query.error} retry={() => query.refetch()} />;
  if (!query.data) return <Loading label="Looking for better matches" />;
  if (!query.data.length) {
    return (
      <Card>
        <Message icon="check" title="No better match found" body="Nothing similar in our catalog scores higher for your profile." />
      </Card>
    );
  }
  return (
    <>
      <Txt tint={color.muted}>Similar products that score higher for you. Never sponsored.</Txt>
      <Grid>
        {query.data.map((alt) => (
          <ProductRow
            key={alt.product.id}
            product={alt.product}
            onPress={() => router.push(`/product/${alt.product.id}`)}
            below={<VerdictPill verdict={alt.verdict} score={alt.score} />}
            action={
              <IconButton
                icon="compare"
                label={`Compare with ${alt.product.name}`}
                onPress={() => router.push({ pathname: '/compare', params: { ids: `${id},${alt.product.id}` } })}
              />
            }
          />
        ))}
      </Grid>
    </>
  );
}

const s = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rule: { height: 1, backgroundColor: color.line },
  alert: { backgroundColor: color.coralBg, borderRadius: 16, padding: 16, gap: 4 },
});
