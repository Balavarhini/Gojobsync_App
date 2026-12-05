import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../lib/theme';

export function GradientHeader({
  children,
  style,
  includeTopInset = true,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  includeTopInset?: boolean;
}) {
  const { brand, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={brand.heroGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        {
          paddingTop: (includeTopInset ? insets.top : 0) + spacing.lg,
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing.xl,
        },
        style,
      ]}
    >
      {children}
    </LinearGradient>
  );
}

