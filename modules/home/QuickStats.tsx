import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../lib/theme';

export type QuickStatsData = {
  applied: number;
  shortlisted: number;
  interviews: number;
  profileViews: number;
};

const ITEMS: Array<{
  key: keyof QuickStatsData;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'applied', label: 'Applied', icon: 'paper-plane-outline' },
  { key: 'shortlisted', label: 'Shortlisted', icon: 'star-outline' },
  { key: 'interviews', label: 'Interviews', icon: 'videocam-outline' },
  { key: 'profileViews', label: 'Profile views', icon: 'eye-outline' },
];

export function QuickStats({
  stats,
  onPressStat,
}: {
  stats: QuickStatsData;
  onPressStat: (key: keyof QuickStatsData) => void;
}) {
  const { colors, shadows } = useTheme();
  return (
    <View style={styles.grid}>
      {ITEMS.map((item) => (
        <TouchableOpacity
          key={item.key}
          activeOpacity={0.8}
          onPress={() => onPressStat(item.key)}
          style={[styles.box, shadows.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
        >
          <View style={[styles.iconWrap, { backgroundColor: colors.primaryTint }]}>
            <Ionicons name={item.icon} size={17} color={colors.primary} />
          </View>
          <Text style={[styles.value, { color: colors.textPrimary }]}>{stats[item.key]}</Text>
          <Text style={[styles.label, { color: colors.textSecondary }]} numberOfLines={1}>
            {item.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 10,
    marginTop: 18,
  },
  box: {
    width: '48.4%',
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  value: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 22,
  },
  label: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    marginTop: 2,
  },
});

