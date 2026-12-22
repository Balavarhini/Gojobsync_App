import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppHeader } from '../../components/AppHeader';
import { Avatar } from '../../components/ui';
import { API_URL, Candidate } from '../../lib/api';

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
  seasonalName,
  onPressNotifications,
  onPressProfile,
  onPressMenu,
}: {
  candidate: Candidate | null;
  unreadCount: number;
  seasonalName?: string | null;
  onPressNotifications: () => void;
  onPressProfile: () => void;
  onPressMenu: () => void;
}) {
  const rawFirst = candidate?.name?.trim().split(/\s+/)[0] || '';
  const firstName = rawFirst ? toTitleCase(rawFirst) : 'Guest';

  return (
    <AppHeader
      titleContent={
        <View style={styles.greetingBlock}>
          <Text style={styles.greetingLine} numberOfLines={1}>{getGreeting()}</Text>
          <Text style={styles.nameLine} numberOfLines={1}>{firstName}</Text>
        </View>
      }
      leftAccessory={
        <>
          <Pressable
            onPress={onPressMenu}
            style={styles.menuBtn}
            accessibilityLabel="Open navigation menu"
          >
            <Ionicons name="menu" size={22} color="#FFFFFF" />
          </Pressable>
          <View style={styles.logoBadge}>
            <Image
              source={
                seasonalName === 'christmas'
                  ? require('../../assets/icon-christmas.png')
                  : require('../../assets/logo-mark.png')
              }
              style={styles.logoImg}
              resizeMode={seasonalName === 'christmas' ? 'cover' : 'contain'}
            />
          </View>
        </>
      }
      rightAccessory={
        <>
          {seasonalName ? (
            <Ionicons
              name={
                seasonalName === 'christmas'
                  ? 'snow-outline'
                  : seasonalName === 'newyear'
                    ? 'sparkles-outline'
                    : 'flame-outline'
              }
              size={18}
              color={seasonalName === 'christmas' ? '#98E8DE' : '#FCD34D'}
              style={{ marginRight: 2 }}
            />
          ) : null}
          <Pressable
            onPress={onPressNotifications}
            style={styles.bellBtn}
            accessibilityLabel="Notifications and messages"
          >
            <Ionicons name="notifications-outline" size={21} color="#FFFFFF" />
            {unreadCount > 0 ? <View style={styles.unreadDot} /> : null}
          </Pressable>
          <Pressable onPress={onPressProfile} accessibilityLabel="Open profile">
            {candidate?.photoUrl ? (
              <Image
                source={{ uri: candidate.photoUrl.startsWith('/') ? `${API_URL}${candidate.photoUrl}` : candidate.photoUrl }}
                style={styles.avatarImg}
              />
            ) : (
              <Avatar name={candidate?.name || 'Guest'} size={40} tone="lightBlue" />
            )}
          </Pressable>
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  greetingBlock: { flex: 1, minWidth: 0 },
  greetingLine: {
    color: '#98E8DE',
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    lineHeight: 16,
  },
  nameLine: {
    color: '#FFFFFF',
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    lineHeight: 23,
  },
  menuBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  logoImg: { width: '100%', height: '100%' },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#98E8DE',
    borderWidth: 1,
    borderColor: '#1F3266',
  },
  avatarImg: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: '#98E8DE' },
});
