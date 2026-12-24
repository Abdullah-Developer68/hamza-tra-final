import { View } from 'react-native';

import { useMe } from '@/lib/session';
import { DISCLAIMER } from '@/shared/constants';
import { Screen, Txt } from '@/ui/kit';

const Part = ({ title, body }: { title: string; body: string }) => (
  <View style={{ gap: 4 }}>
    <Txt kind="heading">{title}</Txt>
    <Txt>{body}</Txt>
  </View>
);

export default function About() {
  const ai = useMe().data?.aiEnabled;
  return (
    <Screen back title="How scoring works">
      <Part
        title="Your sensitivities come first"
        body="If a product contains anything you asked to avoid, the result is always Avoid. No benefit can outweigh it."
      />
      <Part
        title="Then your skin and goals"
        body="Every product starts at 75. Ingredients that support your goals add points. Common irritants and ingredients that rarely suit your skin type take points away. Each result lists every step."
      />
      <Part
        title="What we don’t recognize, we say"
        body="Ingredients missing from our database are never scored. If we recognize fewer than 4 in 10, you get no score at all."
      />
      <Part
        title="What we can’t see"
        body="Labels rarely give exact amounts, so a strong active and a trace of it can look alike. Skin also varies from person to person. Always patch test."
      />
      <Part
        title="Where AI fits in"
        body={
          ai
            ? 'Fixed rules decide every result. AI only puts it into words when you tap Explain this result. Your skin type, goals and ingredients to avoid are sent to Anthropic’s Claude for that, without your name or email.'
            : 'Fixed rules decide every result and write the explanations. No information is sent to an AI service.'
        }
      />
      <Part title="No paid placement" body="Alternatives are ranked by how well they fit your profile. Brands cannot pay to change a result." />
      <Part
        title="Product data"
        body="Products come from Open Beauty Facts, a free database built by volunteers. It can be out of date, so compare with the packaging."
      />
      <Txt kind="small">{DISCLAIMER}</Txt>
    </Screen>
  );
}
