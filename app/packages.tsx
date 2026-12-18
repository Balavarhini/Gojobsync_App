import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenBackground } from '../components/ScreenBackground';
import { AuthGate } from '../components/ui';
import { useAuth } from '../lib/auth';
import { showAlert, showToast } from '../lib/feedback';
import {
  MobilePlanInfo,
  purchaseStoreProduct,
  restoreStorePurchases,
  UserEntitlementsPayload,
} from '../lib/purchases';
import { useTheme } from '../lib/theme';

const FALLBACK_PLANS: MobilePlanInfo[] = [
  {
    planId: 'career_pro_bundle',
    productId: 'gojobsync_career_pro_30d',
    planName: 'Career Pro Bundle',
    priceInr: 99,
    gstRate: 18,
    durationDays: 30,
    mostPopular: true,
    features: [
      'AI Mock Interview (3 sessions)',
      'Portfolio Generator',
      'ATS Resume Score',
      '30 days full validity',
    ],
    limits: { mockInterviews: 3, hrContacts: 0 },
  },
  {
    planId: 'student_package',
    productId: 'gojobsync_student_30d',
    planName: 'Student Package',
    priceInr: 199,
    gstRate: 18,
    durationDays: 30,
    features: [
      'All Career Pro features',
      'AI Mock Interview (5 sessions)',
      '2 Verified HR Contacts',
      'Premium Profile Badge',
    ],
    limits: { mockInterviews: 5, hrContacts: 2 },
  },
  {
    planId: 'ultimate_package',
    productId: 'gojobsync_ultimate_30d',
    planName: 'Ultimate Package',
    priceInr: 299,
    gstRate: 18,
    durationDays: 30,
    features: [
      'Everything in Student Package',
      'AI Mock Interview (10 sessions)',
      '5 Verified HR Contacts',
      'Priority Career Support',
    ],
    limits: { mockInterviews: 10, hrContacts: 5 },
  },
];

function formatDate(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function CareerPackagesScreen() {
  const insets = useSafeAreaInsets();
  const { candidate, entitlementsData, refreshEntitlements, refreshProfile } = useAuth();
  const { colors, radius, spacing, typography, shadows, fontFamily } = useTheme();
  const [data, setData] = useState<UserEntitlementsPayload | null>(entitlementsData);
  const [loading, setLoading] = useState(!entitlementsData);
  const [refreshing, setRefreshing] = useState(false);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else if (!data) setLoading(true);
    try {
      const fresh = await refreshEntitlements();
      if (fresh) setData(fresh);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [data, refreshEntitlements]);

  useEffect(() => {
    load(false);
  }, []);

  const plans = data?.plans?.length ? data.plans : FALLBACK_PLANS;
  const activePlanId = data?.isActive ? data.activePlanId : null;
  const activeUntil = formatDate(data?.expiresAt);

  const handleBuy = async (plan: MobilePlanInfo) => {
    if (!candidate?.id) return;
    setBusyProductId(plan.productId);
    try {
      const result = await purchaseStoreProduct(candidate.id, plan.productId);
      if (result.status === 'cancelled') {
        showToast({ type: 'info', title: 'Purchase cancelled', message: 'No charge was made.' });
        return;
      }
      if (result.status === 'pending') {
        showAlert({
          type: 'info',
          title: 'Payment pending',
          message: 'Your payment is pending confirmation from the store. Your plan will unlock automatically once confirmed.',
        });
        return;
      }
      if (result.status === 'unavailable' || result.status === 'error') {
        showAlert({
          type: 'warning',
          title: 'Store purchase unavailable',
          message: result.message,
        });
        return;
      }
      await Promise.all([refreshEntitlements(), refreshProfile()]);
      await load(true);
      showAlert({
        type: 'success',
        title: 'Plan activated!',
        message: `${plan.planName} is now active in your GoJobSync account.`,
      });
    } finally {
      setBusyProductId(null);
    }
  };

  const handleRestore = async () => {
    if (!candidate?.id) return;
    setRestoring(true);
    try {
      const result = await restoreStorePurchases(candidate.id);
      if (result.status !== 'success') {
        showAlert({
          type: 'info',
          title: 'Restore purchases',
          message: result.status === 'unavailable' || result.status === 'error'
            ? result.message
            : 'No previous store purchases found.',
        });
        return;
      }
      const fresh = await refreshEntitlements();
      if (fresh) setData(fresh);
      showToast({
        type: 'success',
        title: 'Purchases restored',
        message: fresh?.isActive ? `${fresh.activePlanName} active until ${formatDate(fresh.expiresAt)}.` : 'Account checked.',
      });
    } finally {
      setRestoring(false);
    }
  };

  return (
    <ScreenBackground>
      <AuthGate>
        <ScrollView
          style={{ flex: 1, backgroundColor: 'transparent' }}
          contentContainerStyle={{
            padding: spacing.lg,
            paddingBottom: insets.bottom + spacing.xxxl,
            gap: spacing.md,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={colors.primary}
            />
          }
        >
          <View
            style={{
              backgroundColor: colors.card,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: colors.cardBorder,
              padding: spacing.lg,
              gap: 6,
            }}
          >
            <Text style={[typography.title, { color: colors.textPrimary }]}>
              GoJobSync Career Plans
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary, fontSize: 13 }]}>
              Unlock AI Mock Interviews, ATS Resume Score, Portfolio Generator, and Verified HR Contacts for 30 days.
            </Text>
            {data?.isActive && data.activePlanName ? (
              <View style={[styles.activeBanner, { backgroundColor: colors.successTint, borderRadius: radius.sm }]}>
                <Ionicons name="checkmark-circle" size={18} color={colors.successText} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.successText, fontFamily: fontFamily.bold, fontSize: 13 }}>
                    {data.activePlanName} • Active until {activeUntil}
                  </Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                    {data.limits.mockInterviewsLeft} of {data.limits.mockInterviewsLimit} mock interviews left
                    {data.limits.hrContactsLimit > 0
                      ? ` • ${data.limits.hrContactsLeft} of ${data.limits.hrContactsLimit} HR contacts left`
                      : ''}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>

          {loading ? (
            <View style={{ paddingVertical: spacing.xl, alignItems: 'center' }}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : (
            plans.map((plan) => {
              const isCurrent = activePlanId === plan.planId;
              const isBusy = busyProductId === plan.productId;
              return (
                <View
                  key={plan.planId}
                  style={[
                    shadows.card,
                    {
                      backgroundColor: colors.card,
                      borderRadius: 18,
                      borderWidth: isCurrent || plan.mostPopular ? 2 : 1,
                      borderColor: isCurrent
                        ? colors.successText
                        : plan.mostPopular
                          ? '#2BB3B8'
                          : colors.cardBorder,
                      padding: spacing.lg,
                      gap: spacing.sm,
                    },
                  ]}
                >
                  <View style={styles.cardHeader}>
                    <View style={{ flex: 1 }}>
                      {plan.mostPopular ? (
                        <View style={styles.popularBadge}>
                          <Text style={styles.popularText}>MOST POPULAR</Text>
                        </View>
                      ) : null}
                      <Text style={[typography.title, { color: colors.textPrimary, fontSize: 18 }]}>
                        {plan.planName}
                      </Text>
                      <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                        {plan.durationDays} days access
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ color: colors.textPrimary, fontFamily: fontFamily.bold, fontSize: 22 }}>
                        ₹{plan.priceInr}
                      </Text>
                      <Text style={{ color: colors.textSecondary, fontSize: 11 }}>+ {plan.gstRate}% GST</Text>
                    </View>
                  </View>

                  {isCurrent && activeUntil ? (
                    <Text style={{ color: colors.successText, fontFamily: fontFamily.semibold, fontSize: 12 }}>
                      Active until {activeUntil}
                    </Text>
                  ) : null}

                  <View style={{ gap: 6, marginTop: 4 }}>
                    {plan.features.map((feat) => (
                      <View key={feat} style={styles.bulletRow}>
                        <Ionicons name="checkmark-circle" size={16} color="#2BB3B8" style={{ marginTop: 2 }} />
                        <Text style={{ color: colors.textPrimary, fontSize: 13, flex: 1 }}>{feat}</Text>
                      </View>
                    ))}
                  </View>

                  <Pressable
                    onPress={() => handleBuy(plan)}
                    disabled={Boolean(busyProductId)}
                    style={[
                      styles.ctaBtn,
                      {
                        backgroundColor: isCurrent ? colors.chipBg : '#98E8DE',
                        borderRadius: radius.md,
                        marginTop: 6,
                      },
                    ]}
                  >
                    {isBusy ? (
                      <ActivityIndicator color="#1F3266" />
                    ) : (
                      <Text style={{ color: '#1F3266', fontFamily: fontFamily.bold, fontSize: 14 }}>
                        {isCurrent ? 'Extend 30 Days' : `Buy ${plan.planName}`}
                      </Text>
                    )}
                  </Pressable>
                </View>
              );
            })
          )}

          <Pressable
            onPress={handleRestore}
            disabled={restoring}
            style={[
              styles.restoreBtn,
              {
                borderColor: colors.border,
                borderRadius: radius.md,
                backgroundColor: colors.surface,
              },
            ]}
          >
            {restoring ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Text style={{ color: colors.textPrimary, fontFamily: fontFamily.semibold, fontSize: 14 }}>
                Restore Purchases
              </Text>
            )}
          </Pressable>

          <View style={styles.legalRow}>
            <Pressable onPress={() => Linking.openURL('https://www.gojobsync.com/terms-and-conditions')}>
              <Text style={{ color: colors.link, fontSize: 12, fontFamily: fontFamily.semibold }}>
                Terms & Conditions
              </Text>
            </Pressable>
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>•</Text>
            <Pressable onPress={() => Linking.openURL('https://www.gojobsync.com/privacy-policy')}>
              <Text style={{ color: colors.link, fontSize: 12, fontFamily: fontFamily.semibold }}>
                Privacy Policy
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </AuthGate>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  activeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    marginTop: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  popularBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#1F3266',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
  },
  popularText: {
    color: '#98E8DE',
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.6,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  ctaBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restoreBtn: {
    minHeight: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legalRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
});
