import * as SecureStore from 'expo-secure-store';

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'jobsync_token',
  REFRESH_TOKEN: 'jobsync_refresh_token',
  LAST_ACTIVE_AT: 'jobsync_last_active_at',
  READ_MESSAGES: 'jobsync_read_messages',
  EMAIL_VERIFIED: 'jobsync_verified_email',
  PUSH_TOKEN: 'jobsync_push_token',
  BIOMETRIC_ENABLED: 'jobsync_bio_enabled',
  BIOMETRIC_TOKEN: 'jobsync_bio_token',
  THEME: 'jobsync_theme_pref',
  LANGUAGE: 'jobsync_language',
} as const;

export function safeKey(key: string | null | undefined): string {
  if (typeof key !== 'string' || key.trim().length === 0) {
    throw new Error('SecureStore key must be a non-empty string.');
  }
  return key.replace(/[^A-Za-z0-9._-]/g, '_');
}

export async function saveItem(key: string, value: unknown): Promise<void> {
  safeKey(key);
  if (value === null || value === undefined) {
    await removeItem(key);
    return;
  }

  const serialized = typeof value === 'string' ? value : JSON.stringify(value);
  if (serialized === undefined) {
    await removeItem(key);
    return;
  }
  await SecureStore.setItemAsync(safeKey(key), serialized);
}

export async function getItem(key: string): Promise<string | null> {
  return SecureStore.getItemAsync(safeKey(key));
}

export async function removeItem(key: string): Promise<void> {
  await SecureStore.deleteItemAsync(safeKey(key));
}
