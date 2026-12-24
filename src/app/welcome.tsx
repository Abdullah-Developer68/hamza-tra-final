import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DemoButton } from '@/ui/demo-button';
import { Button, Txt } from '@/ui/kit';
import { useLayout } from '@/ui/layout';
import { color, MAX_WIDTH } from '@/ui/theme';

export default function Welcome() {
  const insets = useSafeAreaInsets();
  const { rail, short } = useLayout();
  return (
    <View style={{ flex: 1, flexDirection: rail ? 'row' : 'column', backgroundColor: color.forest }}>
      <Image
        source={require('@/assets/images/welcome.jpg')}
        style={{ flex: 1, minHeight: 110 }}
        contentFit="cover"
        accessibilityLabel="Skincare bottles, a plant and folded towels"
      />
      <ScrollView
        style={rail ? { flex: 1 } : { flexGrow: 0, flexShrink: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          width: '100%',
          maxWidth: rail ? 520 : MAX_WIDTH,
          alignSelf: 'center',
          gap: short ? 6 : 10,
          paddingHorizontal: rail ? 36 : 24,
          paddingTop: short ? 16 : 24,
          paddingBottom: insets.bottom + (short ? 16 : 24),
        }}>
        <Txt kind="strong" tint={color.onForest}>
          DermaWise AI
        </Txt>
        <Txt kind="display" tint="#FFFFFF" style={short ? { fontSize: 26, lineHeight: 32 } : { fontSize: 34, lineHeight: 41 }}>
          Know your skin.{'\n'}Choose smarter.
        </Txt>
        <Txt tint={color.onForest}>Scan a product and see how its ingredients fit your skin before you buy it.</Txt>
        <View style={{ gap: 10, marginTop: short ? 6 : 14 }}>
          <Button title="Create account" kind="onDark" onPress={() => router.push('/sign-up')} />
          <Button title="Sign in" onPress={() => router.push('/sign-in')} style={{ borderColor: '#4F756E' }} />
          <DemoButton onDark />
        </View>
      </ScrollView>
    </View>
  );
}
