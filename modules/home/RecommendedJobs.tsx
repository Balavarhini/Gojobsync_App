import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Avatar } from '../../components/ui';
import { formatSalaryDisplay } from '../../lib/api';
import { useTheme } from '../../lib/theme';
import { RecommendedJobItem } from './useHomeData';

export function RecommendedJobs({
  jobs,
  onPressJob,
  onPressSeeAll,
}: {
  jobs: RecommendedJobItem[];
  onPressJob: (jobId: string) => void;
  onPressSeeAll: () => void;
}) {
  const { colors, shadows } = useTheme();
  if (!jobs.length) return null;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Recommended for you</Text>
        <TouchableOpacity onPress={onPressSeeAll} hitSlop={8}>
          <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {jobs.map((job) => {
          const company = job.company || 'GoJobSync Partner';
          const salaryText = formatSalaryDisplay(job.salaryRange);
          return (
            <TouchableOpacity
              key={job.id}
              activeOpacity={0.85}
              onPress={() => onPressJob(job.id)}
              style={[styles.card, shadows.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
            >
              <View style={styles.cardTop}>
                <Avatar name={company} size={40} tone="lightBlue" />
                <View style={[styles.matchBadge, { backgroundColor: colors.accent }]}>
                  <Text style={[styles.matchText, { color: colors.primaryDark }]}>{job.matchPercent}% match</Text>
                </View>
              </View>

              <Text style={[styles.jobTitle, { color: colors.textPrimary }]} numberOfLines={2}>
                {job.title}
              </Text>
              <Text style={[styles.company, { color: colors.textSecondary }]} numberOfLines={1}>
                {company}
              </Text>

              <View style={styles.bottomBlock}>
                <View style={styles.metaRow}>
                  <Ionicons name="location-outline" size={14} color={colors.textSecondary} />
                  <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
                    {job.location || 'India'}
                  </Text>
                </View>

                <Text style={[styles.salary, { color: colors.teal }]} numberOfLines={1}>
                  {salaryText || 'Salary not disclosed'}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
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
  scrollContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  card: {
    width: 260,
    minHeight: 186,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    justifyContent: 'space-between',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  matchBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  matchText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
  },
  jobTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    lineHeight: 20,
    minHeight: 40,
  },
  company: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    marginTop: 4,
  },
  bottomBlock: {
    marginTop: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
  },
  salary: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
    marginTop: 6,
  },
});
