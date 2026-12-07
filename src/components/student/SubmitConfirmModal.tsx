"use client";

import { useEffect } from "react";
import { BilingualText } from "@/components/BilingualText";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  CloseIcon,
  LockIcon,
  SendIcon,
} from "@/components/ProjectIcons";
import { PROJECTS } from "@/lib/constants";
import { UI_TEXT } from "@/lib/i18n";
import type { GroupProgress, ProjectId } from "@/types/surveying";

export interface SubmitConfirmModalProps {
  readonly open: boolean;
  readonly project: ProjectId;
  readonly progress: GroupProgress;
  readonly isSubmitting: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

export function SubmitConfirmModal({
  open,
  project,
  progress,
  isSubmitting,
  onConfirm,
  onCancel,
}: SubmitConfirmModalProps) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!open || isSubmitting) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isSubmitting, onCancel]);

  if (!open) {
    return null;
  }

  const theme = PROJECTS[project].theme;
  const allTabsComplete =
    progress.tab1Done && progress.tab2Done && progress.tab3Done;

  const checklistItems = [
    {
      key: "tab1",
      label: UI_TEXT.studentTabs.tab1Title,
      done: progress.tab1Done,
    },
    {
      key: "tab2",
      label: UI_TEXT.studentTabs.tab2Title,
      done: progress.tab2Done,
    },
    {
      key: "tab3",
      label: UI_TEXT.studentTabs.tab3Title,
      done: progress.tab3Done,
    },
  ] as const;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/60 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!isSubmitting) {
          onCancel();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="submit-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-2xl border-2 border-[var(--border)] bg-[var(--card-bg)] shadow-xl"
      >
        <div className={`h-2 w-full ${theme.accentBar}`} />

        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div id="submit-modal-title">
              <BilingualText
                as="h2"
                en={UI_TEXT.submitModal.title.en}
                vi={UI_TEXT.submitModal.title.vi}
                tone={theme.subtitleTone}
                className="text-lg sm:text-xl"
                enClassName={`font-extrabold ${theme.headingText}`}
              />
            </div>

            <button
              type="button"
              disabled={isSubmitting}
              aria-label={t(
                UI_TEXT.submitModal.cancelBtn.en,
                UI_TEXT.submitModal.cancelBtn.vi
              )}
              onClick={onCancel}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--page-bg)] text-[var(--muted)] transition hover:bg-[var(--border)] disabled:opacity-50"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          <BilingualText
            as="p"
            en={UI_TEXT.submitModal.body.en}
            vi={UI_TEXT.submitModal.body.vi}
            className="text-sm sm:text-base"
            enClassName="font-semibold text-[var(--text)]"
          />

          {/* 3-Step Checklist */}
          <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--page-bg)] p-3.5">
            {checklistItems.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-2 text-xs sm:text-sm"
              >
                <BilingualText
                  mode="inline"
                  en={item.label.en}
                  vi={item.label.vi}
                />
                {item.done ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[var(--sync-border)] bg-[var(--sync-pill)] px-2 py-0.5 text-[11px] font-bold text-[var(--sync-text)]">
                    <CheckCircleIcon className="h-3.5 w-3.5 text-[var(--sync)]" />
                    <BilingualText
                      mode="inline"
                      en={UI_TEXT.sync.statusCompleted.en}
                      vi={UI_TEXT.sync.statusCompleted.vi}
                      tone="emerald"
                    />
                  </span>
                ) : (
                  <span className="rounded-md border border-[var(--border)] bg-[var(--card-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)]">
                    <BilingualText
                      mode="inline"
                      en={UI_TEXT.submitModal.incompleteStepBadge.en}
                      vi={UI_TEXT.submitModal.incompleteStepBadge.vi}
                    />
                  </span>
                )}
              </div>
            ))}
          </div>

          {!allTabsComplete ? (
            <div className="flex items-start gap-2.5 rounded-xl border-2 border-[#FCD34D] bg-[#FFFBEB] p-3 text-xs sm:text-sm">
              <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]" />
              <BilingualText
                en={UI_TEXT.submitModal.incompleteWarning.en}
                vi={UI_TEXT.submitModal.incompleteWarning.vi}
                tone="amber"
              />
            </div>
          ) : null}

          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--page-bg)] p-3 text-xs">
            <LockIcon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--muted)]" />
            <BilingualText
              en={UI_TEXT.submitModal.lockWarning.en}
              vi={UI_TEXT.submitModal.lockWarning.vi}
            />
          </div>

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onCancel}
              className="inline-flex items-center justify-center rounded-xl border-2 border-[var(--border)] bg-[var(--card-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--surface-subtle)] disabled:opacity-50 sm:text-sm"
            >
              <BilingualText
                mode="inline"
                en={UI_TEXT.submitModal.cancelBtn.en}
                vi={UI_TEXT.submitModal.cancelBtn.vi}
              />
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={onConfirm}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-sm transition disabled:opacity-60 sm:text-sm ${theme.buttonBg}`}
            >
              <SendIcon className="h-4 w-4 shrink-0" />
              <BilingualText
                mode="inline"
                en={
                  isSubmitting
                    ? UI_TEXT.studentSync.submittingBtn.en
                    : UI_TEXT.submitModal.confirmBtn.en
                }
                vi={
                  isSubmitting
                    ? UI_TEXT.studentSync.submittingBtn.vi
                    : UI_TEXT.submitModal.confirmBtn.vi
                }
                tone="onDark"
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
