import { useQuery } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { api } from '@/lib/api';
import { useMe } from '@/lib/session';
import { CONCERNS, SKIN_TYPES } from '@/shared/constants';
import type { Check } from '@/shared/types';
import { Button, Card, Failed, Icon, Loading, ProductRow, Screen, Split, Txt, VerdictPill, type IconName } from '@/ui/kit';
import { color } from '@/ui/theme';

const Tile = ({ icon, title, detail, href }: { icon: IconName; title: string; detail: string; href: Href }) => (
  <Pressable accessibilityRole="button" onPress={() => router.push(href)} style={({ pressed }) => [s.tile, pressed && { opacity: 0.8 }]}>
    <Icon name={icon} tint={color.teal} />
    <Txt kind="heading">{title}</Txt>
    <Txt kind="small">{detail}</Txt>
  </Pressable>
);

export default function Home() {
  const me = useMe().data;
  const history = useQuery({ queryKey: ['checks'], queryFn: () => api<Check[]>('GET', '/checks') });
  if (!me?.profile) return <Loading />;
  const { profile, counts } = me;
  const avoids = profile.sensitivities.length + profile.customSensitivities.length;

  return (
    <Screen wide title={`Hi, ${me.user.name.split(' ')[0]}`}>
      <Split
        left={
          <>
            <View style={s.hero}>
              <Txt kind="title" tint="#FFFFFF">
                Is it right for your skin?
              </Txt>
              <Txt tint={color.onForest}>Scan the barcode, search by name, or paste an ingredient list.</Txt>
              <View style={{ gap: 10, marginTop: 8 }}>
                <Button title="Scan a product" icon="scan" kind="onDark" onPress={() => router.push('/scan')} />
                <Button title="Paste ingredients" icon="add" onPress={() => router.push('/product/new')} style={{ borderColor: '#4F756E' }} />
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Tile icon="saved" title="Saved" detail={counts.saved === 1 ? '1 product' : `${counts.saved} products`} href="/saved" />
              <Tile
                icon="history"
                title="History"
                detail={`${counts.checksThisMonth} ${counts.checksThisMonth === 1 ? 'check' : 'checks'} this month`}
                href="/history"
              />
            </View>

            <Pressable accessibilityRole="button" onPress={() => router.push('/skin-profile')}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt kind="heading">{SKIN_TYPES[profile.skinType].label} skin</Txt>
                  <Txt kind="small">
                    {[
                      profile.concerns.length ? `Goals: ${profile.concerns.map((c) => CONCERNS[c].toLowerCase()).join(', ')}` : 'No goals set',
                      avoids ? `Avoiding ${avoids} ${avoids === 1 ? 'ingredient group' : 'ingredient groups'}` : 'Nothing to avoid',
                    ].join('. ')}
                  </Txt>
                </View>
                <Icon name="next" size={20} tint={color.muted} />
              </Card>
            </Pressable>
          </>
        }
        right={
          <>
            <Txt kind="title">Recent checks</Txt>
            {history.isPending ? (
              <Loading />
            ) : history.error ? (
              <Failed error={history.error} retry={() => history.refetch()} />
            ) : history.data.length ? (
              <View style={{ gap: 10 }}>
                {history.data.slice(0, 4).map((c) => (
                  <ProductRow
                    key={c.id}
                    product={c.product}
                    onPress={() => router.push(`/product/${c.product.id}`)}
                    below={<VerdictPill verdict={c.verdict} score={c.score} />}
                  />
                ))}
              </View>
            ) : (
              <Txt tint={color.muted}>Products you check will show up here.</Txt>
            )}
          </>
        }
      />
    </Screen>
  );
}

const s = StyleSheet.create({
  hero: { backgroundColor: color.forest, borderRadius: 20, padding: 20, gap: 6 },
  tile: { flex: 1, backgroundColor: color.sage, borderRadius: 16, padding: 16, gap: 4 },
});
