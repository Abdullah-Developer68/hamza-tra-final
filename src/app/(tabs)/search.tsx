import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { api } from '@/lib/api';
import { CATEGORIES, CATEGORY_KEYS, type Category } from '@/shared/constants';
import type { ProductSummary } from '@/shared/types';
import { Button, Chip, Failed, Field, Grid, Loading, Message, ProductRow, Screen, Txt } from '@/ui/kit';

export default function Search() {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 450);
    return () => clearTimeout(timer);
  }, [text]);

  const results = useQuery({
    queryKey: ['products', query, category],
    queryFn: () => api<ProductSummary[]>('GET', `/products?q=${encodeURIComponent(query)}&category=${category ?? ''}`),
    placeholderData: keepPreviousData,
  });
  const waiting = results.isPending || results.isPlaceholderData || query !== text.trim();

  return (
    <Screen wide title="Find a product">
      <Field
        label="Product or brand"
        value={text}
        onChangeText={setText}
        placeholder="For example, CeraVe cleanser"
        autoCorrect={false}
        returnKeyType="search"
        inputMode="search"
        onSubmitEditing={() => setQuery(text.trim())}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, marginHorizontal: -20 }}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
        <Chip label="All" role="radio" selected={!category} onPress={() => setCategory(null)} />
        {CATEGORY_KEYS.filter((k) => k !== 'other').map((key) => (
          <Chip key={key} label={CATEGORIES[key]} role="radio" selected={category === key} onPress={() => setCategory(category === key ? null : key)} />
        ))}
      </ScrollView>
      {results.error ? (
        <Failed error={results.error} retry={() => results.refetch()} />
      ) : waiting ? (
        <Loading label={text.trim() ? 'Searching' : undefined} />
      ) : results.data?.length ? (
        <View style={{ gap: 10 }}>
          <Grid>
            {results.data.map((p) => (
              <ProductRow key={p.id} product={p} onPress={() => router.push(`/product/${p.id}`)} />
            ))}
          </Grid>
          <Txt kind="small">Product data from Open Beauty Facts contributors, under the Open Database License.</Txt>
        </View>
      ) : (
        <Message
          icon="search"
          title="No products found"
          body="Check the spelling, or paste the ingredient list from the packaging."
          action={
            <Button title="Paste ingredients" kind="secondary" onPress={() => router.push({ pathname: '/product/new', params: { name: text.trim() } })} />
          }
        />
      )}
    </Screen>
  );
}
