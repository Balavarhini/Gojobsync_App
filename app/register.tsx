import { Ionicons } from '@expo/vector-icons';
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
import { useRouter } from 'expo-router';
import { Button, Field, GradientHeader, ScreenBackground } from '../components/ui';
import { useAuth } from '../lib/auth';
import { showAlert, showRequestErrorAlert, showToast } from '../lib/feedback';
import { useTheme } from '../lib/theme';

export default function Register() {
  const { register } = useAuth();
  const router = useRouter();
  const { colors, brand, radius, spacing, typography, shadows, fontFamily } = useTheme();
  const [v, setV] = useState({ name: '', email: '', phone: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof v) => (t: string) => setV((p) => ({ ...p, [k]: t }));

  const submit = async () => {
    if (!v.name || !v.email || !v.phone || !v.password) {
      return showAlert({
        type: 'warning',
        title: 'Missing details',
        message: 'Please fill in all fields.',
      });
    }
    if (v.password.length < 6) {
      return showAlert({
        type: 'warning',
        title: 'Weak password',
        message: 'Password must be at least 6 characters.',
      });
    }
    setBusy(true);
    try {
      const res = await register({
        ...v,
        email: v.email.trim(),
        name: v.name.trim(),
        phone: v.phone.trim(),
      });
      if (res.requiresEmailVerification) {
        showToast({
          type: 'success',
          title: 'Account created',
          message: 'Account created. Check your email for the code.',
        });
        router.replace({ pathname: '/verify-email', params: { email: res.email, sent: '1' } });
        return;
      }
      router.back();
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
            <Field label="Phone" value={v.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="+91 98765 43210" />
            <Field
              label="Password (min 6 characters)"
              value={v.password}
              onChangeText={set('password')}
              secureTextEntry={!showPassword}
              placeholder="Create a password"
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
