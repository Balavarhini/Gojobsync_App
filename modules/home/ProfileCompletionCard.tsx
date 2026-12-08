import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export function ProfileCompletionCard({
  percentage,
  onPressFinish,
}: {
  percentage: number;
  onPressFinish: () => void;
}) {
  if (percentage >= 100) return null;

  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <View style={styles.ringOuter}>
          <Text style={styles.pctText}>{percentage}%</Text>
        </View>

        <View style={styles.textWrap}>
          <Text style={styles.title}>Complete your profile</Text>
          <Text style={styles.subtitle}>
            Get up to 3x more recruiter views & better matches
          </Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.max(8, percentage)}%` }]} />
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onPressFinish}
          style={styles.finishBtn}
        >
          <Text style={styles.finishBtnText}>Finish</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 16,
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#0F1C3C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 4,
  },
  ringOuter: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 4,
    borderColor: '#98E8DE',
    backgroundColor: '#E6FAF7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pctText: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 13,
    color: '#1F3266',
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#1F3266',
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#5B6475',
    marginTop: 2,
  },
  progressTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: '#E6EBF5',
    marginTop: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#1D6C84',
  },
  finishBtn: {
    backgroundColor: '#98E8DE',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  finishBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
    color: '#1F3266',
  },
});
