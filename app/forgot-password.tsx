import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Button, Field, FormLock, GradientHeader, ScreenBackground } from '../components/ui';
import { api } from '../lib/api';
import { showAlert, showRequestErrorAlert, showToast } from '../lib/feedback';
import { useTheme } from '../lib/theme';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { colors, radius, spacing, typography, shadows } = useTheme();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const clean = email.trim().toLowerCase();
    if (!clean || !clean.includes('@')) {
      showAlert({
        type: 'warning',
        title: 'Invalid email',
        message: 'Please enter a valid email address.',
      });
      return;
    }
    setBusy(true);
    try {
      const res = await api<{ ok?: boolean; cooldownSeconds?: number; message?: string }>(
        '/api/candidate-auth/forgot-password',
        { method: 'POST', body: { email: clean } }
      );
      if (!res?.ok) {
        showAlert({
          type: 'error',
          title: 'Unable to send code',
          message: 'Please try again in a moment.',
        });
        return;
      }
      showToast({
        type: 'success',
        title: 'Verification code sent',
        message: `Enter the 6-digit code sent to ${clean}.`,
      });
      router.replace({
        pathname: '/reset-password',
        params: { email: clean, cooldown: String(res.cooldownSeconds || 60) },
      });
    } catch (e: any) {
      showRequestErrorAlert(e, { title: 'Unable to send code', onRetry: submit });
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
              <Text style={[typography.display, { color: '#FFFFFF' }]}>Forgot Password</Text>
              <Text style={[typography.body, { color: 'rgba(255,255,255,0.9)', marginTop: 4 }]}>
                We will email you a 6-digit verification code to reset your password.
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
            <FormLock locked={busy}>
            <View style={{ gap: spacing.md }}>
              <Field
                label="Registered Email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                placeholder="you@example.com"
              />
              <Button
                title="Send Verification Code"
                onPress={submit}
                loading={busy}
                icon="send-outline"
              />
              <Button
                title="I already have a code"
                variant="outline"
                icon="keypad-outline"
                onPress={() =>
                  router.push({
                    pathname: '/reset-password',
                    params: email.trim() ? { email: email.trim().toLowerCase() } : {},
                  })
                }
              />
              <Button
                title="Back to Log in"
                variant="outline"
                onPress={() => router.back()}
              />
            </View>
            </FormLock>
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
