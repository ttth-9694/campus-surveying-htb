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

export type LanguageMode = "en" | "vi" | "bi";

export const LANG_STORAGE_KEY = "surveying_lang_mode";
const LANG_CHANGE_EVENT = "surveying-lang-mode-change";

let memoryFallbackLang: LanguageMode = "en";

function isLanguageMode(value: unknown): value is LanguageMode {
  return value === "en" || value === "vi" || value === "bi";
}

function subscribeLanguageMode(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === LANG_STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(LANG_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(LANG_CHANGE_EVENT, callback);
  };
}

function getLanguageSnapshot(): LanguageMode {
  if (typeof window === "undefined") {
    return "en";
  }
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (isLanguageMode(raw)) {
      return raw;
    }
  } catch {
    // Fallback to in-memory preference when localStorage is blocked
  }
  return memoryFallbackLang;
}

function getLanguageServerSnapshot(): LanguageMode {
  return "en";
}

export interface LanguageContextValue {
  readonly lang: LanguageMode;
  readonly setLang: (mode: LanguageMode) => void;
  readonly t: (en: string, vi: string) => string;
}

const DEFAULT_LANGUAGE_CONTEXT: LanguageContextValue = {
  lang: "en",
  setLang: () => {},
  t: (en: string) => en,
};

const LanguageContext = createContext<LanguageContextValue>(
  DEFAULT_LANGUAGE_CONTEXT
);

export function LanguageProvider({
  children,
}: {
  readonly children: ReactNode;
}) {
  const lang = useSyncExternalStore(
    subscribeLanguageMode,
    getLanguageSnapshot,
    getLanguageServerSnapshot
  );

  const setLang = useCallback((next: LanguageMode) => {
    if (!isLanguageMode(next)) {
      return;
    }
    memoryFallbackLang = next;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, next);
      } catch {
        // Ignore storage quota or private browsing errors
      }
      window.dispatchEvent(new Event(LANG_CHANGE_EVENT));
    }
  }, []);

  const t = useCallback(
    (en: string, vi: string): string => {
      if (lang === "vi") {
        return vi;
      }
      if (lang === "bi") {
        return `${en} / ${vi}`;
      }
      return en;
    },
    [lang]
  );

  useEffect(() => {
    document.documentElement.lang = lang === "vi" ? "vi" : "en";
  }, [lang]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      t,
    }),
    [lang, setLang, t]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
