import Constants from 'expo-constants';
import { api } from './api';

export type AppUpdateInfo = {
  hasUpdate: boolean;
  currentVersion: string;
  currentVersionCode: number;
  latestVersion: string;
  latestVersionCode: number;
  apkUrl: string;
  releaseNotes: string;
};

let cachedUpdateInfo: AppUpdateInfo | null = null;
let dismissedVersionKey: string | null = null;

export function getInstalledAppVersion() {
  const currentVersion = Constants.expoConfig?.version || '1.0.0';
  const currentVersionCode = Number(Constants.expoConfig?.android?.versionCode || 1);
  return { currentVersion, currentVersionCode };
}

function isNewerSemver(latest: string, current: string): boolean {
  const a = latest.split('.').map((n) => parseInt(n, 10) || 0);
  const b = current.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] || 0) > (b[i] || 0)) return true;
    if ((a[i] || 0) < (b[i] || 0)) return false;
  }
  return false;
}

export async function checkForAppUpdate(force = false): Promise<AppUpdateInfo> {
  if (cachedUpdateInfo && !force) return cachedUpdateInfo;
  const { currentVersion, currentVersionCode } = getInstalledAppVersion();
  const info = await api<{
    latestVersion?: string;
    latestVersionCode?: number;
    apkUrl?: string;
    releaseNotes?: string;
  }>('/api/mobile/app-version');

  const latestVersion = (info.latestVersion || currentVersion).trim();
  const latestVersionCode = Number(info.latestVersionCode || currentVersionCode);
  const apkUrl = (info.apkUrl || '').trim();
  const releaseNotes = (
    info.releaseNotes ||
    'A new version of GoJobSync with new features is ready. Download and install the APK to update your app.'
  ).trim();

  const hasNewer =
    latestVersionCode > currentVersionCode ||
    isNewerSemver(latestVersion, currentVersion);

  const result: AppUpdateInfo = {
    hasUpdate: Boolean(hasNewer && apkUrl),
    currentVersion,
    currentVersionCode,
    latestVersion,
    latestVersionCode,
    apkUrl,
    releaseNotes,
  };
  cachedUpdateInfo = result;
  return result;
}

export function isUpdatePopupDismissed(info: AppUpdateInfo | null): boolean {
  if (!info?.hasUpdate) return true;
  return dismissedVersionKey === `${info.latestVersion}:${info.latestVersionCode}`;
}

export function dismissUpdatePopup(info: AppUpdateInfo | null): void {
  if (!info) return;
  dismissedVersionKey = `${info.latestVersion}:${info.latestVersionCode}`;
}

