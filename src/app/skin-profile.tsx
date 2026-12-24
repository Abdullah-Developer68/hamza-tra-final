import { router } from 'expo-router';
import { View } from 'react-native';

import { useMe } from '@/lib/session';
import { Screen, Txt } from '@/ui/kit';
import { ConcernSection, SaveButton, SensitivitySection, SkinTypeSection, useProfileForm } from '@/ui/profile-form';

export default function EditSkinProfile() {
  const form = useProfileForm(useMe().data?.profile ?? null, () => (router.canGoBack() ? router.back() : router.replace('/profile')));
  return (
    <Screen back title="Skin profile" footer={<SaveButton form={form} title="Save changes" />}>
      <View style={{ gap: 12 }}>
        <Txt kind="title">Skin type</Txt>
        <SkinTypeSection form={form} />
      </View>
      <View style={{ gap: 12 }}>
        <Txt kind="title">Goals</Txt>
        <ConcernSection form={form} />
      </View>
      <View style={{ gap: 12 }}>
        <Txt kind="title">Ingredients to avoid</Txt>
        <SensitivitySection form={form} />
      </View>
    </Screen>
  );
}
