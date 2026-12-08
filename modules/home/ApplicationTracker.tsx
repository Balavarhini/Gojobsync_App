import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Application } from '../../lib/api';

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
  if (!application) return null;

  const activeIdx = getStepIndex(application.status);
  const title = application.requirement?.title || 'Job Application';
  const company = application.requirement?.client?.companyName || 'GoJobSync Partner';

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Your latest application</Text>
        <TouchableOpacity onPress={onPress} hitSlop={8}>
          <Text style={styles.seeAll}>See all</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={styles.card}>
        <View style={styles.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.jobTitle} numberOfLines={1}>
              {title}
            </Text>
            <Text style={styles.company} numberOfLines={1}>
              {company}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#5B6475" />
        </View>

        <View style={styles.trackerRow}>
          {STEPS.map((step, idx) => {
            const done = idx <= activeIdx;
            const isLast = idx === STEPS.length - 1;
            return (
              <React.Fragment key={step}>
                <View style={styles.stepCol}>
                  <View style={[styles.dot, done ? styles.dotDone : styles.dotPending]}>
                    {done ? <Ionicons name="checkmark" size={12} color="#1F3266" /> : null}
                  </View>
                  <Text style={[styles.stepLabel, done && styles.stepLabelDone]} numberOfLines={1}>
                    {step}
                  </Text>
                </View>
                {!isLast ? (
                  <View style={[styles.line, idx < activeIdx ? styles.lineDone : styles.linePending]} />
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
    color: '#1F3266',
  },
  seeAll: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#2BB3B8',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#0F1C3C',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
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
    color: '#1F3266',
  },
  company: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: '#5B6475',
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
  dotDone: {
    backgroundColor: '#98E8DE',
  },
  dotPending: {
    backgroundColor: '#E6EBF5',
  },
  line: {
    flex: 1,
    height: 3,
    marginTop: 10,
    borderRadius: 2,
  },
  lineDone: {
    backgroundColor: '#98E8DE',
  },
  linePending: {
    backgroundColor: '#E6EBF5',
  },
  stepLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: '#8A93A3',
    marginTop: 6,
    textAlign: 'center',
  },
  stepLabelDone: {
    fontFamily: 'Inter_700Bold',
    color: '#1F3266',
  },
});

