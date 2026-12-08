import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export function JobsNearYou({
  location,
  count,
  onPressView,
}: {
  location: string;
  count: number;
  onPressView: () => void;
}) {
  if (!location && count === 0) return null;

  return (
    <View style={styles.section}>
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Ionicons name="location" size={22} color="#1F3266" />
        </View>
        <View style={styles.textWrap}>
          <Text style={styles.title}>Jobs near you</Text>
          <Text style={styles.subtitle}>
            {count} open {count === 1 ? 'role' : 'roles'} in {location}
          </Text>
        </View>
        <TouchableOpacity activeOpacity={0.85} onPress={onPressView} style={styles.viewBtn}>
          <Text style={styles.viewBtnText}>View</Text>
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
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#0F1C3C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#98E8DE',
    alignItems: 'center',
    justifyContent: 'center',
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
    fontSize: 13,
    color: '#5B6475',
    marginTop: 2,
  },
  viewBtn: {
    backgroundColor: '#1F3266',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  viewBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
    color: '#FFFFFF',
  },
});

