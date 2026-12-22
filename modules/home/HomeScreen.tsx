import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Linking, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDrawer } from '../../components/AppDrawer';
import {
  AppUpdateInfo,
  checkForAppUpdate,
  dismissUpdatePopup,
  isUpdatePopupDismissed,
} from '../../lib/appUpdate';
import { useSeasonalTheme } from '../../lib/seasonalTheme';
import { ApplicationTracker } from './ApplicationTracker';
import { CareerTipCard } from './CareerTipCard';
import { CategoryGrid, CategoryItem } from './CategoryGrid';
import { HomeHeader } from './HomeHeader';
import { JobsNearYou } from './JobsNearYou';
import { ProfileCompletionCard } from './ProfileCompletionCard';
import { RecommendedJobs } from './RecommendedJobs';
import { TopCompanies } from './TopCompanies';
import { UpcomingInterview } from './UpcomingInterview';
import { useHomeData } from './useHomeData';
import { useTheme } from '../../lib/theme';

function HomeSkeleton() {
  const { colors, isDark } = useTheme();
  const { theme: seasonal, dismissed: seasonDismissed, dismiss: dismissSeason } = useSeasonalTheme();
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [updateModalVisible, setUpdateModalVisible] = useState(false);

  useEffect(() => {
    let active = true;
    checkForAppUpdate()
      .then((info) => {
        if (!active) return;
        if (info.hasUpdate && !isUpdatePopupDismissed(info)) {
          setUpdateInfo(info);
          setUpdateModalVisible(true);
        }
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, []);

  const closeUpdateModal = () => {
    dismissUpdatePopup(updateInfo);
    setUpdateModalVisible(false);
  };
  return (
    <View style={styles.skeletonWrap}>
      <View style={[styles.skelCard, { backgroundColor: colors.skeleton }]} />
      <View style={[styles.skelCard, { backgroundColor: colors.skeleton }]} />
      <View style={[styles.skelCard, { backgroundColor: colors.skeleton }]} />
    </View>
  );
}

export function HomeScreen() {
  const router = useRouter();
  const drawer = useDrawer();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { theme: seasonal, dismissed: seasonDismissed, dismiss: dismissSeason } = useSeasonalTheme();
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [updateModalVisible, setUpdateModalVisible] = useState(false);

  useEffect(() => {
    let active = true;
    checkForAppUpdate()
      .then((info) => {
        if (!active) return;
        if (info.hasUpdate && !isUpdatePopupDismissed(info)) {
          setUpdateInfo(info);
          setUpdateModalVisible(true);
        }
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, []);

  const closeUpdateModal = () => {
    dismissUpdatePopup(updateInfo);
    setUpdateModalVisible(false);
  };
  const {
    candidate,
    unreadMessages,
    loading,
    refreshing,
    refresh,
    profilePct,
    recommendedJobs,
    latestApplication,
    upcomingInterview,
    topCompanies,
    savedLocation,
    nearbyCount,
  } = useHomeData();

  const openJobsTab = (params?: { q?: string; location?: string; category?: string }) => {
    router.push({
      pathname: '/(tabs)/jobs',
      params,
    });
  };

  const handleCategory = (cat: CategoryItem) => {
    openJobsTab({ category: cat.category, q: '', location: '' });
  };

  const showCompletionCard = Boolean(candidate) && profilePct < 100;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <HomeHeader
        candidate={candidate}
        unreadCount={unreadMessages}
        seasonalName={seasonal?.name}
        onPressMenu={drawer.open}
        onPressNotifications={() => router.push('/notifications')}
        onPressProfile={() => router.push(candidate ? '/(tabs)/profile' : '/login')}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary, colors.teal]}
          />
        }
      >
        {seasonal && !seasonDismissed ? (
          <View
            style={[
              styles.seasonBanner,
              {
                backgroundColor: isDark ? '#152A4A' : '#ECFDF5',
                borderColor: seasonal.name === 'christmas' ? '#2BB3B8' : '#F59E0B',
              },
            ]}
          >
            <Ionicons
              name={
                seasonal.name === 'christmas'
                  ? 'snow-outline'
                  : seasonal.name === 'newyear'
                    ? 'sparkles-outline'
                    : 'flame-outline'
              }
              size={18}
              color={seasonal.name === 'christmas' ? '#2BB3B8' : '#D97706'}
            />
            <Text style={[styles.seasonText, { color: colors.textPrimary }]} numberOfLines={2}>
              {seasonal.bannerText}
            </Text>
            <Pressable onPress={dismissSeason} hitSlop={8} accessibilityLabel="Dismiss seasonal banner">
              <Ionicons name="close" size={16} color={colors.textSecondary} />
            </Pressable>
          </View>
        ) : null}

        {showCompletionCard ? (
          <ProfileCompletionCard
            percentage={profilePct}
            onPressFinish={() => router.push('/(tabs)/profile')}
          />
        ) : null}

        {loading && !refreshing ? (
          <HomeSkeleton />
        ) : (
          <>
            <RecommendedJobs
              jobs={recommendedJobs}
              onPressJob={(jobId) => router.push(`/job/${jobId}`)}
              onPressSeeAll={() => openJobsTab()}
            />

            <CategoryGrid
              onSelectCategory={handleCategory}
              onPressSeeAll={() => openJobsTab()}
            />

            <ApplicationTracker
              application={latestApplication}
              onPress={() => router.push('/(tabs)/applications')}
            />

            <UpcomingInterview interview={upcomingInterview} />

            <TopCompanies
              companies={topCompanies}
              onPressCompany={(companyName) => openJobsTab({ q: companyName })}
              onPressSeeAll={() => openJobsTab()}
            />

            <JobsNearYou
              location={savedLocation}
              count={nearbyCount}
              onPressView={() => openJobsTab({ location: savedLocation })}
            />

            <CareerTipCard />
          </>
        )}
      </ScrollView>

      <Modal
        visible={updateModalVisible && Boolean(updateInfo?.hasUpdate)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeUpdateModal}
      >
        <View style={styles.updateBackdrop}>
          <View style={[styles.updateCard, { backgroundColor: colors.surface }]}>
            <View style={styles.updateTopStrip} />
            <Pressable
              onPress={closeUpdateModal}
              hitSlop={10}
              accessibilityLabel="Close update popup"
              style={styles.updateCloseBtn}
            >
              <Ionicons name="close" size={20} color="#5B6475" />
            </Pressable>
            <View style={styles.updateBody}>
              <View style={styles.updateIconCircle}>
                <Ionicons name="cloud-download-outline" size={30} color="#1F3266" />
              </View>
              <Text style={styles.updateTitle}>
                Update Available (v{updateInfo?.latestVersion})
              </Text>
              <Text style={styles.updateMessage}>
                {updateInfo?.releaseNotes}
              </Text>
              <Pressable
                onPress={() => {
                  if (updateInfo?.apkUrl) {
                    Linking.openURL(updateInfo.apkUrl).catch(() => { });
                  }
                  closeUpdateModal();
                }}
                style={styles.updatePrimaryBtn}
              >
                <Text style={styles.updatePrimaryBtnText}>Download APK</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  skeletonWrap: {
    paddingHorizontal: 16,
    paddingTop: 24,
    gap: 14,
  },
  skelCard: {
    height: 132,
    borderRadius: 16,
  },
  seasonBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  seasonText: {
    flex: 1,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    lineHeight: 17,
  },
  updateBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 28, 60, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  updateCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  updateTopStrip: {
    height: 6,
    backgroundColor: '#98E8DE',
  },
  updateCloseBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  updateBody: {
    padding: 24,
    paddingTop: 22,
    alignItems: 'center',
  },
  updateIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#98E8DE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  updateTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 19,
    color: '#1F3266',
    textAlign: 'center',
    marginBottom: 8,
  },
  updateMessage: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 20,
    color: '#5B6475',
    textAlign: 'center',
    marginBottom: 20,
  },
  updatePrimaryBtn: {
    width: '100%',
    height: 48,
    borderRadius: 14,
    backgroundColor: '#98E8DE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  updatePrimaryBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#1F3266',
  },
});
