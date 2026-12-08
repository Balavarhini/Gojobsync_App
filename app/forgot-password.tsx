import { Ionicons } from '@expo/vector-icons';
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
import { Button, Field, GradientHeader, ScreenBackground } from '../components/ui';
import { api } from '../lib/api';
import { showAlert, showRequestErrorAlert } from '../lib/feedback';
import { useTheme } from '../lib/theme';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { colors, radius, spacing, typography, shadows, fontFamily } = useTheme();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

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
      const res = await api<{ ok?: boolean; message?: string }>(
        '/api/candidate-auth/forgot-password',
        { method: 'POST', body: { email: clean } }
      );
      if (!res?.ok) {
        showAlert({
          type: 'error',
          title: 'Unable to send email',
          message: 'Please try again in a moment.',
        });
        return;
      }
      setSent(true);
    } catch (e: any) {
      showRequestErrorAlert(e, { title: 'Unable to send email', onRetry: submit });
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
                We will email you a secure password reset link.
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
            {sent ? (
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
                  <Ionicons name="mail-open-outline" size={32} color={colors.primaryDark} />
                </View>
                <Text
                  style={[
                    typography.title,
                    { color: colors.textPrimary, fontFamily: fontFamily.bold, textAlign: 'center' },
                  ]}
                >
                  Email sent successfully
                </Text>
                <Text
                  style={[
                    typography.body,
                    { color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
                  ]}
                >
                  If an account exists for {email.trim().toLowerCase()}, we sent a password reset link that expires in 1 hour.
                </Text>
                <View style={{ width: '100%', gap: spacing.sm, marginTop: spacing.sm }}>
                  <Button
                    title="I have a reset token"
                    variant="outline"
                    icon="key-outline"
                    onPress={() => router.push('/reset-password')}
                  />
                  <Button
                    title="Back to Log in"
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
                  autoComplete="email"
                  placeholder="you@example.com"
                />
                <Button
                  title="Send Reset Link"
                  onPress={submit}
                  loading={busy}
                  icon="send-outline"
                />
                <Button
                  title="Back to Log in"
                  variant="outline"
                  onPress={() => router.back()}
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
