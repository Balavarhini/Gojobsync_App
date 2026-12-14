import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform, useColorScheme } from 'react-native';
import { getItem, saveItem, STORAGE_KEYS } from './secureStorage';

export type ThemePreference = 'system' | 'light' | 'dark';

type ThemePrefCtx = {
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => Promise<void>;
  themeLoaded: boolean;
};

const ThemePreferenceContext = createContext<ThemePrefCtx>({
  preference: 'system',
  setPreference: async () => { },
  themeLoaded: false,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const [themeLoaded, setThemeLoaded] = useState(Platform.OS === 'web');

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(STORAGE_KEYS.THEME);
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        setPreferenceState(saved);
      }
      setThemeLoaded(true);
    } else {
      getItem(STORAGE_KEYS.THEME)
        .then((saved) => {
          if (saved === 'light' || saved === 'dark' || saved === 'system') {
            setPreferenceState(saved);
          }
        })
        .catch((error) => {
          console.error('Could not load the saved theme preference.', error);
        })
        .finally(() => setThemeLoaded(true));
    }
  }, []);

  const setPreference = async (p: ThemePreference) => {
    const previous = preference;
    setPreferenceState(p);
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEYS.THEME, p);
      } else {
        await saveItem(STORAGE_KEYS.THEME, p);
      }
    } catch (error) {
      setPreferenceState(previous);
      throw error;
    }
  };

  return React.createElement(
    ThemePreferenceContext.Provider,
    { value: { preference, setPreference, themeLoaded } },
    children
  );
}

export const brand = {
  navy900: '#071F45',
  navy800: '#0E1C43',
  navy700: '#0E1C43',
  navyFooter: '#041A33',
  navyInner: '#132C54',
  navyInnerBorder: '#1E365C',
  navy500: '#132C54',
  lightBlue500: '#057B95',
  lightBlue300: '#057C9A',
  lightBlue100: '#E0F4F8',
  danger: '#B5141A',
  dangerHover: '#9B2523',
  heroGradient: ['#071F45', '#0E1C43', '#057C9A'] as const,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 10,
  lg: 14,
  xl: 18,
  xxl: 22,
  xxxl: 28,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
} as const;

export const typography = {
  display: {
    fontSize: 26,
    lineHeight: 32,
    fontFamily: fontFamily.extrabold,
    letterSpacing: -0.4,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontFamily: fontFamily.bold,
    letterSpacing: -0.2,
  },
  heading: {
    fontSize: 18,
    lineHeight: 24,
    fontFamily: fontFamily.bold,
    letterSpacing: -0.1,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: fontFamily.regular,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fontFamily.medium,
  },
} as const;

export const shadows = {
  card: Platform.select({
    ios: {
      shadowColor: brand.navy900,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
    },
    android: {
      elevation: 2,
      shadowColor: brand.navy900,
    },
    default: {
      shadowColor: brand.navy900,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
    },
  }),
  elevated: Platform.select({
    ios: {
      shadowColor: brand.navy900,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 18,
    },
    android: {
      elevation: 6,
      shadowColor: brand.navy900,
    },
    default: {
      shadowColor: brand.navy900,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 18,
    },
  }),
} as const;

export type ThemeColors = {
  navy900: string;
  navy700: string;
  navy500: string;
  lightBlue500: string;
  lightBlue300: string;
  lightBlue100: string;
  bgTop: string;
  bgBottom: string;
  card: string;
  cardBorder: string;
  tabBar: string;
  tabBorder: string;
  icon: string;
  tabActive: string;
  tabInactive: string;
  placeholder: string;
  primaryButtonBg: string;
  primaryButtonText: string;
  primaryButtonPressed: string;
  inputBg: string;
  inputBorder: string;
  inputFocusBorder: string;
  emptyCircle: string;
  softBlue: string;
  lightNavy: string;
  teal: string;
  tealText: string;
  tealTint: string;
  lightTeal: string;
  skeleton: string;
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textPrimary: string;
  textSecondary: string;
  muted: string;
  secondary: string;
  link: string;
  border: string;
  primary: string;
  primaryDark: string;
  primaryTint: string;
  primaryPressed: string;
  primaryText: string;
  accent: string;
  accentText: string;
  chipBg: string;
  chipText: string;
  success: string;
  successTint: string;
  successBg: string;
  successText: string;
  warning: string;
  warningBg: string;
  warningText: string;
  danger: string;
  error: string;
  dangerBg: string;
  dangerText: string;
  careerTipStart: string;
  careerTipEnd: string;
  careerTipText: string;
};

export const darkColors: ThemeColors = {
  navy900: '#071F45',
  navy700: '#0E1C43',
  navy500: '#132C54',
  lightBlue500: '#057B95',
  lightBlue300: '#98E8DE',
  lightBlue100: '#98E8DE',
  bgTop: '#0F172A',
  bgBottom: '#0F172A',
  card: '#1E293B',
  cardBorder: '#334155',
  tabBar: '#1E293B',
  tabBorder: '#334155',
  icon: '#98E8DE',
  tabActive: '#98E8DE',
  tabInactive: '#94A3B8',
  placeholder: '#94A3B8',
  primaryButtonBg: '#98E8DE',
  primaryButtonText: '#1F3266',
  primaryButtonPressed: '#7DDDD1',
  inputBg: '#273449',
  inputBorder: '#334155',
  inputFocusBorder: '#98E8DE',
  emptyCircle: '#273449',
  softBlue: '#273449',
  lightNavy: '#273449',
  teal: '#98E8DE',
  tealText: '#98E8DE',
  tealTint: '#273449',
  lightTeal: '#273449',
  skeleton: '#334155',
  background: '#0F172A',
  surface: '#1E293B',
  surfaceAlt: '#273449',
  text: '#F1F5F9',
  textPrimary: '#F1F5F9',
  textSecondary: '#94A3B8',
  muted: '#94A3B8',
  secondary: '#94A3B8',
  link: '#98E8DE',
  border: '#334155',
  primary: '#98E8DE',
  primaryDark: '#1F3266',
  primaryTint: '#273449',
  primaryPressed: '#7DDDD1',
  primaryText: '#1F3266',
  accent: '#98E8DE',
  accentText: '#1F3266',
  chipBg: '#273449',
  chipText: '#98E8DE',
  success: '#7DE2A8',
  successTint: '#173D2E',
  successBg: '#173D2E',
  successText: '#7DE2A8',
  warning: '#FCD34D',
  warningBg: '#3D2E14',
  warningText: '#FCD34D',
  danger: '#FCA5A5',
  error: '#FCA5A5',
  dangerBg: '#4A1824',
  dangerText: '#FCA5A5',
  careerTipStart: '#1E293B',
  careerTipEnd: '#273449',
  careerTipText: '#F1F5F9',
};

export const lightColors: ThemeColors = {
  navy900: '#071F45',
  navy700: '#0E1C43',
  navy500: '#132C54',
  lightBlue500: '#057B95',
  lightBlue300: '#04667C',
  lightBlue100: '#E0F4F8',
  bgTop: '#F4F7FB',
  bgBottom: '#F4F7FB',
  card: '#FFFFFF',
  cardBorder: '#E2E8F0',
  tabBar: '#FFFFFF',
  tabBorder: '#E2E8F0',
  icon: '#057B95',
  tabActive: '#057B95',
  tabInactive: '#64748B',
  placeholder: '#64748B',
  primaryButtonBg: '#057B95',
  primaryButtonText: '#FFFFFF',
  primaryButtonPressed: '#04667C',
  inputBg: '#F8FAFC',
  inputBorder: '#E2E8F0',
  inputFocusBorder: '#057B95',
  emptyCircle: '#E0F4F8',
  softBlue: '#E0F4F8',
  lightNavy: '#DFF3F6',
  teal: '#057B95',
  tealText: '#006D7D',
  tealTint: '#E0F4F8',
  lightTeal: '#DFF3F6',
  skeleton: '#E2E8F0',
  background: '#F4F7FB',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  text: '#071F45',
  textPrimary: '#071F45',
  textSecondary: '#475569',
  muted: '#64748B',
  secondary: '#475569',
  link: '#057B95',
  border: '#E2E8F0',
  primary: '#057B95',
  primaryDark: '#071F45',
  primaryTint: '#E0F4F8',
  primaryPressed: '#04667C',
  primaryText: '#FFFFFF',
  accent: '#057B95',
  accentText: '#006D7D',
  chipBg: '#E0F4F8',
  chipText: '#006D7D',
  success: '#15803D',
  successTint: '#DCFCE7',
  successBg: '#DCFCE7',
  successText: '#15803D',
  warning: '#B45309',
  warningBg: '#FEF3C7',
  warningText: '#B45309',
  danger: '#B5141A',
  error: '#B5141A',
  dangerBg: '#FEE2E2',
  dangerText: '#B5141A',
  careerTipStart: '#98E8DE',
  careerTipEnd: '#C4FFE6',
  careerTipText: '#1F3266',
};

export function useTheme() {
  const { preference, setPreference, themeLoaded } = useContext(ThemePreferenceContext);
  const systemScheme = useColorScheme();
  const isDark =
    preference === 'dark' || (preference === 'system' && systemScheme !== 'light');
  const colors = isDark ? darkColors : lightColors;

  return {
    isDark,
    preference,
    setPreference,
    themeLoaded,
    colors,
    brand,
    spacing,
    radius,
    typography,
    fontFamily,
    shadows,
  };
}

/** Legacy alias kept for compatibility. Prefer useTheme(). */
export const C = {
  primary: lightColors.primary,
  primaryDark: lightColors.navy900,
  bg: lightColors.background,
  card: lightColors.surface,
  text: lightColors.textPrimary,
  muted: lightColors.textSecondary,
  border: lightColors.border,
  danger: lightColors.danger,
  success: lightColors.success,
  chip: lightColors.chipBg,
};
