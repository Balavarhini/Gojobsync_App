import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../../components/ui';
import { Candidate } from '../../lib/api';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning,';
  if (hour < 17) return 'Good afternoon,';
  return 'Good evening,';
}

function toTitleCase(word: string): string {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

export function HomeHeader({
  candidate,
  unreadCount,
  onPressSearch,
  onPressNotifications,
  onPressProfile,
  onPressMenu,
}: {
  candidate: Candidate | null;
  unreadCount: number;
  onPressSearch: () => void;
  onPressNotifications: () => void;
  onPressProfile: () => void;
  onPressMenu: () => void;
}) {
  const insets = useSafeAreaInsets();
  const rawFirst = candidate?.name?.trim().split(/\s+/)[0] || '';
  const firstName = rawFirst ? toTitleCase(rawFirst) : 'Guest';

  return (
    <LinearGradient
      colors={['#14254F', '#1F3266', '#1D6C84']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.header,
        {
          paddingTop: insets.top + 12,
          paddingBottom: 20,
        },
      ]}
    >
      <View style={styles.topRow}>
        <Pressable
          onPress={onPressMenu}
          hitSlop={8}
          style={styles.menuBtn}
          accessibilityLabel="Open navigation menu"
        >
          <Ionicons name="menu" size={22} color="#FFFFFF" />
        </Pressable>

        <View style={styles.logoBadge}>
          <Image
            source={require('../../assets/logo-mark.png')}
            style={styles.logoImg}
            resizeMode="contain"
          />
        </View>

        <View style={styles.greetingBlock}>
          <Text style={styles.greetingLine} numberOfLines={1}>
            {getGreeting()}
          </Text>
          <Text style={styles.nameLine} numberOfLines={1} ellipsizeMode="tail">
            {firstName}
          </Text>
        </View>

        <Pressable
          onPress={onPressNotifications}
          style={styles.bellBtn}
          accessibilityLabel="Notifications and messages"
        >
          <Ionicons name="notifications-outline" size={22} color="#FFFFFF" />
          {unreadCount > 0 ? <View style={styles.unreadDot} /> : null}
        </Pressable>

        <Pressable
          onPress={onPressProfile}
          style={styles.photoBtn}
          accessibilityLabel="Open profile"
        >
          {candidate?.photoUrl ? (
            <Image source={{ uri: candidate.photoUrl }} style={styles.avatarImg} />
          ) : (
            <Avatar name={candidate?.name || 'Guest'} size={44} tone="lightBlue" />
          )}
        </Pressable>
      </View>

      <Pressable
        onPress={onPressSearch}
        style={styles.searchBar}
        accessibilityRole="button"
        accessibilityLabel="Search jobs"
      >
        <Ionicons name="search" size={18} color="#5B6475" />
        <Text style={styles.searchPlaceholder} numberOfLines={1}>
          Search jobs, skills or companies...
        </Text>
        <View style={styles.searchFilterChip}>
          <Ionicons name="options-outline" size={15} color="#1F3266" />
        </View>
      </Pressable>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  menuBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  greetingBlock: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  greetingLine: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    lineHeight: 16,
    color: '#98E8DE',
  },
  nameLine: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    lineHeight: 23,
    color: '#FFFFFF',
  },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#98E8DE',
    borderWidth: 1.5,
    borderColor: '#1F3266',
  },
  photoBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#98E8DE',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
    shadowColor: '#0F1C3C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 5,
  },
  searchPlaceholder: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: '#5B6475',
  },
  searchFilterChip: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#98E8DE',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
