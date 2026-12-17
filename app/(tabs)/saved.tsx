import { Ionicons } from '@expo/vector-icons';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { AppHeader } from '../../components/AppHeader';
import JobCard from '../../components/JobCard';
import { AuthGate, Empty, ErrorBox, ScreenBackground, SkeletonCard } from '../../components/ui';
import { api, Job } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useTheme } from '../../lib/theme';

const SAVED_FILTERS = ['All', 'Remote', 'Chennai', 'React'] as const;

function SavedList() {
  const router = useRouter();
  const { savedIds } = useAuth();
  const { colors, spacing } = useTheme();
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [err, setErr] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<(typeof SAVED_FILTERS)[number]>('All');
  const lastFetchedAtRef = useRef(0);

  const load = useCallback(async (force = false) => {
    if (!force && lastFetchedAtRef.current > 0 && Date.now() - lastFetchedAtRef.current < 60_000) {
      return;
    }
    try {
      setErr('');
      setJobs(await api<Job[]>('/api/mobile/saved'));
      lastFetchedAtRef.current = Date.now();
    } catch (e: any) {
      setErr(e.message);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(false); }, [load]));

  const visible = useMemo(() => {
    if (!jobs) return [];
    const saved = jobs.filter((job) => savedIds.has(job.id));
    return saved.filter((job) => {
      const search = query.trim().toLowerCase();
      const matchesQuery =
        !search ||
        job.title.toLowerCase().includes(search) ||
        (job.company || '').toLowerCase().includes(search) ||
        job.location.toLowerCase().includes(search) ||
        job.skills.some((skill) => skill.toLowerCase().includes(search));
      const matchesFilter =
        filter === 'All' ||
        job.location.toLowerCase().includes(filter.toLowerCase()) ||
        job.title.toLowerCase().includes(filter.toLowerCase()) ||
        job.skills.some((skill) => skill.toLowerCase().includes(filter.toLowerCase()));
      return matchesQuery && matchesFilter;
    });
  }, [jobs, savedIds, query, filter]);

  const totalSaved = jobs?.filter((job) => savedIds.has(job.id)).length || 0;
  const clearFilters = () => {
    setQuery('');
    setFilter('All');
  };

  return (
    <View style={{ flex: 1 }}>
      <AppHeader title="Saved jobs" subtitle={`${totalSaved} jobs saved`}>
        <View style={[styles.searchWrap, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
          <Ionicons name="search" size={17} color={colors.icon} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search saved jobs"
            placeholderTextColor={colors.placeholder}
            style={[styles.searchInput, { color: colors.textPrimary }]}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={17} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {SAVED_FILTERS.map((item) => {
            const active = filter === item;
            return (
              <Pressable
                key={item}
                onPress={() => setFilter(item)}
                style={[
                  styles.chip,
                  { backgroundColor: active ? colors.accent : colors.chipBg },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? colors.primaryDark : colors.chipText },
                    active && styles.chipTextActive,
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </AppHeader>

      {err ? (
        <ErrorBox text={err} onRetry={load} />
      ) : !jobs ? (
        <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }}>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </ScrollView>
      ) : (
        <FlashList
          data={visible}
          keyExtractor={(job) => job.id}
          renderItem={({ item }) => <JobCard job={item} />}
          ListEmptyComponent={
            <Empty
              icon="bookmark-outline"
              title={totalSaved === 0 ? 'No saved jobs yet' : 'No jobs match your filters'}
              text={
                totalSaved === 0
                  ? 'Tap the bookmark icon on any job card to save it for later.'
                  : 'Try clearing your search or filter to see all saved jobs.'
              }
              actionLabel={totalSaved === 0 ? 'Browse jobs' : 'Clear filters'}
              onAction={totalSaved === 0 ? () => router.push('/') : clearFilters}
            />
          }
          contentContainerStyle={{ paddingBottom: spacing.xxl, flexGrow: 1 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    minHeight: 46,
    borderWidth: 1,
    paddingHorizontal: 13,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    paddingVertical: 8,
  },
  chipRow: { gap: 8, paddingTop: 11 },
  chip: {
    minHeight: 32,
    borderRadius: 16,
    paddingHorizontal: 13,
    justifyContent: 'center',
  },
  chipText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  chipTextActive: { fontFamily: 'Inter_700Bold' },
});

export default function Saved() {
  const { candidate } = useAuth();
  return (
    <ScreenBackground>
      {candidate ? (
        <SavedList />
      ) : (
        <View style={{ flex: 1 }}>
          <AppHeader title="Saved jobs" subtitle="0 jobs saved" />
          <AuthGate>
            <SavedList />
          </AuthGate>
        </View>
      )}
    </ScreenBackground>
  );
}
