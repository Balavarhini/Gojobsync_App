import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { showAlert } from '../../lib/feedback';
import { useTheme } from '../../lib/theme';
import { UpcomingInterviewItem } from './useHomeData';

export function UpcomingInterview({
  interview,
}: {
  interview: UpcomingInterviewItem | null;
}) {
  const { colors, shadows } = useTheme();
  if (!interview) return null;

  const handleJoin = () => {
    if (interview.joinUrl) {
      Linking.openURL(interview.joinUrl).catch(() =>
        showAlert({
          type: 'error',
          title: 'Could not open link',
          message: 'Please try opening the interview link again.',
        })
      );
    } else {
      showAlert({
        type: 'info',
        title: 'Interview details',
        message: `${interview.jobTitle} with ${interview.company} at ${interview.timeText}.`,
      });
    }
  };

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Upcoming interview</Text>
      <View style={[styles.card, shadows.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={[styles.dateBox, { borderColor: colors.accent }]}>
          <Text style={[styles.dateMonth, { color: colors.primary }]}>{interview.dateMonth}</Text>
          <Text style={[styles.dateDay, { color: colors.textPrimary }]}>{interview.dateDay}</Text>
        </View>

        <View style={styles.info}>
          <Text style={[styles.jobTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            {interview.jobTitle}
          </Text>
          <Text style={[styles.company, { color: colors.textSecondary }]} numberOfLines={1}>
            {interview.company}
          </Text>
          <View style={styles.timeRow}>
            <Ionicons name="time-outline" size={13} color={colors.primary} />
            <Text style={[styles.timeText, { color: colors.primary }]}>{interview.timeText}</Text>
          </View>
        </View>

        <TouchableOpacity activeOpacity={0.85} onPress={handleJoin} style={[styles.joinBtn, { backgroundColor: colors.accent }]}>
          <Text style={[styles.joinBtnText, { color: colors.primaryDark }]}>Join</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    marginBottom: 12,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dateBox: {
    width: 52,
    height: 56,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateMonth: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
  },
  dateDay: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 19,
  },
  info: {
    flex: 1,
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
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 5,
  },
  timeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  joinBtn: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  joinBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
  },
});

