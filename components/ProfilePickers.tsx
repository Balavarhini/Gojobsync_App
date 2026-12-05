import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../lib/theme';
import { Button } from './ui';

export function CollapsibleSection({
  title,
  subtitle,
  icon,
  complete,
  defaultOpen = false,
  onEdit,
  children,
}: {
  title: string;
  subtitle?: string;
  icon: keyof typeof Ionicons.glyphMap;
  complete?: boolean;
  defaultOpen?: boolean;
  onEdit?: () => void;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const { colors, radius, spacing, typography, shadows } = useTheme();

  return (
    <View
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
        onPress={() => setOpen((o) => !o)}
        style={({ pressed }) => [
          styles.sectionHeader,
          {
            padding: spacing.lg,
            backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
          },
        ]}
      >
        <View
          style={[
            styles.sectionIcon,
            { backgroundColor: complete ? colors.successBg : colors.chipBg, borderRadius: radius.sm },
          ]}
        >
          <Ionicons
            name={complete ? 'checkmark-circle' : icon}
            size={20}
            color={complete ? colors.successText : colors.link}
          />
        </View>
        <View style={{ flex: 1, marginLeft: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Text style={[typography.heading, { color: colors.textPrimary }]}>{title}</Text>
            {typeof complete === 'boolean' ? (
              <View
                style={{
                  backgroundColor: complete ? colors.successBg : colors.chipBg,
                  borderRadius: radius.pill,
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                }}
              >
                <Text
                  style={{
                    color: complete ? colors.successText : colors.textSecondary,
                    fontSize: 11,
                    fontWeight: '600',
                  }}
                >
                  {complete ? 'Completed' : 'Add Details'}
                </Text>
              </View>
            ) : null}
          </View>
          {subtitle ? (
            <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {onEdit ? (
          <Pressable
            onPress={() => {
              if (!open) setOpen(true);
              onEdit();
            }}
            hitSlop={8}
            accessibilityLabel={`Edit ${title}`}
            style={{
              width: 40,
              height: 40,
              borderRadius: radius.pill,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 2,
            }}
          >
            <Ionicons name="create-outline" size={19} color={colors.link} />
          </Pressable>
        ) : null}
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={colors.textSecondary}
        />
      </Pressable>

      {open ? (
        <View
          style={{
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.lg,
            paddingTop: spacing.xs,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}
        >
          {children}
        </View>
      ) : null}
    </View>
  );
}

export function SearchableSelect({
  label,
  value,
  options,
  placeholder = 'Select an option',
  onSelect,
  allowCustom = false,
  disabled = false,
}: {
  label: string;
  value: string;
  options: readonly string[];
  placeholder?: string;
  onSelect: (val: string) => void;
  allowCustom?: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const insets = useSafeAreaInsets();
  const { colors, radius, spacing, typography, fontFamily } = useTheme();

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return [...options];
    return options.filter((o) => o.toLowerCase().includes(query));
  }, [options, q]);

  const pick = (v: string) => {
    onSelect(v);
    setOpen(false);
    setQ('');
  };

  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text
        style={[
          typography.caption,
          { color: colors.textSecondary, fontFamily: fontFamily.semibold, marginBottom: 6 },
        ]}
      >
        {label}
      </Text>
      <Pressable
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[
          styles.selectBox,
          {
            backgroundColor: disabled ? colors.surfaceAlt : colors.surface,
            borderColor: colors.border,
            borderRadius: radius.sm,
            paddingHorizontal: spacing.md,
            opacity: disabled ? 0.6 : 1,
          },
        ]}
      >
        <Text
          style={[
            typography.body,
            { color: value ? colors.textPrimary : colors.textSecondary, flex: 1 },
          ]}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
      </Pressable>

      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View
          style={{
            flex: 1,
            backgroundColor: colors.background,
            paddingTop: insets.top + spacing.md,
            paddingBottom: insets.bottom + spacing.md,
          }}
        >
          <View style={[styles.modalHead, { paddingHorizontal: spacing.lg, paddingBottom: spacing.md }]}>
            <Text style={[typography.title, { color: colors.textPrimary, flex: 1 }]}>{label}</Text>
            <Pressable
              onPress={() => setOpen(false)}
              hitSlop={8}
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View
            style={[
              styles.modalSearch,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.sm,
                marginHorizontal: spacing.lg,
                marginBottom: spacing.md,
                paddingHorizontal: spacing.md,
              },
            ]}
          >
            <Ionicons name="search" size={18} color={colors.textSecondary} />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder={`Search ${label.toLowerCase()}...`}
              placeholderTextColor={colors.textSecondary}
              style={[
                typography.body,
                { flex: 1, color: colors.textPrimary, paddingHorizontal: spacing.sm, minHeight: 44 },
              ]}
              autoFocus
            />
          </View>

          {allowCustom && q.trim() && !filtered.some((x) => x.toLowerCase() === q.trim().toLowerCase()) ? (
            <Pressable
              onPress={() => pick(q.trim())}
              style={{
                marginHorizontal: spacing.lg,
                marginBottom: spacing.sm,
                padding: spacing.md,
                backgroundColor: colors.chipBg,
                borderRadius: radius.sm,
              }}
            >
              <Text style={{ color: colors.link, fontFamily: fontFamily.bold }}>
                Use "{q.trim()}"
              </Text>
            </Pressable>
          ) : null}

          <FlatList
            data={filtered}
            keyExtractor={(item) => item}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl }}
            renderItem={({ item }) => {
              const selected = item === value;
              return (
                <Pressable
                  onPress={() => pick(item)}
                  style={[
                    styles.optionRow,
                    {
                      backgroundColor: selected ? colors.chipBg : colors.surface,
                      borderColor: colors.border,
                      borderRadius: radius.sm,
                      paddingHorizontal: spacing.md,
                      marginBottom: spacing.xs + 2,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.body,
                      {
                        flex: 1,
                        color: selected ? colors.primary : colors.textPrimary,
                        fontFamily: selected ? fontFamily.bold : fontFamily.regular,
                      },
                    ]}
                  >
                    {item}
                  </Text>
                  {selected ? <Ionicons name="checkmark" size={20} color={colors.primary} /> : null}
                </Pressable>
              );
            }}
          />
        </View>
      </Modal>
    </View>
  );
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function DatePickerField({
  label,
  value,
  onChange,
  placeholder = 'Select date of birth',
}: {
  label: string;
  value: string;
  onChange: (isoDate: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const now = new Date();
  const parsed = value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split('-').map(Number) : null;
  const [year, setYear] = useState(parsed?.[0] || 2000);
  const [month, setMonth] = useState(parsed?.[1] || 1);
  const [day, setDay] = useState(parsed?.[2] || 1);

  const { colors, radius, spacing, typography, fontFamily } = useTheme();
  const years = useMemo(() => {
    const arr: number[] = [];
    for (let y = now.getFullYear(); y >= 1950; y--) arr.push(y);
    return arr;
  }, []);

  const maxDayInMonth = new Date(year, month, 0).getDate();
  const days = useMemo(() => {
    const arr: number[] = [];
    for (let d = 1; d <= maxDayInMonth; d++) arr.push(d);
    return arr;
  }, [maxDayInMonth]);

  const confirm = () => {
    const safeDay = Math.min(day, maxDayInMonth);
    const chosen = new Date(year, month - 1, safeDay);
    if (chosen.getTime() > Date.now()) {
      return;
    }
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
    onChange(iso);
    setOpen(false);
  };

  const isFuture = new Date(year, month - 1, Math.min(day, maxDayInMonth)).getTime() > Date.now();

  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text
        style={[
          typography.caption,
          { color: colors.textSecondary, fontFamily: fontFamily.semibold, marginBottom: 6 },
        ]}
      >
        {label}
      </Text>
      <Pressable
        onPress={() => setOpen(true)}
        style={[
          styles.selectBox,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radius.sm,
            paddingHorizontal: spacing.md,
          },
        ]}
      >
        <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} style={{ marginRight: 8 }} />
        <Text style={[typography.body, { color: value ? colors.textPrimary : colors.textSecondary, flex: 1 }]}>
          {value || placeholder}
        </Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.dialogBackdrop}>
          <View
            style={[
              styles.dialogCard,
              { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg },
            ]}
          >
            <Text style={[typography.heading, { color: colors.textPrimary, marginBottom: spacing.md }]}>
              {label}
            </Text>

            <View style={{ flexDirection: 'row', gap: spacing.sm, height: 190 }}>
              <ScrollView style={styles.wheelCol} showsVerticalScrollIndicator={false}>
                {years.map((y) => (
                  <Pressable
                    key={y}
                    onPress={() => setYear(y)}
                    style={[
                      styles.wheelItem,
                      y === year && { backgroundColor: colors.chipBg, borderRadius: radius.sm },
                    ]}
                  >
                    <Text
                      style={{
                        color: y === year ? colors.primary : colors.textPrimary,
                        fontFamily: y === year ? fontFamily.bold : fontFamily.regular,
                      }}
                    >
                      {y}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <ScrollView style={styles.wheelCol} showsVerticalScrollIndicator={false}>
                {MONTHS.map((m, idx) => {
                  const mNum = idx + 1;
                  return (
                    <Pressable
                      key={m}
                      onPress={() => setMonth(mNum)}
                      style={[
                        styles.wheelItem,
                        mNum === month && { backgroundColor: colors.chipBg, borderRadius: radius.sm },
                      ]}
                    >
                      <Text
                        style={{
                          color: mNum === month ? colors.primary : colors.textPrimary,
                          fontFamily: mNum === month ? fontFamily.bold : fontFamily.regular,
                        }}
                      >
                        {m}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <ScrollView style={styles.wheelCol} showsVerticalScrollIndicator={false}>
                {days.map((d) => (
                  <Pressable
                    key={d}
                    onPress={() => setDay(d)}
                    style={[
                      styles.wheelItem,
                      d === day && { backgroundColor: colors.chipBg, borderRadius: radius.sm },
                    ]}
                  >
                    <Text
                      style={{
                        color: d === day ? colors.primary : colors.textPrimary,
                        fontFamily: d === day ? fontFamily.bold : fontFamily.regular,
                      }}
                    >
                      {d}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            {isFuture ? (
              <Text style={{ color: colors.danger, fontSize: 12, marginTop: spacing.sm }}>
                Future dates cannot be selected.
              </Text>
            ) : null}

            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
              <View style={{ flex: 1 }}>
                <Button title="Cancel" variant="outline" onPress={() => setOpen(false)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button title="Confirm" onPress={confirm} disabled={isFuture} />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export function MonthYearPicker({
  label,
  value,
  onChange,
  disabled = false,
  placeholder = 'Select month / year',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(MONTHS[now.getMonth()]);
  const { colors, radius, spacing, typography, fontFamily } = useTheme();

  const years = useMemo(() => {
    const arr: number[] = [];
    for (let y = now.getFullYear(); y >= 1975; y--) arr.push(y);
    return arr;
  }, []);

  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text
        style={[
          typography.caption,
          { color: colors.textSecondary, fontFamily: fontFamily.semibold, marginBottom: 6 },
        ]}
      >
        {label}
      </Text>
      <Pressable
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[
          styles.selectBox,
          {
            backgroundColor: disabled ? colors.surfaceAlt : colors.surface,
            borderColor: colors.border,
            borderRadius: radius.sm,
            paddingHorizontal: spacing.md,
            opacity: disabled ? 0.6 : 1,
          },
        ]}
      >
        <Text style={[typography.body, { color: value ? colors.textPrimary : colors.textSecondary, flex: 1 }]}>
          {disabled ? 'Present' : value || placeholder}
        </Text>
        <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.dialogBackdrop}>
          <View
            style={[
              styles.dialogCard,
              { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg },
            ]}
          >
            <Text style={[typography.heading, { color: colors.textPrimary, marginBottom: spacing.md }]}>
              {label}
            </Text>
            <View style={{ flexDirection: 'row', gap: spacing.sm, height: 180 }}>
              <ScrollView style={styles.wheelCol} showsVerticalScrollIndicator={false}>
                {MONTHS.map((m) => (
                  <Pressable
                    key={m}
                    onPress={() => setMonth(m)}
                    style={[
                      styles.wheelItem,
                      m === month && { backgroundColor: colors.chipBg, borderRadius: radius.sm },
                    ]}
                  >
                    <Text
                      style={{
                        color: m === month ? colors.primary : colors.textPrimary,
                        fontFamily: m === month ? fontFamily.bold : fontFamily.regular,
                      }}
                    >
                      {m}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              <ScrollView style={styles.wheelCol} showsVerticalScrollIndicator={false}>
                {years.map((y) => (
                  <Pressable
                    key={y}
                    onPress={() => setYear(y)}
                    style={[
                      styles.wheelItem,
                      y === year && { backgroundColor: colors.chipBg, borderRadius: radius.sm },
                    ]}
                  >
                    <Text
                      style={{
                        color: y === year ? colors.primary : colors.textPrimary,
                        fontFamily: y === year ? fontFamily.bold : fontFamily.regular,
                      }}
                    >
                      {y}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
              <View style={{ flex: 1 }}>
                <Button title="Cancel" variant="outline" onPress={() => setOpen(false)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  title="Confirm"
                  onPress={() => {
                    onChange(`${month} ${year}`);
                    setOpen(false);
                  }}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectBox: {
    minHeight: 48,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalHead: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 46,
  },
  optionRow: {
    minHeight: 48,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dialogBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 26, 63, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  dialogCard: {},
  wheelCol: {
    flex: 1,
  },
  wheelItem: {
    paddingVertical: 10,
    alignItems: 'center',
  },
});

