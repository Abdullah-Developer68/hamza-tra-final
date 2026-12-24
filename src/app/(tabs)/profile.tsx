import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { View } from 'react-native';

import { api } from '@/lib/api';
import { confirm } from '@/lib/confirm';
import { useMe, useSession } from '@/lib/session';
import { CONCERNS, DISCLAIMER, SENSITIVITIES, SKIN_TYPES } from '@/shared/constants';
import { Button, Card, ErrorText, Loading, Screen, Txt } from '@/ui/kit';
import { color } from '@/ui/theme';

const Row = ({ label, value }: { label: string; value: string }) => (
  <View style={{ gap: 2 }}>
    <Txt kind="small">{label}</Txt>
    <Txt kind="strong">{value}</Txt>
  </View>
);

export default function Profile() {
  const me = useMe().data;
  const { end } = useSession();
  const remove = useMutation({
    mutationFn: async () => {
      await api('DELETE', '/me');
      await end();
    },
  });
  if (!me?.profile) return <Loading />;
  const { profile, user } = me;
  const avoids = [...profile.sensitivities.map((k) => SENSITIVITIES[k].label), ...profile.customSensitivities];

  return (
    <Screen title="Profile">
      <View>
        <Txt kind="heading">{user.name}</Txt>
        <Txt tint={color.muted}>{user.email}</Txt>
      </View>
      <Card style={{ gap: 14 }}>
        <Row label="Skin type" value={SKIN_TYPES[profile.skinType].label} />
        <Row label="Goals" value={profile.concerns.map((c) => CONCERNS[c]).join(', ') || 'None set'} />
        <Row label="Avoiding" value={avoids.join(', ') || 'Nothing'} />
        <Button title="Edit skin profile" onPress={() => router.push('/skin-profile')} />
      </Card>
      <Button title="How scoring works" kind="secondary" onPress={() => router.push('/about')} />
      <Button title="Sign out" kind="secondary" onPress={end} />
      <Button
        title="Delete account"
        kind="danger"
        busy={remove.isPending}
        onPress={() =>
          confirm(
            'Delete your account?',
            'Your skin profile, history, saved products and products you added will be permanently removed.',
            'Delete account',
            () => remove.mutate(),
          )
        }
      />
      <ErrorText>{remove.error?.message}</ErrorText>
      <Txt kind="small">{DISCLAIMER}</Txt>
    </Screen>
  );
}
