import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

export type AlertType = 'success' | 'error' | 'warning' | 'info';

export type AppAlertOptions = {
  type?: AlertType;
  title: string;
  message?: string;
  primaryText?: string;
  onPrimary?: () => void;
  secondaryText?: string;
  onSecondary?: () => void;
  dismissible?: boolean;
};

type AlertListener = (opts: AppAlertOptions | null) => void;
const listeners = new Set<AlertListener>();

export function showAlert(opts: AppAlertOptions) {
  listeners.forEach((fn) => fn(opts));
}

export function hideAlert() {
  listeners.forEach((fn) => fn(null));
}

export const ALERT_COLORS = {
  accent: '#98E8DE',
  navy: '#1F3266',
  body: '#5B6475',
  overlay: 'rgba(15, 28, 60, 0.45)',
  successIcon: '#1F3266',
  successBg: '#98E8DE',
  errorIcon: '#E5484D',
  errorBg: '#FDECEC',
  warningIcon: '#F59E0B',
  warningBg: '#FFF4E5',
  infoIcon: '#1F3266',
  infoBg: '#E6EBF5',
} as const;

function getBadgeStyle(type: AlertType) {
  switch (type) {
    case 'success':
      return {
        bg: ALERT_COLORS.successBg,
        iconColor: ALERT_COLORS.successIcon,
        iconName: 'checkmark' as const,
      };
    case 'error':
      return {
        bg: ALERT_COLORS.errorBg,
        iconColor: ALERT_COLORS.errorIcon,
        iconName: 'close' as const,
      };
    case 'warning':
      return {
        bg: ALERT_COLORS.warningBg,
        iconColor: ALERT_COLORS.warningIcon,
        iconName: 'warning' as const,
      };
    case 'info':
    default:
      return {
        bg: ALERT_COLORS.infoBg,
        iconColor: ALERT_COLORS.infoIcon,
        iconName: 'information' as const,
      };
  }
}

export function AppAlertHost() {
  const [alert, setAlert] = useState<AppAlertOptions | null>(null);
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const listener: AlertListener = (opts) => setAlert(opts);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  useEffect(() => {
    if (alert) {
      scaleAnim.setValue(0.9);
      opacityAnim.setValue(0);
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [alert, scaleAnim, opacityAnim]);

  if (!alert) return null;

  const type: AlertType = alert.type || 'info';
  const badge = getBadgeStyle(type);
  const primaryLabel = alert.primaryText || 'OK';
  const canDismissOutside = alert.dismissible !== false;

  const close = () => setAlert(null);

  const handlePrimary = () => {
    const cb = alert.onPrimary;
    close();
    cb?.();
  };

  const handleSecondary = () => {
    const cb = alert.onSecondary;
    close();
    cb?.();
  };

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => {
        if (canDismissOutside) close();
      }}
    >
      <Animated.View
        style={[
          styles.overlay,
          { opacity: opacityAnim },
          Platform.OS === 'web' ? ({ backdropFilter: 'blur(4px)' } as any) : null,
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (canDismissOutside) close();
          }}
        />
        <Animated.View
          style={[
            styles.card,
            {
              opacity: opacityAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <View style={styles.topStrip} />
          <View style={styles.body}>
            <View style={[styles.badge, { backgroundColor: badge.bg }]}>
              <Ionicons name={badge.iconName} size={34} color={badge.iconColor} />
            </View>

            <Text style={styles.title}>{alert.title}</Text>

            {!!alert.message && <Text style={styles.message}>{alert.message}</Text>}

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handlePrimary}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>{primaryLabel}</Text>
            </TouchableOpacity>

            {!!alert.secondaryText && (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleSecondary}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>{alert.secondaryText}</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: ALERT_COLORS.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '85%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#0F1C3C',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.18,
    shadowRadius: 28,
    elevation: 16,
  },
  topStrip: {
    height: 6,
    width: '100%',
    backgroundColor: ALERT_COLORS.accent,
  },
  body: {
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    alignItems: 'center',
  },
  badge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 21,
    lineHeight: 27,
    color: ALERT_COLORS.navy,
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    lineHeight: 22,
    color: ALERT_COLORS.body,
    textAlign: 'center',
    marginBottom: 22,
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: ALERT_COLORS.accent,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: ALERT_COLORS.navy,
    textAlign: 'center',
  },
  secondaryBtn: {
    marginTop: 10,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: ALERT_COLORS.body,
    textAlign: 'center',
  },
});

