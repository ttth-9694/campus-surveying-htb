"use client";

import katex from "katex";
import type { MathfieldElement } from "mathlive";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { UI_TEXT } from "@/lib/i18n";

let mathlivePromise: Promise<void> | null = null;
let mathliveLoaded = false;

function ensureMathLiveLoaded(): Promise<void> {
  if (mathliveLoaded) {
    return Promise.resolve();
  }
  if (!mathlivePromise) {
    mathlivePromise = import("mathlive").then(async (mod) => {
      mod.MathfieldElement.fontsDirectory = null;
      mod.MathfieldElement.soundsDirectory = null;
      if (typeof customElements !== "undefined") {
        await customElements.whenDefined("math-field");
      }
      mathliveLoaded = true;
    });
  }
  return mathlivePromise;
}

export function renderLatexToSafeHtml(latex: string): string {
  const cleaned = latex.replace(
    /\\placeholder(?:\[[^\]]*\])?\{([^}]*)\}/g,
    (_, inner: string) => (inner && inner.trim().length > 0 ? inner : "\\square")
  );
  try {
    return katex.renderToString(cleaned, {
      throwOnError: false,
      displayMode: false,
      strict: "ignore",
      trust: false,
      errorColor: "#57534e",
    });
  } catch {
    return "";
  }
}

export interface MathInputFieldProps {
  readonly value: string;
  readonly onChange: (latex: string) => void;
  readonly onFocusField?: (field: MathfieldElement) => void;
  readonly readOnly?: boolean;
  readonly placeholder?: string;
  readonly placeholderVi?: string;
  readonly accent?: "red" | "amber";
  readonly isActive?: boolean;
  readonly ariaLabel?: string;
  readonly className?: string;
}

export function MathInputField({
  value,
  onChange,
  onFocusField,
  readOnly = false,
  placeholder,
  placeholderVi,
  accent = "red",
  isActive = false,
  ariaLabel = "Mathematical expression",
  className = "",
}: MathInputFieldProps) {
  const { lang, t } = useLanguage();
  const enPh = placeholder ?? UI_TEXT.tab3.formulaPlaceholder.en;
  const viPh = placeholderVi ?? UI_TEXT.tab3.formulaPlaceholder.vi;
  const fieldRef = useRef<MathfieldElement | null>(null);
  const onChangeRef = useRef(onChange);
  const onFocusFieldRef = useRef(onFocusField);
  const lastEmittedRef = useRef(value);

  const [isEngineReady, setIsEngineReady] = useState<boolean>(
    () => mathliveLoaded
  );
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    onChangeRef.current = onChange;
    onFocusFieldRef.current = onFocusField;
  }, [onChange, onFocusField]);

  useEffect(() => {
    if (readOnly || isEngineReady) {
      return;
    }
    let cancelled = false;
    void ensureMathLiveLoaded().then(() => {
      if (!cancelled) {
        setIsEngineReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [readOnly, isEngineReady]);

  useEffect(() => {
    if (readOnly || !isEngineReady) {
      return;
    }
    const el = fieldRef.current;
    if (!el) {
      return;
    }

    el.mathVirtualKeyboardPolicy = "manual";
    el.menuItems = [];
    el.popoverPolicy = "off";
    el.environmentPopoverPolicy = "off";
    el.smartFence = true;
    el.smartSuperscript = true;
    el.readOnly = false;

    const handleInput = () => {
      const next = el.value;
      if (next !== lastEmittedRef.current) {
        lastEmittedRef.current = next;
        onChangeRef.current(next);
      }
    };

    const handleFocus = () => {
      setIsFocused(true);
      if (typeof window !== "undefined") {
        window.mathVirtualKeyboard?.hide?.();
      }
      onFocusFieldRef.current?.(el);
    };

    const handleBlur = () => {
      setIsFocused(false);
    };

    el.addEventListener("input", handleInput);
    el.addEventListener("focus", handleFocus);
    el.addEventListener("blur", handleBlur);

    return () => {
      el.removeEventListener("input", handleInput);
      el.removeEventListener("focus", handleFocus);
      el.removeEventListener("blur", handleBlur);
    };
  }, [readOnly, isEngineReady]);

  useEffect(() => {
    if (readOnly || !isEngineReady) {
      return;
    }
    const el = fieldRef.current;
    if (!el) {
      return;
    }
    if (el.value !== value) {
      lastEmittedRef.current = value;
      el.setValue(value, { silenceNotifications: true });
    } else {
      lastEmittedRef.current = value;
    }
  }, [value, readOnly, isEngineReady]);

  const readOnlyHtml = useMemo(() => {
    if (!readOnly || value.trim().length === 0) {
      return "";
    }
    return renderLatexToSafeHtml(value);
  }, [readOnly, value]);

  if (readOnly) {
    return (
      <div
        aria-label={ariaLabel}
        className={`katex-readonly flex min-h-[52px] w-full items-center overflow-x-auto rounded-xl border-2 border-[var(--border)] bg-[var(--page-bg)] px-3.5 py-2.5 text-[var(--text)] ${className}`}
      >
        {value.trim().length === 0 ? (
          <span className="text-sm italic text-[var(--muted)]">
            {t(UI_TEXT.tab3.emptyFormula.en, UI_TEXT.tab3.emptyFormula.vi)}
          </span>
        ) : (
          <span dangerouslySetInnerHTML={{ __html: readOnlyHtml }} />
        )}
      </div>
    );
  }

  const accentBorderClass =
    accent === "red"
      ? isFocused || isActive
        ? "border-[var(--flagpole)] ring-2 ring-[var(--flagpole-border)]"
        : "border-[var(--border)] hover:border-[var(--flagpole)]"
      : isFocused || isActive
        ? "border-[var(--building)] ring-2 ring-[var(--building-border)]"
        : "border-[var(--border)] hover:border-[var(--building)]";

  const accentFieldClass =
    accent === "red" ? "math-field-red" : "math-field-amber";

  const showPlaceholder = value.trim().length === 0 && !isFocused;

  return (
    <div
      className={`relative min-h-[54px] w-full rounded-xl border-2 bg-[var(--card-bg)] transition ${accentBorderClass} ${className}`}
    >
      {!isEngineReady ? (
        <div className="flex min-h-[50px] items-center px-3.5 text-sm italic text-[var(--muted)]">
          {t(enPh, viPh)}
        </div>
      ) : (
        <>
          <math-field
            ref={fieldRef}
            math-virtual-keyboard-policy="manual"
            popover-policy="off"
            aria-label={ariaLabel}
            className={accentFieldClass}
          />
          {showPlaceholder ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-3.5 right-3.5 flex items-center truncate text-sm text-[var(--muted)]"
            >
              {lang === "vi" ? (
                <span>{viPh}</span>
              ) : (
                <>
                  <span>{enPh}</span>
                  {lang === "bi" ? (
                    <span className="ml-1.5 hidden italic text-[var(--muted-light)] sm:inline">
                      / {viPh}
                    </span>
                  ) : null}
                </>
              )}
            </span>
          ) : null}
        </>
      )}
    </div>
  );
}
