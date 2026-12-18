import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDrawer } from '../../components/AppDrawer';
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
});
