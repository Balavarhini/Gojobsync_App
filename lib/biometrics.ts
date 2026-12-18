import * as LocalAuthentication from 'expo-local-authentication';
import { getItem, removeItem, saveItem, STORAGE_KEYS } from './secureStorage';

export type BiometricStatus = {
  available: boolean;
  enrolled: boolean;
  label: string;
  reason?: string;
};

export async function getBiometricStatus(): Promise<BiometricStatus> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) {
      return {
        available: false,
        enrolled: false,
        label: 'Unavailable',
        reason: 'This device does not have biometric hardware.',
      };
    }

    const enrolled = await LocalAuthentication.isEnrolledAsync();
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();

    let label = 'Device biometrics';
    if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      label = 'Face ID / Face Recognition';
    } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      label = 'Fingerprint';
    } else if (types.includes(LocalAuthentication.AuthenticationType.IRIS)) {
      label = 'Iris';
    }

    if (!enrolled) {
      return {
        available: true,
        enrolled: false,
        label,
        reason: `No ${label} is enrolled in your device settings.`,
      };
    }

    return { available: true, enrolled: true, label };
  } catch {
    return {
      available: false,
      enrolled: false,
      label: 'Unavailable',
      reason: 'Could not check biometric availability on this device.',
    };
  }
}

export async function isBiometricLoginEnabled(): Promise<boolean> {
  try {
    const flag = await getItem(STORAGE_KEYS.BIOMETRIC_ENABLED);
    const token = await getItem(STORAGE_KEYS.BIOMETRIC_TOKEN);
    return flag === 'true' && Boolean(token);
  } catch {
    return false;
  }
}

export async function enableBiometricLogin(currentToken: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const status = await getBiometricStatus();
  if (!status.available) return { ok: false, error: status.reason || 'Biometrics unavailable.' };
  if (!status.enrolled) return { ok: false, error: status.reason || 'No biometrics enrolled on device.' };

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: `Enable ${status.label} for GoJobSync`,
    cancelLabel: 'Cancel',
    disableDeviceFallback: false,
  });

  if (!result.success) {
    return { ok: false, error: 'Biometric authentication was cancelled or failed.' };
  }

  await saveItem(STORAGE_KEYS.BIOMETRIC_ENABLED, 'true');
  await saveItem(STORAGE_KEYS.BIOMETRIC_TOKEN, currentToken);
  return { ok: true };
}

export async function disableBiometricLogin(): Promise<void> {
  await removeItem(STORAGE_KEYS.BIOMETRIC_ENABLED);
  await removeItem(STORAGE_KEYS.BIOMETRIC_TOKEN);
}

export async function authenticateWithBiometrics(): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const status = await getBiometricStatus();
  if (!status.available || !status.enrolled) {
    await disableBiometricLogin();
    return { ok: false, error: status.reason || 'Biometric login is unavailable.' };
  }

  const token = await getItem(STORAGE_KEYS.BIOMETRIC_TOKEN);
  if (!token) {
    await disableBiometricLogin();
    return { ok: false, error: 'No saved biometric session. Please log in with email and password.' };
  }

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: `Sign in to GoJobSync with ${status.label}`,
    cancelLabel: 'Use Password',
    disableDeviceFallback: false,
  });

  if (!result.success) {
    return { ok: false, error: 'Biometric verification failed.' };
  }

  return { ok: true, token };
}

/** Prompts device biometrics or PIN when unlocking the app (open or >5m background). */
export async function promptAppLock(): Promise<boolean> {
  const status = await getBiometricStatus();
  if (!status.available || !status.enrolled) return true;
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: `Unlock GoJobSync with ${status.label}`,
    cancelLabel: 'Cancel',
    disableDeviceFallback: false,
  });
  return result.success;
}

