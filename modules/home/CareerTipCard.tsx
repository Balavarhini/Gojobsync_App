import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { showAlert } from '../../lib/feedback';
import { useTheme } from '../../lib/theme';

export function CareerTipCard() {
  const { colors, shadows } = useTheme();
  const onRead = () => {
    showAlert({
      type: 'info',
      title: 'Tailor Your Top 5 Skills',
      message:
        'Recruiters spend less than 10 seconds scanning a profile. Match your headline and top 5 skills directly to the roles you apply for to boost your match score and shortlist rate.',
      primaryText: 'Got it',
    });
  };

  return (
    <View style={styles.section}>
      <LinearGradient
        colors={[colors.careerTipStart, colors.careerTipEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, shadows.card]}
      >
        <View style={styles.left}>
          <View style={[styles.badge, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="bulb-outline" size={14} color={colors.careerTipText} />
            <Text style={[styles.badgeText, { color: colors.careerTipText }]}>Career tip</Text>
          </View>
          <Text style={[styles.title, { color: colors.careerTipText }]}>Stand out to hiring teams</Text>
          <Text style={[styles.subtitle, { color: colors.careerTipText }]}>
            Match your top 5 skills to the job description before applying.
          </Text>
        </View>

        <TouchableOpacity activeOpacity={0.85} onPress={onRead} style={[styles.readBtn, { backgroundColor: colors.careerTipText }]}>
          <Text style={[styles.readBtnText, { color: colors.card }]}>Read</Text>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  left: {
    flex: 1,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    marginBottom: 8,
  },
  badgeText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    opacity: 0.85,
    marginTop: 3,
    lineHeight: 18,
  },
  readBtn: {
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  readBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
  },
});

