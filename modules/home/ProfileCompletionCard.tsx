import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../lib/theme';

export function ProfileCompletionCard({
  percentage,
  onPressFinish,
}: {
  percentage: number;
  onPressFinish: () => void;
}) {
  const { colors, shadows } = useTheme();
  if (percentage >= 100) return null;

  return (
    <View style={styles.wrap}>
      <View style={[styles.card, shadows.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={[styles.ringOuter, { backgroundColor: colors.primaryTint, borderColor: colors.accent }]}>
          <Text style={[styles.pctText, { color: colors.textPrimary }]}>{percentage}%</Text>
        </View>

        <View style={styles.textWrap}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Complete your profile</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Get up to 3x more recruiter views & better matches
          </Text>
          <View style={[styles.progressTrack, { backgroundColor: colors.surfaceAlt }]}>
            <View style={[styles.progressFill, { width: `${Math.max(8, percentage)}%`, backgroundColor: colors.primary }]} />
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onPressFinish}
          style={[styles.finishBtn, { backgroundColor: colors.accent }]}
        >
          <Text style={[styles.finishBtnText, { color: colors.primaryDark }]}>Finish</Text>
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
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ringOuter: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pctText: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 13,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  progressTrack: {
    height: 5,
    borderRadius: 999,
    marginTop: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  finishBtn: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  finishBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
  },
});
