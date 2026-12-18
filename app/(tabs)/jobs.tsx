import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { AppHeader } from '../../components/AppHeader';
import JobCard from '../../components/JobCard';
import { Empty, ErrorBox, ScreenBackground, SkeletonCard } from '../../components/ui';
import { api, Job } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { showAlert } from '../../lib/feedback';
import { useTheme } from '../../lib/theme';

type Page = { jobs: Job[]; page: number; hasMore: boolean; total: number };
type QuickFilter = 'All' | 'Location' | 'Remote' | 'Fresher' | 'Full-time' | 'Internship';
type JobFilters = {
  location: string;
  jobType: string;
  experience: string;
  salaryRange: string;
  remote: boolean;
  industry: string;
};

const EMPTY_FILTERS: JobFilters = {
  location: '',
  jobType: 'Any',
  experience: 'Any',
  salaryRange: 'Any',
  remote: false,
  industry: 'Any',
};
const QUICK_FILTERS: QuickFilter[] = ['All', 'Location', 'Remote', 'Fresher', 'Full-time', 'Internship'];
const JOB_TYPES = ['Any', 'Full-time', 'Part-time', 'Contract', 'Internship'];
const EXPERIENCE_OPTIONS = ['Any', 'Fresher', '0-2 years', '3-5 years', '5+ years'];
const SALARY_RANGES = ['Any', 'Under ₹3 LPA', '₹3–6 LPA', '₹6–12 LPA', '₹12+ LPA'];

function isRemote(job: Job): boolean {
  return /remote/i.test(`${job.location} ${job.jobType || ''} ${job.employmentType || ''}`);
}

function salaryInLpa(value: string): number | null {
  const amounts = value.match(/\d[\d,]*(?:\.\d+)?/g)?.map((amount) => Number(amount.replace(/,/g, '')));
  if (!amounts?.length || amounts.some(Number.isNaN)) return null;
  const highest = Math.max(...amounts);
  if (/lpa|lakh/i.test(value)) return highest;
  if (/month|monthly|p\.m/i.test(value)) return (highest * 12) / 100000;
  return highest / 100000;
}

function salaryMatches(value: string, range: string): boolean {
  if (range === 'Any') return true;
  const amount = salaryInLpa(value);
  if (amount === null) return false;
  if (range === 'Under ₹3 LPA') return amount < 3;
  if (range === '₹3–6 LPA') return amount >= 3 && amount < 6;
  if (range === '₹6–12 LPA') return amount >= 6 && amount < 12;
  return amount >= 12;
}

function typeMatches(job: Job, selectedType: string): boolean {
  if (selectedType === 'Any') return true;
  const value = `${job.jobType || ''} ${job.employmentType || ''} ${job.title}`.toLowerCase();
  return value.includes(selectedType.toLowerCase());
}

function experienceMatches(job: Job, selectedExperience: string): boolean {
  if (selectedExperience === 'Any') return true;
  const value = `${job.experience} ${job.title}`.toLowerCase();
  if (selectedExperience === 'Fresher') return /fresher|entry.level|no experience|0 years/.test(value);
  const years = value.match(/(\d+(?:\.\d+)?)\s*(?:-|to)\s*(\d+(?:\.\d+)?)\s*years?/);
  if (selectedExperience === '0-2 years') {
    return /fresher|entry.level|no experience/.test(value) || Boolean(years && Number(years[1]) <= 2);
  }
  if (selectedExperience === '3-5 years') {
    return Boolean(years && Number(years[1]) <= 5 && Number(years[2]) >= 3);
  }
  return /5\+|5\s*(?:or more|and above)|(?:6|7|8|9|10)\s*years?/.test(value);
}

function sortSalary(job: Job): number {
  return salaryInLpa(job.salaryRange) ?? 0;
}

function FilterOptions({
  title,
  options,
  value,
  onSelect,
}: {
  title: string;
  options: string[];
  value: string;
  onSelect: (option: string) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.filterSection}>
      <Text style={[styles.filterLabel, { color: colors.textPrimary }]}>{title}</Text>
      <View style={styles.optionWrap}>
        {options.map((option) => (
          <Pressable
            key={option}
            onPress={() => onSelect(option)}
            style={[
              styles.option,
              { backgroundColor: value === option ? colors.accent : colors.chipBg },
            ]}
          >
            <Text
              style={[
                styles.optionText,
                { color: value === option ? colors.primaryDark : colors.chipText },
                value === option && styles.optionTextActive,
              ]}
            >
              {option}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function Jobs() {
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string; location?: string; category?: string }>();
  const { candidate, unreadMessages } = useAuth();
  const { colors, spacing, typography } = useTheme();
  const [q, setQ] = useState('');
  const [loc, setLoc] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [filters, setFilters] = useState<JobFilters>(EMPTY_FILTERS);
  const [draft, setDraft] = useState<JobFilters>(EMPTY_FILTERS);
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('All');
  const [sort, setSort] = useState('Newest');
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [usingLocation, setUsingLocation] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState('');
  const reqId = useRef(0);
  const lastFetchedAtRef = useRef(0);

  useEffect(() => {
    if (typeof params.category === 'string' && params.category.trim()) {
      const cat = params.category.trim();
      setQ('');
      setLoc('');
      setCategoryFilter(cat);
      if (cat.toLowerCase() === 'remote') {
        const next = { ...EMPTY_FILTERS, remote: true };
        setFilters(next);
        setDraft(next);
        setQuickFilter('Remote');
      } else if (cat.toLowerCase() === 'fresher') {
        const next = { ...EMPTY_FILTERS, experience: 'Fresher' };
        setFilters(next);
        setDraft(next);
        setQuickFilter('Fresher');
      } else {
        setFilters(EMPTY_FILTERS);
        setDraft(EMPTY_FILTERS);
        setQuickFilter('All');
      }
      return;
    }
    if (typeof params.q === 'string') {
      setCategoryFilter('');
      setQ(params.q);
    }
    if (typeof params.location === 'string') {
      setCategoryFilter('');
      setLoc(params.location);
      setFilters((previous) => ({ ...previous, location: params.location || '' }));
      setQuickFilter(params.location ? 'Location' : 'All');
    }
  }, [params.q, params.location, params.category]);

  const load = useCallback(async (p: number, replace: boolean) => {
    const id = ++reqId.current;
    setErr('');
    if (p === 1 && !replace) setLoading(true);
    try {
      const qs = `page=${p}&limit=20&q=${encodeURIComponent(q)}&location=${encodeURIComponent(loc)}&category=${encodeURIComponent(categoryFilter)}`;
      const response = await api<Page>(`/api/mobile/jobs?${qs}`);
      if (id !== reqId.current) return;
      setJobs((previous) => (p === 1 ? response.jobs : [...previous, ...response.jobs]));
      setTotal(response.total);
      setPage(p);
      setHasMore(response.hasMore);
      if (p === 1) lastFetchedAtRef.current = Date.now();
    } catch (e: any) {
      if (id === reqId.current) setErr(e.message);
    } finally {
      if (id === reqId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [q, loc, categoryFilter]);

  useEffect(() => {
    const timeout = setTimeout(() => load(1, false), 350);
    return () => clearTimeout(timeout);
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      if (lastFetchedAtRef.current > 0 && Date.now() - lastFetchedAtRef.current > 60_000) {
        load(1, true);
      }
    }, [load])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && lastFetchedAtRef.current > 0 && Date.now() - lastFetchedAtRef.current > 60_000) {
        load(1, true);
      }
    });
    return () => subscription.remove();
  }, [load]);

  const industries = useMemo(
    () => ['Any', ...Array.from(new Set(jobs.map((job) => job.industry).filter((industry): industry is string => Boolean(industry))))],
    [jobs]
  );

  const visibleJobs = useMemo(() => {
    let result = jobs.filter((job) => {
      const remote = filters.remote || quickFilter === 'Remote';
      const type = quickFilter === 'Full-time' || quickFilter === 'Internship' ? quickFilter : filters.jobType;
      const experience = quickFilter === 'Fresher' ? 'Fresher' : filters.experience;
      if (remote && !isRemote(job)) return false;
      if (!typeMatches(job, type)) return false;
      if (!experienceMatches(job, experience)) return false;
      if (!salaryMatches(job.salaryRange, filters.salaryRange)) return false;
      if (filters.industry !== 'Any' && job.industry !== filters.industry) return false;
      return true;
    });
    if (sort === 'Newest') {
      result = [...result].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    } else if (sort === 'Salary high–low') {
      result = [...result].sort((a, b) => sortSalary(b) - sortSalary(a));
    } else if (sort === 'Nearest') {
      const location = loc.trim().toLowerCase();
      result = [...result].sort((a, b) => {
        const aNear = location && a.location.toLowerCase().includes(location) ? 1 : 0;
        const bNear = location && b.location.toLowerCase().includes(location) ? 1 : 0;
        return bNear - aNear;
      });
    }
    return result;
  }, [jobs, filters, quickFilter, sort, loc]);

  const hasLocalFilters =
    Boolean(categoryFilter) || quickFilter !== 'All' || filters.remote || filters.jobType !== 'Any' ||
    filters.experience !== 'Any' || filters.salaryRange !== 'Any' || filters.industry !== 'Any';

  const clearFilters = () => {
    setFilters(EMPTY_FILTERS);
    setDraft(EMPTY_FILTERS);
    setLoc('');
    setQ('');
    setCategoryFilter('');
    setQuickFilter('All');
  };

  const selectQuickFilter = (selected: QuickFilter) => {
    if (selected === 'Location' && !loc) {
      setDraft((current) => ({ ...current, location: candidate?.location || candidate?.city || '' }));
      setFilterOpen(true);
      return;
    }
    setQuickFilter(selected);
    if (selected === 'All') {
      setFilters(EMPTY_FILTERS);
      setLoc('');
      setCategoryFilter('');
      return;
    }
    if (selected === 'Location') {
      setQuickFilter(loc ? 'Location' : 'All');
      return;
    }
    setFilters((current) => ({
      ...current,
      remote: selected === 'Remote',
      jobType: selected === 'Full-time' || selected === 'Internship' ? selected : 'Any',
      experience: selected === 'Fresher' ? 'Fresher' : 'Any',
    }));
  };

  const applyFilters = () => {
    setFilters(draft);
    setLoc(draft.location.trim());
    setQuickFilter(
      draft.remote ? 'Remote' :
        draft.experience === 'Fresher' ? 'Fresher' :
          draft.jobType === 'Full-time' || draft.jobType === 'Internship' ? draft.jobType :
            draft.location.trim() ? 'Location' : 'All'
    );
    setFilterOpen(false);
  };

  const useDeviceLocation = async () => {
    setUsingLocation(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        showAlert({
          type: 'warning',
          title: 'Location permission needed',
          message: 'Allow location access to find nearby jobs, or enter a location manually.',
        });
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const [place] = await Location.reverseGeocodeAsync({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
      const city = place?.city || place?.district || place?.subregion;
      const location = [city, place?.region].filter(Boolean).join(', ');
      if (!location) {
        showAlert({
          type: 'warning',
          title: 'Location unavailable',
          message: 'We could not identify a nearby city. Please enter a location manually.',
        });
        return;
      }
      setDraft((current) => ({ ...current, location }));
    } catch {
      showAlert({
        type: 'error',
        title: 'Unable to get location',
        message: 'Check that location services are enabled, or enter a location manually.',
      });
    } finally {
      setUsingLocation(false);
    }
  };

  const listCount = hasLocalFilters ? visibleJobs.length : total;
  const resultLabel = `${listCount} ${listCount === 1 ? 'job' : 'jobs'} found`;
  const headerChildren = (
    <>
      <View style={styles.searchRow}>
        <View style={[styles.searchBar, { backgroundColor: colors.inputBg }]}>
          <Ionicons name="search" size={18} color={colors.icon} />
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary }]}
            placeholder="Job title, skill or company"
            placeholderTextColor={colors.placeholder}
            value={q}
            onChangeText={setQ}
            returnKeyType="search"
          />
          {q ? (
            <Pressable onPress={() => setQ('')} hitSlop={8} accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>
        <Pressable
          onPress={() => {
            setDraft({ ...filters, location: loc });
            setFilterOpen(true);
          }}
          style={[styles.filterButton, { backgroundColor: colors.accent }]}
          accessibilityRole="button"
          accessibilityLabel="Open job filters"
        >
          <Ionicons name="options-outline" size={21} color={colors.primaryDark} />
        </Pressable>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {QUICK_FILTERS.map((item) => {
          const label = item === 'Location' ? (loc ? `📍 ${loc}` : '📍 Location') : item;
          const active = item === 'Location' ? Boolean(loc) && quickFilter === item : quickFilter === item;
          return (
            <Pressable
              key={item}
              onPress={() => selectQuickFilter(item)}
              style={[styles.quickChip, active ? { backgroundColor: colors.accent } : null]}
            >
              <Text
                style={[
                  styles.quickChipText,
                  active ? { color: colors.primaryDark, fontFamily: 'Inter_700Bold' } : null,
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </>
  );

  return (
    <ScreenBackground>
      <AppHeader
        title="Jobs"
        actionIcon="notifications-outline"
        actionLabel="Notifications and messages"
        onAction={() => router.push('/notifications')}
        unread={unreadMessages > 0}
      >
        {headerChildren}
      </AppHeader>

      {loading ? (
        <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl, paddingTop: spacing.xs }}>
          {[0, 1, 2].map((item) => <SkeletonCard key={item} />)}
        </ScrollView>
      ) : err && jobs.length === 0 ? (
        <ErrorBox text={err} onRetry={() => load(1, false)} />
      ) : (
        <FlashList
          data={visibleJobs}
          keyExtractor={(job) => job.id}
          renderItem={({ item }) => <JobCard job={item} />}
          ListHeaderComponent={
            <View style={styles.resultsRow}>
              <Text style={[typography.caption, styles.resultCount, { color: colors.textSecondary }]}>{resultLabel}</Text>
              <Pressable
                onPress={() => setSortOpen(true)}
                style={styles.sortButton}
                accessibilityRole="button"
                accessibilityLabel={`Sort: ${sort}`}
              >
                <Text style={[styles.sortText, { color: colors.textPrimary }]}>Sort: {sort}</Text>
                <Ionicons name="chevron-down" size={15} color={colors.textPrimary} />
              </Pressable>
            </View>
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
              title="No jobs match your filters"
              text="Try changing your search or clearing the filters."
              actionLabel="Clear filters"
              onAction={clearFilters}
            />
          }
          keyboardShouldPersistTaps="handled"
        />
      )}

      <Modal
        visible={filterOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { backgroundColor: colors.card }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>Filters</Text>
              <Pressable onPress={() => setFilterOpen(false)} hitSlop={10} accessibilityLabel="Close filters">
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={styles.filterSection}>
                <Text style={[styles.filterLabel, { color: colors.textPrimary }]}>Location</Text>
                <TextInput
                  value={draft.location}
                  onChangeText={(location) => setDraft((current) => ({ ...current, location }))}
                  placeholder="City, state or remote"
                  placeholderTextColor={colors.placeholder}
                  style={[
                    styles.locationInput,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.inputBorder,
                      color: colors.textPrimary,
                    },
                  ]}
                />
                <Pressable
                  onPress={useDeviceLocation}
                  disabled={usingLocation}
                  style={styles.useLocation}
                >
                  {usingLocation ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Ionicons name="navigate-outline" size={16} color={colors.primary} />
                  )}
                  <Text style={[styles.useLocationText, { color: colors.primary }]}>
                    {usingLocation ? 'Finding location…' : 'Use my location'}
                  </Text>
                </Pressable>
              </View>
              <FilterOptions
                title="Job type"
                options={JOB_TYPES}
                value={draft.jobType}
                onSelect={(jobType) => setDraft((current) => ({ ...current, jobType }))}
              />
              <FilterOptions
                title="Experience"
                options={EXPERIENCE_OPTIONS}
                value={draft.experience}
                onSelect={(experience) => setDraft((current) => ({ ...current, experience }))}
              />
              <FilterOptions
                title="Salary range"
                options={SALARY_RANGES}
                value={draft.salaryRange}
                onSelect={(salaryRange) => setDraft((current) => ({ ...current, salaryRange }))}
              />
              <View style={styles.remoteRow}>
                <View>
                  <Text style={[styles.filterLabel, { color: colors.textPrimary }]}>Remote</Text>
                  <Text style={[styles.remoteHint, { color: colors.textSecondary }]}>Show jobs that can be done remotely</Text>
                </View>
                <Switch
                  value={draft.remote}
                  onValueChange={(remote) => setDraft((current) => ({ ...current, remote }))}
                  trackColor={{ false: colors.border, true: colors.accent }}
                  thumbColor={draft.remote ? colors.primaryDark : colors.card}
                />
              </View>
              <FilterOptions
                title="Industry"
                options={industries}
                value={draft.industry}
                onSelect={(industry) => setDraft((current) => ({ ...current, industry }))}
              />
            </ScrollView>
            <View style={styles.sheetActions}>
              <Pressable
                onPress={() => {
                  setDraft(EMPTY_FILTERS);
                  setFilters(EMPTY_FILTERS);
                  setLoc('');
                  setQuickFilter('All');
                }}
                style={styles.clearButton}
              >
                <Text style={[styles.clearText, { color: colors.textPrimary }]}>Clear all</Text>
              </Pressable>
              <Pressable onPress={applyFilters} style={styles.applyFiltersButton}>
                <Text style={[styles.applyFiltersText, { color: colors.primaryDark }]}>Apply filters</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={sortOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSortOpen(false)}
      >
        <Pressable style={styles.sortBackdrop} onPress={() => setSortOpen(false)}>
          <View style={[styles.sortSheet, { backgroundColor: colors.card }]}>
            {['Newest', 'Salary high–low', 'Nearest'].map((option) => (
              <Pressable
                key={option}
                onPress={() => {
                  setSort(option);
                  setSortOpen(false);
                }}
                style={[styles.sortOption, { borderBottomColor: colors.border }]}
              >
                <Text style={[styles.sortOptionText, { color: colors.textPrimary }, sort === option && { color: colors.primary }]}>
                  {option}
                </Text>
                {sort === option ? <Ionicons name="checkmark" size={18} color={colors.primary} /> : null}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', gap: 9, alignItems: 'center' },
  searchBar: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 8,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipRow: { gap: 8, paddingTop: 13, paddingBottom: 2 },
  quickChip: {
    minHeight: 34,
    paddingHorizontal: 13,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickChipText: { color: '#FFFFFF', fontFamily: 'Inter_500Medium', fontSize: 12 },
  resultsRow: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resultCount: { fontFamily: 'Inter_600SemiBold' },
  sortButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 5 },
  sortText: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(10,18,35,0.48)' },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
  },
  sheetTitle: { fontFamily: 'Inter_700Bold', fontSize: 20 },
  filterSection: { marginTop: 15 },
  filterLabel: { fontFamily: 'Inter_700Bold', fontSize: 14, marginBottom: 9 },
  locationInput: {
    minHeight: 46,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontFamily: 'Inter_400Regular',
  },
  useLocation: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 9, alignSelf: 'flex-start' },
  useLocationText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  optionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  optionText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  optionTextActive: { fontFamily: 'Inter_700Bold' },
  remoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 15,
    paddingVertical: 5,
  },
  remoteHint: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  sheetActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingTop: 14,
  },
  clearButton: { paddingHorizontal: 8, minHeight: 48, justifyContent: 'center' },
  clearText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  applyFiltersButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyFiltersText: { fontFamily: 'Inter_700Bold', fontSize: 15 },
  sortBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(10,18,35,0.36)' },
  sortSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  sortOption: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sortOptionText: { fontFamily: 'Inter_500Medium', fontSize: 15 },
  sortOptionActive: { fontFamily: 'Inter_700Bold' },
});
