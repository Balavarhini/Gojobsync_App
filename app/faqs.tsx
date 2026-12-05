import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Empty } from '../components/ui';
import { useTheme } from '../lib/theme';

type FaqItem = {
  id: string;
  category: string;
  q: string;
  a: string;
};

const FAQ_DATA: FaqItem[] = [
  {
    id: 'profile-1',
    category: 'Profile',
    q: 'How do I create or update my GoJobSync profile?',
    a: 'Open the Profile tab and tap the pencil (Edit) icon next to any section—Personal Information, Skills, Work Experience, Education, Location, or Salary & Preferences. Tap Save to store your updates.',
  },
  {
    id: 'resume-1',
    category: 'Resume',
    q: 'What file formats and size limits apply to resume uploads?',
    a: 'GoJobSync supports PDF, DOC, and DOCX files up to 5 MB. Files larger than 5 MB or in unsupported formats are rejected automatically.',
  },
  {
    id: 'resume-2',
    category: 'Resume',
    q: 'Why did resume extraction miss details or show a warning?',
    a: 'Scanned or image-based PDFs do not contain selectable text, and some custom layouts omit section headings. When extraction is partial, GoJobSync shows a warning and lets you review or edit every field before saving.',
  },
  {
    id: 'jobs-1',
    category: 'Jobs & Apply',
    q: 'How do I find and apply for jobs?',
    a: 'Use the search bar, location input, and quick filter chips on the Jobs tab. Tap any job card to view full details, then tap Apply now. Make sure your 5 required profile fields are complete first.',
  },
  {
    id: 'jobs-2',
    category: 'Jobs & Apply',
    q: 'How do I save or unsave a job?',
    a: 'Tap the bookmark icon on any JobCard or Job Details screen. Saved jobs appear under the Saved tab, where you can search, filter, or remove bookmarks.',
  },
  {
    id: 'apps-1',
    category: 'Applications',
    q: 'How do I check my application status or withdraw?',
    a: 'Open the Applications tab and use the status filter tabs (Applied, Under Review, Shortlisted, Interview, Rejected, Offer). You can withdraw an application while its status is still New / Applied.',
  },
  {
    id: 'sec-1',
    category: 'Account & Security',
    q: 'How do I change my email address or password?',
    a: 'Go to Settings → Account → Change Email to update your registered email address (verified via 6-digit OTP).',
  },
  {
    id: 'sec-2',
    category: 'Account & Security',
    q: 'How does GoJobSync protect my account?',
    a: 'Your session token is encrypted on-device using Expo SecureStore, passwords are hashed with bcrypt, and sensitive fields like salary, DOB, and resume are protected behind authenticated endpoints.',
  },
  {
    id: 'notif-1',
    category: 'Notifications',
    q: 'How can I manage job alerts and notifications?',
    a: 'Open Settings → Preferences to turn Notifications, Job Alerts, and Application Status Notifications on or off anytime.',
  },
];

const CATEGORIES = ['All', 'Profile', 'Resume', 'Jobs & Apply', 'Applications', 'Account & Security', 'Notifications'] as const;

export default function FaqsScreen() {
  const insets = useSafeAreaInsets();
  const { colors, radius, spacing, typography, shadows, fontFamily } = useTheme();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [openId, setOpenId] = useState<string | null>('profile-1');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_DATA.filter((item) => {
      const catOk = category === 'All' || item.category === category;
      const qOk =
        !q ||
        item.q.toLowerCase().includes(q) ||
        item.a.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [query, category]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          backgroundColor: colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
        }}
      >
        <View
          style={[
            styles.searchWrap,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
              borderRadius: radius.sm,
              paddingHorizontal: spacing.md,
            },
          ]}
        >
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search FAQs..."
            placeholderTextColor={colors.textSecondary}
            style={[
              typography.body,
              { flex: 1, color: colors.textPrimary, paddingHorizontal: spacing.sm, minHeight: 44 },
            ]}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: spacing.sm, gap: spacing.sm }}
        >
          {CATEGORIES.map((c) => {
            const active = category === c;
            return (
              <Pressable
                key={c}
                onPress={() => setCategory(c)}
                style={{
                  backgroundColor: active ? colors.primary : colors.chipBg,
                  borderRadius: radius.pill,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.xs + 2,
                }}
              >
                <Text
                  style={{
                    color: active ? colors.primaryText : colors.chipText,
                    fontFamily: fontFamily.semibold,
                    fontSize: 12,
                  }}
                >
                  {c}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: insets.bottom + spacing.xxxl,
          gap: spacing.sm + 2,
          flexGrow: 1,
        }}
      >
        {filtered.length === 0 ? (
          <Empty
            icon="help-circle-outline"
            title="No matching FAQs"
            text="Try clearing your search or choosing another category."
            actionLabel="Reset filters"
            onAction={() => {
              setQuery('');
              setCategory('All');
            }}
          />
        ) : (
          filtered.map((item) => {
            const isOpen = openId === item.id;
            return (
              <View
                key={item.id}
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
                  onPress={() => setOpenId(isOpen ? null : item.id)}
                  style={({ pressed }) => [
                    styles.qRow,
                    {
                      padding: spacing.lg,
                      backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
                    },
                  ]}
                >
                  <View style={{ flex: 1, paddingRight: spacing.sm }}>
                    <Text
                      style={{
                        fontSize: 11,
                        color: colors.link,
                        fontFamily: fontFamily.bold,
                        marginBottom: 2,
                      }}
                    >
                      {item.category.toUpperCase()}
                    </Text>
                    <Text style={[typography.heading, { color: colors.textPrimary, fontSize: 15 }]}>
                      {item.q}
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
                    }}
                  >
                    <Text style={[typography.body, { color: colors.textSecondary, fontSize: 14 }]}>
                      {item.a}
                    </Text>
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 44,
  },
  qRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

