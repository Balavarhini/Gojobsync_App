import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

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
  tint: string;
}> = [
  { key: 'applied', label: 'Applied', icon: 'paper-plane-outline', tint: '#E6FAF7' },
  { key: 'shortlisted', label: 'Shortlisted', icon: 'star-outline', tint: '#FFF4E5' },
  { key: 'interviews', label: 'Interviews', icon: 'videocam-outline', tint: '#E6EBF5' },
  { key: 'profileViews', label: 'Profile views', icon: 'eye-outline', tint: '#F0F4F8' },
];

export function QuickStats({
  stats,
  onPressStat,
}: {
  stats: QuickStatsData;
  onPressStat: (key: keyof QuickStatsData) => void;
}) {
  return (
    <View style={styles.grid}>
      {ITEMS.map((item) => (
        <TouchableOpacity
          key={item.key}
          activeOpacity={0.8}
          onPress={() => onPressStat(item.key)}
          style={styles.box}
        >
          <View style={[styles.iconWrap, { backgroundColor: item.tint }]}>
            <Ionicons name={item.icon} size={17} color="#1F3266" />
          </View>
          <Text style={styles.value}>{stats[item.key]}</Text>
          <Text style={styles.label} numberOfLines={1}>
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
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#0F1C3C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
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
    color: '#1F3266',
  },
  label: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: '#5B6475',
    marginTop: 2,
  },
});

