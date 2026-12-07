"use client";

import katex from "katex";
import type { MathfieldElement } from "mathlive";
import { useEffect, useState, type RefObject } from "react";
import { BilingualText } from "@/components/BilingualText";
import { useLanguage } from "@/contexts/LanguageContext";
import { UI_TEXT, type BilingualString } from "@/lib/i18n";

interface ToolbarButtonDef {
  readonly id: string;
  readonly template: string;
  readonly displayHtml: string;
  readonly label: BilingualString;
}

interface ToolbarGroupDef {
  readonly id: string;
  readonly title: BilingualString;
  readonly buttons: readonly ToolbarButtonDef[];
}

function renderButtonSymbol(displayLatex: string): string {
  try {
    return katex.renderToString(displayLatex, {
      throwOnError: false,
      displayMode: false,
      strict: "ignore",
      trust: false,
    });
  } catch {
    return "";
  }
}

const TOOLBAR_GROUPS: readonly ToolbarGroupDef[] = [
  {
    id: "structures",
    title: UI_TEXT.mathToolbar.groupStructures,
    buttons: [
      {
        id: "frac",
        template: "\\frac{#0}{#?}",
        displayHtml: renderButtonSymbol("\\frac{\\square}{\\square}"),
        label: UI_TEXT.mathToolbar.labels.fraction,
      },
      {
        id: "square",
        template: "^{2}",
        displayHtml: renderButtonSymbol("\\square^{2}"),
        label: UI_TEXT.mathToolbar.labels.square,
      },
      {
        id: "sqrt",
        template: "\\sqrt{#0}",
        displayHtml: renderButtonSymbol("\\sqrt{\\square}"),
        label: UI_TEXT.mathToolbar.labels.sqrt,
      },
      {
        id: "parens",
        template: "\\left(#0\\right)",
        displayHtml: renderButtonSymbol("(\\square)"),
        label: UI_TEXT.mathToolbar.labels.parens,
      },
    ],
  },
  {
    id: "trig-geo",
    title: UI_TEXT.mathToolbar.groupTrigGeo,
    buttons: [
      {
        id: "sin",
        template: "\\sin(#0)",
        displayHtml: renderButtonSymbol("\\sin(\\, )"),
        label: UI_TEXT.mathToolbar.labels.sin,
      },
      {
        id: "cos",
        template: "\\cos(#0)",
        displayHtml: renderButtonSymbol("\\cos(\\, )"),
        label: UI_TEXT.mathToolbar.labels.cos,
      },
      {
        id: "tan",
        template: "\\tan(#0)",
        displayHtml: renderButtonSymbol("\\tan(\\, )"),
        label: UI_TEXT.mathToolbar.labels.tan,
      },
      {
        id: "angle",
        template: "\\angle ",
        displayHtml: renderButtonSymbol("\\angle"),
        label: UI_TEXT.mathToolbar.labels.angle,
      },
      {
        id: "degree",
        template: "^{\\circ}",
        displayHtml: renderButtonSymbol("\\square^{\\circ}"),
        label: UI_TEXT.mathToolbar.labels.degree,
      },
      {
        id: "alpha",
        template: "\\alpha",
        displayHtml: renderButtonSymbol("\\alpha"),
        label: UI_TEXT.mathToolbar.labels.alpha,
      },
      {
        id: "beta",
        template: "\\beta",
        displayHtml: renderButtonSymbol("\\beta"),
        label: UI_TEXT.mathToolbar.labels.beta,
      },
      {
        id: "triangle",
        template: "\\triangle ABC",
        displayHtml: renderButtonSymbol("\\triangle ABC"),
        label: UI_TEXT.mathToolbar.labels.triangle,
      },
    ],
  },
  {
    id: "operators",
    title: UI_TEXT.mathToolbar.groupOperators,
    buttons: [
      {
        id: "equals",
        template: "=",
        displayHtml: renderButtonSymbol("="),
        label: UI_TEXT.mathToolbar.labels.equals,
      },
      {
        id: "approx",
        template: "\\approx ",
        displayHtml: renderButtonSymbol("\\approx"),
        label: UI_TEXT.mathToolbar.labels.approx,
      },
      {
        id: "implies",
        template: "\\Rightarrow ",
        displayHtml: renderButtonSymbol("\\Rightarrow"),
        label: UI_TEXT.mathToolbar.labels.implies,
      },
      {
        id: "cdot",
        template: "\\cdot ",
        displayHtml: renderButtonSymbol("\\cdot"),
        label: UI_TEXT.mathToolbar.labels.multiply,
      },
      {
        id: "plus",
        template: "+",
        displayHtml: renderButtonSymbol("+"),
        label: UI_TEXT.mathToolbar.labels.plus,
      },
      {
        id: "minus",
        template: "-",
        displayHtml: renderButtonSymbol("-"),
        label: UI_TEXT.mathToolbar.labels.minus,
      },
      {
        id: "meters",
        template: "\\text{ m}",
        displayHtml: renderButtonSymbol("\\text{m}"),
        label: UI_TEXT.mathToolbar.labels.meters,
      },
    ],
  },
];

export interface MathToolbarProps {
  readonly activeFieldRef: RefObject<MathfieldElement | null>;
  readonly accent: "red" | "amber";
  readonly disabled?: boolean;
}

export function MathToolbar({
  activeFieldRef,
  accent,
  disabled = false,
}: MathToolbarProps) {
  const { t } = useLanguage();
  const [noFieldPrompt, setNoFieldPrompt] = useState(false);

  useEffect(() => {
    if (!noFieldPrompt) {
      return;
    }
    const timerId = window.setTimeout(() => setNoFieldPrompt(false), 2500);
    return () => window.clearTimeout(timerId);
  }, [noFieldPrompt]);

  function handleInsert(template: string) {
    if (disabled) {
      return;
    }
    const field = activeFieldRef.current;
    if (!field || !field.isConnected) {
      setNoFieldPrompt(true);
      return;
    }

    if (document.activeElement !== field) {
      field.focus();
    }
    field.executeCommand(["insert", template]);
    field.dispatchEvent(new Event("input", { bubbles: true }));
    setNoFieldPrompt(false);
  }

  const containerBorder =
    accent === "red"
      ? "border-[var(--flagpole-border-strong)]"
      : "border-[var(--building-border-strong)]";
  const buttonHover =
    accent === "red"
      ? "hover:border-[var(--flagpole)] hover:bg-[var(--flagpole-soft)]"
      : "hover:border-[var(--building)] hover:bg-[var(--building-soft)]";

  return (
    <div
      className={`sticky top-0 z-20 rounded-2xl border-2 bg-white/95 p-3 shadow-md backdrop-blur-xs sm:p-4 ${containerBorder}`}
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <BilingualText
          mode="inline"
          en={UI_TEXT.mathToolbar.title.en}
          vi={UI_TEXT.mathToolbar.title.vi}
          tone={accent === "red" ? "flagpole" : "building"}
          className="text-xs uppercase tracking-wide sm:text-sm"
        />

        {noFieldPrompt ? (
          <span
            role="status"
            className="rounded-lg border border-[#FCD34D] bg-[#FFFBEB] px-2.5 py-1 text-xs text-[#78350F]"
          >
            <BilingualText
              mode="inline"
              en={UI_TEXT.mathToolbar.noFieldWarning.en}
              vi={UI_TEXT.mathToolbar.noFieldWarning.vi}
              tone="amber"
            />
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-start lg:gap-4">
        {TOOLBAR_GROUPS.map((group) => (
          <div key={group.id} className="space-y-1">
            <BilingualText
              mode="inline"
              en={group.title.en}
              vi={group.title.vi}
              className="block text-[11px] text-[var(--muted)]"
            />
            <div className="flex flex-wrap gap-1.5">
              {group.buttons.map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  disabled={disabled}
                  title={t(btn.label.en, btn.label.vi)}
                  aria-label={t(btn.label.en, btn.label.vi)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => handleInsert(btn.template)}
                  className={`inline-flex min-h-[42px] min-w-[44px] items-center justify-center rounded-xl border-2 border-[var(--border)] bg-[var(--page-bg)] px-2.5 py-1.5 text-base font-semibold text-[var(--text)] shadow-2xs transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${buttonHover}`}
                >
                  <span dangerouslySetInnerHTML={{ __html: btn.displayHtml }} />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-2.5 border-t border-[var(--border)] pt-2 text-xs text-[var(--muted)]">
        <BilingualText
          mode="inline"
          en={UI_TEXT.mathToolbar.hint.en}
          vi={UI_TEXT.mathToolbar.hint.vi}
        />
      </p>
    </div>
  );
}
