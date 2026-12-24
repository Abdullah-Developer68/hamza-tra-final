import { useState } from 'react';
import { View } from 'react-native';

import { useMe, useSession } from '@/lib/session';
import { DISCLAIMER } from '@/shared/constants';
import { Actions, Button, Screen, Txt } from '@/ui/kit';
import { ConcernSection, SaveButton, SensitivitySection, SkinTypeSection, useProfileForm } from '@/ui/profile-form';
import { color } from '@/ui/theme';

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const form = useProfileForm(null);
  const { end } = useSession();
  const name = useMe().data?.user.name.split(' ')[0];

  const steps = [
    {
      title: `Hi ${name ?? 'there'}, what is your skin like?`,
      body: 'Pick the closest match. You can change it later.',
      view: <SkinTypeSection form={form} />,
    },
    { title: 'What would you like to improve?', body: 'Choose as many as you like, or skip this step.', view: <ConcernSection form={form} /> },
    { title: 'Is there anything your skin reacts to?', body: 'We flag every product that contains these.', view: <SensitivitySection form={form} /> },
  ];
  const current = steps[step];
  const last = step === steps.length - 1;

  return (
    <Screen
      key={step}
      footer={
        <Actions>
          {last ? (
            <SaveButton form={form} title="Finish setup" />
          ) : (
            <Button title="Continue" disabled={step === 0 && !form.draft.skinType} onPress={() => setStep(step + 1)} />
          )}
          <Button title={step ? 'Back' : 'Sign out'} kind="secondary" onPress={() => (step ? setStep(step - 1) : end())} />
        </Actions>
      }>
      <View accessible accessibilityLabel={`Step ${step + 1} of ${steps.length}`} style={{ flexDirection: 'row', gap: 6 }}>
        {steps.map((_, i) => (
          <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i <= step ? color.teal : color.line }} />
        ))}
      </View>
      <View style={{ gap: 6 }}>
        <Txt kind="display">{current.title}</Txt>
        <Txt tint={color.muted}>{current.body}</Txt>
      </View>
      {current.view}
      {last ? <Txt kind="small">{DISCLAIMER}</Txt> : null}
    </Screen>
  );
}
