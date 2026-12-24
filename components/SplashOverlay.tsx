import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { fetchSeasonalTheme, SeasonalTheme } from '../lib/seasonalTheme';

const NAVY = '#0A2E5C';
const TURQUOISE = '#06B6D4';
const TARGET_SPLASH_MS = 3000;

export function SplashOverlay({
  ready,
  error,
  onRetry,
}: {
  ready: boolean;
  error?: string | null;
  onRetry?: () => void;
}) {
  const [hidden, setHidden] = useState(false);
  const [seasonal, setSeasonal] = useState<SeasonalTheme | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);
  const mountTimeRef = useRef(Date.now());
  const fade = useRef(new Animated.Value(1)).current;
  const logoScale = useRef(new Animated.Value(0.9)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const drift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((v) => setReduceMotion(Boolean(v))).catch(() => {});
    fetchSeasonalTheme().then((t) => setSeasonal(t)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!seasonal || reduceMotion) return;
    const anim = Animated.timing(drift, {
      toValue: 1,
      duration: 2600,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [seasonal, reduceMotion, drift]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 7,
        tension: 60,
        useNativeDriver: true,
      }),
    ]).start();

    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [logoOpacity, logoScale, spin]);

  useEffect(() => {
    if (!ready || error) return;
    const elapsed = Date.now() - mountTimeRef.current;
    const remaining = Math.max(0, TARGET_SPLASH_MS - elapsed);

    const t = setTimeout(() => {
      Animated.timing(fade, {
        toValue: 0,
        duration: 320,
        useNativeDriver: true,
      }).start(() => setHidden(true));
    }, remaining);
    return () => clearTimeout(t);
  }, [ready, error, fade]);

  if (hidden) return null;

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.container, { opacity: fade }]}>
      <LinearGradient
        colors={['#ECFEFF', '#FFFFFF', '#F0FDFA']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Subtle top-left curved waves */}
      <View style={styles.topWaveTurquoise} />
      <View style={styles.topWaveNavy} />

      {/* Subtle bottom-right curved waves */}
      <View style={styles.bottomWaveTurquoise} />
      <View style={styles.bottomWaveNavy} />

      {seasonal ? (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: drift.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.3, 0.85, 0.55] }),
              transform: [
                {
                  translateY: reduceMotion
                    ? 0
                    : drift.interpolate({ inputRange: [0, 1], outputRange: [-10, 14] }),
                },
              ],
            },
          ]}
        >
          <Ionicons
            name={
              seasonal.name === 'christmas'
                ? 'snow-outline'
                : seasonal.name === 'newyear'
                  ? 'sparkles-outline'
                  : 'flame-outline'
            }
            size={28}
            color={seasonal.name === 'christmas' ? '#2BB3B8' : '#D97706'}
            style={{ position: 'absolute', top: '20%', left: '16%' }}
          />
          <Ionicons
            name={
              seasonal.name === 'christmas'
                ? 'snow-outline'
                : seasonal.name === 'newyear'
                  ? 'sparkles-outline'
                  : 'flame-outline'
            }
            size={22}
            color={seasonal.name === 'christmas' ? '#1F3266' : '#F59E0B'}
            style={{ position: 'absolute', top: '26%', right: '18%' }}
          />
          <Ionicons
            name={
              seasonal.name === 'christmas'
                ? 'snow-outline'
                : seasonal.name === 'newyear'
                  ? 'sparkles-outline'
                  : 'flame-outline'
            }
            size={24}
            color={seasonal.name === 'christmas' ? '#2BB3B8' : '#D97706'}
            style={{ position: 'absolute', bottom: '28%', left: '22%' }}
          />
        </Animated.View>
      ) : null}

      <Animated.View
        style={[
          styles.centerContent,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          },
        ]}
      >
        <Image
          source={
            seasonal?.name === 'christmas'
              ? require('../assets/icon-christmas.png')
              : require('../assets/logo-mark.png')
          }
          style={[
            styles.logo,
            seasonal?.name === 'christmas' ? { borderRadius: 24 } : undefined,
          ]}
          resizeMode={seasonal?.name === 'christmas' ? 'cover' : 'contain'}
        />

        <Text style={styles.brandTitle}>
          <Text style={{ color: NAVY }}>GoJob</Text>
          <Text style={{ color: TURQUOISE }}>Sync</Text>
        </Text>

        <Text style={styles.tagline}>Your Career Journey Starts Here</Text>
      </Animated.View>

      {error ? (
        <View style={styles.errorBox}>
          <Ionicons name="cloud-offline-outline" size={22} color="#DC2626" />
          <Text style={styles.errorText}>{error}</Text>
          {onRetry ? (
            <Pressable
              onPress={onRetry}
              style={({ pressed }) => [
                styles.retryBtn,
                { opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Ionicons name="refresh-outline" size={16} color="#FFFFFF" />
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <View style={styles.loaderWrap}>
          <Animated.View style={[styles.spinnerRing, { transform: [{ rotate }] }]}>
            <View style={styles.spinnerArc} />
          </Animated.View>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    zIndex: 999,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  topWaveTurquoise: {
    position: 'absolute',
    top: -120,
    left: -110,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(6, 182, 212, 0.22)',
  },
  topWaveNavy: {
    position: 'absolute',
    top: -150,
    left: -140,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(10, 46, 92, 0.88)',
  },
  bottomWaveTurquoise: {
    position: 'absolute',
    bottom: -130,
    right: -110,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(6, 182, 212, 0.22)',
  },
  bottomWaveNavy: {
    position: 'absolute',
    bottom: -160,
    right: -140,
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(10, 46, 92, 0.88)',
  },
  centerContent: {
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  logo: {
    width: 132,
    height: 132,
    marginBottom: 18,
  },
  brandTitle: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  tagline: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: '500',
    color: '#334155',
    textAlign: 'center',
  },
  loaderWrap: {
    position: 'absolute',
    bottom: 64,
    alignItems: 'center',
    gap: 10,
  },
  spinnerRing: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 3,
    borderColor: '#CFFAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinnerArc: {
    position: 'absolute',
    top: -3,
    left: -3,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 3,
    borderColor: 'transparent',
    borderTopColor: TURQUOISE,
    borderRightColor: NAVY,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
    color: NAVY,
  },
  errorBox: {
    position: 'absolute',
    bottom: 48,
    left: 24,
    right: 24,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    fontSize: 13,
    color: '#334155',
    textAlign: 'center',
    lineHeight: 18,
  },
  retryBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0891B2',
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
