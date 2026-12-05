import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const BIO_ENABLED_KEY = 'jobsync_bio_enabled';
const BIO_TOKEN_KEY = 'jobsync_bio_token';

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
    const flag = await SecureStore.getItemAsync(BIO_ENABLED_KEY);
    const token = await SecureStore.getItemAsync(BIO_TOKEN_KEY);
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

  await SecureStore.setItemAsync(BIO_ENABLED_KEY, 'true');
  await SecureStore.setItemAsync(BIO_TOKEN_KEY, currentToken);
  return { ok: true };
}

export async function disableBiometricLogin(): Promise<void> {
  await SecureStore.deleteItemAsync(BIO_ENABLED_KEY);
  await SecureStore.deleteItemAsync(BIO_TOKEN_KEY);
}

export async function authenticateWithBiometrics(): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const status = await getBiometricStatus();
  if (!status.available || !status.enrolled) {
    await disableBiometricLogin();
    return { ok: false, error: status.reason || 'Biometric login is unavailable.' };
  }

  const token = await SecureStore.getItemAsync(BIO_TOKEN_KEY);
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

