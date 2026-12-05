import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../lib/theme';

export type BadgeTone = 'info' | 'warning' | 'success' | 'danger' | 'neutral';

export function Badge({
  label,
  tone = 'info',
  icon,
}: {
  label: string;
  tone?: BadgeTone;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { colors, radius, fontFamily, spacing } = useTheme();

  const palette = {
    info: { bg: colors.chipBg, text: colors.chipText },
    warning: { bg: colors.warningBg, text: colors.warningText },
    success: { bg: colors.successBg, text: colors.successText },
    danger: { bg: colors.dangerBg, text: colors.dangerText },
    neutral: { bg: colors.surfaceAlt, text: colors.textSecondary },
  }[tone];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: palette.bg,
          borderRadius: radius.pill,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs + 1,
        },
      ]}
    >
      {icon && (
        <Ionicons
          name={icon}
          size={13}
          color={palette.text}
          style={{ marginRight: spacing.xs }}
        />
      )}
      <Text
        style={{
          color: palette.text,
          fontFamily: fontFamily.semibold,
          fontSize: 12,
          lineHeight: 16,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
});

