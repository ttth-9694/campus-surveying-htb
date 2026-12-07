"use client";

import type { MathfieldElement } from "mathlive";
import { useCallback, useEffect, useRef, useState } from "react";
import { BilingualText } from "@/components/BilingualText";
import { useLanguage } from "@/contexts/LanguageContext";
import { MathInputField } from "@/components/MathInputField";
import {
  AlertTriangleIcon,
  CalculatorIcon,
  LockIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/ProjectIcons";
import { MathToolbar } from "@/components/student/MathToolbar";
import { PROJECTS } from "@/lib/constants";
import { UI_TEXT, type BilingualString } from "@/lib/i18n";
import { isTransientNetworkError } from "@/hooks/useSessionSync";
import { parseNumericInput, updateGroupTab3 } from "@/lib/sessionService";
import type {
  GroupId,
  ProjectId,
  SolutionLine,
  Tab1FieldData,
  Tab3SolutionData,
} from "@/types/surveying";

type SaveStatus = "idle" | "saving" | "saved" | "local" | "locked" | "error";

type StepKey =
  | "step1Angles"
  | "step2LawOfSines"
  | "step3EyeHeight"
  | "step4TotalHeight";

interface StepConfig {
  readonly key: StepKey;
  readonly number: number;
  readonly title: BilingualString;
}

const SOLUTION_STEPS: readonly StepConfig[] = [
  { key: "step1Angles", number: 1, title: UI_TEXT.tab3.step1Title },
  { key: "step2LawOfSines", number: 2, title: UI_TEXT.tab3.step2Title },
  { key: "step3EyeHeight", number: 3, title: UI_TEXT.tab3.step3Title },
  { key: "step4TotalHeight", number: 4, title: UI_TEXT.tab3.step4Title },
] as const;

function ensureAtLeastOneLine(
  lines: readonly SolutionLine[],
  stepKey: StepKey
): SolutionLine[] {
  if (lines.length > 0) {
    return lines.map((line) => ({ ...line }));
  }
  return [
    {
      id: `${stepKey}-default`,
      caption: "",
      latex: "",
    },
  ];
}

function createLineId(stepKey: StepKey): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${stepKey}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${stepKey}-${Date.now()}-${Math.floor(Math.random() * 10_000)}`;
}

export interface Tab3SolutionProps {
  readonly roomCode: string;
  readonly groupId: GroupId;
  readonly project: ProjectId;
  readonly data: Tab3SolutionData;
  readonly fieldData: Tab1FieldData;
  readonly isReadOnly: boolean;
  readonly canSync: boolean;
  readonly onDraftChange?: (draft: Tab3SolutionData) => void;
  readonly onSynced?: () => void;
  readonly registerFlush?: (flush: () => Promise<void>) => void;
}

export function Tab3SolutionForm({
  roomCode,
  groupId,
  project,
  data,
  fieldData,
  isReadOnly,
  canSync,
  onDraftChange,
  onSynced,
  registerFlush,
}: Tab3SolutionProps) {
  const { t } = useLanguage();
  const [localDraft, setLocalDraft] = useState<Tab3SolutionData | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [activeLineId, setActiveLineId] = useState<string | null>(null);

  const activeFieldRef = useRef<MathfieldElement | null>(null);
  const debounceTimerRef = useRef<number | null>(null);
  const saveVersionRef = useRef(0);
  const latestPendingRef = useRef<Tab3SolutionData | null>(null);

  const current = isReadOnly ? data : (localDraft ?? data);
  const theme = PROJECTS[project].theme;
  const accent = project === "flagpole" ? "red" : "amber";

  const commitDraft = useCallback(
    async (draftToSave: Tab3SolutionData, version: number) => {
      if (!canSync) {
        if (saveVersionRef.current === version) {
          setSaveStatus("local");
        }
        return;
      }

      const result = await updateGroupTab3(roomCode, groupId, draftToSave);
      if (saveVersionRef.current !== version) {
        return;
      }

      if (result.ok) {
        latestPendingRef.current = null;
        setSaveStatus("saved");
        setLocalDraft(null);
        onSynced?.();
      } else if (result.reason === "not_configured") {
        setSaveStatus("local");
      } else if (result.reason === "locked") {
        latestPendingRef.current = null;
        setSaveStatus("locked");
        setLocalDraft(null);
      } else {
        const offlineOrTransient =
          (typeof navigator !== "undefined" && !navigator.onLine) ||
          isTransientNetworkError(result.message);
        setSaveStatus(offlineOrTransient ? "local" : "error");
      }
    },
    [canSync, groupId, onSynced, roomCode]
  );

  const flush = useCallback(async () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const pending = latestPendingRef.current;
    if (!pending || isReadOnly || !canSync) {
      return;
    }
    setSaveStatus("saving");
    await commitDraft(pending, saveVersionRef.current);
  }, [canSync, commitDraft, isReadOnly]);

  useEffect(() => {
    registerFlush?.(flush);
  }, [flush, registerFlush]);

  useEffect(() => {
    if (isReadOnly && debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
      latestPendingRef.current = null;
    }
  }, [isReadOnly]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  function scheduleSave(nextDraft: Tab3SolutionData) {
    if (isReadOnly) {
      return;
    }
    setLocalDraft(nextDraft);
    latestPendingRef.current = nextDraft;
    onDraftChange?.(nextDraft);

    saveVersionRef.current += 1;
    const version = saveVersionRef.current;

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }

    if (!canSync) {
      setSaveStatus("local");
      return;
    }

    setSaveStatus("saving");
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void commitDraft(nextDraft, version);
    }, 600);
  }

  function handleLineChange(
    stepKey: StepKey,
    lineId: string,
    patch: Partial<Pick<SolutionLine, "caption" | "latex">>
  ) {
    const baseLines = ensureAtLeastOneLine(current[stepKey], stepKey);
    const nextLines = baseLines.map((line) =>
      line.id === lineId ? { ...line, ...patch } : line
    );
    scheduleSave({
      ...current,
      [stepKey]: nextLines,
    });
  }

  function handleAddLine(stepKey: StepKey) {
    if (isReadOnly) {
      return;
    }
    const baseLines = ensureAtLeastOneLine(current[stepKey], stepKey);
    const nextLines: SolutionLine[] = [
      ...baseLines,
      { id: createLineId(stepKey), caption: "", latex: "" },
    ];
    scheduleSave({
      ...current,
      [stepKey]: nextLines,
    });
  }

  function handleDeleteLine(stepKey: StepKey, lineId: string) {
    if (isReadOnly) {
      return;
    }
    const baseLines = ensureAtLeastOneLine(current[stepKey], stepKey);
    if (baseLines.length <= 1) {
      return;
    }
    if (activeLineId === lineId) {
      activeFieldRef.current = null;
      setActiveLineId(null);
    }
    const nextLines = baseLines.filter((line) => line.id !== lineId);
    scheduleSave({
      ...current,
      [stepKey]: nextLines,
    });
  }

  function handleFinalHeightChange(value: string) {
    scheduleSave({
      ...current,
      finalHeightMeters: value,
    });
  }

  const finalHeightNum = parseNumericInput(current.finalHeightMeters);
  const finalHeightError =
    current.finalHeightMeters.trim().length > 0 &&
    (finalHeightNum === null || finalHeightNum <= 0)
      ? UI_TEXT.tab3.finalHeightError
      : null;

  const effectiveSaveStatus: SaveStatus = isReadOnly
    ? "locked"
    : saveStatus;
  const saveLabel = UI_TEXT.saveStatus[effectiveSaveStatus];

  const saveBadgeStyle =
    effectiveSaveStatus === "saved"
      ? "border-[var(--sync-border)] bg-[var(--sync-soft)] text-[var(--sync-text)]"
      : effectiveSaveStatus === "saving"
        ? "border-[var(--border-strong)] bg-[var(--page-bg)] text-[var(--text)]"
        : effectiveSaveStatus === "error"
          ? "border-[#FCA5A5] bg-[#FEF2F2] text-[#7F1D1D]"
          : effectiveSaveStatus === "locked" || effectiveSaveStatus === "local"
            ? "border-[#FCD34D] bg-[#FFFBEB] text-[#78350F]"
            : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)]";

  const conclusionText =
    project === "flagpole"
      ? UI_TEXT.tab3.conclusionFlagpole
      : UI_TEXT.tab3.conclusionBuilding;

  const quickStats = [
    { symbol: "h₀", value: fieldData.h0.trim(), unit: "m" },
    { symbol: "BC", value: fieldData.bc.trim(), unit: "m" },
    { symbol: "β", value: fieldData.beta.trim(), unit: "°" },
    { symbol: "α", value: fieldData.alpha.trim(), unit: "°" },
  ] as const;

  return (
    <section className="space-y-4">
      {/* Header & Quick Data Strip */}
      <div className="overflow-hidden rounded-2xl border-2 border-[var(--border)] bg-[var(--card-bg)] shadow-sm">
        <div className={`h-1.5 w-full ${theme.accentBar}`} />

        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span
                className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${theme.iconBg} ${theme.iconText}`}
              >
                <CalculatorIcon className="h-5 w-5" />
              </span>
              <div className="space-y-0.5">
                <BilingualText
                  as="h2"
                  en={UI_TEXT.tab3.heading.en}
                  vi={UI_TEXT.tab3.heading.vi}
                  tone={theme.subtitleTone}
                  className="text-lg sm:text-xl"
                  enClassName={`font-extrabold ${theme.headingText}`}
                />
                <BilingualText
                  as="p"
                  en={UI_TEXT.tab3.subheading.en}
                  vi={UI_TEXT.tab3.subheading.vi}
                  className="text-xs sm:text-sm"
                  enClassName="font-medium text-[var(--muted)]"
                />
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${saveBadgeStyle}`}
            >
              {effectiveSaveStatus === "locked" ? (
                <LockIcon className="h-3.5 w-3.5" />
              ) : null}
              <BilingualText
                mode="inline"
                en={saveLabel.en}
                vi={saveLabel.vi}
                tone={
                  effectiveSaveStatus === "saved"
                    ? "emerald"
                    : effectiveSaveStatus === "error"
                      ? "danger"
                      : effectiveSaveStatus === "locked" ||
                          effectiveSaveStatus === "local"
                        ? "amber"
                        : "default"
                }
              />
            </span>
          </div>

          {/* Recorded Field Data Quick Reference */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--page-bg)] px-3.5 py-2.5">
            <BilingualText
              mode="inline"
              en={UI_TEXT.tab3.quickDataTitle.en}
              vi={UI_TEXT.tab3.quickDataTitle.vi}
              className="mr-1 text-xs text-[var(--muted)]"
            />
            {quickStats.map((stat) => (
              <span
                key={stat.symbol}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card-bg)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--text)]"
              >
                <span className="text-[var(--muted)]">{stat.symbol} =</span>
                <span>{stat.value.length > 0 ? `${stat.value}${stat.unit}` : "—"}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Sticky MathType-style Toolbar */}
      {!isReadOnly ? (
        <MathToolbar activeFieldRef={activeFieldRef} accent={accent} />
      ) : null}

      {/* 4 Structured Solution Steps */}
      <div className="space-y-4">
        {SOLUTION_STEPS.map((step) => {
          const lines = ensureAtLeastOneLine(current[step.key], step.key);

          return (
            <div
              key={step.key}
              className="rounded-2xl border-2 border-[var(--border)] bg-[var(--card-bg)] p-4 shadow-xs sm:p-5"
            >
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                <div className="flex items-start gap-3">
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono text-sm font-extrabold ${theme.badgeBg}`}
                  >
                    {step.number}
                  </span>
                  <BilingualText
                    as="h3"
                    en={step.title.en}
                    vi={step.title.vi}
                    tone={theme.subtitleTone}
                    className="text-sm sm:text-base"
                    enClassName={`font-extrabold ${theme.headingText}`}
                  />
                </div>
              </div>

              <div className="space-y-3">
                {lines.map((line, index) => (
                  <div
                    key={line.id}
                    className="flex flex-col gap-2 rounded-xl border border-[var(--border)] bg-[var(--page-bg)] p-2.5 sm:flex-row sm:items-center"
                  >
                    <input
                      type="text"
                      readOnly={isReadOnly}
                      aria-label={t(
                        `${step.title.en} line ${index + 1} note`,
                        `${step.title.vi} dòng ${index + 1} ghi chú`
                      )}
                      placeholder={t(
                        UI_TEXT.tab3.captionPlaceholder.en,
                        UI_TEXT.tab3.captionPlaceholder.vi
                      )}
                      value={line.caption}
                      onChange={(event) =>
                        handleLineChange(step.key, line.id, {
                          caption: event.target.value,
                        })
                      }
                      className={`w-full rounded-xl border-2 px-3 py-2.5 text-sm font-medium focus:outline-none sm:w-52 sm:shrink-0 ${
                        isReadOnly
                          ? "cursor-not-allowed border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)]"
                          : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)] focus:border-[var(--text)] focus:ring-2 focus:ring-[var(--border-strong)]"
                      }`}
                    />

                    <div className="min-w-0 flex-1">
                      <MathInputField
                        value={line.latex}
                        readOnly={isReadOnly}
                        accent={accent}
                        isActive={activeLineId === line.id}
                        placeholder={UI_TEXT.tab3.formulaPlaceholder.en}
                        placeholderVi={UI_TEXT.tab3.formulaPlaceholder.vi}
                        ariaLabel={t(
                          `${step.title.en} formula ${index + 1}`,
                          `${step.title.vi} công thức ${index + 1}`
                        )}
                        onFocusField={(mf) => {
                          activeFieldRef.current = mf;
                          setActiveLineId(line.id);
                        }}
                        onChange={(latex) =>
                          handleLineChange(step.key, line.id, { latex })
                        }
                      />
                    </div>

                    {!isReadOnly && lines.length > 1 ? (
                      <button
                        type="button"
                        title={t(
                          UI_TEXT.tab3.deleteLine.en,
                          UI_TEXT.tab3.deleteLine.vi
                        )}
                        aria-label={t(
                          UI_TEXT.tab3.deleteLine.en,
                          UI_TEXT.tab3.deleteLine.vi
                        )}
                        onClick={() => handleDeleteLine(step.key, line.id)}
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center self-end rounded-xl border-2 border-[var(--border)] bg-[var(--card-bg)] text-[var(--muted)] transition hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#B91C1C] sm:self-center"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>

              {!isReadOnly ? (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => handleAddLine(step.key)}
                    className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[var(--border)] bg-[var(--page-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--muted)] hover:bg-[var(--card-bg)]"
                  >
                    <PlusIcon className="h-4 w-4 shrink-0" />
                    <BilingualText
                      mode="inline"
                      en={UI_TEXT.tab3.addLine.en}
                      vi={UI_TEXT.tab3.addLine.vi}
                    />
                  </button>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Final Conclusion Card */}
      <div
        className={`rounded-2xl border-2 p-5 shadow-sm sm:p-6 ${theme.cardBorderSelected} ${theme.cardBgSelected}`}
      >
        <div className="space-y-4">
          <BilingualText
            as="h3"
            mode="inline"
            en={UI_TEXT.tab3.conclusionTitle.en}
            vi={UI_TEXT.tab3.conclusionTitle.vi}
            tone={theme.subtitleTone}
            className="text-base uppercase tracking-wide sm:text-lg"
            enClassName={`font-extrabold ${theme.headingText}`}
          />

          <div className="flex flex-col gap-3 rounded-xl border-2 border-[var(--border)] bg-[var(--card-bg)] p-4 sm:flex-row sm:items-center sm:justify-between">
            <BilingualText
              as="label"
              htmlFor="tab3-final-height"
              en={conclusionText.en}
              vi={conclusionText.vi}
              className="text-sm sm:text-base"
              enClassName="font-bold text-[var(--text)]"
            />

            <div className="flex items-center gap-2 sm:w-52 sm:shrink-0">
              <span className="font-mono text-base font-extrabold text-[var(--muted)]">
                h ≈
              </span>
              <input
                id="tab3-final-height"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                readOnly={isReadOnly}
                aria-invalid={finalHeightError !== null}
                placeholder="12.45"
                value={current.finalHeightMeters}
                onChange={(event) =>
                  handleFinalHeightChange(event.target.value)
                }
                className={`min-w-0 flex-1 rounded-xl border-2 px-3.5 py-2.5 text-right font-mono text-xl font-black focus:outline-none ${
                  isReadOnly
                    ? "cursor-not-allowed border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)]"
                    : finalHeightError !== null
                      ? "border-[#B91C1C] bg-white text-[#7F1D1D] focus:ring-2 focus:ring-[#FCA5A5]/30"
                      : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)] focus:border-[var(--text)] focus:ring-2 focus:ring-[var(--border-strong)]"
                }`}
              />
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--border)] bg-[var(--page-bg)] font-mono text-base font-extrabold text-[var(--text)]">
                m
              </span>
            </div>
          </div>

          {finalHeightError ? (
            <div
              role="alert"
              className="flex items-center gap-2 text-xs text-[#7F1D1D]"
            >
              <AlertTriangleIcon className="h-4 w-4 shrink-0 text-[#B91C1C]" />
              <BilingualText
                mode="inline"
                en={finalHeightError.en}
                vi={finalHeightError.vi}
                tone="danger"
              />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
