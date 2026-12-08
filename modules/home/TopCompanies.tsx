import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Avatar } from '../../components/ui';
import { TopCompanyItem } from './useHomeData';

export function TopCompanies({
  companies,
  onPressCompany,
  onPressSeeAll,
}: {
  companies: TopCompanyItem[];
  onPressCompany: (companyName: string) => void;
  onPressSeeAll?: () => void;
}) {
  if (!companies.length) return null;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Top companies hiring</Text>
        {onPressSeeAll ? (
          <TouchableOpacity onPress={onPressSeeAll} hitSlop={8}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={styles.row}>
        {companies.map((c) => (
          <TouchableOpacity
            key={c.name}
            activeOpacity={0.85}
            onPress={() => onPressCompany(c.name)}
            style={styles.card}
          >
            <Avatar name={c.name} size={42} tone="lightBlue" />
            <Text style={styles.name} numberOfLines={2}>
              {c.name}
            </Text>
            <View style={styles.countBadge}>
              <Text style={styles.countText}>
                {c.jobCount} {c.jobCount === 1 ? 'job' : 'jobs'}
              </Text>
            </View>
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
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  card: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    shadowColor: '#0F1C3C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  name: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
    color: '#1F3266',
    textAlign: 'center',
    marginTop: 10,
    minHeight: 34,
  },
  countBadge: {
    marginTop: 8,
    backgroundColor: '#E6FAF7',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  countText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: '#1D6C84',
  },
});

