import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { ServerConfig, SubsonicClient } from '@/api/subsonic';

const STORAGE_KEY = 'server-config';

const md5 = (s: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.MD5, s);

type AuthState = {
  ready: boolean;
  client: SubsonicClient | null;
  config: ServerConfig | null;
  restore: () => Promise<void>;
  login: (config: ServerConfig) => Promise<void>;
  logout: () => Promise<void>;
};

export const useAuth = create<AuthState>((set) => ({
  ready: false,
  client: null,
  config: null,

  restore: async () => {
    try {
      const raw = await SecureStore.getItemAsync(STORAGE_KEY);
      if (raw) {
        const config: ServerConfig = JSON.parse(raw);
        set({ config, client: await SubsonicClient.create(config, md5) });
      }
    } catch (e) {
      console.warn('Failed to restore server config', e);
    } finally {
      set({ ready: true });
    }
  },

  login: async (config) => {
    const client = await SubsonicClient.create(config, md5);
    await client.ping();
    await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(config));
    set({ config, client });
  },

  logout: async () => {
    await SecureStore.deleteItemAsync(STORAGE_KEY);
    set({ config: null, client: null });
  },
}));

export function getClient(): SubsonicClient {
  const client = useAuth.getState().client;
  if (!client) throw new Error('Not connected to server');
  return client;
}

export function useClient(): SubsonicClient {
  const client = useAuth((s) => s.client);
  if (!client) throw new Error('Not connected to server');
  return client;
}
