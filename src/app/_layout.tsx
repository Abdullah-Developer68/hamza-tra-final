import { IBMPlexSans_400Regular, IBMPlexSans_500Medium, IBMPlexSans_600SemiBold } from '@expo-google-fonts/ibm-plex-sans';
import { Sora_600SemiBold, Sora_700Bold } from '@expo-google-fonts/sora';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { ApiError } from '@/lib/api';
import { SessionProvider, useMe, useSession } from '@/lib/session';
import { Button, Failed, Loading } from '@/ui/kit';
import { color } from '@/ui/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            // Retry dropped connections and server faults, not answers like "not found".
            retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <SessionProvider>
        <StatusBar style="dark" />
        <Navigator />
      </SessionProvider>
    </QueryClientProvider>
  );
}

function Navigator() {
  const [fontsLoaded, fontError] = useFonts({
    Sora_600SemiBold,
    Sora_700Bold,
    IBMPlexSans_400Regular,
    IBMPlexSans_500Medium,
    IBMPlexSans_600SemiBold,
  });
  const { ready, signedIn, end } = useSession();
  const me = useMe();
  const booted = ready && (fontsLoaded || Boolean(fontError));

  useEffect(() => {
    if (booted) SplashScreen.hide();
  }, [booted]);

  if (!booted) return null;
  if (signedIn && !me.data) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg, justifyContent: 'center', paddingVertical: 40 }}>
        {me.error ? (
          <>
            <Failed error={me.error} retry={() => me.refetch()} />
            <Button title="Sign out" kind="secondary" onPress={end} style={{ alignSelf: 'center' }} />
          </>
        ) : (
          <Loading />
        )}
      </View>
    );
  }

  const needsProfile = signedIn && !me.data?.profile;
  const landing = !signedIn ? 'welcome' : needsProfile ? 'onboarding' : '(tabs)';
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={signedIn && !needsProfile} redirectTo={landing}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="product/[id]" />
        <Stack.Screen name="product/new" />
        <Stack.Screen name="compare" />
        <Stack.Screen name="history" />
        <Stack.Screen name="skin-profile" />
        <Stack.Screen name="about" />
      </Stack.Protected>
      <Stack.Protected guard={needsProfile} redirectTo={landing}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn} redirectTo={landing}>
        <Stack.Screen name="welcome" />
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="sign-up" />
      </Stack.Protected>
    </Stack>
  );
}
