"use client";

import { useLanguage, type LanguageMode } from "@/contexts/LanguageContext";

const LANGUAGE_OPTIONS: readonly {
  readonly mode: LanguageMode;
  readonly label: string;
  readonly title: string;
}[] = [
  { mode: "en", label: "EN", title: "English" },
  { mode: "vi", label: "VI", title: "Tiếng Việt" },
  { mode: "bi", label: "BI", title: "Bilingual / Song ngữ" },
] as const;

export function LanguageSwitcher({
  className = "",
}: {
  readonly className?: string;
}) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language mode: EN / VI / BI"
      className={`inline-flex shrink-0 items-center divide-x divide-[var(--border)] overflow-hidden rounded-lg border-2 border-[var(--border)] bg-[var(--card-bg)] shadow-2xs ${className}`}
    >
      {LANGUAGE_OPTIONS.map((option) => {
        const active = lang === option.mode;
        return (
          <button
            key={option.mode}
            type="button"
            title={option.title}
            aria-pressed={active}
            onClick={() => setLang(option.mode)}
            className={`flex-1 cursor-pointer px-2.5 py-1.5 text-center text-[11px] leading-none tracking-wide transition focus-visible:ring-2 focus-visible:ring-[var(--text)] focus-visible:outline-none focus-visible:ring-inset sm:text-xs ${
              active
                ? "bg-[var(--text)] font-extrabold text-white"
                : "bg-[var(--card-bg)] font-bold text-[var(--muted)] hover:bg-[var(--page-bg)] hover:text-[var(--text)]"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
