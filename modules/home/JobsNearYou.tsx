import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../lib/theme';

export function JobsNearYou({
  location,
  count,
  onPressView,
}: {
  location: string;
  count: number;
  onPressView: () => void;
}) {
  const { colors, shadows } = useTheme();
  if (!location && count === 0) return null;

  return (
    <View style={styles.section}>
      <View style={[styles.card, shadows.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={[styles.iconCircle, { backgroundColor: colors.accent }]}>
          <Ionicons name="location" size={22} color={colors.primaryDark} />
        </View>
        <View style={styles.textWrap}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Jobs near you</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {count} open {count === 1 ? 'role' : 'roles'} in {location}
          </Text>
        </View>
        <TouchableOpacity activeOpacity={0.85} onPress={onPressView} style={[styles.viewBtn, { backgroundColor: colors.primary }]}>
          <Text style={[styles.viewBtnText, { color: colors.primaryButtonText }]}>View</Text>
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
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontSize: 13,
    marginTop: 2,
  },
  viewBtn: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  viewBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
  },
});

