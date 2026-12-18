import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { formatSalaryDisplay, Job } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/theme';

function postedAgo(iso?: string): string {
  if (!iso) return '';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Posted recently';
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days === 0) return 'Posted today';
  if (days === 1) return 'Posted 1 day ago';
  return `Posted ${days} days ago`;
}

function titleCaseIfUpper(value: string): string {
  if (!/[A-Z]/.test(value) || value !== value.toUpperCase()) return value;
  return value
    .toLowerCase()
    .replace(/(^|[\s([{/-])([a-z])/g, (_match, prefix: string, letter: string) => `${prefix}${letter.toUpperCase()}`);
}

function initials(value: string): string {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function formatLocation(value: string): string {
  const parts = value
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part && !/^(in|india)$/i.test(part));
  return parts.slice(0, 2).join(', ') || value;
}

function JobCard({ job }: { job: Job }) {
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

  const companyName = titleCaseIfUpper(job.company || 'Confidential company');
  const title = titleCaseIfUpper(job.title);
  const isClosed = Boolean(job.status && job.status !== 'open');
  const postedLabel = postedAgo(job.createdAt);
  const jobType = job.jobType || job.employmentType || '';
  const salary = formatSalaryDisplay(job.salaryRange) || 'Not disclosed';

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
            borderRadius: 18,
            borderWidth: 1,
            borderColor: colors.cardBorder,
            padding: 14,
            marginHorizontal: spacing.lg,
            marginTop: spacing.md,
          },
        ]}
      >
        <View style={styles.topRow}>
          <View style={[styles.initialsBox, { backgroundColor: colors.primaryTint }]}>
            <Text style={[styles.initialsText, { color: colors.chipText }]}>{initials(companyName) || 'C'}</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 12, paddingRight: spacing.xs }}>
            <Text style={[typography.heading, { color: colors.textPrimary }]} numberOfLines={2}>
              {title}
            </Text>
            <Text
              style={[
                typography.caption,
                { color: colors.teal, fontFamily: fontFamily.semibold, marginTop: 2 },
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
                backgroundColor: saved ? colors.primaryTint : colors.surfaceAlt,
                borderRadius: 20,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Ionicons
              name={saved ? 'bookmark' : 'bookmark-outline'}
              size={20}
              color={saved ? colors.primary : colors.textSecondary}
            />
          </Pressable>
        </View>

        <View style={[styles.metaRow, { marginTop: spacing.md }]}>
          <Meta icon="location-outline" text={formatLocation(job.location)} />
          <Meta icon="cash-outline" text={salary} />
          <Meta icon="briefcase-outline" text={job.experience || 'Experience not specified'} />
          <Meta icon="time-outline" text={jobType ? titleCaseIfUpper(jobType) : 'Job type not specified'} />
        </View>

        {job.skills.length > 0 && (
          <View style={[styles.skillsRow, { marginTop: spacing.md }]}>
            {job.skills.slice(0, 3).map((skill) => (
              <View key={skill} style={[styles.skillTag, { backgroundColor: colors.chipBg }]}>
                <Text style={[styles.skillText, { color: colors.chipText }]} numberOfLines={1}>{skill}</Text>
              </View>
            ))}
            {job.skills.length > 3 ? (
              <View style={[styles.skillTag, { backgroundColor: colors.chipBg }]}>
                <Text style={[styles.skillText, { color: colors.chipText }]}>+{job.skills.length - 3}</Text>
              </View>
            ) : null}
          </View>
        )}

        <View style={[styles.footerRow, { marginTop: spacing.md, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border }]}>
          <Text style={[typography.caption, { color: colors.textSecondary, fontSize: 12 }]}>
            {postedLabel}
          </Text>
          {isClosed ? (
            <View style={[styles.appliedBadge, { backgroundColor: colors.dangerBg }]}>
              <Text style={[styles.appliedText, { color: colors.dangerText }]}>Closed</Text>
            </View>
          ) : applied ? (
            <View style={[styles.appliedBadge, { backgroundColor: colors.successTint }]}>
              <Text style={[styles.appliedText, { color: colors.successText }]}>✓ Applied</Text>
            </View>
          ) : (
            <Pressable
              onPress={(event) => {
                event.stopPropagation();
                router.push(`/job/${job.id}`);
              }}
              style={[styles.applyButton, { backgroundColor: colors.accent }]}
              accessibilityRole="button"
            >
              <Text style={{ color: colors.primaryDark, fontFamily: fontFamily.bold, fontSize: 13 }}>
                Apply now
              </Text>
            </Pressable>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

function Meta({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text?: string }) {
  const { typography, colors } = useTheme();
  if (!text) return null;
  return (
    <View style={[styles.metaItem, { backgroundColor: colors.surfaceAlt }]}>
      <Ionicons name={icon} size={13} color={colors.textSecondary} />
      <Text
        style={[
          typography.caption,
          { color: colors.textSecondary, marginLeft: 5, fontSize: 11 },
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
  initialsBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
  },
  bookmarkBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    maxWidth: '100%',
  },
  skillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  skillTag: {
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 5,
    maxWidth: 120,
  },
  skillText: { fontFamily: 'Inter_500Medium', fontSize: 11 },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  applyButton: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appliedBadge: {
    minHeight: 32,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appliedText: { fontFamily: 'Inter_700Bold', fontSize: 12 },
});

export default React.memo(JobCard);
