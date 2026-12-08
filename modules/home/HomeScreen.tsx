import { useRouter } from 'expo-router';
import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDrawer } from '../../components/AppDrawer';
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

function HomeSkeleton() {
  return (
    <View style={styles.skeletonWrap}>
      <View style={styles.skelCard} />
      <View style={styles.skelCard} />
      <View style={styles.skelCard} />
    </View>
  );
}

export function HomeScreen() {
  const router = useRouter();
  const drawer = useDrawer();
  const insets = useSafeAreaInsets();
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

  const openJobsTab = (params?: { q?: string; location?: string; focusSearch?: string }) => {
    router.push({
      pathname: '/(tabs)/jobs',
      params,
    });
  };

  const handleCategory = (cat: CategoryItem) => {
    openJobsTab({ q: cat.q, location: cat.location });
  };

  const showCompletionCard = Boolean(candidate) && profilePct < 100;

  return (
    <View style={styles.root}>
      <HomeHeader
        candidate={candidate}
        unreadCount={unreadMessages}
        onPressMenu={drawer.open}
        onPressNotifications={() => router.push('/(tabs)/messages')}
        onPressProfile={() => router.push(candidate ? '/(tabs)/profile' : '/login')}
        onPressSearch={() => openJobsTab({ focusSearch: '1' })}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor="#1F3266"
            colors={['#1F3266', '#1D6C84']}
          />
        }
      >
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
    backgroundColor: '#F4F8F9',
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
    backgroundColor: '#E2E8F0',
  },
});
