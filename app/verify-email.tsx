import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Button, Field, GradientHeader, ScreenBackground } from '../components/ui';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';

type VerifyState = 'verifying' | 'pending' | 'success' | 'expired' | 'failed';

const TURQUOISE = '#0891B2';
const TURQUOISE_TINT = '#ECFEFF';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ token?: string; status?: string; email?: string }>();
  const { colors, radius, spacing, typography, shadows, fontFamily } = useTheme();

  const [state, setState] = useState<VerifyState>(params.token ? 'verifying' : 'pending');
  const [email, setEmail] = useState(params.email || '');
  const [message, setMessage] = useState('');
  const [resending, setResending] = useState(false);
  const [resendInfo, setResendInfo] = useState('');

  useEffect(() => {
    const token = params.token;
    if (!token) {
      setState('pending');
      return;
    }
    let active = true;
    setState('verifying');
    api<{ ok: boolean; email?: string; message?: string; code?: string }>(
      '/api/candidate-auth/verify-email',
      { method: 'POST', body: { token } }
    )
      .then((res) => {
        if (!active) return;
        if (res.email) setEmail(res.email);
        setMessage(res.message || 'Your email address has been verified successfully.');
        setState('success');
      })
      .catch((e: any) => {
        if (!active) return;
        const msg = String(e?.message || 'Email verification failed.');
        setMessage(msg);
        setState(msg.toLowerCase().includes('expired') ? 'expired' : 'failed');
      });

    return () => {
      active = false;
    };
  }, [params.token]);

  const handleResend = async () => {
    const target = email.trim();
    if (!target) {
      return Alert.alert('Email required', 'Please enter your registered email address.');
    }
    setResending(true);
    setResendInfo('');
    try {
      const res = await api<{ ok: boolean; message: string }>(
        '/api/candidate-auth/resend-verification',
        { method: 'POST', body: { email: target } }
      );
      if (!res?.ok) {
        Alert.alert('Unable to send email', 'The server did not confirm email delivery.');
        return;
      }
      setResendInfo(res.message || 'Email sent successfully.');
    } catch (e: any) {
      const msg = String(e?.message || 'Unable to send email.');
      const title = msg.toLowerCase().includes('smtp')
        ? 'SMTP configuration missing'
        : msg.toLowerCase().includes('temporarily')
          ? 'Email delivery temporarily unavailable'
          : 'Unable to send email';
      Alert.alert(title, msg);
    } finally {
      setResending(false);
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
            <Text style={[typography.caption, { color: '#CFFAFE', fontFamily: fontFamily.bold }]}>
              GOJOBSYNC
            </Text>
            <Text style={[typography.display, { color: '#FFFFFF', marginTop: 4 }]}>
              Email Verification
            </Text>
            <Text style={[typography.body, { color: '#ECFEFF', marginTop: spacing.xs }]}>
              Verify your email address to unlock your GoJobSync account.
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
                gap: spacing.md,
              },
            ]}
          >
            {state === 'verifying' ? (
              <View style={styles.centerBlock}>
                <ActivityIndicator size="large" color={TURQUOISE} />
                <Text style={[typography.heading, { color: colors.textPrimary, marginTop: spacing.md }]}>
                  Verifying your email...
                </Text>
              </View>
            ) : null}

            {state === 'pending' ? (
              <View style={styles.centerBlock}>
                <View style={[styles.iconCircle, { backgroundColor: TURQUOISE_TINT }]}>
                  <Ionicons name="mail-outline" size={28} color={TURQUOISE} />
                </View>
                <Text style={[typography.title, { color: colors.textPrimary, textAlign: 'center' }]}>
                  Verification Pending
                </Text>
                <Text style={[typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
                  We sent a verification link{email ? ` to ${email}` : ' to your email'}. Open the link within 24 hours to activate your account.
                </Text>
              </View>
            ) : null}

            {state === 'success' ? (
              <View style={styles.centerBlock}>
                <View style={[styles.iconCircle, { backgroundColor: colors.successTint }]}>
                  <Ionicons name="checkmark-circle" size={30} color={colors.successText} />
                </View>
                <Text style={[typography.title, { color: colors.textPrimary, textAlign: 'center' }]}>
                  Verified Successfully
                </Text>
                <Text style={[typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
                  {message}
                </Text>
                <View style={{ width: '100%', marginTop: spacing.sm }}>
                  <Button
                    title="Continue to Login"
                    icon="log-in-outline"
                    onPress={() => router.replace('/login')}
                  />
                </View>
              </View>
            ) : null}

            {state === 'expired' ? (
              <View style={styles.centerBlock}>
                <View style={[styles.iconCircle, { backgroundColor: colors.warningBg }]}>
                  <Ionicons name="time-outline" size={28} color={colors.warningText} />
                </View>
                <Text style={[typography.title, { color: colors.textPrimary, textAlign: 'center' }]}>
                  Verification Link Expired
                </Text>
                <Text style={[typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
                  {message}
                </Text>
              </View>
            ) : null}

            {state === 'failed' ? (
              <View style={styles.centerBlock}>
                <View style={[styles.iconCircle, { backgroundColor: colors.dangerBg }]}>
                  <Ionicons name="close-circle-outline" size={28} color={colors.dangerText} />
                </View>
                <Text style={[typography.title, { color: colors.textPrimary, textAlign: 'center' }]}>
                  Email Verification Failed
                </Text>
                <Text style={[typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
                  {message}
                </Text>
              </View>
            ) : null}

            {state !== 'success' && state !== 'verifying' ? (
              <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md }}>
                <Field
                  label="Email Address"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="you@example.com"
                />
                {resendInfo ? (
                  <Text
                    style={[
                      typography.caption,
                      {
                        color: TURQUOISE,
                        backgroundColor: TURQUOISE_TINT,
                        padding: spacing.sm,
                        borderRadius: radius.sm,
                        marginBottom: spacing.sm,
                      },
                    ]}
                  >
                    {resendInfo}
                  </Text>
                ) : null}
                <View style={{ gap: spacing.sm }}>
                  <Button
                    title="Resend Verification Email"
                    icon="refresh-outline"
                    loading={resending}
                    onPress={handleResend}
                  />
                  <Button
                    title="Back to Login"
                    variant="outline"
                    onPress={() => router.replace('/login')}
                  />
                </View>
              </View>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  centerBlock: {
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
});

