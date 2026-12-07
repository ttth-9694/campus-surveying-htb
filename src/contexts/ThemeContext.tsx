"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type ThemeMode = "warm" | "classic";

export const THEME_STORAGE_KEY = "surveying_theme_mode";
const THEME_CHANGE_EVENT = "surveying-theme-mode-change";

let memoryFallbackTheme: ThemeMode = "warm";

function isThemeMode(value: unknown): value is ThemeMode {
  return value === "warm" || value === "classic";
}

function subscribeThemeMode(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === THEME_STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(THEME_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(THEME_CHANGE_EVENT, callback);
  };
}

function getThemeSnapshot(): ThemeMode {
  if (typeof window === "undefined") {
    return "warm";
  }
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemeMode(raw)) {
      return raw;
    }
  } catch {
    // Fallback to in-memory preference when localStorage is blocked
  }
  return memoryFallbackTheme;
}

function getThemeServerSnapshot(): ThemeMode {
  return "warm";
}

export interface ThemeContextValue {
  readonly theme: ThemeMode;
  readonly setTheme: (mode: ThemeMode) => void;
  readonly toggleTheme: () => void;
}

const DEFAULT_THEME_CONTEXT: ThemeContextValue = {
  theme: "warm",
  setTheme: () => {},
  toggleTheme: () => {},
};

const ThemeContext = createContext<ThemeContextValue>(DEFAULT_THEME_CONTEXT);

export function ThemeProvider({
  children,
}: {
  readonly children: ReactNode;
}) {
  const theme = useSyncExternalStore(
    subscribeThemeMode,
    getThemeSnapshot,
    getThemeServerSnapshot
  );

  const setTheme = useCallback((next: ThemeMode) => {
    if (!isThemeMode(next)) {
      return;
    }
    memoryFallbackTheme = next;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage quota or private browsing errors
      }
      document.documentElement.setAttribute("data-theme", next);
      window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "warm" ? "classic" : "warm");
  }, [setTheme, theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
