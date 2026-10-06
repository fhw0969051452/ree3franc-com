import type React from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, localeFromPathname, type Locale } from "@/lib/seoI18n";
import { uiText, type UiKey } from "@/lib/uiI18n";

const STORAGE_KEY = "lovanet.globalLang";
type LocaleContextValue = { locale: Locale; setLocale: (locale: Locale) => void; t: (key: UiKey) => string };
const globalStore = globalThis as unknown as { __central20158LocaleContext?: React.Context<LocaleContextValue | null> };
const LocaleContext = globalStore.__central20158LocaleContext ?? (globalStore.__central20158LocaleContext = createContext<LocaleContextValue | null>(null));

function initialLocale(): Locale {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  const pathLocale = localeFromPathname(window.location.pathname);
  const stored = localStorage.getItem(STORAGE_KEY);
  if (pathLocale) return pathLocale;
  return SUPPORTED_LOCALES.includes(stored as Locale) ? stored as Locale : DEFAULT_LOCALE;
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, updateLocale] = useState<Locale>(initialLocale);
  const setLocale = useCallback((next: Locale) => {
    updateLocale(next);
    localStorage.setItem(STORAGE_KEY, next);
    document.documentElement.lang = next;
    document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
    window.dispatchEvent(new CustomEvent("lovanet.languageChanged", { detail: next }));
  }, []);
  useEffect(() => { setLocale(locale); }, []);
  const value = useMemo(() => ({ locale, setLocale, t: (key: UiKey) => uiText(locale, key) }), [locale, setLocale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const value = useContext(LocaleContext);
  if (value) return value;
  const locale = initialLocale();
  return {
    locale,
    setLocale: (next: Locale) => {
      localStorage.setItem(STORAGE_KEY, next);
      window.dispatchEvent(new CustomEvent("lovanet.languageChanged", { detail: next }));
    },
    t: (key: UiKey) => uiText(locale, key),
  };
}