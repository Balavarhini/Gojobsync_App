import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Avatar } from '../../components/ui';
import { useTheme } from '../../lib/theme';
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
  const { colors, shadows } = useTheme();
  if (!companies.length) return null;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Top companies hiring</Text>
        {onPressSeeAll ? (
          <TouchableOpacity onPress={onPressSeeAll} hitSlop={8}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={styles.row}>
        {companies.map((c) => (
          <TouchableOpacity
            key={c.name}
            activeOpacity={0.85}
            onPress={() => onPressCompany(c.name)}
            style={[styles.card, shadows.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
          >
            <Avatar name={c.name} size={42} tone="lightBlue" />
            <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={2}>
              {c.name}
            </Text>
            <View style={[styles.countBadge, { backgroundColor: colors.chipBg }]}>
              <Text style={[styles.countText, { color: colors.chipText }]}>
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
  },
  seeAll: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  card: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
  },
  name: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 10,
    minHeight: 34,
  },
  countBadge: {
    marginTop: 8,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  countText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
  },
});

