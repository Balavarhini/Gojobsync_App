import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { Button } from './ui';

type Props = {
  visible: boolean;
  existingSummary: string;
  onClose: () => void;
  onAccept: (summary: string) => Promise<void> | void;
};

export function AiSummaryModal({ visible, existingSummary, onClose, onAccept }: Props) {
  const insets = useSafeAreaInsets();
  const { colors, radius, spacing, typography, fontFamily } = useTheme();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [provider, setProvider] = useState<'gemini' | 'extractive' | null>(null);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api<{
        summary: string;
        provider?: 'gemini' | 'extractive';
      }>('/api/mobile/me/resume/summary', { method: 'POST' });
      setDraft(res.summary || '');
      setProvider(res.provider || null);
    } catch (e: any) {
      setError(e?.message || 'Could not generate profile summary from your PDF.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (visible) {
      setDraft('');
      generate();
    }
  }, [visible]);

  const handleSave = async () => {
    const clean = draft.trim();
    if (!clean) return;
    setSaving(true);
    try {
      await onAccept(clean);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          paddingTop: insets.top + spacing.md,
          paddingBottom: insets.bottom + spacing.md,
        }}
      >
        <View style={[styles.header, { paddingHorizontal: spacing.lg, paddingBottom: spacing.md }]}>
          <View style={{ flex: 1 }}>
            <Text style={[typography.title, { color: colors.textPrimary }]}>
              AI Profile Summary
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              Generated strictly from your uploaded PDF resume
            </Text>
          </View>
          <Pressable onPress={onClose} hitSlop={8} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          {existingSummary.trim() ? (
            <View
              style={{
                backgroundColor: colors.surfaceAlt,
                borderRadius: radius.md,
                padding: spacing.md,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                Your existing profile summary will not be overwritten until you tap Accept & Save.
              </Text>
            </View>
          ) : null}

          {loading ? (
            <View style={{ paddingVertical: spacing.xxxl, alignItems: 'center', gap: spacing.sm }}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                Analyzing your PDF resume and drafting summary...
              </Text>
            </View>
          ) : error ? (
            <View
              style={{
                backgroundColor: colors.dangerBg,
                borderRadius: radius.md,
                padding: spacing.lg,
                gap: spacing.md,
              }}
            >
              <Text style={[typography.body, { color: colors.dangerText }]}>{error}</Text>
              <Button title="Try Again" variant="outline" icon="refresh-outline" onPress={generate} />
            </View>
          ) : (
            <View style={{ gap: spacing.sm }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={[typography.caption, { color: colors.textSecondary, fontFamily: fontFamily.semibold }]}>
                  Edit summary before saving ({draft.length}/1000)
                </Text>
                {provider ? (
                  <Text style={[typography.caption, { color: colors.link }]}>
                    {provider === 'gemini' ? 'AI Assisted' : 'Resume Extracted'}
                  </Text>
                ) : null}
              </View>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                multiline
                maxLength={1000}
                textAlignVertical="top"
                placeholder="Generated summary will appear here..."
                placeholderTextColor={colors.placeholder}
                style={[
                  typography.body,
                  {
                    backgroundColor: colors.inputBg,
                    borderWidth: 1,
                    borderColor: colors.inputBorder,
                    borderRadius: radius.md,
                    padding: spacing.md,
                    color: colors.textPrimary,
                    minHeight: 180,
                  },
                ]}
                editable={!saving}
              />
              <Button
                title="Regenerate"
                variant="outline"
                icon="sparkles-outline"
                disabled={saving}
                onPress={generate}
              />
            </View>
          )}
        </ScrollView>

        <View style={{ flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Button title="Cancel" variant="outline" disabled={saving} onPress={onClose} />
          </View>
          <View style={{ flex: 1.5 }}>
            <Button
              title="Accept & Save"
              icon="checkmark-circle-outline"
              disabled={loading || !draft.trim()}
              loading={saving}
              onPress={handleSave}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  closeBtn: {
    padding: 4,
  },
});

