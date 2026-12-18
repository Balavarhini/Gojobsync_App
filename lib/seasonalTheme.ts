import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { api } from './api';
import { getItem, saveItem } from './secureStorage';

export type SeasonalThemeName = 'christmas' | 'newyear' | 'diwali' | 'pongal';

export type SeasonalTheme = {
  name: SeasonalThemeName | string;
  bannerText: string;
  startDate: string;
  endDate: string;
};

let cachedTheme: SeasonalTheme | null | undefined;

export async function fetchSeasonalTheme(): Promise<SeasonalTheme | null> {
  if (cachedTheme !== undefined) return cachedTheme;
  try {
    const res = await api<{ theme: SeasonalTheme | null }>('/api/mobile/theme/seasonal');
    cachedTheme = res?.theme ?? null;
    return cachedTheme;
  } catch {
    cachedTheme = null;
    return null;
  }
}

export function getSeasonDismissKey(theme: SeasonalTheme): string {
  const year = new Date().getFullYear();
  return `season_dismissed_${theme.name}_${year}`;
}

export async function isSeasonBannerDismissed(theme: SeasonalTheme): Promise<boolean> {
  try {
    const val = await getItem(getSeasonDismissKey(theme));
    return val === '1';
  } catch {
    return false;
  }
}

export async function dismissSeasonBanner(theme: SeasonalTheme): Promise<void> {
  try {
    await saveItem(getSeasonDismissKey(theme), '1');
  } catch {
    /* ignore */
  }
}

export function useSeasonalTheme() {
  const [theme, setTheme] = useState<SeasonalTheme | null>(cachedTheme ?? null);
  const [dismissed, setDismissed] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => {
        if (active) setReduceMotion(Boolean(v));
      })
      .catch(() => {});

    fetchSeasonalTheme().then(async (t) => {
      if (!active) return;
      setTheme(t);
      if (t) {
        const d = await isSeasonBannerDismissed(t);
        if (active) setDismissed(d);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const dismiss = async () => {
    setDismissed(true);
    if (theme) await dismissSeasonBanner(theme);
  };

  return { theme, dismissed, dismiss, reduceMotion };
}

