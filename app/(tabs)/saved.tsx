import { Ionicons } from '@expo/vector-icons';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import JobCard from '../../components/JobCard';
import { AuthGate, Empty, ErrorBox, ScreenBackground, SkeletonCard } from '../../components/ui';
import { api, Job } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useI18n } from '../../lib/i18n';
import { useTheme } from '../../lib/theme';

const SAVED_FILTERS = ['All', 'Remote', 'Chennai', 'React'] as const;

function SavedList() {
  const router = useRouter();
  const { savedIds } = useAuth();
  const { t } = useI18n();
  const { colors, radius, spacing, typography, fontFamily, shadows } = useTheme();
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [err, setErr] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<(typeof SAVED_FILTERS)[number]>('All');

  const load = useCallback(async () => {
    try {
      setErr('');
      setJobs(await api<Job[]>('/api/mobile/saved'));
    } catch (e: any) {
      setErr(e.message);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const visible = useMemo(() => {
    if (!jobs) return [];
    const saved = jobs.filter((j) => savedIds.has(j.id));
    return saved.filter((j) => {
      const q = query.trim().toLowerCase();
      const matchesQ =
        !q ||
        j.title.toLowerCase().includes(q) ||
        (j.company || '').toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q) ||
        j.skills.some((s) => s.toLowerCase().includes(q));
      const matchesFilter =
        filter === 'All' ||
        j.location.toLowerCase().includes(filter.toLowerCase()) ||
        j.title.toLowerCase().includes(filter.toLowerCase()) ||
        j.skills.some((s) => s.toLowerCase().includes(filter.toLowerCase()));
      return matchesQ && matchesFilter;
    });
  }, [jobs, savedIds, query, filter]);

  if (err) return <ErrorBox text={err} onRetry={load} />;
  if (!jobs) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: 'transparent' }}
        contentContainerStyle={{ paddingBottom: spacing.xxl }}
      >
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </ScrollView>
    );
  }

  const totalSaved = jobs.filter((j) => savedIds.has(j.id)).length;

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
      <View
        style={[
          styles.topBox,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
          },
        ]}
      >
        <View style={styles.titleRow}>
          <Text style={[typography.title, { color: colors.textPrimary }]}>{t('saved.title')}</Text>
          <View
            style={{
              backgroundColor: colors.chipBg,
              borderRadius: radius.pill,
              paddingHorizontal: spacing.md,
              paddingVertical: 4,
            }}
          >
            <Text style={{ color: colors.chipText, fontFamily: fontFamily.bold, fontSize: 12 }}>
              {totalSaved} saved
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.searchWrap,
            shadows.card,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
              borderRadius: radius.sm,
              marginTop: spacing.md,
              paddingHorizontal: spacing.md,
            },
          ]}
        >
          <Ionicons name="search" size={17} color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search saved jobs"
            placeholderTextColor={colors.textSecondary}
            style={[
              typography.body,
              { flex: 1, color: colors.textPrimary, paddingHorizontal: spacing.sm, minHeight: 44 },
            ]}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={17} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: spacing.sm, gap: spacing.sm }}
        >
          {SAVED_FILTERS.map((f) => {
            const active = filter === f;
            return (
              <Pressable
                key={f}
                onPress={() => setFilter(f)}
                style={{
                  backgroundColor: active ? colors.primary : colors.chipBg,
                  borderRadius: radius.pill,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.xs + 2,
                }}
              >
                <Text
                  style={{
                    color: active ? colors.primaryText : colors.chipText,
                    fontFamily: fontFamily.semibold,
                    fontSize: 12,
                  }}
                >
                  {f}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={visible}
        keyExtractor={(j) => j.id}
        renderItem={({ item }) => <JobCard job={item} />}
        ListEmptyComponent={
          <Empty
            icon="bookmark-outline"
            title={totalSaved === 0 ? 'No saved jobs yet' : 'No matching saved jobs'}
            text={
              totalSaved === 0
                ? 'Tap the bookmark icon on any job card to save it for later.'
                : 'Try clearing your search or filter to see all saved jobs.'
            }
            actionLabel={totalSaved === 0 ? 'Browse jobs' : 'Clear filters'}
            onAction={
              totalSaved === 0
                ? () => router.push('/')
                : () => {
                  setQuery('');
                  setFilter('All');
                }
            }
          />
        }
        contentContainerStyle={{ paddingBottom: spacing.xxl, flexGrow: 1 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  topBox: { borderBottomWidth: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 44,
  },
});

export default function Saved() {
  return (
    <ScreenBackground>
      <AuthGate>
        <SavedList />
      </AuthGate>
    </ScreenBackground>
  );
}
