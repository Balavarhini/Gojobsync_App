import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type IconName = keyof typeof Ionicons.glyphMap;

export function AppHeader({
  title,
  titleContent,
  subtitle,
  actionIcon,
  actionLabel,
  onAction,
  unread,
  onBack,
  leftAccessory,
  rightAccessory,
  children,
  style,
}: {
  title?: string;
  titleContent?: React.ReactNode;
  subtitle?: string;
  actionIcon?: IconName;
  actionLabel?: string;
  onAction?: () => void;
  unread?: boolean;
  onBack?: () => void;
  leftAccessory?: React.ReactNode;
  rightAccessory?: React.ReactNode;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={['#14254F', '#1F3266', '#1D6C84']}
      start={{ x: 1, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={[styles.header, { paddingTop: insets.top + 10 }, style]}
    >
      <View style={styles.titleRow}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
          </Pressable>
        ) : leftAccessory ? (
          <View style={styles.accessory}>{leftAccessory}</View>
        ) : null}

        <View style={styles.titleBlock}>
          {titleContent || (
            <>
              {title ? (
                <Text style={styles.title} numberOfLines={1}>
                  {title}
                </Text>
              ) : null}
              {subtitle ? (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </>
          )}
        </View>

        {rightAccessory ? (
          <View style={styles.accessory}>{rightAccessory}</View>
        ) : actionIcon && onAction ? (
          <Pressable
            onPress={onAction}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
          >
            <Ionicons name={actionIcon} size={22} color="#FFFFFF" />
            {unread ? <View style={styles.unreadDot} /> : null}
          </Pressable>
        ) : null}
      </View>
      {children ? <View style={styles.children}>{children}</View> : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 18,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
  },
  titleRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  accessory: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: '#FFFFFF',
    fontFamily: 'Inter_700Bold',
    fontSize: 22,
    lineHeight: 28,
  },
  subtitle: {
    color: '#98E8DE',
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    lineHeight: 18,
    marginTop: 1,
  },
  children: {
    marginTop: 14,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    position: 'absolute',
    right: 9,
    top: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#98E8DE',
  },
});
