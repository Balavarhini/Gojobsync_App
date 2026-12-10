import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getItem, saveItem, STORAGE_KEYS } from './secureStorage';
import en from '../locales/en.json';
import hi from '../locales/hi.json';
import kn from '../locales/kn.json';
import ml from '../locales/ml.json';
import ta from '../locales/ta.json';
import te from '../locales/te.json';

export type SupportedLanguage = 'English' | 'Tamil' | 'Hindi' | 'Telugu' | 'Malayalam' | 'Kannada';

export const SUPPORTED_LANGUAGES: { code: SupportedLanguage; nativeLabel: string; locale: string }[] = [
  { code: 'English', nativeLabel: 'English', locale: 'en-IN' },
  { code: 'Tamil', nativeLabel: 'தமிழ் (Tamil)', locale: 'ta-IN' },
  { code: 'Hindi', nativeLabel: 'हिन्दी (Hindi)', locale: 'hi-IN' },
  { code: 'Telugu', nativeLabel: 'తెలుగు (Telugu)', locale: 'te-IN' },
  { code: 'Malayalam', nativeLabel: 'മലയാളം (Malayalam)', locale: 'ml-IN' },
  { code: 'Kannada', nativeLabel: 'ಕನ್ನಡ (Kannada)', locale: 'kn-IN' },
];

const DICTIONARIES: Record<SupportedLanguage, Record<string, string>> = {
  English: en,
  Tamil: ta,
  Hindi: hi,
  Telugu: te,
  Malayalam: ml,
  Kannada: kn,
};

type I18nCtx = {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  t: (key: string, vars?: Record<string, string | number>) => string;
  formatDate: (iso?: string | Date) => string;
};

const I18nContext = createContext<I18nCtx>({
  language: 'English',
  setLanguage: async () => {},
  t: (k) => k,
  formatDate: (d) => (d ? new Date(d).toLocaleDateString() : ''),
});

export const useI18n = () => useContext(I18nContext);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLangState] = useState<SupportedLanguage>('English');

  useEffect(() => {
    getItem(STORAGE_KEYS.LANGUAGE)
      .then((saved) => {
        if (saved && saved in DICTIONARIES) {
          setLangState(saved as SupportedLanguage);
        }
      })
      .catch(() => {});
  }, []);

  const setLanguage = useCallback(async (lang: SupportedLanguage) => {
    setLangState(lang);
    try {
      await saveItem(STORAGE_KEYS.LANGUAGE, lang);
    } catch {
      /* ignore storage errors */
    }
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      const dict = DICTIONARIES[language] || DICTIONARIES.English;
      let str = dict[key] ?? DICTIONARIES.English[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          str = str.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), String(v));
        }
      }
      return str;
    },
    [language]
  );

  const formatDate = useCallback(
    (iso?: string | Date) => {
      if (!iso) return '';
      const meta = SUPPORTED_LANGUAGES.find((l) => l.code === language);
      try {
        return new Date(iso).toLocaleDateString(meta?.locale || 'en-IN');
      } catch {
        return new Date(iso).toLocaleDateString();
      }
    },
    [language]
  );

  return (
    <I18nContext.Provider value={{ language, setLanguage, t, formatDate }}>
      {children}
    </I18nContext.Provider>
  );
}

