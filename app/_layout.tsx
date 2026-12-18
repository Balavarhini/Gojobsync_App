import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/inter';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, Text, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../lib/queryClient';
import { AppAlertHost } from '../components/AppAlert';
import { AppToastHost } from '../components/AppToast';
import { DrawerProvider } from '../components/AppDrawer';
import { PrivacyOverlay } from '../components/PrivacyOverlay';
import { SplashOverlay } from '../components/SplashOverlay';
import { AuthProvider, useAuth } from '../lib/auth';
import { isBiometricLoginEnabled, promptAppLock } from '../lib/biometrics';
import { I18nProvider, useI18n } from '../lib/i18n';
import { ensureAndroidChannel, routeFromNotificationData } from '../lib/notifications';
import { ThemeProvider, useTheme } from '../lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => { });

function RootNavigator() {
  const router = useRouter();
  const { colors, fontFamily, isDark, themeLoaded } = useTheme();
  const { t } = useI18n();
  const { booting, initError, retryInit, candidate } = useAuth();
  const handledNotifIdRef = useRef<string | null>(null);
  const backgroundAtRef = useRef<number | null>(null);
  const [privacyShield, setPrivacyShield] = useState(false);
  const [appLocked, setAppLocked] = useState(false);
  const initialLockCheckedRef = useRef(false);
  const appReady = !booting && themeLoaded && !initError;

  const runAppLockCheck = async () => {
    const enabled = await isBiometricLoginEnabled();
    if (!enabled) return;
    setAppLocked(true);
    const ok = await promptAppLock();
    if (ok) setAppLocked(false);
  };

  useEffect(() => {
    if (appReady && candidate && !initialLockCheckedRef.current) {
      initialLockCheckedRef.current = true;
      runAppLockCheck();
    }
    if (!candidate) {
      initialLockCheckedRef.current = false;
      setAppLocked(false);
    }
  }, [appReady, candidate]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'inactive' || nextState === 'background') {
        setPrivacyShield(true);
        if (nextState === 'background' && !backgroundAtRef.current) {
          backgroundAtRef.current = Date.now();
        }
      } else if (nextState === 'active') {
        setPrivacyShield(false);
        const bgAt = backgroundAtRef.current;
        backgroundAtRef.current = null;
        if (bgAt && Date.now() - bgAt > 5 * 60 * 1000 && candidate) {
          runAppLockCheck();
        }
      }
    });
    return () => sub.remove();
  }, [candidate]);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => { });
    ensureAndroidChannel();

    // Cold-start notification tap
    Notifications.getLastNotificationResponseAsync()
      .then((res) => {
        const id = res?.notification?.request?.identifier;
        if (res && id && handledNotifIdRef.current !== id) {
          handledNotifIdRef.current = id;
          const data = res.notification.request.content.data as Record<string, unknown> | undefined;
          routeFromNotificationData(router, data);
        }
      })
      .catch(() => { });

    // Foreground / background notification tap
    const sub = Notifications.addNotificationResponseReceivedListener((res) => {
      const id = res?.notification?.request?.identifier;
      if (id && handledNotifIdRef.current === id) return;
      handledNotifIdRef.current = id || null;
      const data = res.notification.request.content.data as Record<string, unknown> | undefined;
      routeFromNotificationData(router, data);
    });

    return () => sub.remove();
  }, [router]);

  return (
    <DrawerProvider>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {appReady ? (
        <Stack
          screenOptions={{
            headerTintColor: colors.textPrimary,
            headerStyle: { backgroundColor: colors.tabBar },
            headerTitleStyle: { fontFamily: fontFamily.bold, fontSize: 17 },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.bgBottom },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="job/[id]" options={{ title: 'Job details' }} />
          <Stack.Screen name="notifications" options={{ headerShown: false }} />
          <Stack.Screen name="settings" options={{ title: t('settings.title') }} />
          <Stack.Screen name="packages" options={{ title: 'Career Packages' }} />
          <Stack.Screen name="help-center" options={{ headerShown: false }} />
          <Stack.Screen name="faqs" options={{ title: t('settings.faqs') }} />
          <Stack.Screen
            name="login"
            options={{ title: 'Log in', presentation: 'modal', headerShown: false }}
          />
          <Stack.Screen
            name="register"
            options={{ title: 'Create account', presentation: 'modal', headerShown: false }}
          />
          <Stack.Screen
            name="verify-email"
            options={{ title: 'Verify Email', presentation: 'modal', headerShown: false }}
          />
          <Stack.Screen
            name="forgot-password"
            options={{ title: 'Forgot Password', presentation: 'modal', headerShown: false }}
          />
          <Stack.Screen
            name="reset-password"
            options={{ title: 'Reset Password', presentation: 'modal', headerShown: false }}
          />
        </Stack>
      ) : null}
      <SplashOverlay ready={appReady} error={initError} onRetry={retryInit} />
      <PrivacyOverlay visible={privacyShield || appLocked} />
      {appLocked && !privacyShield ? (
        <View
          style={{
            position: 'absolute',
            bottom: 90,
            left: 0,
            right: 0,
            zIndex: 100000,
            alignItems: 'center',
          }}
        >
          <Pressable
            onPress={runAppLockCheck}
            style={{
              backgroundColor: '#98E8DE',
              paddingHorizontal: 24,
              paddingVertical: 12,
              borderRadius: 12,
            }}
          >
            <Text style={{ color: '#1F3266', fontFamily: fontFamily.bold, fontSize: 15 }}>
              Unlock GoJobSync
            </Text>
          </Pressable>
        </View>
      ) : null}
      <AppAlertHost />
      <AppToastHost />
    </DrawerProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  if (!fontsLoaded) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <ThemeProvider>
          <I18nProvider>
            <AuthProvider>
              <RootNavigator />
            </AuthProvider>
          </I18nProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
