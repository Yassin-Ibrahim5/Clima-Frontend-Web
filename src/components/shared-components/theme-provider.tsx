"use client";

import {createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode} from "react";

export type Theme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = "ecip-theme";
const CHANGE_EVENT = "ecip-theme-change";
let memoryTheme: Theme | null = null;

function getThemeSnapshot(): Theme {
  try {
    const storedTheme = window.localStorage.getItem(STORAGE_KEY);
    if (storedTheme === "dark" || storedTheme === "light") {
      memoryTheme = storedTheme;
      return storedTheme;
    }
  } catch {
    // Fall back to in-memory state when browser storage is unavailable.
  }
  return memoryTheme ?? "light";
}

function subscribeTheme(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      memoryTheme = event.newValue === "dark" ? "dark" : "light";
    }
    onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

const getServerThemeSnapshot = (): Theme => "light";

export function ThemeProvider({children}: {children: ReactNode}) {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);

  const setTheme = useCallback((value: Theme) => {
    memoryTheme = value;
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // The current page can still switch themes when storage is unavailable.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  const toggleTheme = useCallback(() => setTheme(theme === "dark" ? "light" : "dark"), [setTheme, theme]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const value = useMemo(() => ({theme, setTheme, toggleTheme}), [theme, setTheme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}
