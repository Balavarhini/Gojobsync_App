import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckoutModal } from '../components/CheckoutModal';
import { ScreenBackground } from '../components/ScreenBackground';
import { AuthGate } from '../components/ui';
import { api, API_URL, CandidatePackage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { showAlert, showToast } from '../lib/feedback';
import {
  CAREER_PACKAGE_CATALOG,
  fetchCandidatePackages,
  openAuthenticatedCareerPath,
  ResolvedPackageInfo,
  resolvePackageInfo,
} from '../lib/careerPackages';
import { useTheme } from '../lib/theme';

function formatDate(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function CareerPackagesScreen() {
  const insets = useSafeAreaInsets();
  const { candidate, refreshProfile } = useAuth();
  const { colors, radius, spacing, typography, shadows, fontFamily } = useTheme();
  const [livePackages, setLivePackages] = useState<CandidatePackage[]>([]);
  const [invoices, setInvoices] = useState<Array<{
    id: string;
    invoiceNumber: string;
    planName: string;
    totalAmount: number;
    status: string;
    emailStatus?: string;
    pdfUrl?: string;
    paidAt?: string;
    createdAt: string;
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [checkoutPkg, setCheckoutPkg] = useState<ResolvedPackageInfo | null>(null);
  const pendingBuyRef = useRef<{ key: string; title: string } | null>(null);

  const load = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [pkgs, invRes] = await Promise.all([
        fetchCandidatePackages(),
        api<{ invoices: any[] }>('/api/mobile/me/invoices').catch(() => ({ invoices: [] })),
        isRefresh ? refreshProfile() : Promise.resolve(),
      ]);
      setLivePackages(pkgs);
      setInvoices(Array.isArray(invRes?.invoices) ? invRes.invoices : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load(false);
  }, []);

  const resolvedList = useMemo(
    () =>
      CAREER_PACKAGE_CATALOG.map((item) =>
        resolvePackageInfo(item, livePackages, candidate)
      ),
    [livePackages, candidate]
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', async (state) => {
      if (state === 'active' && pendingBuyRef.current) {
        const pending = pendingBuyRef.current;
        await refreshProfile().catch(() => { });
        const pkgs = await fetchCandidatePackages();
        setLivePackages(pkgs);
        const match = CAREER_PACKAGE_CATALOG.find((p) => p.key === pending.key);
        if (match) {
          const info = resolvePackageInfo(match, pkgs, candidate);
          if (info.purchased) {
            pendingBuyRef.current = null;
            showAlert({
              type: 'success',
              title: 'Purchase Confirmed',
              message: `${pending.title} is now active in your account.`,
            });
          }
        }
      }
    });
    return () => sub.remove();
  }, [candidate, refreshProfile]);

  const buyPackage = (pkg: ResolvedPackageInfo) => {
    if (!API_URL) {
      showAlert({
        type: 'warning',
        title: 'Unavailable',
        message: 'Service is not configured right now.',
      });
      return;
    }
    if (pkg.purchased && pkg.item.key === 'portfolio_generator') {
      openAuthenticatedCareerPath('/careers/portfolio').catch(() =>
        showAlert({
          type: 'error',
          title: 'Unavailable',
          message: 'Could not open Portfolio Generator.',
        })
      );
      return;
    }
    setCheckoutPkg(pkg);
  };

  const activeSubs = candidate?.activeSubscriptions || [];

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
        {/* Header Summary */}
        <View
          style={{
            backgroundColor: colors.card,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.cardBorder,
            padding: spacing.lg,
          }}
        >
          <Text style={[typography.heading, { color: colors.textPrimary }]}>
            GoJobSync Career Packages
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
            Unlock AI resume analysis, personal portfolio, mock interviews, and recruiter contacts.
          </Text>
        </View>

        {/* Purchased Package Status */}
        {activeSubs.length > 0 ? (
          <View
            style={[
              shadows.card,
              {
                backgroundColor: colors.card,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: colors.successText,
                padding: spacing.lg,
                gap: spacing.xs,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="checkmark-circle" size={18} color={colors.successText} />
              <Text style={[typography.heading, { color: colors.textPrimary, fontSize: 15 }]}>
                Active Purchased Packages
              </Text>
            </View>
            {activeSubs.map((sub) => (
              <View
                key={sub.id}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: 6,
                  borderTopWidth: 1,
                  borderTopColor: colors.cardBorder,
                }}
              >
                <Text style={{ color: colors.textPrimary, fontFamily: fontFamily.semibold, fontSize: 13 }}>
                  {sub.planName}
                </Text>
                <Text style={{ color: colors.successText, fontFamily: fontFamily.medium, fontSize: 12 }}>
                  {sub.expiresAt ? `Active • Valid until ${formatDate(sub.expiresAt)}` : 'Active'}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {loading ? (
          <View style={{ paddingVertical: spacing.xl, alignItems: 'center' }}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : null}

        {/* Package Cards */}
        {resolvedList.map((pkg) => {
          const { item, priceText, purchased, purchaseStatus, expiresAt, remainingText, durationDays } = pkg;
          return (
            <View
              key={item.key}
              style={[
                shadows.card,
                {
                  backgroundColor: colors.card,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: purchased ? colors.successText : colors.cardBorder,
                  padding: spacing.lg,
                  gap: spacing.sm,
                },
              ]}
            >
              <View style={styles.cardHeader}>
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: colors.emptyCircle, borderRadius: radius.sm },
                  ]}
                >
                  <Ionicons name={item.icon} size={18} color={colors.icon} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.heading, { color: colors.textPrimary, fontSize: 15 }]}>
                    {item.title}
                  </Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 11 }}>
                    {item.subtitle
                      ? `${item.subtitle}${durationDays ? ` • Valid ${durationDays} days` : ''}`
                      : durationDays
                        ? `Valid ${durationDays} days`
                        : ''}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={{ color: colors.textPrimary, fontFamily: fontFamily.bold, fontSize: 15 }}>
                    {priceText}
                  </Text>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      backgroundColor: purchased ? colors.successTint : colors.emptyCircle,
                      borderRadius: radius.pill,
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                    }}
                  >
                    <Ionicons
                      name={purchased ? 'checkmark-circle' : 'lock-closed'}
                      size={11}
                      color={purchased ? colors.successText : colors.icon}
                    />
                    <Text
                      style={{
                        color: purchased ? colors.successText : colors.icon,
                        fontFamily: fontFamily.bold,
                        fontSize: 10,
                      }}
                    >
                      {purchased ? 'Active' : 'Locked'}
                    </Text>
                  </View>
                </View>
              </View>

              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {item.description}
              </Text>

              {!purchased && purchaseStatus && purchaseStatus !== 'active' ? (
                <View
                  style={{
                    backgroundColor: colors.inputBg,
                    borderWidth: 1,
                    borderColor: colors.inputBorder,
                    borderRadius: radius.sm,
                    paddingHorizontal: spacing.md,
                    paddingVertical: 6,
                  }}
                >
                  <Text style={{ color: colors.warningText, fontFamily: fontFamily.semibold, fontSize: 12 }}>
                    Payment status: {purchaseStatus.toUpperCase()}
                  </Text>
                </View>
              ) : null}

              {purchased && (expiresAt || remainingText) ? (
                <View
                  style={{
                    backgroundColor: colors.successTint,
                    borderRadius: radius.sm,
                    paddingHorizontal: spacing.md,
                    paddingVertical: 6,
                  }}
                >
                  <Text style={{ color: colors.successText, fontFamily: fontFamily.medium, fontSize: 12 }}>
                    {[
                      remainingText,
                      expiresAt ? `Valid until ${formatDate(expiresAt)}` : null,
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </Text>
                </View>
              ) : null}

              {item.subSections ? (
                <View style={{ gap: spacing.sm, marginTop: 2 }}>
                  {item.subSections.map((sub) => (
                    <View
                      key={sub.index}
                      style={{
                        backgroundColor: colors.inputBg,
                        borderRadius: radius.sm,
                        borderWidth: 1,
                        borderColor: colors.inputBorder,
                        padding: spacing.md,
                        gap: 5,
                      }}
                    >
                      <Text style={{ color: colors.textPrimary, fontFamily: fontFamily.bold, fontSize: 13 }}>
                        {sub.index}. {sub.title}
                      </Text>
                      {sub.items.map((line) => (
                        <View key={line} style={styles.bulletRow}>
                          <Ionicons name="checkmark-circle" size={14} color={colors.icon} style={{ marginTop: 2 }} />
                          <Text style={[typography.caption, { color: colors.textSecondary, flex: 1, fontSize: 12 }]}>
                            {line}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              ) : (
                <View style={{ gap: 5 }}>
                  {item.benefits.map((b) => (
                    <View key={b} style={styles.bulletRow}>
                      <Ionicons name="checkmark-circle" size={15} color={colors.icon} style={{ marginTop: 1 }} />
                      <Text style={[typography.caption, { color: colors.textSecondary, flex: 1, fontSize: 13 }]}>
                        {b}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              <Pressable
                onPress={() => buyPackage(pkg)}
                style={({ pressed }) => [
                  styles.ctaBtn,
                  {
                    backgroundColor: purchased
                      ? 'transparent'
                      : pressed
                        ? colors.primaryButtonPressed
                        : colors.primaryButtonBg,
                    borderWidth: purchased ? 1 : 0,
                    borderColor: colors.icon,
                    borderRadius: radius.sm,
                    marginTop: 4,
                  },
                ]}
              >
                <Text
                  style={{
                    color: purchased ? colors.textPrimary : colors.primaryButtonText,
                    fontFamily: fontFamily.bold,
                    fontSize: 13,
                  }}
                >
                  {purchased
                    ? item.key === 'portfolio_generator'
                      ? 'View Portfolio'
                      : 'Purchased • Renew Plan'
                    : item.key === 'dynamic_resume'
                      ? 'Buy'
                      : 'Buy Now'}
                </Text>
              </Pressable>
            </View>
          );
        })}

        {/* Purchase History & PDF Invoices */}
        <View
          style={[
            shadows.card,
            {
              backgroundColor: colors.card,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: colors.cardBorder,
              padding: spacing.lg,
              gap: spacing.sm,
            },
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="receipt-outline" size={18} color={colors.primary} />
            <Text style={[typography.heading, { color: colors.textPrimary, fontSize: 15 }]}>
              Purchase History &amp; Invoices
            </Text>
          </View>
          {invoices.length === 0 ? (
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              No completed purchases yet.
            </Text>
          ) : (
            invoices.map((inv) => (
              <View
                key={inv.id}
                style={{
                  borderTopWidth: 1,
                  borderTopColor: colors.cardBorder,
                  paddingTop: spacing.sm,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: spacing.sm,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.textPrimary, fontFamily: fontFamily.bold, fontSize: 13 }}>
                    {inv.planName}
                  </Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 11, marginTop: 2 }}>
                    {inv.invoiceNumber} • ₹{Number(inv.totalAmount).toFixed(2)} • {formatDate(inv.paidAt || inv.createdAt)}
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    openAuthenticatedCareerPath(
                      inv.pdfUrl || `/api/candidate/invoices/${inv.id}/pdf`
                    ).catch(() =>
                      showAlert({
                        type: 'error',
                        title: 'Unavailable',
                        message: 'Could not open invoice PDF.',
                      })
                    )
                  }
                  style={{
                    backgroundColor: colors.softBlue,
                    borderWidth: 1,
                    borderColor: colors.primary,
                    borderRadius: radius.sm,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Ionicons name="download-outline" size={14} color={colors.primary} />
                  <Text style={{ color: colors.primary, fontFamily: fontFamily.bold, fontSize: 12 }}>
                    PDF
                  </Text>
                </Pressable>
              </View>
            ))
          )}
        </View>
      </ScrollView>
      <CheckoutModal
        visible={checkoutPkg !== null}
        pkg={checkoutPkg}
        onClose={() => setCheckoutPkg(null)}
        onSuccess={() => {
          const title = checkoutPkg?.item.title || 'Package';
          setCheckoutPkg(null);
          load(true);
          showAlert({
            type: 'success',
            title: 'Purchase Confirmed',
            message: `${title} is now active in your account.`,
          });
        }}
      />
      </AuthGate>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  iconBox: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  ctaBtn: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
