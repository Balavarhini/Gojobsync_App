import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Avatar,
  Badge,
  Button,
  Chip,
  ErrorBox,
  ScreenBackground,
  SectionHeader,
} from '../../components/ui';
import { AppHeader } from '../../components/AppHeader';
import { api, ApiError, Job } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { showAlert, showRequestErrorAlert, showToast } from '../../lib/feedback';
import { useTheme } from '../../lib/theme';

export default function JobDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, brand, radius, spacing, typography, shadows, fontFamily } = useTheme();
  const { candidate, savedIds, appliedIds, toggleSave, apply, profileComplete } = useAuth();
  const [job, setJob] = useState<Job | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => {
    setErr('');
    api<Job>(`/api/mobile/jobs/${id}`)
      .then(setJob)
      .catch((e) => {
        if (e instanceof ApiError && e.status === 404) {
          setErr('This job is no longer available');
        } else {
          setErr(e?.message || 'Could not load job details.');
        }
      });
  };
  useEffect(load, [id]);

  if (err) {
    return (
      <ScreenBackground>
        <Stack.Screen options={{ headerShown: false }} />
        <AppHeader title="Job details" onBack={() => router.back()} />
        <ErrorBox text={err} onRetry={load} />
      </ScreenBackground>
    );
  }
  if (!job) {
    return (
      <ScreenBackground>
        <Stack.Screen options={{ headerShown: false }} />
        <AppHeader title="Job details" onBack={() => router.back()} />
        <View style={[styles.center, { backgroundColor: 'transparent' }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenBackground>
    );
  }

  const applied = appliedIds.has(job.id);
  const saved = savedIds.has(job.id);
  const company = job.company || 'Confidential company';

  const guard = () => {
    if (!candidate) {
      router.push('/login');
      return false;
    }
    if (!profileComplete) {
      showAlert({
        type: 'info',
        title: 'Complete your profile',
        message: 'Add location, skills, experience, notice period and expected salary before applying.',
        primaryText: 'Open profile',
        onPrimary: () => router.push('/profile'),
        secondaryText: 'Later',
      });
      return false;
    }
    return true;
  };

  const doReport = (reason: 'fake_job' | 'asks_for_money' | 'offensive' | 'other') => {
    if (!candidate) return router.push('/login');
    api(`/api/mobile/jobs/${encodeURIComponent(job.id)}/report`, {
      method: 'POST',
      body: { reason },
    })
      .then(() => showToast({ type: 'success', title: 'Report submitted', message: 'Thank you for keeping GoJobSync safe.' }))
      .catch((e) => showRequestErrorAlert(e, { title: 'Could not submit report' }));
  };

  const openReportPrompt = () => {
    if (!candidate) return router.push('/login');
    showAlert({
      type: 'warning',
      title: 'Report this job',
      message: 'Why are you reporting this listing? Select the most common issue or report as other.',
      primaryText: 'Fake job / asks for money',
      onPrimary: () => doReport('asks_for_money'),
      secondaryText: 'Other / offensive',
      onSecondary: () => doReport('other'),
    });
  };

  const openBlockPrompt = () => {
    if (!candidate) return router.push('/login');
    showAlert({
      type: 'warning',
      title: `Block ${company}?`,
      message: 'We will record your preference so you do not see listings from this company.',
      primaryText: 'Block company',
      onPrimary: () => {
        api('/api/mobile/companies/block', {
          method: 'POST',
          body: { companyName: company },
        })
          .then(() => showToast({ type: 'success', title: 'Company blocked', message: `${company} has been blocked.` }))
          .catch((e) => showRequestErrorAlert(e, { title: 'Could not block company' }));
      },
      secondaryText: 'Cancel',
    });
  };

  const doApply = async () => {
    if (!guard()) return;
    setBusy(true);
    try {
      await apply(job.id);
      showAlert({
        type: 'success',
        title: 'Application sent!',
        message: `Your application was sent to ${company}. Track it in the Applications tab.`,
        primaryText: 'View my applications',
        onPrimary: () => router.push('/(tabs)/applications'),
        secondaryText: 'Keep browsing',
      });
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        showAlert({
          type: 'info',
          title: 'Already applied',
          message: 'You have already applied for this job.',
        });
      } else {
        showRequestErrorAlert(e, { title: 'Could not apply', onRetry: doApply });
      }
    } finally {
      setBusy(false);
    }
  };

  const doExternal = async () => {
    if (!job.applyUrl) return;
    if (candidate && profileComplete && !applied) apply(job.id).catch(() => {}); // track it, like the website does
    Linking.openURL(job.applyUrl).catch(() =>
      showAlert({
        type: 'error',
        title: 'Could not open link',
        message: 'Please try opening the job link again.',
      })
    );
  };

  const onSave = async () => {
    if (!candidate) return router.push('/login');
    const willSave = !saved;
    try {
      await toggleSave(job.id);
      showToast({
        type: 'success',
        title: willSave ? 'Job saved' : 'Removed from saved',
        message: willSave ? `${job.title} added to Saved Jobs.` : undefined,
      });
    } catch (e: any) {
      showRequestErrorAlert(e, { title: 'Could not update saved jobs', onRetry: onSave });
    }
  };

  return (
    <ScreenBackground>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView style={{ flex: 1, backgroundColor: 'transparent' }} contentContainerStyle={{ paddingBottom: 120 }}>
        <AppHeader title="Job details" subtitle={company} onBack={() => router.back()}>
          <View style={styles.heroRow}>
            <Avatar name={company} size={56} tone="lightBlue" />
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <Text style={[typography.title, { color: '#FFFFFF' }]}>{job.title}</Text>
              <Text
                style={[
                  typography.body,
                  { color: brand.lightBlue300, fontFamily: fontFamily.semibold, marginTop: 2 },
                ]}
              >
                {company}
              </Text>
            </View>
          </View>
          {applied ? (
            <View style={{ marginTop: spacing.md }}>
              <Badge label="Applied" tone="success" icon="checkmark-circle" />
            </View>
          ) : null}
        </AppHeader>

        <View style={{ padding: spacing.lg, gap: spacing.lg }}>
          <View style={[styles.pillRow, { gap: spacing.sm }]}>
            <PillStat icon="location-outline" label="Location" value={job.location} />
            <PillStat icon="cash-outline" label="Salary" value={job.salaryRange} />
            <PillStat icon="briefcase-outline" label="Experience" value={job.experience} />
          </View>

          <View
            style={[
              shadows.card,
              {
                backgroundColor: colors.surface,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: colors.border,
                padding: spacing.lg,
              },
            ]}
          >
            <SectionHeader title="Job overview" />
            <Row k="Openings" v={String(job.positions)} />
            <Row k="Apply by" v={job.deadline} />
            <Row k="Industry" v={job.industry || ''} />
          </View>

          {job.skills.length > 0 && (
            <View
              style={[
                shadows.card,
                {
                  backgroundColor: colors.surface,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: spacing.lg,
                },
              ]}
            >
              <SectionHeader title="Skills" />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {job.skills.map((k) => (
                  <Chip key={k} text={k} />
                ))}
              </View>
            </View>
          )}

          <View
            style={[
              shadows.card,
              {
                backgroundColor: colors.surface,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: colors.border,
                padding: spacing.lg,
              },
            ]}
          >
            <SectionHeader title="About the role" />
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {job.description || 'No description provided.'}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <Button title="Report job" variant="outline" icon="flag-outline" compact onPress={openReportPrompt} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="Block company" variant="outline" icon="ban-outline" compact onPress={openBlockPrompt} />
            </View>
          </View>
        </View>
      </ScrollView>

      <View
        style={[
          styles.stickyBar,
          shadows.elevated,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: Math.max(insets.bottom, spacing.md),
            gap: spacing.sm,
          },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Button
            title={saved ? 'Saved' : 'Save'}
            onPress={onSave}
            variant="lightBlueOutline"
            icon={saved ? 'bookmark' : 'bookmark-outline'}
          />
        </View>
        <View style={{ flex: 1.6 }}>
          {applied ? (
            <Button
              title="✓ Applied"
              onPress={() => router.push('/applications')}
              variant="outline"
            />
          ) : job.isExternal ? (
            <Button title="Apply on site" onPress={doExternal} icon="open-outline" />
          ) : (
            <Button title="Apply now" onPress={doApply} loading={busy} icon="paper-plane-outline" />
          )}
        </View>
      </View>
    </ScreenBackground>
  );
}

function PillStat({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
}) {
  const { colors, radius, spacing, typography, shadows, fontFamily } = useTheme();
  if (!value) return null;
  return (
    <View
      style={[
        shadows.card,
        {
          flexGrow: 1,
          minWidth: '45%',
          backgroundColor: colors.surface,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.border,
          padding: spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
        },
      ]}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: radius.sm,
          backgroundColor: colors.chipBg,
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: spacing.sm,
        }}
      >
        <Ionicons name={icon} size={17} color={colors.link} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 11, color: colors.textSecondary, fontFamily: fontFamily.medium }}>
          {label}
        </Text>
        <Text
          style={[typography.caption, { color: colors.textPrimary, fontFamily: fontFamily.bold }]}
          numberOfLines={1}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  const { colors, typography, fontFamily, spacing } = useTheme();
  if (!v) return null;
  return (
    <View style={{ flexDirection: 'row', paddingVertical: spacing.xs + 1 }}>
      <Text style={[typography.body, { width: 100, color: colors.textSecondary }]}>{k}</Text>
      <Text
        style={[
          typography.body,
          { flex: 1, color: colors.textPrimary, fontFamily: fontFamily.semibold },
        ]}
      >
        {v}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heroRow: { flexDirection: 'row', alignItems: 'center' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap' },
  stickyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    borderTopWidth: 1,
  },
});
