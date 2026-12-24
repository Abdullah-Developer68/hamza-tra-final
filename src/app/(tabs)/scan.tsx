import { useMutation } from '@tanstack/react-query';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { api, ApiError } from '@/lib/api';
import type { ProductSummary } from '@/shared/types';
import { Button, Card, ErrorText, Field, IconButton, Loading, Message, Screen, Txt } from '@/ui/kit';
import { useLayout } from '@/ui/layout';
import { color } from '@/ui/theme';

export default function Scan() {
  const [permission, requestPermission] = useCameraPermissions();
  const { height } = useLayout();
  const [focused, setFocused] = useState(false);
  const [torch, setTorch] = useState(false);
  const [typed, setTyped] = useState('');
  // The camera reports the same barcode many times a second; act on the first one only.
  const locked = useRef(false);

  const lookup = useMutation({
    mutationFn: (code: string) => api<ProductSummary>('GET', `/products/barcode/${encodeURIComponent(code)}`),
    onSuccess: (product) => router.push(`/product/${product.id}`),
  });
  const { reset, mutate } = lookup;
  const find = (code: string) => {
    if (locked.current || !code.trim()) return;
    locked.current = true;
    mutate(code.trim(), {
      onError: () => {
        if (!permission?.granted) locked.current = false;
      },
    });
  };
  const again = () => {
    reset();
    locked.current = false;
  };

  // Only one camera preview can run at a time, so stop it when this tab is hidden.
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      locked.current = false;
      reset();
      return () => {
        setFocused(false);
        setTorch(false);
      };
    }, [reset]),
  );

  const missing = lookup.error instanceof ApiError && lookup.error.status === 404;
  return (
    <Screen title="Scan a barcode">
      {missing ? (
        <Card>
          <Message
            icon="search"
            title="Not in the database yet"
            body={`We could not find ${lookup.variables}. You can still check it by entering the ingredient list.`}
            action={
              <View style={{ gap: 10, alignSelf: 'stretch' }}>
                <Button title="Enter ingredients" onPress={() => router.push({ pathname: '/product/new', params: { barcode: lookup.variables } })} />
                <Button title="Scan another" kind="secondary" onPress={again} />
              </View>
            }
          />
        </Card>
      ) : (
        <View style={[s.frame, { height: Math.max(230, Math.min(360, height * 0.55)) }]}>
          {permission?.granted ? (
            <>
              {focused ? (
                <CameraView
                  style={StyleSheet.absoluteFill}
                  facing="back"
                  enableTorch={torch}
                  barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
                  onBarcodeScanned={lookup.isPending || lookup.isError ? undefined : ({ data }) => find(data)}
                />
              ) : null}
              <View pointerEvents="none" style={s.guide} />
              <View style={s.torch}>
                <IconButton icon="light" label="Flashlight" active={torch} onPress={() => setTorch(!torch)} />
              </View>
              {lookup.isPending ? (
                <View style={s.busy}>
                  <Loading label="Looking it up" />
                </View>
              ) : null}
            </>
          ) : (
            <Message
              icon="scan"
              title="Use your camera"
              body={
                permission && !permission.canAskAgain
                  ? 'Camera access is off. Turn it on in your device settings, or type the number below.'
                  : 'DermaWise needs the camera to read barcodes. Nothing is recorded.'
              }
              action={permission?.canAskAgain === false ? undefined : <Button title="Allow camera" onPress={requestPermission} />}
            />
          )}
        </View>
      )}
      {lookup.error && !missing ? (
        <>
          <ErrorText>{lookup.error.message}</ErrorText>
          <Button title="Try again" kind="secondary" onPress={again} />
        </>
      ) : null}
      <Txt kind="heading" style={{ marginTop: 4 }}>
        Barcode won’t scan?
      </Txt>
      <Field
        label="Barcode number"
        value={typed}
        onChangeText={setTyped}
        inputMode="numeric"
        placeholder="3337875597197"
        returnKeyType="search"
        onSubmitEditing={() => {
          again();
          find(typed);
        }}
      />
      <Button
        title="Look up"
        kind="secondary"
        busy={lookup.isPending}
        disabled={!typed.trim()}
        onPress={() => {
          again();
          find(typed);
        }}
      />
    </Screen>
  );
}

const s = StyleSheet.create({
  frame: { borderRadius: 20, overflow: 'hidden', backgroundColor: color.sage, justifyContent: 'center' },
  guide: { alignSelf: 'center', width: '74%', height: 130, borderWidth: 3, borderColor: '#FFFFFF', borderRadius: 16 },
  torch: { position: 'absolute', right: 14, bottom: 14 },
  busy: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(242,244,237,0.9)' },
});
