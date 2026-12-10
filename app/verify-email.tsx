import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppHeader } from '../components/AppHeader';
import { Button, Field, ScreenBackground } from '../components/ui';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { showAlert, showRequestErrorAlert } from '../lib/feedback';
import { useTheme } from '../lib/theme';

const OTP_LENGTH = 6;

export default function VerifyEmailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; sent?: string }>();
  const { candidate, verifyEmailOtp, refreshProfile } = useAuth();
  const { colors, spacing, typography, radius, fontFamily } = useTheme();
  const [email, setEmail] = useState(params.email || candidate?.email || '');
  const [otp, setOtp] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(params.sent === '1' ? 60 : 0);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [changingEmail, setChangingEmail] = useState(false);
  const inputs = useRef<Array<{ focus: () => void } | null>>([]);
  const autoSentRef = useRef(false);

  useEffect(() => {
    if (!params.email && candidate?.email) setEmail(candidate.email);
  }, [candidate?.email, params.email]);

  useEffect(() => {
    const target = (params.email || candidate?.email || '').trim().toLowerCase();
    if (params.sent === '1' || !target || autoSentRef.current) return;
    autoSentRef.current = true;
    setResending(true);
    api<{ ok?: boolean; alreadyVerified?: boolean; cooldownSeconds?: number }>(
      '/api/mobile/auth/resend-verification',
      { method: 'POST', body: { email: target } }
    )
      .then(async (res) => {
        if (res?.alreadyVerified) {
          const hasSession = await refreshProfile()
            .then(() => true)
            .catch(() => false);
          showAlert({
            type: 'success',
            title: 'Already verified',
            message: hasSession
              ? 'Your email address is already verified. You can continue using GoJobSync.'
              : 'Your email address is already verified. Please sign in to continue.',
            primaryText: hasSession ? 'Go Home' : 'Log in',
            onPrimary: () => router.replace(hasSession ? '/' : '/login'),
          });
          return;
        }
        setSecondsLeft(res?.cooldownSeconds || 60);
      })
      .catch(() => {
        setSecondsLeft(0);
      })
      .finally(() => setResending(false));
  }, [params.sent, params.email, candidate?.email, refreshProfile, router]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const updateOtp = (index: number, value: string) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length > 1) {
      const next = `${otp.slice(0, index)}${digits}`.slice(0, OTP_LENGTH);
      setOtp(next);
      inputs.current[Math.min(next.length, OTP_LENGTH - 1)]?.focus();
      return;
    }
    const next = `${otp.slice(0, index)}${digits}${otp.slice(index + 1)}`.slice(0, OTP_LENGTH);
    setOtp(next);
    if (digits && index < OTP_LENGTH - 1) inputs.current[index + 1]?.focus();
  };

  const verify = async () => {
    if (!email.trim()) {
      showAlert({ type: 'warning', title: 'Email required', message: 'Enter the email address used to create your account.' });
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      showAlert({ type: 'warning', title: 'Enter the code', message: 'Enter all 6 digits from your verification email.' });
      return;
    }
    setBusy(true);
    Keyboard.dismiss();
    try {
      await verifyEmailOtp(email, otp);
      showAlert({
        type: 'success',
        title: 'Email verified!',
        message: 'Your email has been verified. You can now continue to GoJobSync.',
        primaryText: 'Go Home',
        onPrimary: () => router.replace('/'),
      });
    } catch (error) {
      showRequestErrorAlert(error, { title: 'Verification failed', onRetry: verify });
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (secondsLeft > 0 || resending) return;
    if (!email.trim()) {
      showAlert({ type: 'warning', title: 'Email required', message: 'Enter your email address first.' });
      return;
    }
    setResending(true);
    try {
      const res = await api<{ ok?: boolean; alreadyVerified?: boolean; cooldownSeconds?: number }>(
        '/api/mobile/auth/resend-verification',
        {
          method: 'POST',
          body: { email: email.trim().toLowerCase() },
        }
      );
      if (res?.alreadyVerified) {
        const hasSession = await refreshProfile()
          .then(() => true)
          .catch(() => false);
        showAlert({
          type: 'success',
          title: 'Already verified',
          message: hasSession
            ? 'Your email address is already verified. You can continue using GoJobSync.'
            : 'Your email address is already verified. Please sign in to continue.',
          primaryText: hasSession ? 'Go Home' : 'Log in',
          onPrimary: () => router.replace(hasSession ? '/' : '/login'),
        });
        return;
      }
      setSecondsLeft(res?.cooldownSeconds || 60);
      showAlert({ type: 'success', title: 'Code sent', message: `A new verification code was sent to ${email.trim()}.` });
    } catch (error) {
      showRequestErrorAlert(error, { title: 'Could not resend code', onRetry: resend });
    } finally {
      setResending(false);
    }
  };

  return (
    <ScreenBackground>
      <AppHeader title="Verify your email" onBack={() => router.back()} />
      <View style={[styles.content, { padding: spacing.lg, gap: spacing.lg }]}>
        <View style={[styles.mailIcon, { backgroundColor: colors.primaryTint }]}>
          <Ionicons name="mail-outline" size={30} color={colors.primary} />
        </View>
        <View style={{ alignItems: 'center', gap: spacing.xs }}>
          <Text style={[typography.heading, { color: colors.textPrimary, textAlign: 'center' }]}>
            Check your inbox
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
            Enter the 6-digit code sent to
          </Text>
          <Text style={[typography.caption, { color: colors.textPrimary, fontFamily: fontFamily.bold }]}>
            {email || 'your email address'}
          </Text>
        </View>

        {changingEmail ? (
          <Field
            label="Email address"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="you@example.com"
          />
        ) : null}

        <View style={styles.otpRow}>
          {Array.from({ length: OTP_LENGTH }, (_, index) => (
            <TextInput
              key={index}
              ref={(input) => { inputs.current[index] = input; }}
              value={otp[index] || ''}
              onChangeText={(value) => updateOtp(index, value)}
              onKeyPress={({ nativeEvent }) => {
                if (nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
                  inputs.current[index - 1]?.focus();
                }
              }}
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
              textContentType="oneTimeCode"
              accessibilityLabel={`Verification code digit ${index + 1}`}
              style={[
                styles.otpBox,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: otp[index] ? colors.accent : colors.inputBorder,
                  borderRadius: radius.sm,
                  color: colors.textPrimary,
                },
              ]}
            />
          ))}
        </View>

        <Button title="Verify" onPress={verify} loading={busy} icon="checkmark-circle-outline" />

        <Pressable
          onPress={resend}
          disabled={secondsLeft > 0 || resending}
          accessibilityRole="button"
          style={{ alignItems: 'center', paddingVertical: spacing.xs }}
        >
          <Text style={[typography.caption, { color: secondsLeft > 0 ? colors.textSecondary : colors.primary }]}>
            {resending ? 'Sending code…' : secondsLeft > 0 ? `Resend code in 0:${String(secondsLeft).padStart(2, '0')}` : 'Resend code'}
          </Text>
        </Pressable>

        <Pressable onPress={() => setChangingEmail((value) => !value)} style={{ alignItems: 'center' }}>
          <Text style={[typography.caption, { color: colors.primary }]}>
            {changingEmail ? 'Use this email' : 'Change email'}
          </Text>
        </Pressable>
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mailIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  otpBox: {
    width: 44,
    height: 54,
    borderWidth: 1.5,
    textAlign: 'center',
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
  },
});
