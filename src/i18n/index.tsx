import { getLocales } from 'expo-localization';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { parseDayKey, type DayKey } from '@/engine/dayKey';
import type { LocalizedText } from '@/engine/types';

import { en, type MessageKey } from './en';
import { es } from './es';

/**
 * UI strings (D06: Spanish and English). Every user-facing string goes
 * through `t()`; screens never hard-code text.
 */
export const LOCALES = ['en', 'es'] as const;
export type Locale = (typeof LOCALES)[number];

const DICTIONARIES: Record<Locale, Record<MessageKey, string>> = { en, es };

type PluralBase = {
  [K in MessageKey]: K extends `${infer B}_one` ? B : never;
}[MessageKey];

export type TParams = Record<string, string | number>;

export function deviceLocale(): Locale {
  const code = getLocales()[0]?.languageCode;
  return code === 'es' ? 'es' : 'en';
}

function interpolate(template: string, params?: TParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (m, name: string) =>
    params[name] !== undefined ? String(params[name]) : m,
  );
}

/** Resolves challenge text (plain or per-locale) for display. */
export function localizeText(text: LocalizedText | undefined, locale: Locale): string {
  if (text === undefined) return '';
  if (typeof text === 'string') return text;
  return text[locale] ?? text.en ?? Object.values(text)[0] ?? '';
}

export function createTranslator(locale: Locale) {
  const dict = DICTIONARIES[locale];
  const t = (key: MessageKey, params?: TParams) => interpolate(dict[key] ?? en[key], params);
  const tp = (base: PluralBase, count: number, params?: TParams) => {
    const key = `${base}_${count === 1 ? 'one' : 'other'}` as MessageKey;
    return t(key, { count, ...params });
  };
  const dayFormats = {
    short: new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }),
    long: new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'long', day: 'numeric' }),
    full: new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', day: 'numeric' }),
    weekday: new Intl.DateTimeFormat(locale, { weekday: 'short' }),
  };
  const timeFormat = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' });
  const numberFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  return {
    locale,
    t,
    tp,
    localize: (text: LocalizedText | undefined) => localizeText(text, locale),
    /** Formats a logical day key; noon avoids any DST edge. */
    formatDay: (key: DayKey, style: keyof typeof dayFormats = 'short') => {
      const { year, month, day } = parseDayKey(key);
      return dayFormats[style].format(new Date(year, month - 1, day, 12));
    },
    /** Formats minutes from midnight (may be negative) as a local clock time. */
    formatMinutes: (minutes: number) => {
      const m = ((minutes % 1440) + 1440) % 1440;
      return timeFormat.format(new Date(2000, 0, 1, Math.floor(m / 60), m % 60));
    },
    formatNumber: (n: number) => numberFormat.format(n),
  };
}

export type Translator = ReturnType<typeof createTranslator>;

const I18nContext = createContext<Translator>(createTranslator('en'));

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo(() => createTranslator(locale), [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): Translator {
  return useContext(I18nContext);
}

export type { MessageKey };
