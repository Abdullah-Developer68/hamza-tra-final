import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Txt } from '@/ui/kit';
import { color, MAX_WIDTH } from '@/ui/theme';

export default function Welcome() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: color.forest }}>
      <Image source={require('@/assets/images/welcome.jpg')} style={{ flex: 1 }} contentFit="cover" accessibilityLabel="Skincare bottles, a plant and folded towels" />
      <View style={[s.panel, { paddingBottom: insets.bottom + 28 }]}>
        <Txt kind="strong" tint={color.onForest}>DermaWise AI</Txt>
        <Txt kind="display" tint="#FFFFFF" style={{ fontSize: 34, lineHeight: 41 }}>Know your skin.{'\n'}Choose smarter.</Txt>
        <Txt tint={color.onForest}>Scan a product and see how its ingredients fit your skin before you buy it.</Txt>
        <View style={{ gap: 10, marginTop: 14 }}>
          <Button title="Create account" kind="onDark" onPress={() => router.push('/sign-up')} />
          <Button title="Sign in" onPress={() => router.push('/sign-in')} style={{ borderColor: '#4F756E' }} />
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  panel: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 24, paddingTop: 28, gap: 10 },
});
