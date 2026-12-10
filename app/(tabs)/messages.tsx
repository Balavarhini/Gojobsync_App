import { Ionicons } from '@expo/vector-icons';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { AiCareerChat } from '../../components/AiCareerChat';
import { AuthGate, Avatar, Empty, ErrorBox, ScreenBackground } from '../../components/ui';
import { api, Message } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { showRequestErrorAlert } from '../../lib/feedback';
import { useTheme } from '../../lib/theme';

type ParsedJobAlert = {
  jobId: string;
  title: string;
  company: string;
  location?: string;
  salary?: string;
};

function parseJobAlert(message: string): ParsedJobAlert | null {
  if (!message.includes('New Job Alert')) return null;
  const linkMatch = message.match(/\/careers\/jobs\/([A-Za-z0-9_-]+)/);
  if (!linkMatch) return null;
  const jobId = linkMatch[1];

  const lines = message
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const firstLine = lines[0] || '';
  const alertIdx = firstLine.indexOf('New Job Alert:');
  let title = 'New Job Opportunity';
  let company = 'GoJobSync Employer';
  if (alertIdx !== -1) {
    const afterPrefix = firstLine.slice(alertIdx + 'New Job Alert:'.length).trim();
    const bangIdx = afterPrefix.lastIndexOf('!');
    const core = bangIdx !== -1 ? afterPrefix.slice(0, bangIdx) : afterPrefix;
    const lastAtIdx = core.lastIndexOf(' at ');
    if (lastAtIdx !== -1) {
      title = core.slice(0, lastAtIdx).trim() || title;
      company = core.slice(lastAtIdx + 4).trim() || company;
    } else if (core.trim()) {
      title = core.trim();
    }
  }

  const findField = (label: string) => {
    const re = new RegExp(`${label}\\s*:`, 'i');
    const line = lines.find((l) => re.test(l));
    if (!line) return undefined;
    const idx = line.search(re);
    return line.slice(idx).replace(new RegExp(`^${label}\\s*:\\s*`, 'i'), '').trim() || undefined;
  };

  return {
    jobId,
    title,
    company,
    location: findField('Location'),
    salary: findField('Salary'),
  };
}

function Chat() {
  const router = useRouter();
  const { candidate, refreshUnreadMessages } = useAuth();
  const { colors, brand, radius, spacing, typography, shadows, fontFamily } = useTheme();
  const [msgs, setMsgs] = useState<Message[] | null>(null);
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [err, setErr] = useState('');
  const [sending, setSending] = useState(false);
  const list = useRef<FlatList>(null);

  const load = useCallback(async () => {
    if (candidate?.emailVerified === false) {
      setMsgs([]);
      return;
    }
    try {
      setErr('');
      setMsgs(await api<Message[]>('/api/mobile/messages?markRead=true'));
      refreshUnreadMessages().catch(() => {});
    } catch (e: any) {
      setErr(e.message);
    }
  }, [candidate?.emailVerified, refreshUnreadMessages]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const send = async () => {
    const m = text.trim();
    if (!m) return;
    setSending(true);
    try {
      await api('/api/mobile/messages', { method: 'POST', body: { message: m } });
      setText('');
      await load();
    } catch (e: any) {
      showRequestErrorAlert(e, { title: 'Could not send', onRetry: send });
    } finally {
      setSending(false);
    }
  };

  const filtered = useMemo(() => {
    if (!msgs) return [];
    const q = search.trim().toLowerCase();
    if (!q) return msgs;
    return msgs.filter((m) => m.message.toLowerCase().includes(q));
  }, [msgs, search]);

  if (err) return <ErrorBox text={err} onRetry={load} />;
  if (candidate?.emailVerified === false) {
    return (
      <View style={[styles.center, { padding: 24 }]}>
        <Text style={{ color: colors.textPrimary, textAlign: 'center', marginBottom: 14 }}>
          Verify your email to access messages.
        </Text>
        <Pressable onPress={() => router.push('/verify-email')}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>Verify now</Text>
        </Pressable>
      </View>
    );
  }
  if (!msgs) {
    return (
      <View style={[styles.center, { backgroundColor: 'transparent' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const latest = msgs[msgs.length - 1];
  const unreadCount = msgs.filter((m) => m.sender !== 'candidate' && !m.isRead).length;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: 'transparent' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <View
        style={[
          styles.convHeader,
          {
            backgroundColor: colors.tabBar,
            borderBottomColor: colors.tabBorder,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
          },
        ]}
      >
        <View style={styles.convRow}>
          <Avatar name="HR Team" size={42} tone="navy" />
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <View style={styles.convTitleRow}>
              <Text style={[typography.heading, { color: colors.textPrimary }]} numberOfLines={1}>
                GoJobSync HR Team
              </Text>
              {latest?.sentAt ? (
                <Text style={{ fontSize: 11, color: colors.textSecondary, fontFamily: fontFamily.medium }}>
                  {new Date(latest.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              ) : null}
            </View>
            <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={1}>
              {latest ? latest.message : 'Recruiter & support conversations'}
            </Text>
          </View>
          {unreadCount > 0 ? (
            <View
              style={[
                styles.unreadDot,
                { backgroundColor: brand.lightBlue500, marginLeft: spacing.sm },
              ]}
            >
              <Text style={{ color: brand.navy900, fontSize: 11, fontFamily: fontFamily.bold }}>
                {unreadCount}
              </Text>
            </View>
          ) : null}
        </View>

        <View
          style={[
            styles.searchWrap,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
              borderRadius: radius.sm,
              marginTop: spacing.sm,
              paddingHorizontal: spacing.md,
            },
          ]}
        >
          <Ionicons name="search" size={16} color={colors.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search messages"
            placeholderTextColor={colors.textSecondary}
            style={[
              typography.caption,
              { flex: 1, color: colors.textPrimary, paddingHorizontal: spacing.sm, minHeight: 38 },
            ]}
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <Ionicons name="close-circle" size={16} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <FlatList
        ref={list}
        data={filtered}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xl, flexGrow: 1 }}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={
          <Empty
            icon="chatbubbles-outline"
            title={msgs.length === 0 ? 'Start a conversation' : 'No matching messages'}
            text={
              msgs.length === 0
                ? 'No messages yet. Say hello to our HR team!'
                : 'Try another keyword in your search.'
            }
          />
        }
        renderItem={({ item: m }) => {
          const mine = m.sender === 'candidate';
          const time = m.sentAt
            ? new Date(m.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : '';
          const jobAlert = !mine ? parseJobAlert(m.message) : null;

          if (jobAlert) {
            return (
              <View
                style={[
                  shadows.card,
                  {
                    backgroundColor: colors.card,
                    borderWidth: 1,
                    borderColor: colors.cardBorder,
                    borderRadius: radius.md,
                    padding: spacing.md + 2,
                    marginBottom: spacing.sm + 2,
                    alignSelf: 'stretch',
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <View
                    style={{
                      backgroundColor: colors.chipBg,
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: radius.pill,
                    }}
                  >
                    <Text style={{ color: colors.chipText, fontSize: 10, fontFamily: fontFamily.bold }}>
                      NEW JOB ALERT
                    </Text>
                  </View>
                  {time ? (
                    <Text style={{ fontSize: 11, color: colors.textSecondary, fontFamily: fontFamily.regular }}>
                      {time}
                    </Text>
                  ) : null}
                </View>

                <Text style={[typography.heading, { color: colors.textPrimary, fontSize: 15 }]} numberOfLines={2}>
                  {jobAlert.title}
                </Text>
                <Text style={{ color: colors.primary, fontFamily: fontFamily.semibold, fontSize: 13, marginTop: 2 }} numberOfLines={1}>
                  {jobAlert.company}
                </Text>

                {jobAlert.location || jobAlert.salary ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.sm }}>
                    {jobAlert.location ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons name="location-outline" size={13} color={colors.textSecondary} />
                        <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{jobAlert.location}</Text>
                      </View>
                    ) : null}
                    {jobAlert.salary ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons name="cash-outline" size={13} color={colors.textSecondary} />
                        <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{jobAlert.salary}</Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}

                <Pressable
                  onPress={() => router.push(`/job/${jobAlert.jobId}`)}
                  style={{
                    marginTop: spacing.md,
                    backgroundColor: colors.primaryButtonBg,
                    borderRadius: radius.sm,
                    paddingVertical: 9,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                    gap: 6,
                  }}
                >
                  <Text style={{ color: colors.primaryButtonText, fontFamily: fontFamily.bold, fontSize: 13 }}>
                    View job
                  </Text>
                  <Ionicons name="arrow-forward" size={14} color={colors.primaryButtonText} />
                </Pressable>
              </View>
            );
          }

          return (
            <View
              style={[
                styles.bubbleWrap,
                {
                  alignSelf: mine ? 'flex-end' : 'flex-start',
                  marginBottom: spacing.sm + 2,
                },
              ]}
            >
              <View
                style={[
                  !mine && shadows.card,
                  {
                    backgroundColor: mine ? brand.navy700 : colors.surface,
                    paddingHorizontal: spacing.md + 2,
                    paddingVertical: spacing.sm + 2,
                    borderRadius: radius.md,
                    borderBottomRightRadius: mine ? 4 : radius.md,
                    borderBottomLeftRadius: mine ? radius.md : 4,
                  },
                ]}
              >
                {!mine && (
                  <Text
                    style={{
                      fontSize: 11,
                      fontFamily: fontFamily.bold,
                      color: colors.link,
                      marginBottom: 2,
                    }}
                  >
                    {m.sender === 'hr' ? 'HR team' : 'System'}
                  </Text>
                )}
                <Text
                  style={[
                    typography.body,
                    { color: mine ? '#FFFFFF' : colors.textPrimary },
                  ]}
                >
                  {m.message}
                </Text>
              </View>
              {time ? (
                <Text
                  style={{
                    fontSize: 11,
                    fontFamily: fontFamily.regular,
                    color: colors.textSecondary,
                    marginTop: 3,
                    alignSelf: mine ? 'flex-end' : 'flex-start',
                  }}
                >
                  {time}
                </Text>
              ) : null}
            </View>
          );
        }}
      />

      <View
        style={[
          styles.inputDock,
          {
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.md,
            paddingTop: spacing.xs,
            backgroundColor: colors.background,
          },
        ]}
      >
        <View
          style={[
            styles.inputPill,
            shadows.elevated,
            {
              backgroundColor: colors.surface,
              borderRadius: radius.pill,
              borderColor: colors.border,
              paddingLeft: spacing.lg,
              paddingRight: spacing.xs,
            },
          ]}
        >
          <TextInput
            style={[
              typography.body,
              {
                flex: 1,
                color: colors.textPrimary,
                paddingVertical: spacing.sm + 2,
                minHeight: 44,
              },
            ]}
            value={text}
            onChangeText={setText}
            placeholder="Type a message..."
            placeholderTextColor={colors.textSecondary}
            multiline
          />
          <Pressable
            onPress={send}
            disabled={sending || !text.trim()}
            style={({ pressed }) => [
              styles.sendBtn,
              {
                backgroundColor:
                  !text.trim() || sending ? colors.surfaceAlt : colors.primary,
                borderRadius: radius.pill,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            {sending ? (
              <ActivityIndicator size="small" color={colors.primaryText} />
            ) : (
              <Ionicons
                name="send"
                size={18}
                color={!text.trim() ? colors.textSecondary : colors.primaryText}
              />
            )}
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  convHeader: { borderBottomWidth: 1 },
  convRow: { flexDirection: 'row', alignItems: 'center' },
  convTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  unreadDot: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 38,
  },
  bubbleWrap: { maxWidth: '82%' },
  inputDock: {},
  inputPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 52,
  },
  sendBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default function Messages() {
  const [mode, setMode] = useState<'ai' | 'hr'>('ai');
  const { colors, spacing, radius, fontFamily } = useTheme();

  return (
    <ScreenBackground>
      <AuthGate>
        <View
          style={{
            flexDirection: 'row',
            gap: spacing.xs,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.xs + 2,
            backgroundColor: colors.tabBar,
            borderBottomWidth: 1,
            borderBottomColor: colors.tabBorder,
          }}
        >
          <Pressable
            onPress={() => setMode('ai')}
            style={{
              flex: 1,
              paddingVertical: 8,
              borderRadius: radius.sm,
              backgroundColor: mode === 'ai' ? colors.primary : colors.surfaceAlt,
              alignItems: 'center',
            }}
          >
            <Text
              style={{
                color: mode === 'ai' ? colors.primaryText : colors.textSecondary,
                fontFamily: fontFamily.semibold,
                fontSize: 13,
              }}
            >
              AI Assistant
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setMode('hr')}
            style={{
              flex: 1,
              paddingVertical: 8,
              borderRadius: radius.sm,
              backgroundColor: mode === 'hr' ? colors.primary : colors.surfaceAlt,
              alignItems: 'center',
            }}
          >
            <Text
              style={{
                color: mode === 'hr' ? colors.primaryText : colors.textSecondary,
                fontFamily: fontFamily.semibold,
                fontSize: 13,
              }}
            >
              HR Messages
            </Text>
          </Pressable>
        </View>
        {mode === 'ai' ? <AiCareerChat /> : <Chat />}
      </AuthGate>
    </ScreenBackground>
  );
}
