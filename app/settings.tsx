import { Ionicons } from '@expo/vector-icons';
import * as ScreenCapture from 'expo-screen-capture';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthGate, Button, Field, SectionHeader } from '../components/ui';
import { api, loadToken, saveToken } from '../lib/api';
import { useAuth } from '../lib/auth';
import { showAlert, showRequestErrorAlert, showToast } from '../lib/feedback';
import { PASSWORD_RULE_HINT, validatePassword } from '../lib/passwordRules';
import {
  BiometricStatus,
  disableBiometricLogin,
  enableBiometricLogin,
  getBiometricStatus,
  isBiometricLoginEnabled,
} from '../lib/biometrics';
import { SUPPORTED_LANGUAGES, SupportedLanguage, useI18n } from '../lib/i18n';
import { ThemePreference, useTheme } from '../lib/theme';

const SUPPORT_EMAIL = 'careers@gojobsync.com';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type UserSettings = {
  notificationsEnabled: boolean;
  jobAlerts: boolean;
  applicationUpdates: boolean;
  language: SupportedLanguage;
};

const DEFAULT_SETTINGS: UserSettings = {
  notificationsEnabled: true,
  jobAlerts: true,
  applicationUpdates: true,
  language: 'English',
};

function PasswordInput({
  label,
  value,
  onChangeText,
  placeholder,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
}) {
  const [visible, setVisible] = useState(false);
  const { colors } = useTheme();
  return (
    <Field
      label={label}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      secureTextEntry={!visible}
      autoCapitalize="none"
      rightElement={
        <Pressable
          onPress={() => setVisible((v) => !v)}
          hitSlop={8}
          style={styles.eyeBtn}
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
        >
          <Ionicons
            name={visible ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color={colors.textSecondary}
          />
        </Pressable>
      }
    />
  );
}

function SettingsBody() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { candidate, refreshProfile, logout } = useAuth();
  const { language, setLanguage, t } = useI18n();
  const { colors, brand, radius, spacing, typography, shadows, fontFamily, preference, setPreference } =
    useTheme();

  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [lastLoginAt, setLastLoginAt] = useState<string | null>(null);
  const [lastLogoutAllAt, setLastLogoutAllAt] = useState<string | null>(null);

  // Biometrics
  const [bioStatus, setBioStatus] = useState<BiometricStatus>({
    available: false,
    enrolled: false,
    label: 'Unavailable',
  });
  const [bioEnabled, setBioEnabled] = useState(false);

  // 2FA
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [twoFactorModal, setTwoFactorModal] = useState<'enable' | 'disable' | null>(null);
  const [twoFactorOtp, setTwoFactorOtp] = useState('');
  const [twoFactorPw, setTwoFactorPw] = useState('');
  const [twoFactorCooldown, setTwoFactorCooldown] = useState(0);
  const [twoFactorBusy, setTwoFactorBusy] = useState(false);

  // Change Email (OTP)
  const [emailModal, setEmailModal] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [confirmEmail, setConfirmEmail] = useState('');
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtp, setEmailOtp] = useState('');
  const [emailCooldown, setEmailCooldown] = useState(0);
  const [emailBusy, setEmailBusy] = useState(false);

  // Language & Sessions
  const [langModal, setLangModal] = useState(false);
  const [sessionsModal, setSessionsModal] = useState(false);

  // Change Password
  const [pwModal, setPwModal] = useState(false);

  useEffect(() => {
    if (!pwModal) return;
    ScreenCapture.preventScreenCaptureAsync('change-password').catch(() => {});
    return () => {
      ScreenCapture.allowScreenCaptureAsync('change-password').catch(() => {});
    };
  }, [pwModal]);
  const [curPw, setCurPw] = useState('');
  const [nextPw, setNextPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  const submitPasswordChange = async () => {
    if (!curPw || !nextPw || !confirmPw) {
      return showAlert({ type: 'warning', title: 'Missing fields', message: 'Fill in all password fields.' });
    }
    const err = validatePassword(nextPw);
    if (err) {
      return showAlert({ type: 'warning', title: 'Weak password', message: err });
    }
    if (nextPw !== confirmPw) {
      return showAlert({ type: 'warning', title: 'Mismatch', message: 'New password and confirm password do not match.' });
    }
    setPwBusy(true);
    try {
      await api('/api/mobile/me/password', {
        method: 'POST',
        body: { currentPassword: curPw, newPassword: nextPw },
      });
      setPwModal(false);
      setCurPw('');
      setNextPw('');
      setConfirmPw('');
      showAlert({
        type: 'success',
        title: 'Password updated',
        message: 'Your password was changed and other sessions were signed out. Please sign in again.',
        primaryText: 'OK',
        onPrimary: logout,
      });
    } catch (e: any) {
      showRequestErrorAlert(e, { title: 'Could not change password' });
    } finally {
      setPwBusy(false);
    }
  };

  useEffect(() => {
    Promise.all([
      api<{
        twoFactorEnabled: boolean;
        settings: UserSettings;
        lastLoginAt: string | null;
        lastLogoutAllAt: string | null;
      }>('/api/mobile/me/settings').catch(() => null),
      getBiometricStatus(),
      isBiometricLoginEnabled(),
    ])
      .then(([res, bio, bioFlag]) => {
        if (res) {
          setTwoFactorEnabled(Boolean(res.twoFactorEnabled));
          setSettings({ ...DEFAULT_SETTINGS, ...res.settings });
          setLastLoginAt(res.lastLoginAt);
          setLastLogoutAllAt(res.lastLogoutAllAt);
        }
        setBioStatus(bio);
        setBioEnabled(bioFlag && bio.available && bio.enrolled);
      })
      .finally(() => setLoading(false));
  }, [candidate?.id]);

  useEffect(() => {
    if (emailCooldown <= 0) return;
    const timer = setTimeout(() => setEmailCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [emailCooldown]);

  useEffect(() => {
    if (twoFactorCooldown <= 0) return;
    const timer = setTimeout(() => setTwoFactorCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [twoFactorCooldown]);

  const updateSetting = async (patch: Partial<UserSettings>) => {
    const prev = settings;
    setSettings((s) => ({ ...s, ...patch }));
    try {
      await api('/api/mobile/me/settings', { method: 'PUT', body: patch });
    } catch (e: any) {
      setSettings(prev);
      showRequestErrorAlert(e, { title: 'Could not update setting' });
    }
  };

  const toggleBiometric = async (next: boolean) => {
    if (!next) {
      await disableBiometricLogin();
      setBioEnabled(false);
      showToast({ type: 'info', title: 'Biometric Login disabled' });
      return;
    }
    if (!bioStatus.available || !bioStatus.enrolled) {
      return showAlert({
        type: 'warning',
        title: 'Biometrics unavailable',
        message: bioStatus.reason || 'Enable Fingerprint or Face ID in your device settings first.',
      });
    }
    const token = await loadToken();
    if (!token) {
      return showAlert({
        type: 'warning',
        title: 'Session required',
        message: 'Please log in again.',
      });
    }
    const res = await enableBiometricLogin(token);
    if (!res.ok) {
      return showAlert({
        type: 'error',
        title: 'Could not enable biometrics',
        message: res.error || 'Please try again.',
      });
    }
    setBioEnabled(true);
    showToast({
      type: 'success',
      title: 'Biometric Login enabled',
      message: `${bioStatus.label} is now active for sign-in.`,
    });
  };

  const toggle2FA = async (next: boolean) => {
    if (next) {
      setTwoFactorBusy(true);
      try {
        const res = await api<{ maskedEmail: string; cooldownSeconds: number }>('/api/mobile/me/2fa', {
          method: 'POST',
          body: { action: 'send_setup' },
        });
        setTwoFactorOtp('');
        setTwoFactorCooldown(res.cooldownSeconds || 60);
        setTwoFactorModal('enable');
      } catch (e: any) {
        showRequestErrorAlert(e, { title: 'Could not start 2FA setup' });
      } finally {
        setTwoFactorBusy(false);
      }
    } else {
      setTwoFactorPw('');
      setTwoFactorModal('disable');
    }
  };

  const confirmEnable2FA = async () => {
    if (!/^\d{6}$/.test(twoFactorOtp.trim())) {
      return showAlert({
        type: 'warning',
        title: 'Invalid code',
        message: 'Enter the 6-digit verification code sent to your email.',
      });
    }
    setTwoFactorBusy(true);
    try {
      const res = await api<{ message: string }>('/api/mobile/me/2fa', {
        method: 'POST',
        body: { action: 'enable', otp: twoFactorOtp.trim() },
      });
      setTwoFactorEnabled(true);
      setTwoFactorModal(null);
      await refreshProfile();
      showAlert({ type: 'success', title: '2FA Enabled', message: res.message });
    } catch (e: any) {
      showRequestErrorAlert(e, { title: 'Verification failed' });
    } finally {
      setTwoFactorBusy(false);
    }
  };

  const confirmDisable2FA = async () => {
    if (!twoFactorPw) {
      return showAlert({
        type: 'warning',
        title: 'Password required',
        message: 'Enter your password to disable 2FA.',
      });
    }
    setTwoFactorBusy(true);
    try {
      const res = await api<{ message: string }>('/api/mobile/me/2fa', {
        method: 'POST',
        body: { action: 'disable', password: twoFactorPw },
      });
      setTwoFactorEnabled(false);
      setTwoFactorModal(null);
      await refreshProfile();
      showAlert({ type: 'info', title: '2FA Disabled', message: res.message });
    } catch (e: any) {
      showRequestErrorAlert(e, { title: 'Could not disable 2FA' });
    } finally {
      setTwoFactorBusy(false);
    }
  };

  const sendEmailOtp = async () => {
    const clean = newEmail.trim().toLowerCase();
    const conf = confirmEmail.trim().toLowerCase();
    if (!clean || !EMAIL_RE.test(clean)) {
      return showAlert({
        type: 'warning',
        title: 'Invalid email',
        message: 'Please enter a valid new email address.',
      });
    }
    if (clean !== conf) {
      return showAlert({
        type: 'warning',
        title: 'Emails do not match',
        message: 'New email and confirmation email must match.',
      });
    }
    if (clean === (candidate?.email || '').toLowerCase()) {
      return showAlert({
        type: 'warning',
        title: 'Same email',
        message: 'Enter a new email different from your current address.',
      });
    }
    setEmailBusy(true);
    try {
      const res = await api<{ ok?: boolean; cooldownSeconds: number; message: string }>('/api/mobile/me/email', {
        method: 'POST',
        body: { action: 'send_otp', newEmail: clean },
      });
      if (res?.ok === false) {
        return showAlert({
          type: 'error',
          title: 'Unable to send email',
          message: 'Unable to send verification email. Please try again.',
        });
      }
      setEmailOtpSent(true);
      setEmailCooldown(res.cooldownSeconds || 60);
      showToast({
        type: 'success',
        title: 'Verification sent',
        message: res.message || 'Verification code sent successfully.',
      });
    } catch (e: any) {
      showRequestErrorAlert(e, {
        title: 'Unable to send email',
        fallbackMessage: 'Unable to send verification email. Please try again.',
      });
    } finally {
      setEmailBusy(false);
    }
  };

  const verifyEmailOtp = async () => {
    const clean = newEmail.trim().toLowerCase();
    if (!/^\d{6}$/.test(emailOtp.trim())) {
      return showAlert({
        type: 'warning',
        title: 'Invalid code',
        message: 'Enter the 6-digit verification code sent to your new email.',
      });
    }
    setEmailBusy(true);
    try {
      const res = await api<{ email: string; token: string; message: string }>('/api/mobile/me/email', {
        method: 'POST',
        body: { action: 'verify_otp', newEmail: clean, otp: emailOtp.trim() },
      });
      if (res.token) {
        await saveToken(res.token);
        if (bioEnabled) await enableBiometricLogin(res.token).catch(() => { });
      }
      await refreshProfile();
      setEmailModal(false);
      setNewEmail('');
      setConfirmEmail('');
      setEmailOtp('');
      setEmailOtpSent(false);
      showAlert({
        type: 'success',
        title: 'Email updated',
        message: res.message || 'Your email address has been successfully updated.',
      });
    } catch (e: any) {
      showRequestErrorAlert(e, { title: 'Verification failed' });
    } finally {
      setEmailBusy(false);
    }
  };

  const selectLanguage = async (lang: SupportedLanguage) => {
    await setLanguage(lang);
    setLangModal(false);
    updateSetting({ language: lang });
  };

  const contactSupport = () => {
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=GoJobSync%20Support%20Request`).catch(() => {
      showAlert({
        type: 'info',
        title: 'Contact Support',
        message: `Email us at ${SUPPORT_EMAIL}`,
        primaryText: 'Copy / Share Email',
        onPrimary: () => Share.share({ message: SUPPORT_EMAIL }),
        secondaryText: 'Cancel',
      });
    });
  };

  const cycleTheme = () => {
    const order: ThemePreference[] = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(preference) + 1) % order.length];
    setPreference(next).catch(() => {
      showAlert({
        type: 'error',
        title: 'Could not save theme',
        message: 'Your theme preference could not be saved. Please try again.',
      });
    });
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xxxl, gap: spacing.lg }}
    >
      {/* Account */}
      <View>
        <SectionHeader title={t('settings.account')} />
        <View style={[shadows.card, { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }]}>
          <NavRow
            icon="mail-outline"
            label={t('settings.changeEmail')}
            rightText={candidate?.email}
            onPress={() => {
              setNewEmail('');
              setConfirmEmail('');
              setEmailOtp('');
              setEmailOtpSent(false);
              setEmailModal(true);
            }}
            last
          />
        </View>
      </View>

      {/* Preferences */}
      <View>
        <SectionHeader title={t('settings.preferences')} />
        <View style={[shadows.card, { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }]}>
          <NavRow
            icon="language-outline"
            label={t('settings.language')}
            rightText={language}
            onPress={() => setLangModal(true)}
          />
          <ToggleRow
            icon="notifications-outline"
            label={t('settings.notifications')}
            value={settings.notificationsEnabled}
            onChange={(v) => updateSetting({ notificationsEnabled: v })}
          />
          <ToggleRow
            icon="briefcase-outline"
            label={t('settings.jobAlerts')}
            value={settings.jobAlerts}
            onChange={(v) => updateSetting({ jobAlerts: v })}
          />
          <ToggleRow
            icon="document-text-outline"
            label={t('settings.appStatusNotifs')}
            value={settings.applicationUpdates}
            onChange={(v) => updateSetting({ applicationUpdates: v })}
          />
          <NavRow
            icon="contrast-outline"
            label={t('settings.theme')}
            rightText={preference.charAt(0).toUpperCase() + preference.slice(1)}
            onPress={cycleTheme}
            last
          />
        </View>
      </View>

      {/* Security */}
      <View>
        <SectionHeader title={t('settings.security')} />
        <View style={[shadows.card, { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }]}>
          <ToggleRow
            icon="finger-print-outline"
            label={t('settings.biometric')}
            subtitle={
              bioStatus.available && bioStatus.enrolled
                ? `${bioStatus.label} • ${bioEnabled ? 'Enabled' : 'Available'}`
                : bioStatus.reason || 'Unavailable on this device'
            }
            value={bioEnabled}
            onChange={toggleBiometric}
          />
          <ToggleRow
            icon="shield-checkmark-outline"
            label={t('settings.twoFactor')}
            subtitle={`Email OTP • ${twoFactorEnabled ? 'Enabled' : 'Disabled'}`}
            value={twoFactorEnabled}
            onChange={toggle2FA}
          />
          <NavRow
            icon="key-outline"
            label="Change Password"
            onPress={() => {
              setCurPw('');
              setNextPw('');
              setConfirmPw('');
              setPwModal(true);
            }}
          />
          <NavRow
            icon="phone-portrait-outline"
            label={t('settings.activeSessions')}
            onPress={() => setSessionsModal(true)}
          />
          <NavRow
            icon="log-out-outline"
            label={t('settings.logout')}
            onPress={() =>
              showAlert({
                type: 'warning',
                title: 'Log out?',
                message: 'You can sign back in anytime.',
                primaryText: 'Log out',
                onPrimary: async () => {
                  await logout();
                  router.replace('/');
                },
                secondaryText: 'Cancel',
              })
            }
            last
          />
        </View>
      </View>

      {/* Help & Support */}
      <View>
        <SectionHeader title={t('settings.helpSupport')} />
        <View style={[shadows.card, { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }]}>
          <NavRow icon="help-buoy-outline" label={t('settings.helpCenter')} onPress={() => router.push('/help-center')} />
          <NavRow icon="help-circle-outline" label={t('settings.faqs')} onPress={() => router.push('/faqs')} />
          <NavRow
            icon="shield-checkmark-outline"
            label="Privacy Policy"
            onPress={() => Linking.openURL('https://www.gojobsync.com/privacy-policy')}
          />
          <NavRow
            icon="document-text-outline"
            label="Terms & Conditions"
            onPress={() => Linking.openURL('https://www.gojobsync.com/terms-and-conditions')}
          />
          <NavRow
            icon="headset-outline"
            label={t('settings.contactSupport')}
            subtitle={SUPPORT_EMAIL}
            onPress={contactSupport}
            last
          />
        </View>
      </View>

      {/* Change Email with OTP Modal */}
      <Modal visible={emailModal} transparent animationType="fade" onRequestClose={() => setEmailModal(false)}>
        <View style={styles.dialogBackdrop}>
          <View style={[styles.dialogCard, { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl }]}>
            <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.xs }]}>
              {t('settings.changeEmail')}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.md }]}>
              Current email: {candidate?.email}
            </Text>

            <Field
              label="New Email Address"
              value={newEmail}
              onChangeText={setNewEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              editable={!emailOtpSent}
              placeholder="newname@example.com"
            />
            <Field
              label="Confirm New Email"
              value={confirmEmail}
              onChangeText={setConfirmEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              editable={!emailOtpSent}
              placeholder="Confirm new email"
            />

            {emailOtpSent ? (
              <>
                <Text style={{ color: colors.icon, fontFamily: fontFamily.semibold, fontSize: 12, marginBottom: spacing.sm }}>
                  A verification code has been sent to your new email address.
                </Text>
                <Field
                  label="6-Digit Verification Code"
                  value={emailOtp}
                  onChangeText={setEmailOtp}
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="123456"
                />
                <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
                  <Button title="Verify OTP & Update Email" onPress={verifyEmailOtp} loading={emailBusy} />
                  <Button
                    title={emailCooldown > 0 ? `Resend OTP (${emailCooldown}s)` : 'Resend OTP'}
                    variant="outline"
                    disabled={emailCooldown > 0 || emailBusy}
                    onPress={sendEmailOtp}
                  />
                  <Button title={t('common.cancel')} variant="lightBlueOutline" onPress={() => setEmailModal(false)} />
                </View>
              </>
            ) : (
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
                <View style={{ flex: 1 }}>
                  <Button title={t('common.cancel')} variant="outline" onPress={() => setEmailModal(false)} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button title="Send OTP" onPress={sendEmailOtp} loading={emailBusy} />
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* 2FA Setup / Disable Modal */}
      <Modal visible={twoFactorModal !== null} transparent animationType="fade" onRequestClose={() => setTwoFactorModal(null)}>
        <View style={styles.dialogBackdrop}>
          <View style={[styles.dialogCard, { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl }]}>
            {twoFactorModal === 'enable' ? (
              <>
                <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.xs }]}>
                  Enable Two-Factor Auth
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.md }]}>
                  Adding Email OTP verification protects your account even if your password is compromised. Enter the 6-digit code sent to {candidate?.email}.
                </Text>
                <Field
                  label="6-Digit Verification Code"
                  value={twoFactorOtp}
                  onChangeText={setTwoFactorOtp}
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="123456"
                />
                <View style={{ gap: spacing.sm }}>
                  <Button title="Verify & Enable 2FA" onPress={confirmEnable2FA} loading={twoFactorBusy} />
                  <Button
                    title={twoFactorCooldown > 0 ? `Resend OTP (${twoFactorCooldown}s)` : 'Resend OTP'}
                    variant="outline"
                    disabled={twoFactorCooldown > 0 || twoFactorBusy}
                    onPress={() => toggle2FA(true)}
                  />
                  <Button title={t('common.cancel')} variant="lightBlueOutline" onPress={() => setTwoFactorModal(null)} />
                </View>
              </>
            ) : (
              <>
                <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.xs }]}>
                  Disable Two-Factor Auth
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.md }]}>
                  Enter your account password to confirm disabling Email OTP 2FA.
                </Text>
                <PasswordInput label="Password" value={twoFactorPw} onChangeText={setTwoFactorPw} />
                <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
                  <View style={{ flex: 1 }}>
                    <Button title={t('common.cancel')} variant="outline" onPress={() => setTwoFactorModal(null)} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button title="Disable 2FA" variant="danger" onPress={confirmDisable2FA} loading={twoFactorBusy} />
                  </View>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Language Picker Modal */}
      <Modal visible={langModal} transparent animationType="fade" onRequestClose={() => setLangModal(false)}>
        <View style={styles.dialogBackdrop}>
          <View style={[styles.dialogCard, { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl }]}>
            <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.md }]}>
              {t('settings.language')}
            </Text>
            <View style={{ gap: spacing.xs + 2 }}>
              {SUPPORTED_LANGUAGES.map((item) => {
                const selected = language === item.code;
                return (
                  <Pressable
                    key={item.code}
                    onPress={() => selectLanguage(item.code)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: spacing.md,
                      borderRadius: radius.sm,
                      backgroundColor: selected ? colors.chipBg : colors.background,
                      borderWidth: 1,
                      borderColor: selected ? colors.primary : colors.border,
                    }}
                  >
                    <Text
                      style={[
                        typography.body,
                        {
                          color: selected ? colors.primary : colors.textPrimary,
                          fontFamily: selected ? fontFamily.bold : fontFamily.medium,
                        },
                      ]}
                    >
                      {item.nativeLabel}
                    </Text>
                    {selected ? <Ionicons name="checkmark-circle" size={20} color={colors.primary} /> : null}
                  </Pressable>
                );
              })}
            </View>
            <View style={{ marginTop: spacing.lg }}>
              <Button title={t('common.cancel')} variant="outline" onPress={() => setLangModal(false)} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Active Sessions Modal */}
      <Modal visible={sessionsModal} transparent animationType="fade" onRequestClose={() => setSessionsModal(false)}>
        <View style={styles.dialogBackdrop}>
          <View style={[styles.dialogCard, { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md }}>
              <Text style={[typography.title, { color: colors.textPrimary, flex: 1 }]}>
                {t('settings.activeSessions')}
              </Text>
              <Pressable
                onPress={() => setSessionsModal(false)}
                accessibilityLabel="Close"
                accessibilityRole="button"
                hitSlop={8}
                style={{ padding: 4 }}
              >
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>
            <Text style={[typography.body, { color: colors.textPrimary, fontFamily: fontFamily.semibold }]}>
              Current Device ({Platform.OS.toUpperCase()})
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
              Signed in as {candidate?.email}
            </Text>
            {lastLoginAt ? (
              <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                Last login: {new Date(lastLoginAt).toLocaleString()}
              </Text>
            ) : null}
            {lastLogoutAllAt ? (
              <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                Last logout-all: {new Date(lastLogoutAllAt).toLocaleString()}
              </Text>
            ) : null}
          </View>
        </View>
      </Modal>
      {/* Change Password Modal */}
      <Modal visible={pwModal} transparent animationType="fade" onRequestClose={() => setPwModal(false)}>
        <View style={styles.dialogBackdrop}>
          <View style={[styles.dialogCard, { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl }]}>
            <Text style={[typography.title, { color: colors.textPrimary, marginBottom: spacing.xs }]}>
              Change Password
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.md }]}>
              {PASSWORD_RULE_HINT}
            </Text>
            <PasswordInput label="Current Password" value={curPw} onChangeText={setCurPw} />
            <PasswordInput label="New Password" value={nextPw} onChangeText={setNextPw} />
            <PasswordInput label="Confirm New Password" value={confirmPw} onChangeText={setConfirmPw} />
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
              <View style={{ flex: 1 }}>
                <Button title={t('common.cancel')} variant="outline" onPress={() => setPwModal(false)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button title="Update" onPress={submitPasswordChange} loading={pwBusy} />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function NavRow({
  icon,
  label,
  subtitle,
  rightText,
  onPress,
  last = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle?: string;
  rightText?: string;
  onPress: () => void;
  last?: boolean;
}) {
  const { colors, spacing, typography, fontFamily } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          paddingHorizontal: spacing.lg,
          paddingVertical: subtitle ? spacing.sm : 0,
          backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
          borderBottomWidth: last ? 0 : 1,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <Ionicons name={icon} size={20} color={colors.link} />
      <View style={{ flex: 1, marginLeft: spacing.md }}>
        <Text
          style={[typography.body, { color: colors.textPrimary, fontFamily: fontFamily.medium }]}
          numberOfLines={1}
        >
          {label}
        </Text>
        {subtitle ? (
          <Text style={[typography.caption, { color: colors.link }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {rightText ? (
        <Text
          style={[typography.caption, { color: colors.textSecondary, marginRight: 6, maxWidth: 130 }]}
          numberOfLines={1}
        >
          {rightText}
        </Text>
      ) : null}
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

function ToggleRow({
  icon,
  label,
  subtitle,
  value,
  onChange,
  last = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  last?: boolean;
}) {
  const { colors, brand, spacing, typography, fontFamily } = useTheme();
  return (
    <View
      style={[
        styles.row,
        {
          paddingHorizontal: spacing.lg,
          paddingVertical: subtitle ? spacing.sm : 0,
          backgroundColor: colors.surface,
          borderBottomWidth: last ? 0 : 1,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <Ionicons name={icon} size={20} color={colors.link} />
      <View style={{ flex: 1, marginLeft: spacing.md }}>
        <Text
          style={[typography.body, { color: colors.textPrimary, fontFamily: fontFamily.medium }]}
          numberOfLines={1}
        >
          {label}
        </Text>
        {subtitle ? (
          <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
  },
  eyeBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 26, 63, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  dialogCard: {},
});

export default function SettingsScreen() {
  return (
    <AuthGate>
      <SettingsBody />
    </AuthGate>
  );
}
