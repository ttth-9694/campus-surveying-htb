"use client";

import katex from "katex";
import { useMemo } from "react";

export interface LatexDisplayProps {
  readonly latex: string;
  readonly className?: string;
  readonly displayMode?: boolean;
  readonly inline?: boolean;
  readonly emptyLabel?: string;
}

/**
 * Normalizes MathLive-specific tokens (such as `\placeholder[id]{inner}`) into
 * clean KaTeX-compatible LaTeX before rendering.
 */
export function sanitizeLatexForKatex(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return "";
  }
  return trimmed.replace(
    /\\placeholder(?:\[[^\]]*\])?\{([^}]*)\}/g,
    (_match, inner: string) => {
      const cleaned = inner.trim();
      return cleaned.length > 0 ? cleaned : "\\square";
    }
  );
}

/**
 * Safely renders a LaTeX expression using KaTeX without ever throwing on
 * incomplete or partially edited student formulas.
 */
export function LatexDisplay({
  latex,
  className = "",
  displayMode = false,
  inline = false,
  emptyLabel = "—",
}: LatexDisplayProps) {
  const rendered = useMemo(() => {
    const sanitized = sanitizeLatexForKatex(latex);
    if (!sanitized) {
      return { html: null as string | null, fallback: emptyLabel };
    }
    try {
      const html = katex.renderToString(sanitized, {
        displayMode,
        throwOnError: false,
        strict: "ignore",
        trust: false,
        errorColor: "#57534e",
      });
      return { html, fallback: sanitized };
    } catch {
      return { html: null as string | null, fallback: sanitized };
    }
  }, [displayMode, emptyLabel, latex]);

  if (!rendered.html) {
    return (
      <span className={`font-medium text-[var(--muted-light)] ${className}`}>
        {rendered.fallback}
      </span>
    );
  }

  return (
    <span
      className={`latex-display text-[var(--text)] [&_.katex]:!text-[1em] ${
        inline
          ? "inline align-baseline"
          : "inline-block max-w-full overflow-x-auto align-baseline"
      } ${className}`}
      dangerouslySetInnerHTML={{ __html: rendered.html }}
    />
  );
}
