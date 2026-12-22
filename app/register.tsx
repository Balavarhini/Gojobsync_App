import { Ionicons } from '@expo/vector-icons';
import { usePreventScreenCapture } from 'expo-screen-capture';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Field, GradientHeader, ScreenBackground } from '../components/ui';
import { useAuth } from '../lib/auth';
import { showAlert, showRequestErrorAlert, showToast } from '../lib/feedback';
import { PASSWORD_MAX_LENGTH, PASSWORD_RULE_HINT, validatePassword } from '../lib/passwordRules';
import { useTheme } from '../lib/theme';

export default function Register() {
  usePreventScreenCapture();
  const { register } = useAuth();
  const router = useRouter();
  const { colors, brand, radius, spacing, typography, shadows, fontFamily } = useTheme();
  const [v, setV] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof v) => (t: string) => setV((p) => ({ ...p, [k]: t }));

  const submit = async () => {
    if (!v.name || !v.email || !v.phone || !v.password || !v.confirmPassword) {
      return showAlert({
        type: 'warning',
        title: 'Missing details',
        message: 'Please fill in all fields.',
      });
    }
    const pwErr = validatePassword(v.password);
    if (pwErr) {
      return showAlert({
        type: 'warning',
        title: 'Weak password',
        message: pwErr,
      });
    }
    if (v.password !== v.confirmPassword) {
      return showAlert({
        type: 'warning',
        title: 'Password mismatch',
        message: 'Password and confirm password do not match.',
      });
    }
    if (!acceptedTerms) {
      return showAlert({
        type: 'warning',
        title: 'Accept terms',
        message: 'Please agree to the Privacy Policy and Terms of Service to create an account.',
      });
    }
    setBusy(true);
    try {
      await register({
        ...v,
        email: v.email.trim(),
        name: v.name.trim(),
        phone: v.phone.trim(),
      });
      showToast({
        type: 'success',
        title: 'Account created',
        message: 'Account created. Verify your email from Profile anytime.',
      });
      router.replace('/');
    } catch (e: any) {
      showRequestErrorAlert(e, { title: 'Registration failed', onRetry: submit });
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
              Create your account
            </Text>
            <Text style={[typography.body, { color: brand.lightBlue100, marginTop: spacing.xs }]}>
              Join thousands of candidates finding their next role.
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
            <Field label="Full name" value={v.name} onChangeText={set('name')} placeholder="Priya Sharma" />
            <Field
              label="Email"
              value={v.email}
              onChangeText={set('email')}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="you@example.com"
            />
            <Field
              label="Phone"
              value={v.phone}
              onChangeText={(txt) => set('phone')(txt.replace(/[^\d+\s-]/g, ''))}
              maxLength={16}
              keyboardType="phone-pad"
              placeholder="+91 9876543210"
            />
            <Field
              label="Password"
              value={v.password}
              onChangeText={set('password')}
              maxLength={PASSWORD_MAX_LENGTH}
              placeholder={PASSWORD_RULE_HINT}
              secureTextEntry={!showPassword}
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
            <Field
              label="Confirm password"
              value={v.confirmPassword}
              onChangeText={set('confirmPassword')}
              maxLength={PASSWORD_MAX_LENGTH}
              placeholder="Re-enter your password"
              secureTextEntry={!showConfirm}
              rightElement={
                <Pressable
                  onPress={() => setShowConfirm((s) => !s)}
                  hitSlop={8}
                  style={styles.eyeBtn}
                  accessibilityLabel={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                >
                  <Ionicons
                    name={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={colors.textSecondary}
                  />
                </Pressable>
              }
            />
            <Pressable
              onPress={() => setAcceptedTerms((prev) => !prev)}
              style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: spacing.xs, marginBottom: spacing.sm }}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: acceptedTerms }}
            >
              <Ionicons
                name={acceptedTerms ? 'checkbox' : 'square-outline'}
                size={20}
                color={acceptedTerms ? colors.primary : colors.textSecondary}
                style={{ marginTop: 1 }}
              />
              <Text style={[typography.caption, { flex: 1, color: colors.textSecondary, lineHeight: 18 }]}>
                I agree to the{' '}
                <Text
                  style={{ color: colors.primary, fontFamily: fontFamily.semibold }}
                  onPress={() => Linking.openURL('https://www.gojobsync.com/privacy-policy')}
                >
                  Privacy Policy
                </Text>{' '}
                and{' '}
                <Text
                  style={{ color: colors.primary, fontFamily: fontFamily.semibold }}
                  onPress={() => Linking.openURL('https://www.gojobsync.com/terms-and-conditions')}
                >
                  Terms of Service
                </Text>
                .
              </Text>
            </Pressable>

            <View style={{ marginTop: spacing.sm, gap: spacing.md }}>
              <Button title="Register" onPress={submit} loading={busy} icon="person-add-outline" />
              <Button
                title="I already have an account"
                variant="outline"
                onPress={() => router.replace('/login')}
              />
            </View>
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
