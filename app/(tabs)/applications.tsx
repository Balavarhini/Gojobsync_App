import { Ionicons } from '@expo/vector-icons';
import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { AuthGate, Avatar, Badge, BadgeTone, Empty, ErrorBox, ScreenBackground, SkeletonCard } from '../../components/ui';
import { api, Application } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useTheme } from '../../lib/theme';

const STATUS_TABS = [
  'All',
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview',
  'Rejected',
  'Offer',
] as const;

const pretty = (s: string) => s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

function statusTone(s: string): BadgeTone {
  if (/select|offer|hired|placed/i.test(s)) return 'success';
  if (/reject/i.test(s)) return 'danger';
  if (/interview|shortlist|review/i.test(s)) return 'warning';
  return 'info';
}

function matchesTab(status: string, tab: (typeof STATUS_TABS)[number]): boolean {
  if (tab === 'All') return true;
  if (tab === 'Applied') return /^(new|applied)$/i.test(status);
  if (tab === 'Under Review') return /review|screen/i.test(status);
  if (tab === 'Shortlisted') return /shortlist/i.test(status);
  if (tab === 'Interview') return /interview/i.test(status);
  if (tab === 'Rejected') return /reject/i.test(status);
  if (tab === 'Offer') return /offer|select|hired|placed/i.test(status);
  return true;
}

function List() {
  const router = useRouter();
  const { refreshLists } = useAuth();
  const { colors, radius, spacing, typography, shadows, fontFamily } = useTheme();
  const [apps, setApps] = useState<Application[] | null>(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState<(typeof STATUS_TABS)[number]>('All');

  const load = useCallback(async () => {
    try {
      setErr('');
      setApps(await api<Application[]>('/api/mobile/applications'));
    } catch (e: any) {
      setErr(e.message);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const withdraw = (a: Application) =>
    Alert.alert('Withdraw application?', 'You can only withdraw while it is still new.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Withdraw',
        style: 'destructive',
        onPress: async () => {
          try {
            await api(`/api/mobile/applications?id=${a.id}`, { method: 'DELETE' });
            await load();
            refreshLists();
          } catch (e: any) {
            Alert.alert('Could not withdraw', e.message);
          }
        },
      },
    ]);

  const filtered = useMemo(() => {
    if (!apps) return [];
    return apps.filter((a) => matchesTab(a.status, tab));
  }, [apps, tab]);

  if (err) return <ErrorBox text={err} onRetry={load} />;
  if (!apps) {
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

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
      <View
        style={{
          backgroundColor: colors.tabBar,
          borderBottomWidth: 1,
          borderBottomColor: colors.tabBorder,
          paddingVertical: spacing.sm,
        }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}
        >
          {STATUS_TABS.map((t) => {
            const active = tab === t;
            return (
              <Pressable
                key={t}
                onPress={() => setTab(t)}
                style={{
                  backgroundColor: active ? colors.primary : colors.chipBg,
                  borderRadius: radius.pill,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.xs + 3,
                  minHeight: 34,
                  justifyContent: 'center',
                }}
              >
                <Text
                  style={{
                    color: active ? colors.primaryText : colors.chipText,
                    fontFamily: fontFamily.semibold,
                    fontSize: 12,
                  }}
                >
                  {t}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(a) => a.id}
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
              onPress={() => a.requirementId && router.push(`/job/${a.requirementId}`)}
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
});

export default function Applications() {
  return (
    <ScreenBackground>
      <AuthGate>
        <List />
      </AuthGate>
    </ScreenBackground>
  );
}
