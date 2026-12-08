import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { api } from './api';
import { showAlert } from './feedback';
import { brand } from './theme';

const PUSH_TOKEN_KEY = 'jobsync_push_token';
let memPushToken: string | null = null;

// Show notifications as a banner while the app is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: brand.navy900,
    });
  } catch {
    // non-fatal
  }
}

async function savePushToken(token: string | null): Promise<void> {
  memPushToken = token;
  if (Platform.OS === 'web') return;
  try {
    if (token) await SecureStore.setItemAsync(PUSH_TOKEN_KEY, token);
    else await SecureStore.deleteItemAsync(PUSH_TOKEN_KEY);
  } catch {
    // non-fatal
  }
}

async function loadPushToken(): Promise<string | null> {
  if (memPushToken) return memPushToken;
  if (Platform.OS === 'web') return null;
  try {
    memPushToken = await SecureStore.getItemAsync(PUSH_TOKEN_KEY);
    return memPushToken;
  } catch {
    return null;
  }
}

function askPermissionWithExplanation(): Promise<boolean> {
  return new Promise((resolve) => {
    showAlert({
      type: 'info',
      title: 'Job Alerts & Messages',
      message: 'Allow notifications so GoJobSync can alert you when companies post new jobs or HR sends a message.',
      primaryText: 'Allow',
      onPrimary: () => resolve(true),
      secondaryText: 'Not now',
      onSecondary: () => resolve(false),
      dismissible: false,
    });
  });
}

export async function registerForPushNotificationsAfterLogin(): Promise<void> {
  try {
    if (Platform.OS === 'web' || !Device.isDevice) return;

    await ensureAndroidChannel();

    const existing = await Notifications.getPermissionsAsync();
    let finalStatus = existing.status;

    if (finalStatus !== 'granted') {
      const agreed = await askPermissionWithExplanation();
      if (!agreed) return;
      const req = await Notifications.requestPermissionsAsync();
      finalStatus = req.status;
    }

    if (finalStatus !== 'granted') return;

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      (Constants as any).easConfig?.projectId;
    if (!projectId) return;

    const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
    const pushToken = tokenRes?.data;
    if (!pushToken) return;

    await savePushToken(pushToken);
    await api('/api/mobile/v1/devices', {
      method: 'POST',
      body: { token: pushToken, platform: Platform.OS },
    });
  } catch {
    // Never crash or show an error if permission denied, no token, or endpoint fails (404/500)
  }
}

export async function unregisterPushTokenBeforeLogout(): Promise<void> {
  try {
    if (Platform.OS === 'web') return;
    const token = await loadPushToken();
    if (!token) return;
    await api(`/api/mobile/v1/devices?token=${encodeURIComponent(token)}`, {
      method: 'DELETE',
    }).catch(() => {});
    await savePushToken(null);
  } catch {
    // non-fatal
  }
}

export function routeFromNotificationData(
  router: { push: (href: any) => void },
  data: Record<string, unknown> | undefined
): void {
  if (!data) return;
  const type = String(data.type || '').toLowerCase();
  if (type === 'job' && data.jobId) {
    router.push(`/job/${String(data.jobId)}`);
    return;
  }
  if (type === 'message') {
    router.push('/messages');
    return;
  }
  router.push('/applications');
}

