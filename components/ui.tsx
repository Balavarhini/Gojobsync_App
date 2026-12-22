import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import { useAuth } from '../lib/auth';
import { C, useTheme } from '../lib/theme';

export { Avatar } from './Avatar';
export { Badge } from './Badge';
export type { BadgeTone } from './Badge';
export { SkeletonCard } from './SkeletonCard';
export { SectionHeader } from './SectionHeader';
export { GradientHeader } from './GradientHeader';
export { ScreenBackground } from './ScreenBackground';

/** Disables all nested inputs, pickers, and buttons while a form request is in flight. */
export function FormLock({
  locked,
  children,
}: {
  locked: boolean;
  children: React.ReactNode;
}) {
  return (
    <View
      pointerEvents={locked ? 'none' : 'auto'}
      style={locked ? { opacity: 0.65 } : undefined}
    >
      {children}
    </View>
  );
}

export function Button({
  title,
  onPress,
  loading,
  variant = 'primary',
  disabled,
  icon,
  compact = false,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'outline' | 'danger' | 'lightBlueOutline';
  icon?: keyof typeof Ionicons.glyphMap;
  compact?: boolean;
}) {
  const { colors, radius, fontFamily, spacing } = useTheme();
  const isDisabled = loading || disabled;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => {
        const bg =
          variant === 'primary'
            ? pressed
              ? colors.primaryButtonPressed
              : colors.primaryButtonBg
            : variant === 'danger'
              ? colors.danger
              : pressed
                ? colors.emptyCircle
                : 'transparent';
        const borderColor =
          variant === 'outline' || variant === 'lightBlueOutline'
            ? colors.icon
            : 'transparent';
        const borderWidth = variant === 'outline' || variant === 'lightBlueOutline' ? 1 : 0;

        return [
          styles.btn,
          {
            backgroundColor: bg,
            borderColor,
            borderWidth,
            borderRadius: radius.sm,
            paddingHorizontal: compact ? spacing.md : spacing.lg,
            paddingVertical: 10,
            opacity: isDisabled ? 0.55 : 1,
          },
        ];
      }}
    >
      {({ pressed }) => {
        const fg =
          variant === 'primary'
            ? colors.primaryButtonText
            : variant === 'danger'
              ? colors.bgBottom
              : colors.textPrimary;

        if (loading) return <ActivityIndicator color={fg} />;
        return (
          <View style={styles.btnInner}>
            {icon && (
              <Ionicons
                name={icon}
                size={compact ? 16 : 18}
                color={fg}
                style={{ marginRight: compact ? 6 : spacing.sm, opacity: pressed ? 0.9 : 1 }}
              />
            )}
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={{
                color: fg,
                fontFamily: fontFamily.bold,
                fontSize: compact ? 13 : 15,
                lineHeight: compact ? 18 : 20,
                flexShrink: 1,
              }}
            >
              {title}
            </Text>
          </View>
        );
      }}
    </Pressable>
  );
}

export function Field({
  label,
  rightElement,
  ...p
}: TextInputProps & { label: string; rightElement?: React.ReactNode }) {
  const { colors, radius, spacing, typography, fontFamily } = useTheme();
  const [focused, setFocused] = useState(false);
  const isPasswordField = typeof p.secureTextEntry === 'boolean';

  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text
        style={[
          typography.caption,
          {
            color: colors.textSecondary,
            fontFamily: fontFamily.semibold,
            marginBottom: spacing.xs + 2,
          },
        ]}
      >
        {label}
      </Text>
      <View
        style={[
          styles.inputWrap,
          {
            backgroundColor: colors.inputBg,
            borderColor: focused ? colors.inputFocusBorder : colors.inputBorder,
            borderRadius: radius.sm,
            minHeight: p.multiline ? 100 : 48,
            alignItems: p.multiline ? 'flex-start' : 'center',
          },
        ]}
      >
        <TextInput
          placeholderTextColor={colors.placeholder}
          onFocus={(e) => {
            setFocused(true);
            p.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            p.onBlur?.(e);
          }}
          {...p}
          multiline={isPasswordField ? false : p.multiline}
          secureTextEntry={isPasswordField ? Boolean(p.secureTextEntry) : undefined}
          autoCapitalize={isPasswordField ? 'none' : p.autoCapitalize}
          autoCorrect={isPasswordField ? false : p.autoCorrect}
          style={[
            typography.body,
            // Android EditText with a custom fontFamily often fails to refresh PasswordTransformationMethod when toggling secureTextEntry
            isPasswordField && Platform.OS === 'android' ? { fontFamily: undefined } : null,
            {
              flex: 1,
              color: colors.textPrimary,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm + 2,
              textAlignVertical: p.multiline ? 'top' : 'center',
              minHeight: p.multiline ? 96 : 44,
            },
            p.style,
          ]}
        />
        {rightElement ? <View style={{ paddingRight: spacing.sm }}>{rightElement}</View> : null}
      </View>
    </View>
  );
}

export function Chip({
  text,
  active,
  onPress,
}: {
  text: string;
  active?: boolean;
  onPress?: () => void;
}) {
  const { colors, radius, spacing, fontFamily } = useTheme();
  const bg = active ? colors.primary : colors.chipBg;
  const fg = active ? colors.primaryText : colors.chipText;

  const content = (
    <View
      style={{
        backgroundColor: bg,
        borderRadius: radius.pill,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs + 2,
        marginRight: spacing.xs + 2,
        marginBottom: spacing.xs + 2,
      }}
    >
      <Text
        style={{
          color: fg,
          fontFamily: fontFamily.semibold,
          fontSize: 12,
          lineHeight: 16,
        }}
      >
        {text}
      </Text>
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} hitSlop={4}>
        {content}
      </Pressable>
    );
  }
  return content;
}

export function Empty({
  text,
  title,
  icon = 'briefcase-outline',
  actionLabel,
  onAction,
}: {
  text: string;
  title?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors, spacing, typography } = useTheme();
  return (
    <View style={[styles.center, { padding: spacing.xxl }]}>
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: colors.emptyCircle, marginBottom: spacing.lg },
        ]}
      >
        <Ionicons name={icon} size={30} color={colors.icon} />
      </View>
      {title ? (
        <Text
          style={[
            typography.heading,
            { color: colors.textPrimary, textAlign: 'center', marginBottom: spacing.xs },
          ]}
        >
          {title}
        </Text>
      ) : null}
      <Text
        style={[
          typography.body,
          { color: colors.textSecondary, textAlign: 'center', maxWidth: 290 },
        ]}
      >
        {text}
      </Text>
      {actionLabel && onAction ? (
        <View style={{ marginTop: spacing.lg }}>
          <Button title={actionLabel} onPress={onAction} variant="outline" />
        </View>
      ) : null}
    </View>
  );
}

export function ErrorBox({ text, onRetry }: { text: string; onRetry?: () => void }) {
  const { colors, spacing, typography } = useTheme();
  return (
    <View style={[styles.center, { padding: spacing.xxl }]}>
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: colors.dangerBg, marginBottom: spacing.lg },
        ]}
      >
        <Ionicons name="alert-circle-outline" size={30} color={colors.dangerText} />
      </View>
      <Text
        style={[
          typography.heading,
          { color: colors.textPrimary, textAlign: 'center', marginBottom: spacing.xs },
        ]}
      >
        Something went wrong
      </Text>
      <Text
        style={[
          typography.body,
          { color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.lg, maxWidth: 290 },
        ]}
      >
        {text}
      </Text>
      {onRetry && <Button title="Try again" onPress={onRetry} variant="outline" icon="refresh" />}
    </View>
  );
}

/** Wraps screens that need a logged-in candidate. */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const { candidate, booting } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { colors, spacing, typography } = useTheme();

  if (booting) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  if (!candidate) {
    return (
      <View style={[styles.center, { padding: spacing.xxl, backgroundColor: 'transparent' }]}>
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: colors.emptyCircle, marginBottom: spacing.lg },
          ]}
        >
          <Ionicons name="lock-closed-outline" size={30} color={colors.icon} />
        </View>
        <Text
          style={[
            typography.title,
            { color: colors.textPrimary, textAlign: 'center', marginBottom: spacing.sm },
          ]}
        >
          Sign in to continue
        </Text>
        <Text
          style={[
            typography.body,
            {
              color: colors.textSecondary,
              textAlign: 'center',
              marginBottom: spacing.xl,
              maxWidth: 290,
            },
          ]}
        >
          Log in to save jobs, apply in one tap, chat with HR and track your applications.
        </Text>
        <View style={{ width: '100%', maxWidth: 280 }}>
          <Button
            title="Log in / Register"
            onPress={() =>
              router.push(
                pathname && pathname !== '/'
                  ? { pathname: '/login', params: { returnTo: pathname } }
                  : '/login'
              )
            }
            icon="log-in-outline"
          />
        </View>
      </View>
    );
  }
  return <>{children}</>;
}

const styles = StyleSheet.create({
  btn: {
    minHeight: 46,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputWrap: {
    flexDirection: 'row',
    borderWidth: 1,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

/** Legacy styles kept for backwards compatibility. */
export const st = StyleSheet.create({
  btn: { backgroundColor: C.primary, paddingVertical: 13, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center' },
  btnOutline: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: C.primary },
  btnText: { fontWeight: '700', fontSize: 15 },
  label: { fontSize: 13, color: C.muted, marginBottom: 4, fontWeight: '600' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: C.text },
  chip: { backgroundColor: C.chip, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginRight: 6, marginBottom: 6 },
  chipText: { color: C.primaryDark, fontSize: 12, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
