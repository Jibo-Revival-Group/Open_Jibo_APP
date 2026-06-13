import * as SecureStore from 'expo-secure-store';
import {AccountInfo} from '../api/jiboApi';

const KEY = 'jibo_session_v1';

type Session = {
  account: AccountInfo;
  serverUrl: string;
};

export async function saveSession(account: AccountInfo, serverUrl: string): Promise<void> {
  const payload: Session = {account, serverUrl};
  await SecureStore.setItemAsync(KEY, JSON.stringify(payload));
}

export async function loadSession(): Promise<Session | null> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Session>;
    if (!parsed.account?.id || !parsed.serverUrl) return null;
    return parsed as Session;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
}
