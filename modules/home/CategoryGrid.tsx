import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export type CategoryItem = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  q?: string;
  location?: string;
};

const CATEGORIES: CategoryItem[] = [
  { label: 'IT', icon: 'code-slash-outline', q: 'IT' },
  { label: 'Sales', icon: 'trending-up-outline', q: 'Sales' },
  { label: 'Engineering', icon: 'construct-outline', q: 'Engineering' },
  { label: 'Healthcare', icon: 'medkit-outline', q: 'Healthcare' },
  { label: 'Fresher', icon: 'school-outline', q: 'Fresher' },
  { label: 'Remote', icon: 'laptop-outline', location: 'Remote' },
  { label: 'Logistics', icon: 'cube-outline', q: 'Logistics' },
  { label: 'Finance', icon: 'cash-outline', q: 'Finance' },
];

export function CategoryGrid({
  onSelectCategory,
  onPressSeeAll,
}: {
  onSelectCategory: (cat: CategoryItem) => void;
  onPressSeeAll?: () => void;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Browse by category</Text>
        {onPressSeeAll ? (
          <TouchableOpacity onPress={onPressSeeAll} hitSlop={8}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={styles.grid}>
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat.label}
            activeOpacity={0.8}
            onPress={() => onSelectCategory(cat)}
            style={styles.tile}
          >
            <View style={styles.iconCircle}>
              <Ionicons name={cat.icon} size={20} color="#1F3266" />
            </View>
            <Text style={styles.label} numberOfLines={1}>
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
    color: '#1F3266',
  },
  seeAll: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#2BB3B8',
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
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    shadowColor: '#0F1C3C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#E6FAF7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  label: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#1F3266',
    textAlign: 'center',
  },
});

