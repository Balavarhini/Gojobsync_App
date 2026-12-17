import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../lib/theme';

export type CategoryItem = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  category: string;
  q?: string;
  location?: string;
};

const CATEGORIES: CategoryItem[] = [
  { label: 'IT', icon: 'code-slash-outline', category: 'IT' },
  { label: 'Sales', icon: 'trending-up-outline', category: 'Sales' },
  { label: 'Engineering', icon: 'construct-outline', category: 'Engineering' },
  { label: 'Healthcare', icon: 'medkit-outline', category: 'Healthcare' },
  { label: 'Fresher', icon: 'school-outline', category: 'Fresher' },
  { label: 'Remote', icon: 'laptop-outline', category: 'Remote', location: 'Remote' },
  { label: 'Logistics', icon: 'cube-outline', category: 'Logistics' },
  { label: 'Finance', icon: 'cash-outline', category: 'Finance' },
];

export function CategoryGrid({
  onSelectCategory,
  onPressSeeAll,
}: {
  onSelectCategory: (cat: CategoryItem) => void;
  onPressSeeAll?: () => void;
}) {
  const { colors, shadows } = useTheme();
  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Browse by category</Text>
        {onPressSeeAll ? (
          <TouchableOpacity onPress={onPressSeeAll} hitSlop={8}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={styles.grid}>
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat.label}
            activeOpacity={0.8}
            onPress={() => onSelectCategory(cat)}
            style={[styles.tile, shadows.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
          >
            <View style={[styles.iconCircle, { backgroundColor: colors.primaryTint }]}>
              <Ionicons name={cat.icon} size={20} color={colors.primary} />
            </View>
            <Text style={[styles.label, { color: colors.textPrimary }]} numberOfLines={1}>
              {cat.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
  },
  seeAll: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tile: {
    width: '23%',
    flexGrow: 1,
    minWidth: 74,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  label: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    textAlign: 'center',
  },
});

