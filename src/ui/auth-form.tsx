import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { DemoButton } from './demo-button';
import { Button, ErrorText, Field, Screen, Txt } from './kit';

export function AuthForm({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const creating = mode === 'sign-up';
  const { start } = useSession();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const submit = useMutation({
    mutationFn: async () => {
      const { token } = await api<{ token: string }>('POST', `/auth/${mode}`, creating ? { name, email, password } : { email, password });
      await start(token);
    },
  });

  return (
    <Screen back title={creating ? 'Create account' : 'Sign in'}>
      <Txt kind="display">{creating ? 'Let’s get to know your skin' : 'Welcome back'}</Txt>
      {creating ? <Field label="Name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" returnKeyType="next" /> : null}
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        keyboardType="email-address"
        returnKeyType="next"
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        hint={creating ? 'At least 8 characters' : undefined}
        autoComplete={creating ? 'new-password' : 'current-password'}
        textContentType={creating ? 'newPassword' : 'password'}
        returnKeyType="go"
        onSubmitEditing={() => submit.mutate()}
      />
      <ErrorText>{submit.error?.message}</ErrorText>
      <Button title={creating ? 'Create account' : 'Sign in'} busy={submit.isPending} onPress={() => submit.mutate()} />
      <Button
        title={creating ? 'I already have an account' : 'Create an account instead'}
        kind="secondary"
        onPress={() => router.replace(creating ? '/sign-in' : '/sign-up')}
      />
      {creating ? null : <DemoButton />}
    </Screen>
  );
}
