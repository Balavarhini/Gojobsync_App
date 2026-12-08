import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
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
import { showAlert, showRequestErrorAlert } from '../lib/feedback';
import { useTheme } from '../lib/theme';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ token?: string }>();
  const { colors, radius, spacing, typography, shadows, fontFamily } = useTheme();

  const [token, setToken] = useState(params.token || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (!token.trim()) {
      showAlert({
        type: 'warning',
        title: 'Missing token',
        message: 'Please paste the reset token from your email link.',
      });
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      showAlert({
        type: 'warning',
        title: 'Weak password',
        message: 'Password must be at least 8 characters and include at least 1 letter and 1 number.',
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
        body: { token: token.trim(), newPassword, confirmPassword },
      });
      setDone(true);
    } catch (e: any) {
      showRequestErrorAlert(e, {
        title: 'Reset failed',
        fallbackMessage: 'Unable to reset password. The link may have expired.',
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
                Set a strong new password for your GoJobSync account.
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
                {!params.token ? (
                  <Field
                    label="Reset Token"
                    value={token}
                    onChangeText={setToken}
                    autoCapitalize="none"
                    placeholder="Paste reset token from email"
                  />
                ) : null}

                <Field
                  label="New Password"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry={!showNew}
                  placeholder="Min 8 chars, 1 letter & 1 number"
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
