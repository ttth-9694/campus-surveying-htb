"use client";

import { useEffect } from "react";
import { BilingualText } from "@/components/BilingualText";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  AlertTriangleIcon,
  CloseIcon,
  TrashIcon,
} from "@/components/ProjectIcons";
import { UI_TEXT } from "@/lib/i18n";

export interface ResetRoomModalProps {
  readonly open: boolean;
  readonly isResetting: boolean;
  readonly onConfirm: () => void;
  readonly onClose: () => void;
}

export function ResetRoomModal({
  open,
  isResetting,
  onConfirm,
  onClose,
}: ResetRoomModalProps) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!open || isResetting) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isResetting, onClose, open]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/60 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!isResetting) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-room-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-2xl border-2 border-[#FCA5A5] bg-white shadow-2xl"
      >
        <div className="h-2 w-full bg-[#B91C1C]" />

        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#B91C1C]">
                <AlertTriangleIcon className="h-5 w-5" />
              </span>
              <div>
                <h2
                  id="reset-room-title"
                  className="text-lg font-extrabold text-[var(--text)]"
                >
                  <BilingualText
                    en={UI_TEXT.resetRoomModal.title.en}
                    vi={UI_TEXT.resetRoomModal.title.vi}
                    tone="danger"
                  />
                </h2>
                <BilingualText
                  className="mt-1"
                  enClassName="text-xs font-medium text-[var(--muted)]"
                  viClassName="text-[11px] italic text-[var(--muted)]"
                  en={UI_TEXT.resetRoomModal.subtitle.en}
                  vi={UI_TEXT.resetRoomModal.subtitle.vi}
                />
              </div>
            </div>

            <button
              type="button"
              disabled={isResetting}
              onClick={onClose}
              aria-label={t(
                UI_TEXT.resetRoomModal.cancelBtn.en,
                UI_TEXT.resetRoomModal.cancelBtn.vi
              )}
              className="rounded-lg border border-[var(--border)] p-2 text-[var(--muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text)] disabled:opacity-50"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          <ul className="space-y-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2]/70 p-4">
            {UI_TEXT.resetRoomModal.warningItems.map((item) => (
              <li key={item.en} className="flex items-start gap-2 text-xs">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B91C1C]"
                />
                <BilingualText
                  enClassName="font-semibold text-[var(--text)]"
                  viClassName="text-[11px] italic text-[var(--muted)]"
                  en={item.en}
                  vi={item.vi}
                />
              </li>
            ))}
          </ul>

          <BilingualText
            enClassName="text-xs font-bold text-[#B91C1C]"
            viClassName="text-[11px] italic text-[#B91C1C]"
            en={UI_TEXT.resetRoomModal.irreversible.en}
            vi={UI_TEXT.resetRoomModal.irreversible.vi}
          />

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border)] pt-4">
            <button
              type="button"
              disabled={isResetting}
              onClick={onClose}
              className="rounded-xl border border-[var(--border)] bg-[var(--card-bg)] px-4 py-2 text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--surface-subtle)] disabled:opacity-50"
            >
              <BilingualText
                mode="inline"
                en={UI_TEXT.resetRoomModal.cancelBtn.en}
                vi={UI_TEXT.resetRoomModal.cancelBtn.vi}
              />
            </button>

            <button
              type="button"
              disabled={isResetting}
              onClick={onConfirm}
              className="inline-flex items-center gap-2 rounded-xl bg-[#B91C1C] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#991B1B] disabled:opacity-60"
            >
              <TrashIcon className="h-4 w-4 shrink-0" />
              <BilingualText
                mode="inline"
                en={
                  isResetting
                    ? UI_TEXT.resetRoomModal.resettingBtn.en
                    : UI_TEXT.resetRoomModal.confirmBtn.en
                }
                vi={
                  isResetting
                    ? UI_TEXT.resetRoomModal.resettingBtn.vi
                    : UI_TEXT.resetRoomModal.confirmBtn.vi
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
