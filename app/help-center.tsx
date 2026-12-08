import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, GradientHeader } from '../components/ui';
import { showAlert } from '../lib/feedback';
import { useTheme } from '../lib/theme';

const SUPPORT_EMAIL = 'careers@gojobsync.com';

const HELP_CATEGORIES: {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  summary: string;
  steps: string[];
}[] = [
  {
    title: 'Account & Profile',
    icon: 'person-outline',
    summary: 'Manage your personal details, photo, skills, experience, and education.',
    steps: [
      'Open the Profile tab and tap the pencil (Edit) icon beside any section.',
      'Complete Location, Skills, Experience, Notice Period, and Expected Salary to unlock one-tap apply.',
      'Tap Save to sync your updates immediately with GoJobSync.',
    ],
  },
  {
    title: 'Job Search',
    icon: 'search-outline',
    summary: 'Find roles by title, skill, company, location, or remote filter chips.',
    steps: [
      'Use the search bar on the Jobs tab to search by job title, skill, or company name.',
      'Filter by location (e.g. Chennai, Remote) or tap quick filter chips.',
      'Pull down on the job list anytime to refresh the latest openings.',
    ],
  },
  {
    title: 'Applications',
    icon: 'document-text-outline',
    summary: 'Apply in one tap and track live HR status updates.',
    steps: [
      'Open any job and tap Apply now (or Apply on site for external listings).',
      'Track your status under the Applications tab using the status filter chips.',
      'You can withdraw an application while its status is still New / Applied.',
    ],
  },
  {
    title: 'Resume & Profile Extraction',
    icon: 'cloud-upload-outline',
    summary: 'Upload PDF, DOC, or DOCX resumes (max 5 MB) and review extracted data.',
    steps: [
      'Go to Profile → Resume Upload and select a PDF, DOC, or DOCX file up to 5 MB.',
      'Review extracted skills, education, and work experience in the confirmation modal.',
      'If your PDF is scanned/image-based, fill your details manually in each section.',
    ],
  },
  {
    title: 'Saved Jobs',
    icon: 'bookmark-outline',
    summary: 'Bookmark interesting roles and filter your saved list.',
    steps: [
      'Tap the bookmark icon on any JobCard or Job Details screen.',
      'Open the Saved tab to search or filter your bookmarked jobs.',
      'Tap the bookmark icon again to remove a job from Saved.',
    ],
  },
  {
    title: 'Notifications',
    icon: 'notifications-outline',
    summary: 'Control job alerts and application status updates.',
    steps: [
      'Open Settings → Preferences to toggle Notifications, Job Alerts, and Application Status updates.',
      'Tap the bell icon on the Jobs header to view recruiter messages.',
    ],
  },
  {
    title: 'Security & Login',
    icon: 'shield-checkmark-outline',
    summary: 'Keep your GoJobSync account secure with password and session controls.',
    steps: [
      'Use Settings → Account to change your email address or password.',
      'Review active sessions or manage Two-Factor Authentication & Biometric preferences under Settings → Security.',
    ],
  },
];

export default function HelpCenterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, brand, radius, spacing, typography, shadows, fontFamily } = useTheme();
  const [expanded, setExpanded] = useState<string | null>('Account & Profile');

  const contactSupport = () => {
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=GoJobSync%20Help%20Request`).catch(() => {
      showAlert({
        type: 'info',
        title: 'Email Support',
        message: `Please email us at ${SUPPORT_EMAIL}`,
      });
    });
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxxl }}
    >
      <GradientHeader includeTopInset={false} style={{ paddingTop: spacing.xl }}>
        <Text style={[typography.caption, { color: brand.lightBlue300, fontFamily: fontFamily.bold }]}>
          GOJOBSYNC SUPPORT
        </Text>
        <Text style={[typography.title, { color: '#FFFFFF', marginTop: 4 }]}>
          How can we help you?
        </Text>
        <Text style={[typography.body, { color: brand.lightBlue100, marginTop: spacing.xs }]}>
          Browse help topics below or reach out to our support team.
        </Text>
      </GradientHeader>

      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        {HELP_CATEGORIES.map((cat) => {
          const isOpen = expanded === cat.title;
          return (
            <View
              key={cat.title}
              style={[
                shadows.card,
                {
                  backgroundColor: colors.surface,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: colors.border,
                  overflow: 'hidden',
                },
              ]}
            >
              <Pressable
                onPress={() => setExpanded(isOpen ? null : cat.title)}
                style={({ pressed }) => [
                  styles.catRow,
                  {
                    padding: spacing.lg,
                    backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
                  },
                ]}
              >
                <View style={[styles.iconBox, { backgroundColor: colors.chipBg, borderRadius: radius.sm }]}>
                  <Ionicons name={cat.icon} size={20} color={colors.link} />
                </View>
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text style={[typography.heading, { color: colors.textPrimary }]}>{cat.title}</Text>
                  <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                    {cat.summary}
                  </Text>
                </View>
                <Ionicons
                  name={isOpen ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color={colors.textSecondary}
                />
              </Pressable>

              {isOpen ? (
                <View
                  style={{
                    paddingHorizontal: spacing.lg,
                    paddingBottom: spacing.lg,
                    paddingTop: spacing.sm,
                    borderTopWidth: 1,
                    borderTopColor: colors.border,
                    gap: spacing.sm,
                  }}
                >
                  {cat.steps.map((step, i) => (
                    <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                      <Text style={{ color: colors.link, fontFamily: fontFamily.bold, marginRight: 8 }}>
                        {i + 1}.
                      </Text>
                      <Text style={[typography.body, { flex: 1, color: colors.textPrimary, fontSize: 14 }]}>
                        {step}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          );
        })}

        <View
          style={[
            shadows.card,
            {
              backgroundColor: colors.surface,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              padding: spacing.lg,
              gap: spacing.sm,
              marginTop: spacing.xs,
            },
          ]}
        >
          <Text style={[typography.heading, { color: colors.textPrimary }]}>Still need help?</Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            Contact our team at {SUPPORT_EMAIL} or browse frequently asked questions.
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs }}>
            <View style={{ flex: 1 }}>
              <Button title="Browse FAQs" variant="outline" onPress={() => router.push('/faqs')} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="Email Support" icon="mail-outline" onPress={contactSupport} />
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

