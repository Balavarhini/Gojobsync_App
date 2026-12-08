import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { showAlert } from '../../lib/feedback';
import { UpcomingInterviewItem } from './useHomeData';

export function UpcomingInterview({
  interview,
}: {
  interview: UpcomingInterviewItem | null;
}) {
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
      <Text style={styles.sectionTitle}>Upcoming interview</Text>
      <View style={styles.card}>
        <View style={styles.dateBox}>
          <Text style={styles.dateMonth}>{interview.dateMonth}</Text>
          <Text style={styles.dateDay}>{interview.dateDay}</Text>
        </View>

        <View style={styles.info}>
          <Text style={styles.jobTitle} numberOfLines={1}>
            {interview.jobTitle}
          </Text>
          <Text style={styles.company} numberOfLines={1}>
            {interview.company}
          </Text>
          <View style={styles.timeRow}>
            <Ionicons name="time-outline" size={13} color="#1D6C84" />
            <Text style={styles.timeText}>{interview.timeText}</Text>
          </View>
        </View>

        <TouchableOpacity activeOpacity={0.85} onPress={handleJoin} style={styles.joinBtn}>
          <Text style={styles.joinBtnText}>Join</Text>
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
    color: '#1F3266',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#0F1C3C',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  dateBox: {
    width: 52,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#E6FAF7',
    borderWidth: 1,
    borderColor: '#98E8DE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateMonth: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
    color: '#1D6C84',
  },
  dateDay: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 19,
    color: '#1F3266',
  },
  info: {
    flex: 1,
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
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 5,
  },
  timeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#1D6C84',
  },
  joinBtn: {
    backgroundColor: '#98E8DE',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  joinBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
    color: '#1F3266',
  },
});

