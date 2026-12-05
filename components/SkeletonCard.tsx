import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useTheme } from '../lib/theme';

export function SkeletonCard() {
  const { colors, radius, spacing, shadows } = useTheme();
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  const blockBg = colors.skeleton;

  return (
    <Animated.View
      style={[
        styles.card,
        shadows.card,
        {
          opacity,
          backgroundColor: colors.card,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          padding: spacing.lg,
          marginHorizontal: spacing.lg,
          marginTop: spacing.md,
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={[styles.avatar, { backgroundColor: blockBg }]} />
        <View style={{ flex: 1, marginLeft: spacing.md }}>
          <View style={[styles.line, { width: '72%', height: 16, backgroundColor: blockBg }]} />
          <View style={[styles.line, { width: '45%', height: 13, marginTop: 8, backgroundColor: blockBg }]} />
        </View>
      </View>
      <View style={[styles.line, { width: '88%', height: 12, marginTop: spacing.lg, backgroundColor: blockBg }]} />
      <View style={[styles.chipRow, { marginTop: spacing.md }]}>
        <View style={[styles.chip, { width: 68, backgroundColor: blockBg }]} />
        <View style={[styles.chip, { width: 82, backgroundColor: blockBg }]} />
        <View style={[styles.chip, { width: 60, backgroundColor: blockBg }]} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {},
  topRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  line: { borderRadius: 6 },
  chipRow: { flexDirection: 'row', gap: 8 },
  chip: { height: 24, borderRadius: 999 },
});

