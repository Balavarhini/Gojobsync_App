import { Ionicons } from '@expo/vector-icons';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { AppHeader } from '../../components/AppHeader';
import { AuthGate, Avatar, Badge, BadgeTone, Empty, ErrorBox, ScreenBackground, SkeletonCard } from '../../components/ui';
import { api, Application } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { showAlert, showRequestErrorAlert, showToast } from '../../lib/feedback';
import { useTheme } from '../../lib/theme';

const STATUS_TABS = ['All', 'Active', 'Closed'] as const;
type StatusTab = (typeof STATUS_TABS)[number];
type StatFilter = 'all' | 'applied' | 'shortlisted' | 'interviews' | 'views';

const pretty = (s: string) => s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

function statusTone(s: string): BadgeTone {
  if (/select|offer|hired|placed/i.test(s)) return 'success';
  if (/reject/i.test(s)) return 'danger';
  if (/interview|shortlist|review/i.test(s)) return 'warning';
  return 'info';
}

function matchesTab(status: string, tab: StatusTab): boolean {
  if (tab === 'All') return true;
  const isClosed = /reject|withdraw|offer|select|hired|placed|closed|cancel/i.test(status);
  return tab === 'Closed' ? isClosed : !isClosed;
}

function List() {
  const router = useRouter();
  const { candidate, refreshLists, refreshProfile } = useAuth();
  const { colors, radius, spacing, typography, shadows, fontFamily } = useTheme();
  const [apps, setApps] = useState<Application[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState<StatusTab>('All');
  const [statFilter, setStatFilter] = useState<StatFilter>('all');
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      setErr('');
      const [appsData] = await Promise.all([
        api<Application[]>('/api/mobile/applications'),
        refreshProfile().catch(() => {}),
      ]);
      setApps(appsData);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      if (isRefresh) setRefreshing(false);
    }
  }, [refreshProfile]);

  useFocusEffect(useCallback(() => { load(false); }, [load]));

  const withdraw = (a: Application) =>
    showAlert({
      type: 'warning',
      title: 'Withdraw application?',
      message: 'You can only withdraw while it is still new.',
      primaryText: 'Withdraw',
      onPrimary: async () => {
        try {
          await api(`/api/mobile/applications?id=${a.id}`, { method: 'DELETE' });
          await load(true);
          refreshLists();
          showToast({ type: 'success', title: 'Application withdrawn' });
        } catch (e: any) {
          showRequestErrorAlert(e, { title: 'Could not withdraw' });
        }
      },
      secondaryText: 'Cancel',
    });

  const stats = useMemo(() => {
    const list = apps || [];
    return {
      applied: list.filter((a) => /^(new|applied)$/i.test(a.status)).length,
      shortlisted: list.filter((a) => /shortlist/i.test(a.status)).length,
      interviews: list.filter((a) => /interview/i.test(a.status)).length,
      profileViews: candidate?.profileViews ?? 0,
    };
  }, [apps, candidate?.profileViews]);

  const filtered = useMemo(() => {
    if (!apps) return [];
    return apps.filter((application) => {
      if (!matchesTab(application.status, tab)) return false;
      if (statFilter === 'applied') return /^(new|applied)$/i.test(application.status);
      if (statFilter === 'shortlisted') return /shortlist/i.test(application.status);
      if (statFilter === 'interviews') return /interview/i.test(application.status);
      if (statFilter === 'views') return false;
      return true;
    });
  }, [apps, tab, statFilter]);

  const header = (
    <AppHeader title="Applications">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.headerTabs}
      >
        {STATUS_TABS.map((statusTab) => {
          const active = tab === statusTab;
          return (
            <Pressable
              key={statusTab}
              onPress={() => {
                setTab(statusTab);
                setStatFilter('all');
              }}
              style={[styles.headerTab, active && styles.headerTabActive]}
            >
              <Text style={[styles.headerTabText, active && styles.headerTabTextActive]}>
                {statusTab}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </AppHeader>
  );

  if (err) return <View style={{ flex: 1 }}>{header}<ErrorBox text={err} onRetry={load} /></View>;
  if (!apps) {
    return (
      <View style={{ flex: 1 }}>
        {header}
        <ScrollView
          style={{ flex: 1, backgroundColor: 'transparent' }}
          contentContainerStyle={{ paddingBottom: spacing.xxl }}
        >
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
      {header}
      <View style={styles.statsRow}>
        {[
          {
            key: 'applied',
            label: 'Applied',
            value: stats.applied,
            icon: 'paper-plane-outline' as const,
            targetFilter: 'applied' as const,
          },
          {
            key: 'shortlisted',
            label: 'Shortlisted',
            value: stats.shortlisted,
            icon: 'star-outline' as const,
            targetFilter: 'shortlisted' as const,
          },
          {
            key: 'interviews',
            label: 'Interviews',
            value: stats.interviews,
            icon: 'videocam-outline' as const,
            targetFilter: 'interviews' as const,
          },
          {
            key: 'views',
            label: 'Profile views',
            value: stats.profileViews,
            icon: 'eye-outline' as const,
            targetFilter: 'views' as const,
          },
        ].map((item) => {
          const isActive = statFilter === item.targetFilter;
          return (
            <Pressable
              key={item.key}
              onPress={() => setStatFilter((current) => current === item.targetFilter ? 'all' : item.targetFilter)}
              style={[
                styles.statCard,
                isActive && { borderWidth: 1.5, borderColor: '#98E8DE' },
              ]}
            >
              <Ionicons name={item.icon} size={18} color="#1F3266" />
              <Text style={styles.statValue}>{item.value}</Text>
              <Text style={styles.statLabel} numberOfLines={1}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlashList
        data={filtered}
        keyExtractor={(a) => a.id}
        refreshing={refreshing}
        onRefresh={() => load(true)}
        contentContainerStyle={{ paddingBottom: spacing.xxl, flexGrow: 1 }}
        ListEmptyComponent={
          <Empty
            icon="document-text-outline"
            title={apps.length === 0 ? 'No applications yet' : `No ${tab.toLowerCase()} applications`}
            text={
              apps.length === 0
                ? 'When you apply to a job, you can track its live HR status right here.'
                : 'Try selecting another status filter above.'
            }
            actionLabel={apps.length === 0 ? 'Explore jobs' : 'Show all'}
            onAction={apps.length === 0 ? () => router.push('/') : () => setTab('All')}
          />
        }
        renderItem={({ item: a }) => {
          const company = a.requirement?.client?.companyName || 'Company';
          const appliedDate = new Date(a.appliedAt).toLocaleDateString();
          return (
            <Pressable
              onPress={() => setSelectedApp(a)}
              style={[
                shadows.card,
                {
                  backgroundColor: colors.surface,
                  marginHorizontal: spacing.lg,
                  marginTop: spacing.md,
                  padding: spacing.lg,
                  borderRadius: radius.md,
                },
              ]}
            >
              <View style={styles.topRow}>
                <Avatar name={company} size={42} tone="navy" />
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text style={[typography.heading, { color: colors.textPrimary }]} numberOfLines={2}>
                    {a.requirement?.title || 'General application'}
                  </Text>
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.link, fontFamily: fontFamily.semibold, marginTop: 2 },
                    ]}
                    numberOfLines={1}
                  >
                    {company}
                  </Text>
                </View>
                <Badge label={pretty(a.status)} tone={statusTone(a.status)} />
              </View>

              <View style={[styles.metaRow, { marginTop: spacing.md }]}>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  Applied: {appliedDate}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  Updated: {appliedDate}
                </Text>
              </View>

              <View
                style={[
                  styles.bottomRow,
                  {
                    marginTop: spacing.md,
                    paddingTop: spacing.sm,
                    borderTopWidth: 1,
                    borderTopColor: colors.border,
                  },
                ]}
              >
                {a.requirementId ? (
                  <Pressable
                    onPress={() => router.push(`/job/${a.requirementId}`)}
                    style={styles.viewBtn}
                  >
                    <Text style={{ color: colors.link, fontFamily: fontFamily.bold, fontSize: 13 }}>
                      View job details
                    </Text>
                    <Ionicons name="chevron-forward" size={14} color={colors.link} />
                  </Pressable>
                ) : (
                  <View />
                )}

                {/^(new|applied)$/i.test(a.status) && (
                  <Pressable
                    onPress={() => withdraw(a)}
                    hitSlop={8}
                    style={[
                      styles.withdrawBtn,
                      {
                        borderRadius: radius.sm,
                        backgroundColor: colors.dangerBg,
                        paddingHorizontal: spacing.md,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: colors.dangerText,
                        fontFamily: fontFamily.semibold,
                        fontSize: 13,
                      }}
                    >
                      Withdraw
                    </Text>
                  </Pressable>
                )}
              </View>
            </Pressable>
          );
        }}
      />

      <Modal visible={Boolean(selectedApp)} transparent animationType="fade" onRequestClose={() => setSelectedApp(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(10, 26, 63, 0.55)', justifyContent: 'center', padding: 20 }}>
          {selectedApp ? (
            <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl }}>
              <Text style={[typography.title, { color: colors.textPrimary }]} numberOfLines={2}>
                {selectedApp.requirement?.title || 'Application Status'}
              </Text>
              <Text style={[typography.caption, { color: colors.link, fontFamily: fontFamily.semibold, marginTop: 2, marginBottom: spacing.md }]}>
                {selectedApp.requirement?.client?.companyName || 'Company'} • Applied {new Date(selectedApp.appliedAt).toLocaleDateString()}
              </Text>
              {[
                { label: 'Application Submitted', done: true },
                { label: 'Under Review / Viewed', done: !/^(applied|pending)$/i.test(selectedApp.status) },
                { label: 'Shortlisted', done: /shortlist|interview|select|offer|hired/i.test(selectedApp.status) },
                { label: 'Interview Stage', done: /interview|select|offer|hired/i.test(selectedApp.status) },
                { label: `Current Status: ${pretty(selectedApp.status)}`, done: true },
              ].map((step) => (
                <View key={step.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <View
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 6,
                      backgroundColor: step.done ? colors.primary : colors.border,
                    }}
                  />
                  <Text style={[typography.body, { color: step.done ? colors.textPrimary : colors.textSecondary, fontSize: 14 }]}>
                    {step.label}
                  </Text>
                </View>
              ))}
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
                <View style={{ flex: 1 }}>
                  <Pressable
                    onPress={() => setSelectedApp(null)}
                    style={{ paddingVertical: 12, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, alignItems: 'center' }}
                  >
                    <Text style={{ color: colors.textPrimary, fontFamily: fontFamily.semibold }}>Close</Text>
                  </Pressable>
                </View>
                {selectedApp.requirementId ? (
                  <View style={{ flex: 1 }}>
                    <Pressable
                      onPress={() => {
                        const reqId = selectedApp.requirementId;
                        setSelectedApp(null);
                        if (reqId) router.push(`/job/${reqId}`);
                      }}
                      style={{ paddingVertical: 12, borderRadius: radius.sm, backgroundColor: colors.accent, alignItems: 'center' }}
                    >
                      <Text style={{ color: colors.primaryDark, fontFamily: fontFamily.bold }}>View job</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between' },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  viewBtn: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  withdrawBtn: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F1C3C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  statValue: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 20,
    color: '#1F3266',
    marginTop: 4,
  },
  statLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: '#5B6475',
    marginTop: 2,
    textAlign: 'center',
  },
  headerTabs: { gap: 8, paddingTop: 1 },
  headerTab: {
    minHeight: 34,
    minWidth: 68,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  headerTabActive: { backgroundColor: '#98E8DE' },
  headerTabText: { color: '#FFFFFF', fontFamily: 'Inter_500Medium', fontSize: 12 },
  headerTabTextActive: { color: '#14254F', fontFamily: 'Inter_700Bold' },
});

export default function Applications() {
  const { candidate } = useAuth();
  return (
    <ScreenBackground>
      {candidate ? (
        <List />
      ) : (
        <View style={{ flex: 1 }}>
          <AppHeader title="Applications" />
          <AuthGate>
            <List />
          </AuthGate>
        </View>
      )}
    </ScreenBackground>
  );
}
