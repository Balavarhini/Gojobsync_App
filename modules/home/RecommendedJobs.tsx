import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Avatar } from '../../components/ui';
import { formatSalaryDisplay } from '../../lib/api';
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
  if (!jobs.length) return null;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Recommended for you</Text>
        <TouchableOpacity onPress={onPressSeeAll} hitSlop={8}>
          <Text style={styles.seeAll}>See all</Text>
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
              style={styles.card}
            >
              <View style={styles.cardTop}>
                <Avatar name={company} size={40} tone="lightBlue" />
                <View style={styles.matchBadge}>
                  <Text style={styles.matchText}>{job.matchPercent}% match</Text>
                </View>
              </View>

              <Text style={styles.jobTitle} numberOfLines={2}>
                {job.title}
              </Text>
              <Text style={styles.company} numberOfLines={1}>
                {company}
              </Text>

              <View style={styles.bottomBlock}>
                <View style={styles.metaRow}>
                  <Ionicons name="location-outline" size={14} color="#5B6475" />
                  <Text style={styles.metaText} numberOfLines={1}>
                    {job.location || 'India'}
                  </Text>
                </View>

                <Text style={styles.salary} numberOfLines={1}>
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
    color: '#1F3266',
  },
  seeAll: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#2BB3B8',
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  card: {
    width: 260,
    minHeight: 186,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    justifyContent: 'space-between',
    shadowColor: '#0F1C3C',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 4,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  matchBadge: {
    backgroundColor: '#98E8DE',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  matchText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
    color: '#1F3266',
  },
  jobTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#1F3266',
    lineHeight: 20,
    minHeight: 40,
  },
  company: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: '#5B6475',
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
    color: '#5B6475',
  },
  salary: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
    color: '#1D6C84',
    marginTop: 6,
  },
});
