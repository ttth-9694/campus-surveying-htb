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
      className={`inline-flex shrink-0 items-center divide-x divide-slate-300 overflow-hidden rounded-lg border-2 border-slate-300 bg-white shadow-2xs ${className}`}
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
            className={`cursor-pointer px-2.5 py-1.5 text-[11px] leading-none tracking-wide transition focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:outline-none focus-visible:ring-inset sm:text-xs ${
              active
                ? "bg-red-700 font-extrabold text-white"
                : "bg-white font-bold text-slate-800 hover:bg-amber-50 hover:text-slate-950"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
