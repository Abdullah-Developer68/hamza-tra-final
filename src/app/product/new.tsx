import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/lib/api';
import { CATEGORIES, CATEGORY_KEYS, type Category } from '@/shared/constants';
import { parseIngredients } from '@/shared/parse';
import type { Product } from '@/shared/types';
import { Button, Chip, ErrorText, Field, Screen, Txt } from '@/ui/kit';

export default function NewProduct() {
  const params = useLocalSearchParams<{ barcode?: string; name?: string; brand?: string; category?: Category }>();
  const client = useQueryClient();
  const [name, setName] = useState(params.name ?? '');
  const [brand, setBrand] = useState(params.brand ?? '');
  const [category, setCategory] = useState<Category>(params.category ?? 'moisturizer');
  const [ingredientsText, setIngredients] = useState('');
  const found = parseIngredients(ingredientsText).length;
  const create = useMutation({
    mutationFn: () => api<Product>('POST', '/products', { name, brand, category, ingredientsText, barcode: params.barcode ?? null }),
    onSuccess: (product) => {
      void client.invalidateQueries({ queryKey: ['products'] });
      router.replace(`/product/${product.id}`);
    },
  });

  return (
    <Screen
      back
      title="Check an ingredient list"
      footer={
        <>
          <ErrorText>{create.error?.message}</ErrorText>
          <Button title="Check ingredients" busy={create.isPending} disabled={name.trim().length < 2 || found < 2} onPress={() => create.mutate()} />
        </>
      }>
      <Field label="Product name" value={name} onChangeText={setName} placeholder="For example, Daily Barrier Cream" />
      <Field label="Brand (optional)" value={brand} onChangeText={setBrand} />
      <View style={{ gap: 8 }}>
        <Txt kind="label">Type</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup">
          {CATEGORY_KEYS.map((key) => (
            <Chip key={key} role="radio" label={CATEGORIES[key]} selected={category === key} onPress={() => setCategory(key)} />
          ))}
        </View>
      </View>
      <Field
        label="Ingredients"
        multiline
        value={ingredientsText}
        onChangeText={setIngredients}
        autoCorrect={false}
        placeholder="Aqua, Glycerin, Niacinamide, ..."
        hint={found > 1 ? `${found} ingredients found` : 'Copy them from the packaging or the brand’s website, separated by commas'}
      />
      <Txt kind="small">Only you can see products you add.</Txt>
    </Screen>
  );
}
