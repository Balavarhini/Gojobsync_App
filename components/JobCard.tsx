import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { formatSalaryDisplay, Job } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/theme';
import { Avatar } from './Avatar';
import { Badge } from './Badge';
import { Chip } from './ui';

function postedAgo(iso?: string): string {
  if (!iso) return '';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Posted recently';
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days === 0) return 'Posted today';
  if (days === 1) return 'Posted 1 day ago';
  return `Posted ${days} days ago`;
}

export default function JobCard({ job }: { job: Job }) {
  const router = useRouter();
  const { candidate, savedIds, appliedIds, toggleSave } = useAuth();
  const { colors, radius, spacing, typography, shadows, fontFamily } = useTheme();
  const saved = savedIds.has(job.id);
  const applied = appliedIds.has(job.id);
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(scale, { toValue: 0.985, useNativeDriver: true, speed: 40, bounciness: 0 }).start();
  };
  const onPressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 4 }).start();
  };

  const onSave = async () => {
    if (!candidate) return router.push('/login');
    try { await toggleSave(job.id); } catch { /* rolled back */ }
  };

  const companyName = job.company || 'Confidential company';
  const avatarTone = (companyName.charCodeAt(0) || 0) % 2 === 0 ? 'navy' : 'lightBlue';
  const postedLabel = postedAgo(job.createdAt);
  const createdMs = job.createdAt ? new Date(job.createdAt).getTime() : 0;
  const isNew =
    Boolean(createdMs) &&
    !Number.isNaN(createdMs) &&
    Date.now() - createdMs >= 0 &&
    Date.now() - createdMs <= 24 * 60 * 60 * 1000;

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={() => router.push(`/job/${job.id}`)}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[
          shadows.card,
          {
            backgroundColor: colors.card,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.cardBorder,
            padding: spacing.lg,
            marginHorizontal: spacing.lg,
            marginTop: spacing.md,
          },
        ]}
      >
        <View style={styles.topRow}>
          <Avatar name={companyName} size={44} tone={avatarTone} />
          <View style={{ flex: 1, marginLeft: spacing.md, paddingRight: spacing.xs }}>
            <Text style={[typography.heading, { color: colors.textPrimary }]} numberOfLines={2}>
              {job.title}
            </Text>
            <Text
              style={[
                typography.caption,
                { color: colors.link, fontFamily: fontFamily.semibold, marginTop: 2 },
              ]}
              numberOfLines={1}
            >
              {companyName}
            </Text>
          </View>
          <Pressable
            onPress={onSave}
            hitSlop={8}
            accessibilityLabel={saved ? 'Remove bookmark' : 'Bookmark job'}
            style={({ pressed }) => [
              styles.bookmarkBtn,
              {
                backgroundColor: saved ? colors.chipBg : colors.surfaceAlt,
                borderRadius: radius.pill,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Ionicons
              name={saved ? 'bookmark' : 'bookmark-outline'}
              size={20}
              color={saved ? colors.textPrimary : colors.icon}
            />
          </Pressable>
        </View>

        <View style={[styles.metaRow, { marginTop: spacing.md }]}>
          <Meta icon="location-outline" text={job.location} />
          <Meta icon="cash-outline" text={formatSalaryDisplay(job.salaryRange)} />
          <Meta icon="briefcase-outline" text={job.experience} />
          {job.industry ? <Meta icon="business-outline" text={job.industry} /> : null}
        </View>

        {job.skills.length > 0 && (
          <View style={[styles.skillsRow, { marginTop: spacing.md }]}>
            {job.skills.slice(0, 4).map((k) => (
              <Chip key={k} text={k} />
            ))}
          </View>
        )}

        <View style={[styles.footerRow, { marginTop: spacing.md, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <Text style={[typography.caption, { color: colors.textSecondary, fontSize: 12 }]}>
              {postedLabel}
            </Text>
            {isNew ? <Badge label="New" tone="info" /> : null}
          </View>
          {applied ? (
            <Badge label="Applied" tone="success" icon="checkmark-circle" />
          ) : (
            <View style={styles.actionRow}>
              <Text style={{ color: colors.link, fontFamily: fontFamily.bold, fontSize: 13 }}>
                {job.isExternal ? 'View & apply' : 'Apply now'}
              </Text>
              <Ionicons name="chevron-forward" size={14} color={colors.link} style={{ marginLeft: 2 }} />
            </View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

function Meta({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text?: string }) {
  const { colors, typography, spacing } = useTheme();
  if (!text) return null;
  return (
    <View style={[styles.metaItem, { marginRight: spacing.md, marginTop: spacing.xs }]}>
      <Ionicons name={icon} size={14} color={colors.textSecondary} />
      <Text
        style={[
          typography.caption,
          { color: colors.textSecondary, marginLeft: spacing.xs },
        ]}
        numberOfLines={1}
      >
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'flex-start' },
  bookmarkBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap' },
  metaItem: { flexDirection: 'row', alignItems: 'center' },
  skillsRow: { flexDirection: 'row', flexWrap: 'wrap' },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
