import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Application } from '../../lib/api';
import { useTheme } from '../../lib/theme';

const STEPS = ['Applied', 'Viewed', 'Shortlisted', 'Interview'] as const;

function getStepIndex(status: string): number {
  const s = (status || '').toLowerCase();
  if (/interview|select|offer|hired|placed/.test(s)) return 3;
  if (/shortlist/.test(s)) return 2;
  if (/review|view|screen/.test(s)) return 1;
  return 0;
}

export function ApplicationTracker({
  application,
  onPress,
}: {
  application: Application | null;
  onPress: () => void;
}) {
  const { colors, shadows } = useTheme();
  if (!application) return null;

  const activeIdx = getStepIndex(application.status);
  const title = application.requirement?.title || 'Job Application';
  const company = application.requirement?.client?.companyName || 'GoJobSync Partner';

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Your latest application</Text>
        <TouchableOpacity onPress={onPress} hitSlop={8}>
          <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={[styles.card, shadows.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={styles.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.jobTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {title}
            </Text>
            <Text style={[styles.company, { color: colors.textSecondary }]} numberOfLines={1}>
              {company}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </View>

        <View style={styles.trackerRow}>
          {STEPS.map((step, idx) => {
            const done = idx <= activeIdx;
            const isLast = idx === STEPS.length - 1;
            return (
              <React.Fragment key={step}>
                <View style={styles.stepCol}>
                  <View style={[styles.dot, { backgroundColor: done ? colors.accent : colors.surfaceAlt }]}>
                    {done ? <Ionicons name="checkmark" size={12} color={colors.primaryDark} /> : null}
                  </View>
                  <Text style={[styles.stepLabel, { color: done ? colors.textPrimary : colors.textSecondary }, done && styles.stepLabelDone]} numberOfLines={1}>
                    {step}
                  </Text>
                </View>
                {!isLast ? (
                  <View style={[styles.line, { backgroundColor: idx < activeIdx ? colors.accent : colors.surfaceAlt }]} />
                ) : null}
              </React.Fragment>
            );
          })}
        </View>
      </TouchableOpacity>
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
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  jobTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
  },
  company: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    marginTop: 2,
  },
  trackerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stepCol: {
    alignItems: 'center',
    width: 60,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: {
    flex: 1,
    height: 3,
    marginTop: 10,
    borderRadius: 2,
  },
  stepLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    marginTop: 6,
    textAlign: 'center',
  },
  stepLabelDone: {
    fontFamily: 'Inter_700Bold',
  },
});

