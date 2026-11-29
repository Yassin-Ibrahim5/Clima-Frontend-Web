"use client";

import {createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode} from "react";
import {translate, type Locale} from "@/lib/i18n/messages";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, values?: Record<string, string | number>) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);
const STORAGE_KEY = "ecip-locale";
const CHANGE_EVENT = "ecip-locale-change";

function getLocaleSnapshot(): Locale {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "ar" || value === "fr" || value === "en" ? value : "en";
  } catch {
    return "en";
  }
}

function subscribeLocale(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

const getServerLocaleSnapshot = (): Locale => "en";

export function LocaleProvider({children}: {children: ReactNode}) {
  const locale = useSyncExternalStore(subscribeLocale, getLocaleSnapshot, getServerLocaleSnapshot);

  const applyLocale = useCallback((value: Locale) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // The in-memory preference still works when storage is unavailable.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  const t = useCallback((key: string, values?: Record<string, string | number>) => translate(locale, key, values), [locale]);
  const value = useMemo(() => ({locale, setLocale: applyLocale, t}), [locale, applyLocale, t]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) throw new Error("useLocale must be used inside LocaleProvider");
  return context;
}
