import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, FlatList, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useDrawer } from '../../components/AppDrawer';
import JobCard from '../../components/JobCard';
import { Avatar, Empty, ErrorBox, GradientHeader, ScreenBackground, SkeletonCard } from '../../components/ui';
import { api, Job } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useI18n } from '../../lib/i18n';
import { useTheme } from '../../lib/theme';

type Page = { jobs: Job[]; page: number; hasMore: boolean; total: number };

const FILTER_CHIPS: { label: string; q?: string; loc?: string }[] = [
  { label: 'All Jobs' },
  { label: 'Remote', loc: 'Remote' },
  { label: 'Chennai', loc: 'Chennai' },
  { label: 'React', q: 'React' },
  { label: 'Fresher', q: 'Fresher' },
  { label: 'Full-time', q: 'Full-time' },
  { label: 'Internship', q: 'Internship' },
];

export default function Jobs() {
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string; location?: string; focusSearch?: string }>();
  const drawer = useDrawer();
  const { candidate } = useAuth();
  const { t } = useI18n();
  const { colors, brand, radius, spacing, typography, fontFamily, shadows } = useTheme();
  const [q, setQ] = useState('');
  const [loc, setLoc] = useState('');
  const searchInputRef = useRef<any>(null);

  useEffect(() => {
    if (typeof params.q === 'string') setQ(params.q);
    if (typeof params.location === 'string') setLoc(params.location);
    if (params.focusSearch === '1') {
      setTimeout(() => searchInputRef.current?.focus(), 180);
    }
  }, [params.q, params.location, params.focusSearch]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState('');
  const reqId = useRef(0);
  const lastFetchedAtRef = useRef(0);

  const load = useCallback(async (p: number, replace: boolean) => {
    const id = ++reqId.current;
    setErr('');
    if (p === 1 && !replace) setLoading(true);
    try {
      const qs = `page=${p}&limit=20&q=${encodeURIComponent(q)}&location=${encodeURIComponent(loc)}`;
      const r = await api<Page>(`/api/mobile/jobs?${qs}`);
      if (id !== reqId.current) return; // stale response
      setJobs((prev) => (p === 1 ? r.jobs : [...prev, ...r.jobs]));
      setTotal(r.total);
      setPage(p);
      setHasMore(r.hasMore);
      if (p === 1) lastFetchedAtRef.current = Date.now();
    } catch (e: any) {
      if (id === reqId.current) setErr(e.message);
    } finally {
      if (id === reqId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [q, loc]);

  // debounce search typing
  useEffect(() => {
    const t = setTimeout(() => load(1, false), 350);
    return () => clearTimeout(t);
  }, [load]);

  // Refresh page 1 on focus or foreground return if > 60s since last fetch
  useFocusEffect(
    useCallback(() => {
      if (lastFetchedAtRef.current > 0 && Date.now() - lastFetchedAtRef.current > 60_000) {
        load(1, true);
      }
    }, [load])
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && lastFetchedAtRef.current > 0 && Date.now() - lastFetchedAtRef.current > 60_000) {
        load(1, true);
      }
    });
    return () => sub.remove();
  }, [load]);

  const applyChip = (chip: (typeof FILTER_CHIPS)[number]) => {
    if (!chip.q && !chip.loc) {
      setQ('');
      setLoc('');
      return;
    }
    if (chip.q) setQ(q === chip.q ? '' : chip.q);
    if (chip.loc) setLoc(loc === chip.loc ? '' : chip.loc);
  };

  const firstName = candidate?.name?.trim().split(/\s+/)[0];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgBottom }}>
      <GradientHeader style={{ paddingBottom: spacing.xl + 14 }}>
        <View style={styles.topNav}>
          <Pressable
            onPress={drawer.open}
            hitSlop={8}
            style={styles.iconBtn}
            accessibilityLabel="Open navigation menu"
          >
            <Ionicons name="menu" size={24} color="#FFFFFF" />
          </Pressable>

          <Pressable
            onPress={() => router.replace('/')}
            accessibilityLabel="GoJobSync Home"
            style={[styles.brandWrap, { flexDirection: 'row', alignItems: 'center', gap: 9 }]}
          >
            <Image
              source={require('../../assets/logo-mark.png')}
              style={{ width: 32, height: 32 }}
              resizeMode="contain"
            />
            <View>
              <Text style={[typography.heading, { color: '#FFFFFF', letterSpacing: -0.3 }]}>
                GoJobSync
              </Text>
              <Text style={{ fontSize: 11, color: brand.lightBlue300, fontFamily: fontFamily.medium }}>
                {firstName ? `Welcome, ${firstName}` : 'Careers'}
              </Text>
            </View>
          </Pressable>

          <View style={styles.topActions}>
            <Pressable
              onPress={() => router.push('/messages')}
              hitSlop={8}
              style={styles.iconBtn}
              accessibilityLabel="Notifications and messages"
            >
              <Ionicons name="notifications-outline" size={22} color="#FFFFFF" />
            </Pressable>
            <Pressable
              onPress={() => router.push(candidate ? '/profile' : '/login')}
              hitSlop={6}
              accessibilityLabel="Profile"
            >
              <Avatar name={candidate?.name || 'JS'} size={36} tone="lightBlue" imageUri={candidate?.photoUrl} />
            </Pressable>
          </View>
        </View>

        <Text style={[typography.title, { color: '#FFFFFF', marginTop: spacing.md }]}>
          {t('jobs.greeting')}
        </Text>

        <View
          style={[
            styles.searchBar,
            shadows.elevated,
            {
              backgroundColor: '#FFFFFF',
              borderRadius: radius.pill,
              marginTop: spacing.md,
              paddingHorizontal: spacing.md,
            },
          ]}
        >
          <Ionicons name="search" size={18} color={brand.navy700} />
          <TextInput
            ref={searchInputRef}
            style={[
              typography.body,
              {
                flex: 1,
                color: brand.navy900,
                paddingHorizontal: spacing.sm,
                paddingVertical: spacing.sm + 2,
                minHeight: 44,
              },
            ]}
            placeholder={t('jobs.searchPlaceholder')}
            placeholderTextColor="#5B6B8C"
            value={q}
            onChangeText={setQ}
            returnKeyType="search"
          />
          {q ? (
            <Pressable onPress={() => setQ('')} hitSlop={8} style={styles.clearBtn}>
              <Ionicons name="close-circle" size={18} color="#5B6B8C" />
            </Pressable>
          ) : null}
        </View>

        <View
          style={[
            styles.locBar,
            {
              backgroundColor: 'rgba(255,255,255,0.16)',
              borderRadius: radius.pill,
              marginTop: spacing.sm,
              paddingHorizontal: spacing.md,
            },
          ]}
        >
          <Ionicons name="location-outline" size={16} color={brand.lightBlue300} />
          <TextInput
            style={[
              typography.caption,
              {
                flex: 1,
                color: '#FFFFFF',
                paddingHorizontal: spacing.sm,
                paddingVertical: spacing.sm,
                minHeight: 40,
              },
            ]}
            placeholder="Location (e.g. Chennai, Remote)"
            placeholderTextColor="rgba(255,255,255,0.72)"
            value={loc}
            onChangeText={setLoc}
          />
          {loc ? (
            <Pressable onPress={() => setLoc('')} hitSlop={8}>
              <Ionicons name="close-circle" size={16} color="rgba(255,255,255,0.8)" />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: spacing.md, gap: spacing.sm }}
        >
          {FILTER_CHIPS.map((chip) => {
            const active =
              (!chip.q && !chip.loc && !q && !loc) ||
              (!!chip.q && q === chip.q) ||
              (!!chip.loc && loc === chip.loc);
            return (
              <Pressable
                key={chip.label}
                onPress={() => applyChip(chip)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? brand.lightBlue500 : 'rgba(255,255,255,0.16)',
                    borderRadius: radius.pill,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.xs + 3,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? brand.navy900 : '#FFFFFF',
                    fontFamily: fontFamily.semibold,
                    fontSize: 12,
                  }}
                >
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </GradientHeader>

      <ScreenBackground
        style={{
          marginTop: -20,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          overflow: 'hidden',
        }}
      >
        {loading ? (
          <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl, paddingTop: spacing.xs }}>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </ScrollView>
        ) : err && jobs.length === 0 ? (
          <ErrorBox text={err} onRetry={() => load(1, false)} />
        ) : (
          <FlatList
            data={jobs}
            keyExtractor={(j) => j.id}
            renderItem={({ item }) => <JobCard job={item} />}
            ListHeaderComponent={
              jobs.length > 0 ? (
                <Text
                  style={[
                    typography.caption,
                    {
                      color: colors.textSecondary,
                      marginHorizontal: spacing.lg,
                      marginTop: spacing.md,
                    },
                  ]}
                >
                  {total} {total === 1 ? 'job' : 'jobs'} available
                </Text>
              ) : undefined
            }
            contentContainerStyle={{ paddingBottom: spacing.xxl, flexGrow: 1, paddingTop: spacing.xs }}
            onEndReachedThreshold={0.4}
            onEndReached={() => hasMore && load(page + 1, true)}
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load(1, true);
            }}
            ListEmptyComponent={
              <Empty
                icon="search-outline"
                title="No matching jobs"
                text="Try clearing a filter or searching with another keyword or location."
                actionLabel={q || loc ? 'Clear filters' : 'Refresh'}
                onAction={
                  q || loc
                    ? () => {
                        setQ('');
                        setLoc('');
                      }
                    : () => load(1, false)
                }
              />
            }
            keyboardShouldPersistTaps="handled"
          />
        )}
      </ScreenBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandWrap: {
    flex: 1,
    marginLeft: 10,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
  },
  locBar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 42,
  },
  clearBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChip: {
    minHeight: 32,
    justifyContent: 'center',
  },
});
