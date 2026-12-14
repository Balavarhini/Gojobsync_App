import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
import { Button, Field, GradientHeader, ScreenBackground } from '../components/ui';
import { api } from '../lib/api';
import { showAlert, showRequestErrorAlert, showToast } from '../lib/feedback';
import { useTheme } from '../lib/theme';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; cooldown?: string }>();
  const { colors, radius, spacing, typography, shadows, fontFamily } = useTheme();

  const [email, setEmail] = useState(params.email || '');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [cooldown, setCooldown] = useState(Number(params.cooldown || 0) || 0);
  const [resending, setResending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const resendOtp = async () => {
    const clean = email.trim().toLowerCase();
    if (!clean || !clean.includes('@')) {
      showAlert({
        type: 'warning',
        title: 'Invalid email',
        message: 'Enter your registered email address first.',
      });
      return;
    }
    if (cooldown > 0 || resending) return;
    setResending(true);
    try {
      const res = await api<{ ok?: boolean; cooldownSeconds?: number }>(
        '/api/candidate-auth/forgot-password',
        { method: 'POST', body: { email: clean } }
      );
      setCooldown(res?.cooldownSeconds || 60);
      showToast({
        type: 'success',
        title: 'Code sent',
        message: `A new 6-digit code was sent to ${clean}.`,
      });
    } catch (e: any) {
      showRequestErrorAlert(e, { title: 'Could not resend code', onRetry: resendOtp });
    } finally {
      setResending(false);
    }
  };

  const submit = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      showAlert({
        type: 'warning',
        title: 'Email required',
        message: 'Enter your registered email address.',
      });
      return;
    }
    if (!/^\d{6}$/.test(otp.trim())) {
      showAlert({
        type: 'warning',
        title: 'Invalid code',
        message: 'Enter the 6-digit verification code sent to your email.',
      });
      return;
    }
    if (
      newPassword.length < 8 ||
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/\d/.test(newPassword) ||
      !/[^A-Za-z0-9]/.test(newPassword)
    ) {
      showAlert({
        type: 'warning',
        title: 'Weak password',
        message:
          'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      showAlert({
        type: 'warning',
        title: 'Mismatch',
        message: 'New password and confirm password do not match.',
      });
      return;
    }

    setBusy(true);
    try {
      await api('/api/candidate-auth/reset-password', {
        method: 'POST',
        body: { email: cleanEmail, otp: otp.trim(), newPassword, confirmPassword },
      });
      setDone(true);
    } catch (e: any) {
      showRequestErrorAlert(e, {
        title: 'Reset failed',
        fallbackMessage: 'Invalid or expired verification code. Please try again.',
        onRetry: submit,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenBackground>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <GradientHeader>
            <View style={{ paddingTop: spacing.xl, paddingBottom: spacing.md }}>
              <Text style={[typography.display, { color: '#FFFFFF' }]}>Reset Password</Text>
              <Text style={[typography.body, { color: 'rgba(255,255,255,0.9)', marginTop: 4 }]}>
                Enter the 6-digit OTP code from your email and choose a new password.
              </Text>
            </View>
          </GradientHeader>

          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderRadius: radius.lg,
                marginHorizontal: spacing.lg,
                marginTop: -spacing.lg,
                padding: spacing.xl,
                borderColor: colors.border,
                ...shadows.card,
              },
            ]}
          >
            {done ? (
              <View style={{ alignItems: 'center', gap: spacing.md }}>
                <View
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 32,
                    backgroundColor: colors.primaryTint,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="checkmark-circle-outline" size={34} color={colors.primaryDark} />
                </View>
                <Text
                  style={[
                    typography.title,
                    { color: colors.textPrimary, fontFamily: fontFamily.bold, textAlign: 'center' },
                  ]}
                >
                  Password Updated
                </Text>
                <Text style={[typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
                  Your password has been reset securely. Log in with your new password.
                </Text>
                <View style={{ width: '100%', marginTop: spacing.sm }}>
                  <Button
                    title="Go to Log in"
                    icon="log-in-outline"
                    onPress={() => router.replace('/login')}
                  />
                </View>
              </View>
            ) : (
              <View style={{ gap: spacing.md }}>
                <Field
                  label="Registered Email"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="you@example.com"
                />

                <Field
                  label="6-Digit Verification Code (OTP)"
                  value={otp}
                  onChangeText={(t) => setOtp(t.replace(/\D/g, '').slice(0, 6))}
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="Enter 6-digit code"
                  rightElement={
                    <Pressable onPress={resendOtp} disabled={cooldown > 0 || resending} hitSlop={8}>
                      <Text
                        style={{
                          fontFamily: fontFamily.semibold,
                          fontSize: 12,
                          color: cooldown > 0 ? colors.textSecondary : colors.link,
                        }}
                      >
                        {resending ? 'Sending...' : cooldown > 0 ? `${cooldown}s` : 'Resend'}
                      </Text>
                    </Pressable>
                  }
                />

                <Field
                  label="New Password"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry={!showNew}
                  placeholder="Min 8 chars, upper, lower, number & symbol"
                  rightElement={
                    <Pressable onPress={() => setShowNew((s) => !s)} hitSlop={8}>
                      <Ionicons
                        name={showNew ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color={colors.textSecondary}
                      />
                    </Pressable>
                  }
                />

                <Field
                  label="Confirm New Password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showConfirm}
                  placeholder="Re-enter new password"
                  rightElement={
                    <Pressable onPress={() => setShowConfirm((s) => !s)} hitSlop={8}>
                      <Ionicons
                        name={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color={colors.textSecondary}
                      />
                    </Pressable>
                  }
                />

                <Button
                  title="Reset Password"
                  onPress={submit}
                  loading={busy}
                  icon="lock-closed-outline"
                />
                <Button
                  title="Back to Log in"
                  variant="outline"
                  onPress={() => router.replace('/login')}
                />
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
});
