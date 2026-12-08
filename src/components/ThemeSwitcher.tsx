"use client";

import { useTheme, type ThemeMode } from "@/contexts/ThemeContext";

const THEME_OPTIONS: readonly {
  readonly mode: ThemeMode;
  readonly dots: readonly [string, string];
  readonly title: string;
}[] = [
  {
    mode: "warm",
    dots: ["#B91C1C", "#B45309"],
    title: "Warm Red–Gold / Đỏ Gạch – Vàng Mật Ong",
  },
  {
    mode: "classic",
    dots: ["#059669", "#4F46E5"],
    title: "Classic Emerald–Indigo / Xanh Ngọc – Xanh Chàm",
  },
] as const;

export function ThemeSwitcher({
  className = "",
}: {
  readonly className?: string;
}) {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="group"
      aria-label="Color theme: Warm / Classic"
      className={`inline-grid h-[22px] shrink-0 grid-cols-2 divide-x divide-[var(--border)] overflow-hidden rounded-md border border-[var(--border)] bg-[var(--card-bg)] shadow-2xs ${className}`}
    >
      {THEME_OPTIONS.map((option) => {
        const active = theme === option.mode;
        return (
          <button
            key={option.mode}
            type="button"
            title={option.title}
            aria-label={option.title}
            aria-pressed={active}
            onClick={() => setTheme(option.mode)}
            className={`inline-flex cursor-pointer items-center justify-center px-1.5 py-0.5 transition focus-visible:ring-2 focus-visible:ring-[var(--text)] focus-visible:outline-none focus-visible:ring-inset ${
              active
                ? "bg-[var(--text)] text-white"
                : "bg-[var(--card-bg)] text-[var(--muted)] hover:bg-[var(--page-bg)] hover:text-[var(--text)]"
            }`}
          >
            <span
              aria-hidden="true"
              className="inline-flex shrink-0 items-center gap-1"
            >
              {option.dots.map((color) => (
                <span
                  key={color}
                  className={`h-2.5 w-2.5 rounded-full ring-1 ${
                    active ? "ring-white/85" : "ring-black/15"
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
}
