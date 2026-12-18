import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { AppHeader } from '../components/AppHeader';
import { AuthGate, Empty, ErrorBox, ScreenBackground } from '../components/ui';
import { useAuth } from '../lib/auth';
import { showAlert } from '../lib/feedback';
import { useTheme } from '../lib/theme';
import { AppNotification, useNotifications } from '../lib/useNotifications';

function timeAgo(value: string): string {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return '';
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function NotificationsList() {
  const router = useRouter();
  const { unreadMessages } = useAuth();
  const { colors, spacing, typography, fontFamily, radius } = useTheme();
  const { items, loading, error, load, markRead, markAllRead } = useNotifications();

  const openItem = async (item: AppNotification) => {
    try {
      if (!item.isRead) await markRead(item.id);
      const jobMatch = item.message.match(/\/careers\/jobs\/([A-Za-z0-9_-]+)/);
      if (jobMatch) {
        router.push(`/job/${jobMatch[1]}`);
      } else if (/application|interview|shortlist|offer/i.test(item.message)) {
        router.push('/(tabs)/applications');
      } else {
        router.push('/messages');
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not update this notification.';
      showAlert({ type: 'error', title: 'Could not update notification', message });
    }
  };

  const renderItem = ({ item }: { item: AppNotification }) => (
    <Pressable
      onPress={() => openItem(item)}
      style={[
        styles.notification,
        {
          backgroundColor: item.isRead ? colors.card : colors.accent,
          borderColor: colors.cardBorder,
          borderRadius: radius.md,
          marginHorizontal: spacing.lg,
          marginTop: spacing.sm,
          padding: spacing.md,
        },
      ]}
      accessibilityRole="button"
    >
      <View style={[styles.iconWrap, { backgroundColor: item.isRead ? colors.surfaceAlt : '#C9F4EE' }]}>
        <Ionicons name={item.icon} size={20} color={colors.primaryDark} />
      </View>
      <View style={{ flex: 1, marginLeft: spacing.md }}>
        <View style={styles.titleRow}>
          <Text style={[typography.caption, { color: item.isRead ? colors.textPrimary : colors.primaryDark, fontFamily: fontFamily.bold, flex: 1 }]}>
            {item.title}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary, fontSize: 11, marginLeft: spacing.xs }]}>
            {timeAgo(item.sentAt)}
          </Text>
        </View>
        <Text
          style={[typography.body, { color: item.isRead ? colors.textSecondary : colors.primaryDark, fontSize: 13, lineHeight: 19, marginTop: 4 }]}
          numberOfLines={3}
        >
          {item.message}
        </Text>
      </View>
      {!item.isRead ? <View style={styles.unreadDot} /> : null}
    </Pressable>
  );

  return (
    <View style={{ flex: 1 }}>
      <AppHeader title="Notifications" onBack={() => router.back()}>
        <Pressable
          onPress={() => markAllRead().catch((e) => {
            const message = e instanceof Error ? e.message : 'Could not mark notifications as read.';
            showAlert({ type: 'error', title: 'Could not update notifications', message });
          })}
          disabled={unreadMessages === 0}
          style={styles.markAll}
          accessibilityRole="button"
          accessibilityLabel="Mark all notifications as read"
        >
          <Text style={[styles.markAllText, { color: unreadMessages ? '#98E8DE' : '#94A3B8' }]}>
            Mark all as read
          </Text>
        </Pressable>
        <Text style={{ color: '#D5E4F0', fontFamily: fontFamily.regular, fontSize: 11, marginTop: 6 }}>
          General notifications API/table: Not confirmed. Showing account messages.
        </Text>
      </AppHeader>

      {error ? (
        <ErrorBox text={error} onRetry={load} />
      ) : loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlashList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: spacing.xxl, flexGrow: 1 }}
          ListEmptyComponent={
            <Empty
              icon="notifications-outline"
              title="No notifications yet"
              text="Updates from GoJobSync will appear here."
            />
          }
        />
      )}
    </View>
  );
}

export default function NotificationsScreen() {
  return (
    <ScreenBackground>
      <AuthGate>
        <NotificationsList />
      </AuthGate>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  notification: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#1D6C84',
    marginLeft: 8,
    marginTop: 5,
  },
  markAll: {
    alignSelf: 'flex-end',
    paddingVertical: 2,
  },
  markAllText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
