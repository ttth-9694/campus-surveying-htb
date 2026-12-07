"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BilingualText } from "@/components/BilingualText";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  LockIcon,
} from "@/components/ProjectIcons";
import { PROJECTS } from "@/lib/constants";
import { UI_TEXT, type BilingualString } from "@/lib/i18n";
import { isTransientNetworkError } from "@/hooks/useSessionSync";
import { parseNumericInput, updateGroupTab1 } from "@/lib/sessionService";
import type { GroupId, ProjectId, Tab1FieldData } from "@/types/surveying";

type SaveStatus = "idle" | "saving" | "saved" | "local" | "locked" | "error";

export interface Tab1FieldDataProps {
  readonly roomCode: string;
  readonly groupId: GroupId;
  readonly project: ProjectId;
  readonly data: Tab1FieldData;
  readonly isReadOnly: boolean;
  readonly canSync: boolean;
  readonly onDraftChange?: (draft: Tab1FieldData) => void;
  readonly onSynced?: () => void;
  readonly registerFlush?: (flush: () => Promise<void>) => void;
}

export function Tab1FieldDataForm({
  roomCode,
  groupId,
  project,
  data,
  isReadOnly,
  canSync,
  onDraftChange,
  onSynced,
  registerFlush,
}: Tab1FieldDataProps) {
  const { t } = useLanguage();
  const [localDraft, setLocalDraft] = useState<Tab1FieldData | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");

  const debounceTimerRef = useRef<number | null>(null);
  const saveVersionRef = useRef(0);
  const latestPendingRef = useRef<Tab1FieldData | null>(null);

  const current = isReadOnly ? data : (localDraft ?? data);
  const theme = PROJECTS[project].theme;

  const commitDraft = useCallback(
    async (draftToSave: Tab1FieldData, version: number) => {
      if (!canSync) {
        if (saveVersionRef.current === version) {
          setSaveStatus("local");
        }
        return;
      }

      const result = await updateGroupTab1(roomCode, groupId, draftToSave);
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

  function updateField(field: keyof Tab1FieldData, value: string) {
    if (isReadOnly) {
      return;
    }
    const nextDraft: Tab1FieldData = {
      ...current,
      [field]: value,
    };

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
    }, 500);
  }

  // Non-blocking field validation matching computeGroupProgress
  const h0Num = parseNumericInput(current.h0);
  const bcNum = parseNumericInput(current.bc);
  const betaNum = parseNumericInput(current.beta);
  const alphaNum = parseNumericInput(current.alpha);

  const h0Error =
    current.h0.trim().length > 0 && (h0Num === null || h0Num <= 0)
      ? UI_TEXT.tab1.errPositiveLength
      : null;

  const bcError =
    current.bc.trim().length > 0 && (bcNum === null || bcNum <= 0)
      ? UI_TEXT.tab1.errPositiveLength
      : null;

  const betaError =
    current.beta.trim().length > 0 &&
    (betaNum === null || betaNum <= 0 || betaNum >= 90)
      ? UI_TEXT.tab1.errAngleRange
      : null;

  const alphaError =
    current.alpha.trim().length > 0 &&
    (alphaNum === null || alphaNum <= 0 || alphaNum >= 90)
      ? UI_TEXT.tab1.errAngleRange
      : null;

  const anglesBothValidRange =
    betaNum !== null &&
    betaNum > 0 &&
    betaNum < 90 &&
    alphaNum !== null &&
    alphaNum > 0 &&
    alphaNum < 90;

  const alphaOrderError =
    anglesBothValidRange && alphaNum <= betaNum
      ? UI_TEXT.tab1.errAlphaOrder
      : null;

  const isCompleteValid =
    h0Num !== null &&
    h0Num > 0 &&
    bcNum !== null &&
    bcNum > 0 &&
    anglesBothValidRange &&
    alphaNum > betaNum;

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

  const measurementRows: readonly {
    readonly key: "h0" | "bc" | "beta" | "alpha";
    readonly symbol: string;
    readonly unit: string;
    readonly placeholder: string;
    readonly label: BilingualString;
    readonly extraNote?: BilingualString;
    readonly error: BilingualString | null;
  }[] = [
    {
      key: "h0",
      symbol: "h₀",
      unit: "m",
      placeholder: "1.50",
      label: UI_TEXT.tab1.h0Label,
      error: h0Error,
    },
    {
      key: "bc",
      symbol: "BC",
      unit: "m",
      placeholder: "10.0",
      label: UI_TEXT.tab1.bcLabel,
      error: bcError,
    },
    {
      key: "beta",
      symbol: "β",
      unit: "°",
      placeholder: "32",
      label: UI_TEXT.tab1.betaLabel,
      error: betaError,
    },
    {
      key: "alpha",
      symbol: "α",
      unit: "°",
      placeholder: "48",
      label: UI_TEXT.tab1.alphaLabel,
      extraNote: UI_TEXT.tab1.alphaNote,
      error: alphaError,
    },
  ];

  return (
    <section className="overflow-hidden rounded-2xl border-2 border-[var(--border)] bg-[var(--card-bg)] shadow-sm">
      <div className={`h-1.5 w-full ${theme.accentBar}`} />

      <div className="space-y-5 p-5 sm:p-6">
        {/* Section Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${theme.iconBg} ${theme.iconText}`}
            >
              <ClipboardListIcon className="h-5 w-5" />
            </span>
            <div className="space-y-0.5">
              <BilingualText
                as="h2"
                en={UI_TEXT.tab1.heading.en}
                vi={UI_TEXT.tab1.heading.vi}
                tone={theme.subtitleTone}
                className="text-lg sm:text-xl"
                enClassName={`font-extrabold ${theme.headingText}`}
              />
              <BilingualText
                as="p"
                en={UI_TEXT.tab1.subheading.en}
                vi={UI_TEXT.tab1.subheading.vi}
                className="text-xs sm:text-sm"
                enClassName="font-medium text-[var(--muted)]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Valid/Complete Indicator */}
            {isCompleteValid ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--sync-border)] bg-[var(--sync-soft)] px-2.5 py-1 text-xs font-bold text-[var(--sync-text)]">
                <CheckCircleIcon className="h-4 w-4 text-[var(--sync)]" />
                <BilingualText
                  mode="inline"
                  en={UI_TEXT.tab1.validComplete.en}
                  vi={UI_TEXT.tab1.validComplete.vi}
                  tone="emerald"
                />
              </span>
            ) : (
              <span className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs text-[var(--muted)]">
                <BilingualText
                  mode="inline"
                  en={UI_TEXT.tab1.incompleteBadge.en}
                  vi={UI_TEXT.tab1.incompleteBadge.vi}
                />
              </span>
            )}

            {/* Save Status Pill */}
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
        </div>

        {/* Cross-field Angle Order Warning */}
        {alphaOrderError ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border-2 border-[#FCA5A5] bg-[#FEF2F2] p-3.5 text-[#7F1D1D]"
          >
            <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]" />
            <BilingualText
              en={alphaOrderError.en}
              vi={alphaOrderError.vi}
              tone="danger"
              className="text-sm"
            />
          </div>
        ) : null}

        {/* Measurement Rows */}
        <div className="space-y-3.5">
          {measurementRows.map((row) => {
            const inputId = `tab1-input-${row.key}`;
            const hasError =
              row.error !== null ||
              (alphaOrderError !== null &&
                (row.key === "alpha" || row.key === "beta"));

            return (
              <div
                key={row.key}
                className={`rounded-2xl border-2 p-4 transition ${
                  hasError
                    ? "border-[#FCA5A5] bg-[#FEF2F2]/40"
                    : "border-[var(--border)] bg-[var(--page-bg)]"
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3 sm:max-w-[65%]">
                    <span
                      className={`mt-0.5 inline-flex h-10 w-12 shrink-0 items-center justify-center rounded-xl border font-mono text-base font-extrabold ${theme.badgeBg}`}
                    >
                      {row.symbol}
                    </span>

                    <div className="space-y-1">
                      <BilingualText
                        as="label"
                        htmlFor={inputId}
                        en={row.label.en}
                        vi={row.label.vi}
                        className="text-sm sm:text-base"
                        enClassName="font-bold text-[var(--text)]"
                      />
                      {row.extraNote ? (
                        <p className="inline-block rounded-md border border-[#FCD34D] bg-[#FFFBEB] px-2 py-0.5 text-xs">
                          <BilingualText
                            mode="inline"
                            en={row.extraNote.en}
                            vi={row.extraNote.vi}
                            tone="amber"
                          />
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:w-48 sm:shrink-0">
                    <input
                      id={inputId}
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      readOnly={isReadOnly}
                      aria-invalid={hasError}
                      placeholder={row.placeholder}
                      value={current[row.key]}
                      onChange={(event) =>
                        updateField(row.key, event.target.value)
                      }
                      className={`min-w-0 flex-1 rounded-xl border-2 px-3.5 py-2.5 text-right font-mono text-xl font-extrabold focus:outline-none ${
                        isReadOnly
                          ? "cursor-not-allowed border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)]"
                          : hasError
                            ? "border-[#B91C1C] bg-white text-[#7F1D1D] focus:ring-2 focus:ring-[#FCA5A5]/30"
                            : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)] focus:border-[var(--text)] focus:ring-2 focus:ring-[var(--border-strong)]"
                      }`}
                    />
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--border)] bg-[var(--card-bg)] font-mono text-base font-extrabold text-[var(--text)]">
                      {row.unit}
                    </span>
                  </div>
                </div>

                {row.error ? (
                  <p className="mt-2 text-xs">
                    <BilingualText
                      mode="inline"
                      en={row.error.en}
                      vi={row.error.vi}
                      tone="danger"
                    />
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>

        {/* Field Observations Note */}
        <div className="space-y-1.5">
          <BilingualText
            as="label"
            htmlFor="tab1-input-note"
            mode="inline"
            en={UI_TEXT.tab1.noteLabel.en}
            vi={UI_TEXT.tab1.noteLabel.vi}
            className="text-sm sm:text-base"
          />
          <textarea
            id="tab1-input-note"
            rows={3}
            readOnly={isReadOnly}
            placeholder={t(
              UI_TEXT.tab1.notePlaceholder.en,
              UI_TEXT.tab1.notePlaceholder.vi
            )}
            value={current.note}
            onChange={(event) => updateField("note", event.target.value)}
            className={`w-full rounded-xl border-2 px-4 py-3 text-sm sm:text-base focus:outline-none ${
              isReadOnly
                ? "cursor-not-allowed border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)]"
                : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)] focus:border-[var(--text)] focus:ring-2 focus:ring-[var(--border-strong)]"
            }`}
          />
        </div>
      </div>
    </section>
  );
}
