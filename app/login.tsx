import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Field, GradientHeader, ScreenBackground } from '../components/ui';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { getBiometricStatus, isBiometricLoginEnabled } from '../lib/biometrics';
import { showAlert, showRequestErrorAlert, showToast } from '../lib/feedback';
import { useTheme } from '../lib/theme';

export default function Login() {
  const { login, verify2FA, loginWithBiometrics } = useAuth();
  const router = useRouter();
  const { colors, brand, radius, spacing, typography, shadows, fontFamily } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  // Biometric state
  const [bioReady, setBioReady] = useState(false);
  const [bioLabel, setBioLabel] = useState('Biometrics');

  // 2FA OTP state
  const [twoFactorState, setTwoFactorState] = useState<{
    candidateId: string;
    maskedEmail: string;
  } | null>(null);
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const showUnexpectedLoginError = (error: unknown) => {
    console.error('Login failed due to an unexpected error.', error);
    showAlert({
      type: 'error',
      title: 'Login failed',
      message: 'Something went wrong. Please try again.',
    });
  };

  useEffect(() => {
    Promise.all([isBiometricLoginEnabled(), getBiometricStatus()]).then(([enabled, status]) => {
      if (enabled && status.available && status.enrolled) {
        setBioReady(true);
        setBioLabel(status.label);
      }
    });
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const submit = async () => {
    if (!email || !password) {
      return showAlert({
        type: 'warning',
        title: 'Missing details',
        message: 'Enter your email and password to sign in.',
      });
    }
    setBusy(true);
    try {
      const res = await login(email, password);
      if (res.requires2FA) {
        setTwoFactorState({ candidateId: res.candidateId, maskedEmail: res.maskedEmail });
        setCooldown(res.cooldownSeconds);
        return;
      }
      if (!res.emailVerified) {
        router.replace({ pathname: '/verify-email', params: { email: res.email } });
        return;
      }
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (e: any) {
      if (e instanceof ApiError && e.code === 'EMAIL_NOT_VERIFIED') {
        router.replace({ pathname: '/verify-email', params: { email } });
      } else if (e instanceof ApiError && (e.status === 401 || e.status === 400)) {
        showAlert({
          type: 'error',
          title: 'Login failed',
          message: 'The email or password is incorrect.',
          primaryText: 'Try again',
          secondaryText: 'Forgot password?',
          onSecondary: () => router.push('/forgot-password'),
        });
      } else {
        showUnexpectedLoginError(e);
      }
    } finally {
      setBusy(false);
    }
  };

  const submitOtp = async () => {
    if (!twoFactorState) return;
    if (!/^\d{6}$/.test(otp.trim())) {
      return showAlert({
        type: 'warning',
        title: 'Invalid code',
        message: 'Enter the 6-digit verification code sent to your email.',
      });
    }
    setBusy(true);
    try {
      const result = await verify2FA(twoFactorState.candidateId, otp);
      if (!result.emailVerified) {
        router.replace({ pathname: '/verify-email', params: { email: result.email } });
        return;
      }
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (e: any) {
      if (e instanceof ApiError) {
        showRequestErrorAlert(e, { title: 'Verification failed', onRetry: submitOtp });
      } else {
        showUnexpectedLoginError(e);
      }
    } finally {
      setBusy(false);
    }
  };

  const resendOtp = async () => {
    if (!twoFactorState || cooldown > 0) return;
    setBusy(true);
    try {
      const res = await api<{ cooldownSeconds: number }>('/api/mobile/auth/verify-2fa', {
        method: 'POST',
        body: { candidateId: twoFactorState.candidateId, action: 'resend' },
      });
      setCooldown(res.cooldownSeconds || 60);
      showToast({
        type: 'success',
        title: 'Code sent',
        message: `A new verification code was sent to ${twoFactorState.maskedEmail}.`,
      });
    } catch (e: any) {
      showRequestErrorAlert(e, { title: 'Could not resend', onRetry: resendOtp });
    } finally {
      setBusy(false);
    }
  };

  const handleBiometricLogin = async () => {
    setBusy(true);
    try {
      const result = await loginWithBiometrics();
      if (!result.emailVerified) {
        router.replace({ pathname: '/verify-email', params: { email: result.email } });
        return;
      }
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (e: any) {
      if (e instanceof ApiError) {
        showRequestErrorAlert(e, { title: 'Biometric login failed' });
      } else {
        showUnexpectedLoginError(e);
      }
      setBioReady(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenBackground>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: 'transparent' }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingBottom: spacing.xxxl }}
          keyboardShouldPersistTaps="handled"
        >
          <GradientHeader style={{ paddingBottom: spacing.xxxl + 12 }}>
            <Pressable
              onPress={() => router.back()}
              hitSlop={8}
              style={styles.closeBtn}
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={22} color="#FFFFFF" />
            </Pressable>
            <Text style={[typography.caption, { color: brand.lightBlue300, fontFamily: fontFamily.bold }]}>
              GOJOBSYNC
            </Text>
            <Text style={[typography.display, { color: '#FFFFFF', marginTop: 4 }]}>
              {twoFactorState ? 'Two-Factor Verification' : 'Welcome back'}
            </Text>
            <Text style={[typography.body, { color: brand.lightBlue100, marginTop: spacing.xs }]}>
              {twoFactorState
                ? `Enter the 6-digit code sent to ${twoFactorState.maskedEmail}`
                : 'Log in to apply and track your applications.'}
            </Text>
          </GradientHeader>

          <View
            style={[
              shadows.elevated,
              {
                backgroundColor: colors.surface,
                marginHorizontal: spacing.lg,
                marginTop: -24,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: colors.border,
                padding: spacing.xl,
              },
            ]}
          >
            {twoFactorState ? (
              <>
                <Field
                  label="6-Digit Verification Code"
                  value={otp}
                  onChangeText={setOtp}
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="123456"
                />
                <View style={{ marginTop: spacing.sm, gap: spacing.md }}>
                  <Button title="Verify & Sign In" onPress={submitOtp} loading={busy} icon="shield-checkmark-outline" />
                  <Button
                    title={cooldown > 0 ? `Resend code (${cooldown}s)` : 'Resend code'}
                    variant="outline"
                    disabled={cooldown > 0 || busy}
                    onPress={resendOtp}
                  />
                  <Button
                    title="Back to Email & Password"
                    variant="lightBlueOutline"
                    onPress={() => {
                      setTwoFactorState(null);
                      setOtp('');
                    }}
                  />
                </View>
              </>
            ) : (
              <>
                <Field
                  label="Email"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                  placeholder="you@example.com"
                />
                <Field
                  label="Password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoComplete="password"
                  placeholder="Enter your password"
                  rightElement={
                    <Pressable
                      onPress={() => setShowPassword((s) => !s)}
                      hitSlop={8}
                      style={styles.eyeBtn}
                      accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                    >
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color={colors.textSecondary}
                      />
                    </Pressable>
                  }
                />
                <View style={{ alignItems: 'flex-end', marginTop: -4, marginBottom: spacing.xs }}>
                  <Pressable onPress={() => router.push('/forgot-password')} hitSlop={8}>
                    <Text
                      style={[
                        typography.caption,
                        { color: colors.primaryDark, fontFamily: fontFamily.semibold },
                      ]}
                    >
                      Forgot Password?
                    </Text>
                  </Pressable>
                </View>
                <View style={{ marginTop: spacing.sm, gap: spacing.md }}>
                  <Button title="Log in" onPress={submit} loading={busy} icon="log-in-outline" />
                  {bioReady ? (
                    <Button
                      title={`Sign in with ${bioLabel}`}
                      variant="lightBlueOutline"
                      icon="finger-print-outline"
                      onPress={handleBiometricLogin}
                      disabled={busy}
                    />
                  ) : null}
                  <Button
                    title="Create a new account"
                    variant="outline"
                    onPress={() => router.replace('/register')}
                  />
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-end',
  },
  eyeBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
