import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/lib/api';
import type { ProductSummary } from '@/shared/types';
import { Actions, Button, Failed, Grid, Icon, Loading, Message, ProductRow, Screen, Txt } from '@/ui/kit';
import { color } from '@/ui/theme';

export default function Saved() {
  const saved = useQuery({ queryKey: ['saved'], queryFn: () => api<ProductSummary[]>('GET', '/saved') });
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const items = saved.data ?? [];
  // A product may have been unsaved since it was picked.
  const chosen = picked.filter((id) => items.some((p) => p.id === id));
  const stop = () => {
    setPicking(false);
    setPicked([]);
  };

  return (
    <Screen
      wide
      title="Saved"
      footer={
        items.length < 2 ? undefined : picking ? (
          <Actions>
            <Button
              title={chosen.length < 2 ? 'Choose 2 or 3 products' : `Compare ${chosen.length} products`}
              icon="compare"
              disabled={chosen.length < 2}
              onPress={() => {
                router.push({ pathname: '/compare', params: { ids: chosen.join(',') } });
                stop();
              }}
            />
            <Button title="Cancel" kind="secondary" onPress={stop} />
          </Actions>
        ) : (
          <Button title="Compare products" icon="compare" onPress={() => setPicking(true)} />
        )
      }>
      {saved.isPending ? (
        <Loading />
      ) : saved.error ? (
        <Failed error={saved.error} retry={() => saved.refetch()} />
      ) : items.length ? (
        <View style={{ gap: 10 }}>
          {items.length === 1 ? <Txt tint={color.muted}>Save one more product to compare them.</Txt> : null}
          <Grid>
            {items.map((p) => {
              const on = chosen.includes(p.id);
              return (
                <ProductRow
                  key={p.id}
                  product={p}
                  onPress={() => {
                    if (!picking) router.push(`/product/${p.id}`);
                    else if (on) setPicked(chosen.filter((id) => id !== p.id));
                    else if (chosen.length < 3) setPicked([...chosen, p.id]);
                  }}
                  trailing={
                    picking ? (
                      <View
                        accessibilityLabel={on ? 'Selected' : 'Not selected'}
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 13,
                          borderWidth: 1.5,
                          borderColor: on ? color.teal : '#A9B3AC',
                          backgroundColor: on ? color.teal : undefined,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                        {on ? <Icon name="check" size={16} tint="#FFFFFF" /> : null}
                      </View>
                    ) : undefined
                  }
                />
              );
            })}
          </Grid>
        </View>
      ) : (
        <Message
          icon="saved"
          title="Nothing saved yet"
          body="Tap the bookmark on any product to keep it here and compare it later."
          action={<Button title="Find a product" onPress={() => router.push('/search')} />}
        />
      )}
    </Screen>
  );
}
