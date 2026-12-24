import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { View } from 'react-native';

import { api } from '@/lib/api';
import { confirm } from '@/lib/confirm';
import type { Check } from '@/shared/types';
import { Button, ErrorText, Failed, Grid, Loading, Message, ProductRow, Screen, Txt, VerdictPill } from '@/ui/kit';

const dayLabel = (iso: string) => {
  const date = new Date(iso);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 86_400_000);
  return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
};

export default function History() {
  const client = useQueryClient();
  const history = useQuery({ queryKey: ['checks'], queryFn: () => api<Check[]>('GET', '/checks') });
  const clear = useMutation({
    mutationFn: () => api('DELETE', '/checks'),
    onSuccess: () => {
      client.setQueryData(['checks'], []);
      void client.invalidateQueries({ queryKey: ['me'] });
    },
  });
  const groups = new Map<string, Check[]>();
  for (const check of history.data ?? []) {
    const day = dayLabel(check.checkedAt);
    groups.set(day, [...(groups.get(day) ?? []), check]);
  }

  return (
    <Screen wide back title="History">
      {history.isPending ? (
        <Loading />
      ) : history.error ? (
        <Failed error={history.error} retry={() => history.refetch()} />
      ) : groups.size ? (
        <>
          {[...groups].map(([day, items]) => (
            <View key={day} style={{ gap: 10 }}>
              <Txt kind="heading">{day}</Txt>
              <Grid>
                {items.map((c) => (
                  <ProductRow
                    key={c.id}
                    product={c.product}
                    onPress={() => router.push(`/product/${c.product.id}`)}
                    below={<VerdictPill verdict={c.verdict} score={c.score} />}
                  />
                ))}
              </Grid>
            </View>
          ))}
          <ErrorText>{clear.error?.message}</ErrorText>
          <Button
            title="Clear history"
            kind="danger"
            busy={clear.isPending}
            onPress={() => confirm('Clear your history?', 'This removes every past check. Saved products stay.', 'Clear history', () => clear.mutate())}
          />
        </>
      ) : (
        <Message
          icon="history"
          title="No checks yet"
          body="Every product you check is kept here."
          action={<Button title="Scan a product" onPress={() => router.push('/scan')} />}
        />
      )}
    </Screen>
  );
}
