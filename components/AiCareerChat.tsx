import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { api } from '../lib/api';
import { showAlert, showRequestErrorAlert, showToast } from '../lib/feedback';
import { brand, useTheme } from '../lib/theme';
import { ErrorBox } from './ui';

type RagSource = { title: string; category: string };
type JobMatch = { id: string; title: string; location: string; experience: string };

type ChatMsg = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  category?: string | null;
  sources?: RagSource[];
  jobMatches?: JobMatch[];
  createdAt?: string;
};

const SUGGESTED_QUESTIONS = [
  'How do I improve my resume?',
  'Help me complete my profile.',
  'Find jobs matching my skills.',
  'How do I prepare for interviews?',
  'How can I calculate my ATS score?',
  'How can I track my applications?',
];

export function AiCareerChat() {
  const router = useRouter();
  const { colors, radius, spacing, typography, shadows, fontFamily } = useTheme();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[] | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState('');
  const listRef = useRef<FlatList>(null);

  const loadHistory = useCallback(async () => {
    try {
      setErr('');
      const res = await api<{ conversationId: string | null; messages: ChatMsg[] }>('/api/chat/history');
      setConversationId(res.conversationId);
      setMessages(res.messages || []);
    } catch (e: any) {
      setErr(e?.message || 'Could not load chat history.');
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const sendMessage = async (overrideText?: string) => {
    const q = (overrideText ?? input).trim();
    if (!q || sending) return;

    const tempId = `temp_${Date.now()}`;
    const optimisticUser: ChatMsg = {
      id: tempId,
      role: 'user',
      content: q,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...(prev || []), optimisticUser]);
    if (!overrideText) setInput('');
    setSending(true);

    try {
      const res = await api<{
        conversationId: string;
        userMessage: ChatMsg;
        assistantMessage: ChatMsg;
      }>('/api/chat/message', {
        method: 'POST',
        body: { message: q, conversationId },
      });
      setConversationId(res.conversationId);
      setMessages((prev) => [
        ...(prev || []).filter((m) => m.id !== tempId),
        res.userMessage,
        res.assistantMessage,
      ]);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    } catch (e: any) {
      setMessages((prev) => (prev || []).filter((m) => m.id !== tempId));
      showRequestErrorAlert(e, {
        title: 'Unable to send message',
        onRetry: () => sendMessage(q),
      });
    } finally {
      setSending(false);
    }
  };

  const clearHistory = () => {
    showAlert({
      type: 'warning',
      title: 'Clear conversation?',
      message: 'This will delete your GoJobSync AI chat history.',
      primaryText: 'Clear',
      onPrimary: async () => {
        try {
          await api('/api/chat/history', { method: 'DELETE' });
          setConversationId(null);
          setMessages([]);
          showToast({ type: 'success', title: 'Chat history cleared' });
        } catch (e: any) {
          showRequestErrorAlert(e, { title: 'Could not clear history' });
        }
      },
      secondaryText: 'Cancel',
    });
  };

  if (err) return <ErrorBox text={err} onRetry={loadHistory} />;
  if (!messages) {
    return (
      <View style={[styles.center, { backgroundColor: 'transparent' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: 'transparent' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={110}
    >
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: brand.navy900,
            borderBottomColor: brand.navyInnerBorder,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: 'rgba(5,123,149,0.25)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="sparkles" size={16} color={brand.lightBlue100} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[typography.body, { color: '#FFFFFF', fontFamily: fontFamily.bold, fontSize: 14 }]} numberOfLines={1}>
              GoJobSync AI Career Assistant
            </Text>
            <Text style={{ color: brand.lightBlue100, fontSize: 11, fontFamily: fontFamily.medium }} numberOfLines={1}>
              Your Personal AI Career Assistant
            </Text>
          </View>
        </View>
        {messages.length > 0 ? (
          <Pressable onPress={clearHistory} hitSlop={8}>
            <Text style={[typography.caption, { color: '#FCA5A5', fontFamily: fontFamily.semibold }]}>
              Clear
            </Text>
          </Pressable>
        ) : null}
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm, flexGrow: 1 }}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        ListHeaderComponent={
          messages.length === 0 ? (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: colors.border,
                padding: spacing.lg,
                gap: spacing.md,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: colors.chipBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="chatbubbles-outline" size={20} color={colors.link} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.heading, { color: colors.textPrimary }]}>
                    Welcome to GoJobSync Help
                  </Text>
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>
                    Ask about your profile, resume, matching jobs, applications, or career services.
                  </Text>
                </View>
              </View>

              <View style={{ gap: spacing.xs }}>
                <Text style={[typography.caption, { color: colors.textSecondary, fontFamily: fontFamily.semibold }]}>
                  Suggested questions:
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <Pressable
                      key={q}
                      onPress={() => sendMessage(q)}
                      style={{
                        backgroundColor: colors.chipBg,
                        borderRadius: radius.pill,
                        paddingHorizontal: spacing.md,
                        paddingVertical: 6,
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    >
                      <Text style={{ color: colors.chipText, fontSize: 12, fontFamily: fontFamily.medium }}>
                        {q}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          ) : undefined
        }
        renderItem={({ item }: { item: ChatMsg }) => {
          const mine = item.role === 'user';
          return (
            <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '86%' }}>
              <View
                style={[
                  shadows.card,
                  {
                    backgroundColor: mine ? colors.primary : colors.surfaceAlt,
                    borderRadius: radius.lg,
                    borderBottomRightRadius: mine ? 4 : radius.lg,
                    borderBottomLeftRadius: mine ? radius.lg : 4,
                    paddingHorizontal: spacing.md + 2,
                    paddingVertical: spacing.sm + 2,
                    borderWidth: mine ? 0 : 1,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.body,
                    { color: mine ? colors.primaryText : colors.textPrimary, lineHeight: 20 },
                  ]}
                >
                  {item.content}
                </Text>
                {!mine && Array.isArray(item.jobMatches) && item.jobMatches.length > 0 ? (
                  <View style={{ marginTop: 10, gap: 6 }}>
                    {item.jobMatches.map((job) => (
                      <Pressable
                        key={job.id}
                        onPress={() => router.push(`/job/${job.id}`)}
                        style={{
                          backgroundColor: colors.accent === '#057B95' ? brand.lightBlue100 : colors.softBlue,
                          borderRadius: radius.sm,
                          paddingHorizontal: 10,
                          paddingVertical: 8,
                          borderWidth: 1,
                          borderColor: colors.primary,
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          <Text style={{ color: brand.navy900, fontFamily: fontFamily.bold, fontSize: 12 }} numberOfLines={1}>
                            {job.title}
                          </Text>
                          <Text style={{ color: colors.tealText, fontSize: 11 }} numberOfLines={1}>
                            {job.location} • {job.experience}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color={brand.navy900} />
                      </Pressable>
                    ))}
                  </View>
                ) : null}
                {!mine && Array.isArray(item.sources) && item.sources.length > 0 ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
                    {item.sources.slice(0, 3).map((s: RagSource, idx: number) => (
                      <View
                        key={idx}
                        style={{
                          backgroundColor: colors.surfaceAlt,
                          borderRadius: radius.pill,
                          paddingHorizontal: 8,
                          paddingVertical: 2,
                        }}
                      >
                        <Text style={{ fontSize: 10, color: colors.textSecondary }}>
                          Source: {s.title}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            </View>
          );
        }}
        ListFooterComponent={
          sending ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}>
              <ActivityIndicator size="small" color={colors.link} />
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                GoJobSync AI is typing...
              </Text>
            </View>
          ) : undefined
        }
      />

      {messages.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xs, gap: 6 }}
        >
          {SUGGESTED_QUESTIONS.slice(0, 4).map((q) => (
            <Pressable
              key={q}
              onPress={() => sendMessage(q)}
              style={{
                backgroundColor: colors.surface,
                borderRadius: radius.pill,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text style={{ color: colors.textSecondary, fontSize: 11 }}>{q}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <View
        style={{
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing.md,
          paddingTop: spacing.xs,
          backgroundColor: colors.background,
        }}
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
              { flex: 1, color: colors.textPrimary, paddingVertical: spacing.sm + 2, minHeight: 44 },
            ]}
            value={input}
            onChangeText={setInput}
            placeholder="Ask GoJobSync AI anything..."
            placeholderTextColor={colors.textSecondary}
            multiline
          />
          <Pressable
            onPress={() => sendMessage()}
            disabled={sending || !input.trim()}
            style={({ pressed }) => [
              styles.sendBtn,
              {
                backgroundColor: !input.trim() || sending ? colors.surfaceAlt : colors.primary,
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
                color={!input.trim() ? colors.textSecondary : colors.primaryText}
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
  topBar: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1 },
  inputPill: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, minHeight: 52 },
  sendBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
