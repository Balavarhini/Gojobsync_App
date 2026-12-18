import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  Dimensions,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, API_URL, ApiError, CandidatePackage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { showAlert, showRequestErrorAlert } from '../lib/feedback';
import {
  CAREER_PACKAGE_CATALOG,
  CAREER_TOOLS,
  CareerToolDef,
  fetchCandidatePackages,
  MENU_CAREER_PACKAGES,
  openAuthenticatedCareerPath,
  ResolvedPackageInfo,
  resolvePackageInfo,
} from '../lib/careerPackages';
import { calculateProfileCompletion } from '../lib/profileData';
import { useTheme } from '../lib/theme';
import { Avatar } from './Avatar';
import { CheckoutModal } from './CheckoutModal';

type DrawerCtx = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
};

const DrawerContext = createContext<DrawerCtx>({
  isOpen: false,
  open: () => { },
  close: () => { },
});

export const useDrawer = () => useContext(DrawerContext);

const DRAWER_WIDTH = Math.min(300, Math.round(Dimensions.get('window').width * 0.82));
const SUPPORT_EMAIL = 'careers@gojobsync.com';

export function DrawerProvider({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  const slideX = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const fade = useRef(new Animated.Value(0)).current;

  const open = () => setVisible(true);

  const close = () => {
    Animated.parallel([
      Animated.timing(slideX, { toValue: -DRAWER_WIDTH, duration: 200, useNativeDriver: true }),
      Animated.timing(fade, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]).start(() => setVisible(false));
  };

  useEffect(() => {
    if (visible) {
      slideX.setValue(-DRAWER_WIDTH);
      fade.setValue(0);
      Animated.parallel([
        Animated.spring(slideX, {
          toValue: 0,
          useNativeDriver: true,
          damping: 26,
          stiffness: 260,
        }),
        Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();
    }
  }, [visible, slideX, fade]);

  return (
    <DrawerContext.Provider value={{ isOpen: visible, open, close }}>
      {children}
      <Modal
        visible={visible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={close}
      >
        <DrawerContent visible={visible} slideX={slideX} fade={fade} onClose={close} />
      </Modal>
    </DrawerContext.Provider>
  );
}

function DrawerContent({
  visible,
  slideX,
  fade,
  onClose,
}: {
  visible: boolean;
  slideX: Animated.Value;
  fade: Animated.Value;
  onClose: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { candidate, saveProfile, refreshProfile, logout, entitlementsData } = useAuth();
  const { colors, radius, spacing, typography, fontFamily } = useTheme();
  const [selectedPkg, setSelectedPkg] = useState<ResolvedPackageInfo | null>(null);
  const [checkoutPkg, setCheckoutPkg] = useState<ResolvedPackageInfo | null>(null);
  const [lockedTitle, setLockedTitle] = useState<string | null>(null);
  const [lockedReason, setLockedReason] = useState<string | null>(null);
  const [requiresBuilderCta, setRequiresBuilderCta] = useState(false);
  const [livePackages, setLivePackages] = useState<CandidatePackage[]>([]);
  const [visBusy, setVisBusy] = useState(false);

  useEffect(() => {
    if (!visible) return;
    fetchCandidatePackages().then(setLivePackages);
    if (candidate) {
      refreshProfile().catch(() => { });
    }
  }, [visible]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && candidate) {
        refreshProfile().catch(() => { });
        fetchCandidatePackages().then(setLivePackages);
      }
    });
    return () => sub.remove();
  }, [candidate, refreshProfile]);

  const completion = calculateProfileCompletion(candidate).percentage;

  const go = (
    path: '/' | '/saved' | '/applications' | '/messages' | '/profile' | '/settings' | '/packages' | '/help-center' | '/faqs' | '/login'
  ) => {
    onClose();
    setTimeout(() => router.push(path), 70);
  };

  const openLockedModalForTool = (tool: CareerToolDef) => {
    const pkgItem =
      CAREER_PACKAGE_CATALOG.find((p) => p.key === tool.recommendedPackageKey) ||
      CAREER_PACKAGE_CATALOG[0];
    const resolved = resolvePackageInfo(pkgItem, livePackages, candidate);
    setLockedTitle(tool.label);
    if (tool.requiresToolKey === 'resumeBuilder') {
      setLockedReason(
        'AI Resume Builder must be purchased first before you can access ATS Resume Score.'
      );
      setRequiresBuilderCta(true);
    } else {
      setLockedReason(null);
      setRequiresBuilderCta(false);
    }
    setSelectedPkg(resolved);
  };

  const handleCareerToolPress = async (tool: CareerToolDef) => {
    if (!candidate) {
      return go('/login');
    }
    const hasDep = tool.requiresToolKey ? Boolean(candidate.entitlements?.[tool.requiresToolKey]) : true;
    const unlocked = hasDep && Boolean(candidate.entitlements?.[tool.key]);
    if (!unlocked) {
      openLockedModalForTool(tool);
      return;
    }
    try {
      const res = await api<{ ok: boolean; path: string }>(`/api/mobile/me/career-tools/${tool.key}`);
      onClose();
      openAuthenticatedCareerPath(res.path || tool.path).catch(() =>
        showAlert({
          type: 'error',
          title: 'Could not open page',
          message: 'Please try again from your browser.',
        })
      );
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        refreshProfile().catch(() => { });
        openLockedModalForTool(tool);
      } else {
        showRequestErrorAlert(e, { title: 'Unavailable' });
      }
    }
  };

  const contactSupport = () => {
    onClose();
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=GoJobSync%20Support%20Request`).catch(() => {
      showAlert({
        type: 'info',
        title: 'Contact Support',
        message: `Email us at ${SUPPORT_EMAIL}`,
        primaryText: 'Copy / Share Email',
        onPrimary: () => Share.share({ message: SUPPORT_EMAIL }),
        secondaryText: 'Cancel',
      });
    });
  };

  return (
    <View style={styles.root}>
      <Animated.View style={[styles.backdrop, { opacity: fade }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      <Animated.View
        style={[
          styles.panel,
          {
            width: DRAWER_WIDTH,
            backgroundColor: colors.surface,
            transform: [{ translateX: slideX }],
            paddingBottom: Math.max(insets.bottom, spacing.md),
          },
        ]}
      >
        <View
          style={{
            backgroundColor: '#142B55',
            paddingTop: insets.top + spacing.md,
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.md,
          }}
        >
          <View style={styles.headerTop}>
            <Avatar name={candidate?.name || 'GoJobSync'} size={46} tone="lightBlue" imageUri={candidate?.photoUrl} />
            <Pressable
              onPress={onClose}
              hitSlop={8}
              style={styles.closeBtn}
              accessibilityLabel="Close menu"
            >
              <Ionicons name="close" size={18} color="#FFFFFF" />
            </Pressable>
          </View>

          <Text style={[typography.heading, { color: '#FFFFFF', marginTop: spacing.sm }]} numberOfLines={1}>
            {candidate ? candidate.name : 'Welcome to GoJobSync'}
          </Text>
          <Text style={[typography.caption, { color: '#7DD3FC', marginTop: 1 }]} numberOfLines={1}>
            {candidate ? `${completion}% profile complete` : 'Sign in to unlock career tools'}
          </Text>

          {!candidate ? (
            <Pressable
              onPress={() => go('/login')}
              style={({ pressed }) => [
                styles.signInBtn,
                {
                  backgroundColor: pressed ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.14)',
                  borderRadius: radius.sm,
                  marginTop: spacing.sm,
                  paddingHorizontal: spacing.md,
                },
              ]}
            >
              <Text style={{ color: '#FFFFFF', fontFamily: fontFamily.semibold, fontSize: 13 }}>
                Log in / Register
              </Text>
              <Ionicons name="chevron-forward" size={15} color="#7DD3FC" />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingVertical: spacing.sm, paddingHorizontal: spacing.sm }}
          showsVerticalScrollIndicator={false}
        >
          <SectionLabel label="MENU" />
          <DrawerRow
            icon="search-outline"
            label="Search Jobs"
            active={pathname === '/'}
            onPress={() => go('/')}
          />
          <DrawerRow
            icon="bookmark-outline"
            label="Saved Jobs"
            active={pathname === '/saved'}
            onPress={() => go('/saved')}
          />
          <DrawerRow
            icon="person-outline"
            label="View Profile"
            active={pathname === '/profile'}
            rightText={candidate ? (completion >= 100 ? 'Complete' : 'Incomplete') : undefined}
            onPress={() => go('/profile')}
          />
          <DrawerRow
            icon="chatbubbles-outline"
            label="Chat for Help"
            active={pathname === '/help-center'}
            onPress={() => go('/help-center')}
          />

          <SectionLabel label="CAREER TOOLS" />
          {CAREER_TOOLS.map((tool) => {
            const hasDep = tool.requiresToolKey
              ? Boolean(candidate?.entitlements?.[tool.requiresToolKey])
              : true;
            const unlocked = hasDep && Boolean(candidate?.entitlements?.[tool.key]);
            return (
              <DrawerRow
                key={tool.key}
                icon={tool.icon}
                label={tool.label}
                accent={unlocked}
                locked={!unlocked}
                badgeText={unlocked ? 'Purchased' : 'Locked'}
                rightIcon={unlocked ? 'open-outline' : 'lock-closed-outline'}
                onPress={() => handleCareerToolPress(tool)}
              />
            );
          })}

          <SectionLabel label="CAREER PACKAGES" />
          <DrawerRow
            icon="sparkles-outline"
            label="GoJobSync Plans"
            subtitle={
              entitlementsData?.isActive && entitlementsData?.expiresAt
                ? `${entitlementsData.activePlanName} • Active until ${new Date(entitlementsData.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} (${entitlementsData.limits.mockInterviewsLeft} of ${entitlementsData.limits.mockInterviewsLimit} mock interviews left)`
                : 'Career Pro, Student & Ultimate'
            }
            accent={Boolean(entitlementsData?.isActive)}
            onPress={() => go('/packages')}
          />
          {MENU_CAREER_PACKAGES.map((pkgItem) => {
            const resolved = resolvePackageInfo(pkgItem, livePackages, candidate);
            return (
              <DrawerRow
                key={pkgItem.key}
                icon={pkgItem.icon}
                label={pkgItem.drawerLabel}
                accent={resolved.purchased}
                locked={!resolved.purchased}
                badgeText={resolved.purchased ? 'Purchased' : 'Locked'}
                rightIcon={resolved.purchased ? 'checkmark-circle-outline' : 'lock-closed-outline'}
                onPress={() => {
                  if (!candidate) {
                    return go('/login');
                  }
                  if (!resolved.purchased) {
                    return go('/packages');
                  }
                  setLockedTitle(null);
                  setLockedReason(null);
                  setRequiresBuilderCta(false);
                  setSelectedPkg(resolved);
                }}
              />
            );
          })}

          <SectionLabel label="ACCOUNT & SETTINGS" />
          <DrawerRow
            icon="settings-outline"
            label="Settings & Privacy"
            active={pathname === '/settings'}
            onPress={() => go('/settings')}
          />
          <SectionLabel label="HELP & SUPPORT" />
          <DrawerRow
            icon="help-buoy-outline"
            label="Help Center"
            active={pathname === '/help-center'}
            onPress={() => go('/help-center')}
          />
          <DrawerRow
            icon="help-circle-outline"
            label="FAQs"
            active={pathname === '/faqs'}
            onPress={() => go('/faqs')}
          />
          <DrawerRow
            icon="headset-outline"
            label="Contact Support"
            subtitle={SUPPORT_EMAIL}
            onPress={contactSupport}
          />
          <DrawerRow
            icon="shield-checkmark-outline"
            label="Privacy Policy"
            onPress={() => {
              onClose();
              Linking.openURL('https://www.gojobsync.com/privacy-policy').catch(() => {});
            }}
          />
          <DrawerRow
            icon="document-text-outline"
            label="Terms & Conditions"
            onPress={() => {
              onClose();
              Linking.openURL('https://www.gojobsync.com/terms-and-conditions').catch(() => {});
            }}
          />

          <SectionLabel label="ACCOUNT" />
          {candidate ? (
            <DrawerRow
              icon="log-out-outline"
              label="Log Out"
              danger
              onPress={() => {
                onClose();
                showAlert({
                  type: 'warning',
                  title: 'Log out?',
                  message: 'You can sign back in anytime.',
                  primaryText: 'Log out',
                  onPrimary: logout,
                  secondaryText: 'Cancel',
                });
              }}
            />
          ) : (
            <DrawerRow
              icon="log-in-outline"
              label="Sign In"
              onPress={() => go('/login')}
            />
          )}
        </ScrollView>
      </Animated.View>

      {/* Package Details / Feature Locked Dialog */}
      <Modal
        visible={Boolean(selectedPkg)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedPkg(null)}
      >
        <View style={styles.lockBackdrop}>
          {selectedPkg ? (
            <View
              style={[
                styles.lockCard,
                {
                  backgroundColor: colors.surface,
                  borderRadius: radius.lg,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: spacing.xl,
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <View style={[styles.lockIconBox, { backgroundColor: colors.softBlue }]}>
                  <Ionicons
                    name={selectedPkg.purchased ? 'checkmark-circle' : 'lock-closed'}
                    size={22}
                    color={selectedPkg.purchased ? colors.primary : colors.textPrimary}
                  />
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: colors.textPrimary, fontFamily: fontFamily.bold, fontSize: 16 }}>
                      {selectedPkg.purchased ? 'Purchased' : selectedPkg.priceText}
                    </Text>
                    {selectedPkg.durationDays ? (
                      <Text style={{ color: colors.textSecondary, fontSize: 11 }}>
                        Valid {selectedPkg.durationDays} days
                      </Text>
                    ) : null}
                    {selectedPkg.purchased && selectedPkg.expiresAt ? (
                      <Text style={{ color: colors.primary, fontSize: 11, fontFamily: fontFamily.semibold }}>
                        Expires {new Date(selectedPkg.expiresAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </Text>
                    ) : null}
                  </View>
                  <Pressable
                    onPress={() => setSelectedPkg(null)}
                    accessibilityLabel="Close"
                    accessibilityRole="button"
                    hitSlop={8}
                    style={{ padding: 4, borderRadius: radius.sm }}
                  >
                    <Ionicons name="close" size={22} color={colors.textSecondary} />
                  </Pressable>
                </View>
              </View>

              <Text style={[typography.heading, { color: colors.textPrimary, marginTop: spacing.md }]}>
                {selectedPkg.purchased ? selectedPkg.item.title : 'Feature Locked'}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                {selectedPkg.purchased
                  ? selectedPkg.item.description
                  : lockedReason || `${lockedTitle || selectedPkg.item.title} requires an active plan. ${selectedPkg.item.description}`}
              </Text>

              {!selectedPkg.purchased &&
                selectedPkg.purchaseStatus &&
                selectedPkg.purchaseStatus !== 'active' ? (
                <View
                  style={{
                    backgroundColor: colors.softBlue,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: radius.sm,
                    paddingHorizontal: spacing.md,
                    paddingVertical: 6,
                    marginTop: spacing.sm,
                  }}
                >
                  <Text style={{ color: colors.textPrimary, fontFamily: fontFamily.semibold, fontSize: 12 }}>
                    Purchase status: {selectedPkg.purchaseStatus.toUpperCase()} — complete or renew payment to unlock.
                  </Text>
                </View>
              ) : null}

              {selectedPkg.purchased && (selectedPkg.remainingText || selectedPkg.expiresAt) ? (
                <View
                  style={{
                    backgroundColor: colors.lightTeal,
                    borderRadius: radius.sm,
                    paddingHorizontal: spacing.md,
                    paddingVertical: 6,
                    marginTop: spacing.sm,
                  }}
                >
                  <Text style={{ color: colors.textPrimary, fontFamily: fontFamily.semibold, fontSize: 12 }}>
                    {[
                      selectedPkg.remainingText,
                      selectedPkg.expiresAt
                        ? `Valid until ${new Date(selectedPkg.expiresAt).toLocaleDateString('en-IN')}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </Text>
                </View>
              ) : null}

              {selectedPkg.item.subSections ? (
                <View style={{ gap: 8, marginTop: spacing.md }}>
                  {selectedPkg.item.subSections.map((sub) => (
                    <View
                      key={sub.index}
                      style={{
                        backgroundColor: colors.inputBg,
                        borderRadius: radius.sm,
                        borderWidth: 1,
                        borderColor: colors.inputBorder,
                        padding: spacing.sm + 2,
                        gap: 4,
                      }}
                    >
                      <Text style={{ color: colors.textPrimary, fontFamily: fontFamily.bold, fontSize: 12 }}>
                        {sub.index}. {sub.title}
                      </Text>
                      {sub.items.map((line) => (
                        <View key={line} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
                          <Ionicons name="checkmark-circle" size={13} color={colors.icon} style={{ marginTop: 2 }} />
                          <Text style={{ color: colors.textSecondary, fontSize: 11, flex: 1, lineHeight: 16 }}>
                            {line}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              ) : (
                <View style={{ gap: 5, marginTop: spacing.md }}>
                  {selectedPkg.item.benefits.map((b) => (
                    <View key={b} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
                      <Ionicons name="checkmark-circle" size={14} color={colors.icon} style={{ marginTop: 2 }} />
                      <Text style={{ color: colors.textPrimary, fontSize: 12, flex: 1, lineHeight: 17 }}>{b}</Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
                <Pressable
                  onPress={() => {
                    setSelectedPkg(null);
                    go('/packages');
                  }}
                  style={{
                    flex: 1,
                    minHeight: 42,
                    borderRadius: radius.sm,
                    borderWidth: 1,
                    borderColor: colors.icon,
                    backgroundColor: 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: colors.textPrimary, fontFamily: fontFamily.semibold, fontSize: 13 }}>
                    View Package
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    const pkg = selectedPkg;
                    setSelectedPkg(null);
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
                  }}
                  style={{
                    flex: 1,
                    minHeight: 42,
                    borderRadius: radius.sm,
                    backgroundColor: colors.primaryButtonBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: colors.primaryButtonText, fontFamily: fontFamily.bold, fontSize: 13 }}>
                    {selectedPkg.purchased
                      ? selectedPkg.item.key === 'portfolio_generator'
                        ? 'View Portfolio'
                        : 'Manage Plan'
                      : requiresBuilderCta || selectedPkg.item.key === 'dynamic_resume'
                        ? 'Buy'
                        : 'Buy Now'}
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>

      <CheckoutModal
        visible={checkoutPkg !== null}
        pkg={checkoutPkg}
        onClose={() => setCheckoutPkg(null)}
        onSuccess={async () => {
          const title = checkoutPkg?.item.title || 'Package';
          setCheckoutPkg(null);
          await refreshProfile().catch(() => {});
          showAlert({
            type: 'success',
            title: 'Purchase Confirmed',
            message: `${title} is now active in your account.`,
          });
        }}
      />
    </View>
  );
}

function SectionLabel({ label }: { label: string }) {
  const { colors, fontFamily, spacing } = useTheme();
  return (
    <Text
      style={{
        fontSize: 11,
        fontFamily: fontFamily.bold,
        color: colors.textSecondary,
        letterSpacing: 0.6,
        marginTop: spacing.md,
        marginBottom: 4,
        paddingHorizontal: spacing.md,
      }}
    >
      {label}
    </Text>
  );
}

function DrawerRow({
  icon,
  label,
  subtitle,
  badgeText,
  rightText,
  rightIcon,
  active,
  accent,
  locked,
  danger,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle?: string;
  badgeText?: string;
  rightText?: string;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  active?: boolean;
  accent?: boolean;
  locked?: boolean;
  danger?: boolean;
  onPress: () => void;
}) {
  const { colors, radius, spacing, fontFamily } = useTheme();
  const iconColor = danger
    ? colors.dangerText
    : active || accent
      ? colors.primary
      : locked
        ? colors.muted
        : colors.textPrimary;
  const textColor = danger
    ? colors.dangerText
    : active
      ? colors.primary
      : locked
        ? colors.textSecondary
        : colors.textPrimary;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuItem,
        {
          backgroundColor: active
            ? colors.chipBg
            : locked
              ? pressed
                ? colors.lightNavy
                : colors.softBlue
              : pressed
                ? colors.surfaceAlt
                : 'transparent',
          borderRadius: radius.sm,
          paddingHorizontal: spacing.md,
          marginBottom: locked ? 3 : 0,
        },
      ]}
    >
      <Ionicons name={icon} size={16} color={iconColor} />
      <View style={{ flex: 1, marginLeft: spacing.sm + 2 }}>
        <Text
          style={{
            color: textColor,
            fontFamily: active ? fontFamily.bold : fontFamily.medium,
            fontSize: 13,
          }}
          numberOfLines={1}
        >
          {label}
        </Text>
        {subtitle ? (
          <Text style={{ color: colors.link, fontSize: 11 }} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {badgeText ? (
        <View
          style={{
            backgroundColor: badgeText === 'Active' ? colors.successTint : colors.emptyCircle,
            borderRadius: radius.pill,
            paddingHorizontal: 7,
            paddingVertical: 2,
            marginRight: 6,
          }}
        >
          <Text
            style={{
              fontSize: 10,
              fontFamily: fontFamily.bold,
              color: badgeText === 'Active' ? colors.successText : colors.icon,
            }}
          >
            {badgeText}
          </Text>
        </View>
      ) : null}
      {rightText ? (
        <Text style={{ fontSize: 11, fontFamily: fontFamily.semibold, color: colors.link, marginRight: 4 }}>
          {rightText}
        </Text>
      ) : null}
      {rightIcon ? (
        <Ionicons name={rightIcon} size={15} color={colors.textSecondary} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(10, 26, 63, 0.55)',
  },
  panel: {
    height: '100%',
    elevation: 16,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInBtn: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuItem: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
  },
  lockBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 26, 63, 0.6)',
    justifyContent: 'center',
    padding: 24,
  },
  lockCard: {},
  lockIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
