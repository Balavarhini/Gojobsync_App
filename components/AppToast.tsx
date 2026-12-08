import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ALERT_COLORS, AlertType } from './AppAlert';

export type AppToastOptions = {
  type?: AlertType;
  title: string;
  message?: string;
  durationMs?: number;
};

type ToastItem = AppToastOptions & {
  id: string;
  type: AlertType;
};

type ToastListener = (opts: AppToastOptions) => void;
const toastListeners = new Set<ToastListener>();
let toastSeq = 0;

export function showToast(opts: AppToastOptions) {
  toastListeners.forEach((fn) => fn(opts));
}

function getToastStyle(type: AlertType) {
  switch (type) {
    case 'success':
      return {
        borderColor: '#98E8DE',
        badgeBg: '#98E8DE',
        iconColor: '#1F3266',
        iconName: 'checkmark' as const,
      };
    case 'error':
      return {
        borderColor: '#E5484D',
        badgeBg: '#FDECEC',
        iconColor: '#E5484D',
        iconName: 'close' as const,
      };
    case 'warning':
      return {
        borderColor: '#F59E0B',
        badgeBg: '#FFF4E5',
        iconColor: '#F59E0B',
        iconName: 'warning' as const,
      };
    case 'info':
    default:
      return {
        borderColor: '#1F3266',
        badgeBg: '#E6EBF5',
        iconColor: '#1F3266',
        iconName: 'information' as const,
      };
  }
}

function ToastCard({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: (id: string) => void;
}) {
  const translateY = useRef(new Animated.Value(-24)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dismissedRef = useRef(false);

  const dismiss = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -20,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => onDismiss(item.id));
  }, [item.id, onDismiss, opacity, translateY]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();

    dismissTimerRef.current = setTimeout(dismiss, item.durationMs ?? 3000);
    return () => {
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    };
  }, [dismiss, item.durationMs, opacity, translateY]);

  const theme = getToastStyle(item.type);

  return (
    <Animated.View
      style={[
        styles.toastCard,
        {
          borderLeftColor: theme.borderColor,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <View style={[styles.iconCircle, { backgroundColor: theme.badgeBg }]}>
        <Ionicons name={theme.iconName} size={18} color={theme.iconColor} />
      </View>
      <View style={styles.textWrap}>
        <Text style={styles.title} numberOfLines={1}>
          {item.title}
        </Text>
        {!!item.message && (
          <Text style={styles.message} numberOfLines={2}>
            {item.message}
          </Text>
        )}
      </View>
      <TouchableOpacity
        onPress={dismiss}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        style={styles.closeBtn}
        accessibilityLabel="Close notification"
      >
        <Ionicons name="close" size={18} color={ALERT_COLORS.body} />
      </TouchableOpacity>
    </Animated.View>
  );
}

export function AppToastHost() {
  const insets = useSafeAreaInsets();
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const listener: ToastListener = (opts) => {
      const id = `toast_${++toastSeq}_${Date.now()}`;
      setToasts((prev) => [
        ...prev.slice(-3),
        {
          ...opts,
          id,
          type: opts.type || 'info',
        },
      ]);
    };
    toastListeners.add(listener);
    return () => {
      toastListeners.delete(listener);
    };
  }, []);

  const handleDismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  if (toasts.length === 0) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { top: Math.max(insets.top, 12) + 8 }]}
    >
      {toasts.map((item) => (
        <ToastCard key={item.id} item={item} onDismiss={handleDismiss} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    gap: 10,
    alignItems: 'center',
  },
  toastCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderLeftWidth: 6,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#0F1C3C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 10,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textWrap: {
    flex: 1,
    marginRight: 8,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    lineHeight: 19,
    color: ALERT_COLORS.navy,
  },
  message: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 18,
    color: ALERT_COLORS.body,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
});

