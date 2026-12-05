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
      className={`inline-flex shrink-0 items-center divide-x divide-[#E5E0D5] overflow-hidden rounded-lg border-2 border-[#E5E0D5] bg-white shadow-2xs ${className}`}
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
            className={`cursor-pointer px-2.5 py-1.5 text-[11px] leading-none tracking-wide transition focus-visible:ring-2 focus-visible:ring-[#1C1917] focus-visible:outline-none focus-visible:ring-inset sm:text-xs ${
              active
                ? "bg-[#1C1917] font-extrabold text-white"
                : "bg-white font-bold text-[#57534E] hover:bg-[#F7F5F0] hover:text-[#1C1917]"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
