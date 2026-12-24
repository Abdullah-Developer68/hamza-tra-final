import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';
import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';
import { Platform } from 'react-native';

import type { Me } from '@/shared/types';
import { api, onUnauthorized, setToken } from './api';

const KEY = 'dermawise.session';
const store = {
  read: async () => (Platform.OS === 'web' ? localStorage.getItem(KEY) : SecureStore.getItemAsync(KEY)),
  write: async (value: string | null) => {
    if (Platform.OS === 'web') return value ? localStorage.setItem(KEY, value) : localStorage.removeItem(KEY);
    return value ? SecureStore.setItemAsync(KEY, value) : SecureStore.deleteItemAsync(KEY);
  },
};

type Session = { ready: boolean; signedIn: boolean; start: (token: string) => Promise<void>; end: () => Promise<void> };
const SessionContext = createContext<Session | null>(null);

export function useSession() {
  const value = use(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const client = useQueryClient();
  const [state, setState] = useState({ ready: false, signedIn: false });

  useEffect(() => {
    const apply = (token: string | null) => {
      setToken(token);
      setState({ ready: true, signedIn: Boolean(token) });
    };
    onUnauthorized(() => {
      apply(null);
      client.clear();
      void store.write(null);
    });
    store.read().then(apply, () => apply(null));
  }, [client]);

  const start = async (token: string) => {
    client.clear();
    setToken(token);
    await store.write(token);
    setState({ ready: true, signedIn: true });
  };
  const end = async () => {
    // Leave even if the server cannot be reached.
    await api('POST', '/auth/sign-out').catch(() => {});
    setToken(null);
    await store.write(null);
    setState({ ready: true, signedIn: false });
    client.clear();
  };

  return <SessionContext value={{ ...state, start, end }}>{children}</SessionContext>;
}

export const useMe = () => {
  const { signedIn } = useSession();
  return useQuery({ queryKey: ['me'], queryFn: () => api<Me>('GET', '/me'), enabled: signedIn });
};
