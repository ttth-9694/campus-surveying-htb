"use client";

import { useParams, useRouter } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { BilingualText } from "@/components/BilingualText";
import { ConnectionBadge } from "@/components/ConnectionBadge";
import { FirebaseConfigNotice } from "@/components/FirebaseConfigNotice";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { NetworkStatusBanner } from "@/components/NetworkStatusBanner";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  BuildingIcon,
  CalculatorIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  ClockIcon,
  CloseIcon,
  CompassIcon,
  FlagpoleIcon,
  LockIcon,
  RefreshIcon,
  SendIcon,
  SignOutIcon,
  TrophyIcon,
} from "@/components/ProjectIcons";
import { SubmitConfirmModal } from "@/components/student/SubmitConfirmModal";
import { Tab1FieldDataForm } from "@/components/student/Tab1FieldData";
import { Tab2GeometryCanvas } from "@/components/student/Tab2GeometryCanvas";
import { Tab3SolutionForm } from "@/components/student/Tab3Solution";
import {
  formatDurationMMSS,
  isTransientNetworkError,
  useDemoPracticeTimer,
  useOnlineStatus,
  useSessionElapsed,
  useStudentGroupSession,
} from "@/hooks/useSessionSync";
import {
  DEFAULT_ROOM_CODE,
  DEMO_GROUP_CONFIG,
  DEMO_GROUP_ID,
  GROUPS_BY_ID,
  PROJECTS,
  isDemoGroupId,
  isValidGroupId,
  safeDecodeParam,
  type GroupConfig,
  type StudentAccountConfig,
} from "@/lib/constants";
import {
  clearGroupDraft,
  clearGroupDraftTab,
  loadGroupDraft,
  saveGroupDraftPatch,
  useStoredGroupDraft,
} from "@/lib/draftStorage";
import { UI_TEXT, type BilingualString } from "@/lib/i18n";
import { clearSession, useAuthSession } from "@/lib/session";
import {
  computeGroupProgress,
  createEmptyTab1Data,
  createEmptyTab2Drawing,
  createEmptyTab3Solution,
  updateGroupTab1,
  updateGroupTab2,
  updateGroupTab3,
} from "@/lib/sessionService";
import type {
  ConnectionStatus,
  GroupId,
  GroupProgress,
  Tab1FieldData,
  Tab2DrawingData,
  Tab3SolutionData,
} from "@/types/surveying";

type StudentTabId = "tab1" | "tab2" | "tab3";
type TimerDisplayState = "finished" | "running" | "stopped" | "waiting";

const DEMO_WORKSPACE_STORAGE_KEY = "htb_math10_demo_practice_v1";

interface DemoWorkspaceState {
  readonly tab1Data: Tab1FieldData;
  readonly tab2Drawing: Tab2DrawingData;
  readonly tab3Solution: Tab3SolutionData;
  readonly isSubmitted: boolean;
  readonly submittedAt: number | null;
  readonly elapsedSec: number | null;
}

function createInitialDemoWorkspaceState(): DemoWorkspaceState {
  return {
    tab1Data: createEmptyTab1Data(),
    tab2Drawing: createEmptyTab2Drawing(),
    tab3Solution: createEmptyTab3Solution(),
    isSubmitted: false,
    submittedAt: null,
    elapsedSec: null,
  };
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidDemoTab1(value: unknown): value is Tab1FieldData {
  if (!isPlainRecord(value)) {
    return false;
  }
  return (
    typeof value.h0 === "string" &&
    typeof value.bc === "string" &&
    typeof value.beta === "string" &&
    typeof value.alpha === "string" &&
    typeof value.note === "string"
  );
}

function isValidDemoTab2(value: unknown): value is Tab2DrawingData {
  if (!isPlainRecord(value)) {
    return false;
  }
  return (
    Array.isArray(value.points) &&
    Array.isArray(value.segments) &&
    Array.isArray(value.rightAngles) &&
    Array.isArray(value.angleArcs) &&
    Array.isArray(value.labels)
  );
}

function isValidDemoTab3(value: unknown): value is Tab3SolutionData {
  if (!isPlainRecord(value)) {
    return false;
  }
  return (
    Array.isArray(value.step1Angles) &&
    Array.isArray(value.step2LawOfSines) &&
    Array.isArray(value.step3EyeHeight) &&
    Array.isArray(value.step4TotalHeight) &&
    typeof value.finalHeightMeters === "string"
  );
}

function loadDemoWorkspaceState(): DemoWorkspaceState {
  const fallback = createInitialDemoWorkspaceState();
  if (typeof window === "undefined") {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(DEMO_WORKSPACE_STORAGE_KEY);
    if (!raw) {
      return fallback;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainRecord(parsed)) {
      return fallback;
    }
    const isSubmitted = Boolean(parsed.isSubmitted);
    const submittedAt =
      isSubmitted &&
      typeof parsed.submittedAt === "number" &&
      Number.isFinite(parsed.submittedAt)
        ? parsed.submittedAt
        : null;
    const elapsedSec =
      isSubmitted &&
      typeof parsed.elapsedSec === "number" &&
      Number.isFinite(parsed.elapsedSec)
        ? Math.max(0, Math.floor(parsed.elapsedSec))
        : null;

    return {
      tab1Data: isValidDemoTab1(parsed.tab1Data)
        ? parsed.tab1Data
        : fallback.tab1Data,
      tab2Drawing: isValidDemoTab2(parsed.tab2Drawing)
        ? parsed.tab2Drawing
        : fallback.tab2Drawing,
      tab3Solution: isValidDemoTab3(parsed.tab3Solution)
        ? parsed.tab3Solution
        : fallback.tab3Solution,
      isSubmitted,
      submittedAt,
      elapsedSec,
    };
  } catch {
    return fallback;
  }
}

function saveDemoWorkspaceState(nextState: DemoWorkspaceState): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(
      DEMO_WORKSPACE_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        savedAt: Date.now(),
        ...nextState,
      })
    );
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

function clearDemoWorkspaceState(): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.removeItem(DEMO_WORKSPACE_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

function formatClockTime(timestampMs: number): string {
  return new Date(timestampMs).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function SessionCheckingCard({ isReady }: { readonly isReady: boolean }) {
  return (
    <div className="bg-survey-grid flex min-h-screen items-center justify-center p-4">
      <div className="rounded-2xl border-2 border-[var(--border)] bg-[var(--card-bg)] px-6 py-5 text-center shadow-sm">
        <BilingualText
          en={
            !isReady
              ? UI_TEXT.common.verifyingSession.en
              : UI_TEXT.common.redirecting.en
          }
          vi={
            !isReady
              ? UI_TEXT.common.verifyingSession.vi
              : UI_TEXT.common.redirecting.vi
          }
          className="items-center text-base"
        />
      </div>
    </div>
  );
}

function DemoResetConfirmModal({
  open,
  onConfirm,
  onCancel,
}: {
  readonly open: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onCancel]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/60 p-4 backdrop-blur-xs"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-reset-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border-2 border-[var(--border)] bg-[var(--card-bg)] shadow-xl"
      >
        <div className="h-2 w-full bg-gradient-to-r from-[#D97706] to-[#F59E0B]" />

        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#FCD34D] bg-[#FFFBEB] text-[#B45309]">
                <RefreshIcon className="h-5 w-5" />
              </span>
              <div id="demo-reset-modal-title">
                <BilingualText
                  as="h2"
                  en={UI_TEXT.demoMode.resetModalTitle.en}
                  vi={UI_TEXT.demoMode.resetModalTitle.vi}
                  tone="amber"
                  className="text-lg sm:text-xl"
                  enClassName="font-extrabold text-[var(--text)]"
                />
              </div>
            </div>

            <button
              type="button"
              aria-label={t(
                UI_TEXT.demoMode.resetCancelBtn.en,
                UI_TEXT.demoMode.resetCancelBtn.vi
              )}
              onClick={onCancel}
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--page-bg)] text-[var(--muted)] transition hover:bg-[var(--border)]"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          <BilingualText
            as="p"
            en={UI_TEXT.demoMode.resetModalBody.en}
            vi={UI_TEXT.demoMode.resetModalBody.vi}
            className="text-xs sm:text-sm"
            enClassName="font-medium text-[var(--text)]"
          />

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex cursor-pointer items-center justify-center rounded-xl border-2 border-[var(--border)] bg-[var(--card-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--surface-subtle)] sm:text-sm"
            >
              <BilingualText
                mode="inline"
                en={UI_TEXT.demoMode.resetCancelBtn.en}
                vi={UI_TEXT.demoMode.resetCancelBtn.vi}
              />
            </button>

            <button
              type="button"
              onClick={onConfirm}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D97706] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#B45309] focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:ring-offset-2 focus-visible:outline-none sm:text-sm"
            >
              <RefreshIcon className="h-4 w-4 shrink-0" />
              <BilingualText
                mode="inline"
                en={UI_TEXT.demoMode.resetConfirmBtn.en}
                vi={UI_TEXT.demoMode.resetConfirmBtn.vi}
                tone="onDark"
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface StudentWorksheetLayoutProps {
  readonly isDemo: boolean;
  readonly accountConfig: StudentAccountConfig;
  readonly roomCode: string;
  readonly tabChildGroupId: GroupId;
  readonly resetInstanceKey: string;
  readonly activeTab: StudentTabId;
  readonly onChangeTab: (tab: StudentTabId) => void;
  readonly timerText: string;
  readonly timerState: TimerDisplayState;
  readonly badgeStatus?: ConnectionStatus;
  readonly submitDisabled: boolean;
  readonly isSubmitting: boolean;
  readonly showSubmitModal: boolean;
  readonly onOpenSubmitModal: () => void;
  readonly onCloseSubmitModal: () => void;
  readonly onConfirmSubmit: () => void;
  readonly onSignOut: () => void;
  readonly showResetModal?: boolean;
  readonly onOpenResetModal?: () => void;
  readonly onCloseResetModal?: () => void;
  readonly onConfirmReset?: () => void;
  readonly statusBanners: ReactNode;
  readonly baseTab1Data: Tab1FieldData;
  readonly baseTab2Data: Tab2DrawingData;
  readonly baseTab3Data: Tab3SolutionData;
  readonly effectiveTab1Data: Tab1FieldData;
  readonly liveProgress: GroupProgress;
  readonly effectiveReadOnly: boolean;
  readonly canSync: boolean;
  readonly onTab1DraftChange: (draft: Tab1FieldData) => void;
  readonly onTab2DraftChange: (draft: Tab2DrawingData) => void;
  readonly onTab3DraftChange: (draft: Tab3SolutionData) => void;
  readonly onTab1Synced?: () => void;
  readonly onTab2Synced?: () => void;
  readonly onTab3Synced?: () => void;
  readonly registerFlushTab1?: (fn: () => Promise<void>) => void;
  readonly registerFlushTab2?: (fn: () => Promise<void>) => void;
  readonly registerFlushTab3?: (fn: () => Promise<void>) => void;
}

function StudentWorksheetLayout({
  isDemo,
  accountConfig,
  roomCode,
  tabChildGroupId,
  resetInstanceKey,
  activeTab,
  onChangeTab,
  timerText,
  timerState,
  badgeStatus = "unconfigured",
  submitDisabled,
  isSubmitting,
  showSubmitModal,
  onOpenSubmitModal,
  onCloseSubmitModal,
  onConfirmSubmit,
  onSignOut,
  showResetModal = false,
  onOpenResetModal,
  onCloseResetModal,
  onConfirmReset,
  statusBanners,
  baseTab1Data,
  baseTab2Data,
  baseTab3Data,
  effectiveTab1Data,
  liveProgress,
  effectiveReadOnly,
  canSync,
  onTab1DraftChange,
  onTab2DraftChange,
  onTab3DraftChange,
  onTab1Synced,
  onTab2Synced,
  onTab3Synced,
  registerFlushTab1,
  registerFlushTab2,
  registerFlushTab3,
}: StudentWorksheetLayoutProps) {
  const { t } = useLanguage();
  const project = PROJECTS[accountConfig.project];
  const ProjectIcon =
    accountConfig.project === "flagpole" ? FlagpoleIcon : BuildingIcon;

  const timerLabel = UI_TEXT.studentTimer[timerState];
  const timerBoxClass =
    timerState === "running"
      ? "border-[var(--sync-border)] bg-[var(--sync-soft)] text-[var(--sync-text)]"
      : timerState === "stopped"
        ? "border-[#FCA5A5] bg-[#FEF2F2] text-[#7F1D1D]"
        : timerState === "finished"
          ? "border-[var(--sync-border)] bg-[var(--sync-pill)] text-[var(--sync-text)]"
          : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)]";
  const timerDotClass =
    timerState === "running"
      ? "bg-[var(--sync)] animate-pulse"
      : timerState === "stopped"
        ? "bg-[#B91C1C]"
        : timerState === "finished"
          ? "bg-[var(--sync)]"
          : "bg-[var(--dot-offline)]";

  const steps: readonly {
    readonly id: StudentTabId;
    readonly stepNum: number;
    readonly badge: BilingualString;
    readonly name: BilingualString;
    readonly done: boolean;
    readonly icon: typeof ClipboardListIcon;
  }[] = [
    {
      id: "tab1",
      stepNum: 1,
      badge: UI_TEXT.studentTabs.step1Badge,
      name: UI_TEXT.studentTabs.step1Name,
      done: liveProgress.tab1Done,
      icon: ClipboardListIcon,
    },
    {
      id: "tab2",
      stepNum: 2,
      badge: UI_TEXT.studentTabs.step2Badge,
      name: UI_TEXT.studentTabs.step2Name,
      done: liveProgress.tab2Done,
      icon: CompassIcon,
    },
    {
      id: "tab3",
      stepNum: 3,
      badge: UI_TEXT.studentTabs.step3Badge,
      name: UI_TEXT.studentTabs.step3Name,
      done: liveProgress.tab3Done,
      icon: CalculatorIcon,
    },
  ];

  const completedStepsCount =
    Number(liveProgress.tab1Done) +
    Number(liveProgress.tab2Done) +
    Number(liveProgress.tab3Done);

  const progressFillColor =
    accountConfig.project === "flagpole"
      ? "bg-[var(--flagpole)]"
      : "bg-[var(--building)]";

  const activeStepCircleClass =
    accountConfig.project === "flagpole"
      ? "bg-[var(--flagpole)] text-white border-[var(--flagpole)]"
      : "bg-[var(--building)] text-white border-[var(--building)]";

  const activeTabBorder =
    accountConfig.project === "flagpole"
      ? "border-b-[var(--flagpole)] bg-[var(--card-bg)] text-[var(--flagpole-text)]"
      : "border-b-[var(--building)] bg-[var(--card-bg)] text-[var(--building-text)]";

  const previousTab: StudentTabId | null =
    activeTab === "tab3" ? "tab2" : activeTab === "tab2" ? "tab1" : null;
  const nextTab: StudentTabId | null =
    activeTab === "tab1" ? "tab2" : activeTab === "tab2" ? "tab3" : null;
  const currentStepNumber =
    activeTab === "tab1" ? 1 : activeTab === "tab2" ? 2 : 3;

  const handleGoToStep = (targetTab: StudentTabId) => {
    onChangeTab(targetTab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="bg-survey-grid flex min-h-screen flex-col">
      <div className={`h-1.5 w-full ${project.theme.accentBar}`} />

      <header className="border-b-2 border-[var(--border)] bg-[var(--card-bg)] shadow-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-3 py-2 sm:px-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <LanguageSwitcher className="shrink-0" />
            <ThemeSwitcher className="shrink-0" />
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${project.theme.iconBg} ${project.theme.iconText}`}
              >
                <ProjectIcon className="h-6 w-6" />
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <BilingualText
                  mode="inline"
                  en={accountConfig.name.en}
                  vi={accountConfig.name.vi}
                  tone={project.theme.subtitleTone}
                  className="shrink-0 text-base sm:text-lg"
                  enClassName={`font-extrabold ${project.theme.headingText}`}
                />
                <span
                  className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-bold ${project.theme.badgeBg}`}
                >
                  <BilingualText
                    mode="inline"
                    en={`${project.label.en}: ${project.name.en}`}
                    vi={`${project.label.vi}: ${project.name.vi}`}
                    tone={project.theme.subtitleTone}
                  />
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              role="timer"
              title={t(timerLabel.en, timerLabel.vi)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg border-2 px-2.5 py-1 ${timerBoxClass}`}
            >
              <span
                aria-hidden="true"
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${timerDotClass}`}
              />
              <span className="font-mono text-base font-black tabular-nums tracking-wider">
                {timerText}
              </span>
              <BilingualText
                mode="inline"
                en={timerLabel.en}
                vi={timerLabel.vi}
                className="hidden text-[11px] sm:inline"
              />
            </span>

            {isDemo ? (
              <span className="inline-flex shrink-0 items-center gap-2 rounded-lg border-2 border-[#FCD34D] bg-[#FFFBEB] px-3 py-1.5 text-xs font-semibold text-[#78350F]">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#D97706]"
                />
                <BilingualText
                  mode="inline"
                  en={UI_TEXT.demoMode.practiceBadge.en}
                  vi={UI_TEXT.demoMode.practiceBadge.vi}
                  tone="amber"
                />
              </span>
            ) : (
              <ConnectionBadge status={badgeStatus} />
            )}

            {/* Submit Report Button */}
            <button
              type="button"
              disabled={submitDisabled}
              onClick={onOpenSubmitModal}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold text-white shadow-xs transition disabled:cursor-not-allowed disabled:bg-[var(--border)] disabled:text-[var(--muted)] ${project.theme.buttonBg}`}
            >
              <SendIcon className="h-4 w-4 shrink-0" />
              <BilingualText
                en={
                  isSubmitting
                    ? UI_TEXT.studentSync.submittingBtn.en
                    : UI_TEXT.studentTabs.submitBtn.en
                }
                vi={
                  isSubmitting
                    ? UI_TEXT.studentSync.submittingBtn.vi
                    : UI_TEXT.studentTabs.submitBtn.vi
                }
                tone={submitDisabled ? "default" : "onDark"}
                className="text-left"
              />
            </button>

            {/* Reset Button (Practice Mode / 0000 ONLY) */}
            {isDemo && onOpenResetModal ? (
              <button
                type="button"
                onClick={onOpenResetModal}
                className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border-2 border-[#FCD34D] bg-[#FFFBEB] px-3 py-2 text-xs font-bold text-[#78350F] shadow-2xs transition hover:border-[#F59E0B] hover:bg-[#FEF3C7] focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:outline-none"
              >
                <RefreshIcon className="h-4 w-4 shrink-0 text-[#B45309]" />
                <BilingualText
                  en={UI_TEXT.demoMode.resetBtn.en}
                  vi={UI_TEXT.demoMode.resetBtn.vi}
                  tone="amber"
                  className="text-left"
                />
              </button>
            ) : null}

            {/* Sign Out */}
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border-2 border-[var(--border)] bg-[var(--card-bg)] px-3 py-2 text-xs text-[var(--text)] transition hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#7F1D1D]"
            >
              <SignOutIcon className="h-4 w-4 shrink-0" />
              <BilingualText
                en={UI_TEXT.common.signOut.en}
                vi={UI_TEXT.common.signOut.vi}
                className="text-left"
              />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-2 px-3 py-2 sm:px-4">
        {statusBanners}

        {/* Unified Step 1 – Step 2 – Step 3 Bar + Integrated Progress Bar */}
        <div className="overflow-hidden rounded-2xl border-2 border-[var(--border)] bg-[var(--card-bg)] shadow-xs">
          <div
            role="tablist"
            aria-label={t(
              "Student worksheet steps",
              "Các bước thực hành của tổ"
            )}
            className="grid grid-cols-1 bg-[var(--surface-subtle)] sm:grid-cols-3"
          >
            {steps.map((step, index) => {
              const Icon = step.icon;
              const isSelected = activeTab === step.id;

              return (
                <button
                  key={step.id}
                  id={`worksheet-tab-${step.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`worksheet-panel-${step.id}`}
                  onClick={() => onChangeTab(step.id)}
                  className={`flex items-center justify-between gap-2.5 border-b-4 px-3 py-1.5 text-left transition ${
                    index > 0
                      ? "border-t border-[var(--border)] sm:border-t-0 sm:border-l"
                      : ""
                  } ${
                    isSelected
                      ? activeTabBorder
                      : "border-b-transparent bg-[var(--page-bg)] text-[var(--muted)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {step.done ? (
                      <CheckCircleIcon className="h-6 w-6 shrink-0 text-[var(--sync)]" />
                    ) : (
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-extrabold ${
                          isSelected
                            ? activeStepCircleClass
                            : "border-[var(--border-strong)] bg-[var(--card-bg)] text-[var(--muted)]"
                        }`}
                      >
                        {step.stepNum}
                      </span>
                    )}

                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-xs sm:text-sm">
                        <Icon className="h-4 w-4 shrink-0" />
                        <BilingualText
                          mode="inline"
                          en={`${step.badge.en}: ${step.name.en}`}
                          vi={`${step.badge.vi}: ${step.name.vi}`}
                          tone={
                            isSelected ? project.theme.subtitleTone : "default"
                          }
                          className="leading-snug"
                        />
                      </span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--page-bg)] px-3 py-0.5 text-[11px]">
            <div className="flex flex-wrap items-center gap-2">
              <BilingualText
                mode="inline"
                en={UI_TEXT.sync.progress.en}
                vi={UI_TEXT.sync.progress.vi}
              />
              <span className="text-[var(--muted-light)]">·</span>
              <span className="text-[var(--muted)]">
                <BilingualText
                  mode="inline"
                  en={`${UI_TEXT.studentTabs.stepsCompletedLabel.en}: ${completedStepsCount}/3`}
                  vi={`${UI_TEXT.studentTabs.stepsCompletedLabel.vi}: ${completedStepsCount}/3`}
                />
              </span>
            </div>

            <span className="font-mono text-sm font-extrabold text-[var(--text)]">
              {liveProgress.percent}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={liveProgress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1 w-full bg-[var(--border)]"
          >
            <div
              className={`h-full transition-all duration-300 ${progressFillColor}`}
              style={{ width: `${liveProgress.percent}%` }}
            />
          </div>
        </div>

        {/* Keep Step 1 & Step 3 mounted so MathLive fields and local drafts stay preserved */}
        <div
          id="worksheet-panel-tab1"
          role="tabpanel"
          aria-labelledby="worksheet-tab-tab1"
          className={activeTab === "tab1" ? "block" : "hidden"}
        >
          <Tab1FieldDataForm
            key={`step1-${resetInstanceKey}`}
            roomCode={roomCode}
            groupId={tabChildGroupId}
            project={accountConfig.project}
            data={baseTab1Data}
            isReadOnly={effectiveReadOnly}
            canSync={canSync}
            onDraftChange={onTab1DraftChange}
            onSynced={onTab1Synced}
            registerFlush={registerFlushTab1}
          />
        </div>

        <div
          id="worksheet-panel-tab2"
          role="tabpanel"
          aria-labelledby="worksheet-tab-tab2"
          className={activeTab === "tab2" ? "block" : "hidden"}
        >
          <Tab2GeometryCanvas
            key={`step2-${resetInstanceKey}`}
            roomCode={roomCode}
            groupId={tabChildGroupId}
            project={accountConfig.project}
            data={baseTab2Data}
            fieldData={effectiveTab1Data}
            isReadOnly={effectiveReadOnly}
            canSync={canSync}
            onDraftChange={onTab2DraftChange}
            onSynced={onTab2Synced}
            registerFlush={registerFlushTab2}
          />
        </div>

        <div
          id="worksheet-panel-tab3"
          role="tabpanel"
          aria-labelledby="worksheet-tab-tab3"
          className={activeTab === "tab3" ? "block" : "hidden"}
        >
          <Tab3SolutionForm
            key={`step3-${resetInstanceKey}`}
            roomCode={roomCode}
            groupId={tabChildGroupId}
            project={accountConfig.project}
            data={baseTab3Data}
            fieldData={effectiveTab1Data}
            isReadOnly={effectiveReadOnly}
            canSync={canSync}
            onDraftChange={onTab3DraftChange}
            onSynced={onTab3Synced}
            registerFlush={registerFlushTab3}
          />
        </div>

        <nav
          aria-label="Step navigation"
          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--card-bg)] px-3 py-2 shadow-2xs"
        >
          <button
            type="button"
            disabled={previousTab === null}
            onClick={() => {
              if (previousTab) handleGoToStep(previousTab);
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-[var(--border)] bg-[var(--page-bg)] px-4 py-2.5 text-xs font-bold text-[var(--text)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] focus-visible:ring-2 focus-visible:ring-[var(--text)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 sm:px-5 sm:text-sm"
          >
            <ArrowRightIcon className="h-4 w-4 shrink-0 rotate-180" />
            <BilingualText
              mode="inline"
              en={UI_TEXT.studentTabs.prevStepBtn.en}
              vi={UI_TEXT.studentTabs.prevStepBtn.vi}
            />
          </button>

          <span className="hidden font-mono text-xs font-bold text-[var(--muted)] sm:inline-block">
            {currentStepNumber} / 3
          </span>

          {nextTab !== null ? (
            <button
              type="button"
              onClick={() => handleGoToStep(nextTab)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-xs transition focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:text-sm ${project.theme.buttonBg} ${project.theme.focusRing}`}
            >
              <BilingualText
                mode="inline"
                en={UI_TEXT.studentTabs.nextStepBtn.en}
                vi={UI_TEXT.studentTabs.nextStepBtn.vi}
                tone="onDark"
              />
              <ArrowRightIcon className="h-4 w-4 shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitDisabled}
              onClick={onOpenSubmitModal}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-xs transition focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-[var(--border)] disabled:text-[var(--muted)] sm:text-sm ${project.theme.buttonBg} ${project.theme.focusRing}`}
            >
              <SendIcon className="h-4 w-4 shrink-0" />
              <BilingualText
                mode="inline"
                en={
                  isSubmitting
                    ? UI_TEXT.studentSync.submittingBtn.en
                    : UI_TEXT.studentTabs.submitBtn.en
                }
                vi={
                  isSubmitting
                    ? UI_TEXT.studentSync.submittingBtn.vi
                    : UI_TEXT.studentTabs.submitBtn.vi
                }
                tone={submitDisabled ? "default" : "onDark"}
              />
            </button>
          )}
        </nav>
      </main>

      <SubmitConfirmModal
        open={showSubmitModal}
        project={accountConfig.project}
        progress={liveProgress}
        isSubmitting={isSubmitting}
        onConfirm={onConfirmSubmit}
        onCancel={onCloseSubmitModal}
      />

      {isDemo && onCloseResetModal && onConfirmReset ? (
        <DemoResetConfirmModal
          open={showResetModal}
          onConfirm={onConfirmReset}
          onCancel={onCloseResetModal}
        />
      ) : null}
    </div>
  );
}

function DemoStudentWorkspace() {
  const router = useRouter();
  const roomCode = DEFAULT_ROOM_CODE;

  const [activeTab, setActiveTab] = useState<StudentTabId>("tab1");
  const [resetNonce, setResetNonce] = useState(0);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [demoState, setDemoState] = useState<DemoWorkspaceState>(() =>
    loadDemoWorkspaceState()
  );
  const [submitFeedback, setSubmitFeedback] = useState<{
    readonly kind: "success";
    readonly text: BilingualString;
  } | null>(null);

  const demoTimer = useDemoPracticeTimer(
    true,
    demoState.isSubmitted,
    resetNonce
  );

  const handleTab1DraftChange = useCallback((draft: Tab1FieldData) => {
    setDemoState((prev) => {
      if (prev.isSubmitted) {
        return prev;
      }
      const next: DemoWorkspaceState = { ...prev, tab1Data: draft };
      saveDemoWorkspaceState(next);
      return next;
    });
  }, []);

  const handleTab2DraftChange = useCallback((draft: Tab2DrawingData) => {
    setDemoState((prev) => {
      if (prev.isSubmitted) {
        return prev;
      }
      const next: DemoWorkspaceState = { ...prev, tab2Drawing: draft };
      saveDemoWorkspaceState(next);
      return next;
    });
  }, []);

  const handleTab3DraftChange = useCallback((draft: Tab3SolutionData) => {
    setDemoState((prev) => {
      if (prev.isSubmitted) {
        return prev;
      }
      const next: DemoWorkspaceState = { ...prev, tab3Solution: draft };
      saveDemoWorkspaceState(next);
      return next;
    });
  }, []);

  const handleConfirmDemoSubmit = useCallback(() => {
    const now = Date.now();
    const finalElapsedSec = demoTimer.elapsedSec;
    setDemoState((prev) => {
      if (prev.isSubmitted) {
        return prev;
      }
      const next: DemoWorkspaceState = {
        ...prev,
        isSubmitted: true,
        submittedAt: now,
        elapsedSec: finalElapsedSec,
      };
      saveDemoWorkspaceState(next);
      return next;
    });
    setShowSubmitModal(false);
    setSubmitFeedback({
      kind: "success",
      text: UI_TEXT.demoMode.submitSuccess,
    });
  }, [demoTimer.elapsedSec]);

  const handleConfirmDemoReset = useCallback(() => {
    clearDemoWorkspaceState();
    setDemoState(createInitialDemoWorkspaceState());
    setSubmitFeedback(null);
    setShowResetModal(false);
    setShowSubmitModal(false);
    setActiveTab("tab1");
    setResetNonce((prev) => prev + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleSignOut = useCallback(() => {
    clearSession();
    router.replace("/");
  }, [router]);

  const project = PROJECTS[DEMO_GROUP_CONFIG.project];
  const liveProgress = computeGroupProgress(
    demoState.tab1Data,
    demoState.tab2Drawing,
    demoState.tab3Solution
  );

  const timerText =
    demoState.isSubmitted && demoState.elapsedSec !== null
      ? formatDurationMMSS(demoState.elapsedSec)
      : demoTimer.formattedTime;
  const timerState: TimerDisplayState = demoState.isSubmitted
    ? "finished"
    : "running";

  const statusBanners = (
    <>
      {demoState.isSubmitted ? (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-2xl border-2 p-4 shadow-sm sm:p-5 ${project.theme.cardBorderSelected} ${project.theme.cardBgSelected}`}
        >
          <span
            className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white ${project.theme.iconText}`}
          >
            <CheckCircleIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <BilingualText
              en={UI_TEXT.demoMode.submittedBanner.en}
              vi={UI_TEXT.demoMode.submittedBanner.vi}
              tone={project.theme.subtitleTone}
              className="text-sm sm:text-base"
              enClassName={`font-extrabold ${project.theme.headingText}`}
            />
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-md border px-2.5 py-0.5 text-xs font-bold ${project.theme.badgeBg}`}
              >
                <BilingualText
                  mode="inline"
                  en={UI_TEXT.sync.readOnlyBadge.en}
                  vi={UI_TEXT.sync.readOnlyBadge.vi}
                  tone={project.theme.subtitleTone}
                />
              </span>
              {demoState.submittedAt !== null ? (
                <span className="rounded-md border border-[var(--border)] bg-[var(--card-bg)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--text)]">
                  {formatClockTime(demoState.submittedAt)}
                </span>
              ) : null}
              {demoState.elapsedSec !== null ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--card-bg)] px-2.5 py-0.5 text-xs font-bold text-[var(--text)]">
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.teacherModes.totalTimeLabel.en}
                    vi={UI_TEXT.teacherModes.totalTimeLabel.vi}
                  />
                  <span className="font-mono">
                    {formatDurationMMSS(demoState.elapsedSec)}
                  </span>
                </span>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {submitFeedback ? (
        <div
          role="status"
          className="rounded-xl border-2 border-[var(--sync-border)] bg-[var(--sync-soft)] p-3.5 text-sm text-[var(--sync-text)]"
        >
          <BilingualText
            en={submitFeedback.text.en}
            vi={submitFeedback.text.vi}
            tone="emerald"
          />
        </div>
      ) : null}
    </>
  );

  return (
    <StudentWorksheetLayout
      isDemo={true}
      accountConfig={DEMO_GROUP_CONFIG}
      roomCode={roomCode}
      tabChildGroupId="group1"
      resetInstanceKey={`${DEMO_GROUP_ID}-${resetNonce}`}
      activeTab={activeTab}
      onChangeTab={setActiveTab}
      timerText={timerText}
      timerState={timerState}
      submitDisabled={demoState.isSubmitted}
      isSubmitting={false}
      showSubmitModal={showSubmitModal}
      onOpenSubmitModal={() => setShowSubmitModal(true)}
      onCloseSubmitModal={() => setShowSubmitModal(false)}
      onConfirmSubmit={handleConfirmDemoSubmit}
      onSignOut={handleSignOut}
      showResetModal={showResetModal}
      onOpenResetModal={() => setShowResetModal(true)}
      onCloseResetModal={() => setShowResetModal(false)}
      onConfirmReset={handleConfirmDemoReset}
      statusBanners={statusBanners}
      baseTab1Data={demoState.tab1Data}
      baseTab2Data={demoState.tab2Drawing}
      baseTab3Data={demoState.tab3Solution}
      effectiveTab1Data={demoState.tab1Data}
      liveProgress={liveProgress}
      effectiveReadOnly={demoState.isSubmitted}
      canSync={false}
      onTab1DraftChange={handleTab1DraftChange}
      onTab2DraftChange={handleTab2DraftChange}
      onTab3DraftChange={handleTab3DraftChange}
    />
  );
}

function RealStudentWorkspace({
  validGroup,
}: {
  readonly validGroup: GroupConfig;
}) {
  const router = useRouter();
  const roomCode = DEFAULT_ROOM_CODE;

  const [activeTab, setActiveTab] = useState<StudentTabId>("tab1");
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [overrides, setOverrides] = useState<{
    readonly resetAt: number | null;
    readonly tab1: Tab1FieldData | null;
    readonly tab2: Tab2DrawingData | null;
    readonly tab3: Tab3SolutionData | null;
  }>({ resetAt: null, tab1: null, tab2: null, tab3: null });
  const [submitFeedback, setSubmitFeedback] = useState<{
    readonly kind: "success" | "warning" | "error";
    readonly text: BilingualString;
  } | null>(null);

  const flushTab1Ref = useRef<(() => Promise<void>) | null>(null);
  const flushTab2Ref = useRef<(() => Promise<void>) | null>(null);
  const flushTab3Ref = useRef<(() => Promise<void>) | null>(null);
  const syncingDraftAtRef = useRef<number | null>(null);

  const registerFlushTab1 = useCallback((fn: () => Promise<void>) => {
    flushTab1Ref.current = fn;
  }, []);

  const registerFlushTab2 = useCallback((fn: () => Promise<void>) => {
    flushTab2Ref.current = fn;
  }, []);

  const registerFlushTab3 = useCallback((fn: () => Promise<void>) => {
    flushTab3Ref.current = fn;
  }, []);

  const {
    session,
    group,
    sessionExists,
    connectionStatus,
    error,
    isStopped,
    isWaitingStart,
    isSubmitted,
    isFirstSubmitted,
    isReadOnly,
    isSubmitting,
    markOffline,
    submitReport,
  } = useStudentGroupSession(roomCode, validGroup.id, true);

  const sessionElapsed = useSessionElapsed(session);
  const isOnline = useOnlineStatus();
  const storedDraft = useStoredGroupDraft(roomCode, validGroup.id);

  const activeGroupId = validGroup.id;
  const sessionResetAt = session?.lastResetAt ?? null;
  const isDraftStaleByReset =
    storedDraft !== null &&
    sessionResetAt !== null &&
    storedDraft.savedAt <= sessionResetAt;
  const effectiveReadOnly =
    isReadOnly || (connectionStatus === "connecting" && storedDraft === null);
  const activeDraft =
    effectiveReadOnly || isDraftStaleByReset ? null : storedDraft;
  const canSyncForEffect =
    isOnline && connectionStatus === "connected" && sessionExists;

  useEffect(() => {
    if (storedDraft === null || !sessionExists) {
      return;
    }
    if (isReadOnly || isDraftStaleByReset) {
      clearGroupDraft(roomCode, activeGroupId);
    }
  }, [
    activeGroupId,
    isDraftStaleByReset,
    isReadOnly,
    roomCode,
    sessionExists,
    storedDraft,
  ]);

  useEffect(() => {
    if (!canSyncForEffect) {
      syncingDraftAtRef.current = null;
      return;
    }
    if (isReadOnly) {
      return;
    }

    let cancelled = false;

    void (async () => {
      await Promise.all([
        flushTab1Ref.current?.().catch(() => undefined),
        flushTab2Ref.current?.().catch(() => undefined),
        flushTab3Ref.current?.().catch(() => undefined),
      ]);

      if (cancelled) {
        return;
      }

      const remaining = loadGroupDraft(roomCode, activeGroupId);
      if (
        !remaining ||
        (sessionResetAt !== null && remaining.savedAt <= sessionResetAt) ||
        syncingDraftAtRef.current === remaining.savedAt
      ) {
        return;
      }

      const targetSavedAt = remaining.savedAt;
      syncingDraftAtRef.current = targetSavedAt;
      let hadError = false;

      const isStillSameDraft = () =>
        loadGroupDraft(roomCode, activeGroupId)?.savedAt === targetSavedAt;

      if (remaining.tab1Data && !cancelled) {
        const res = await updateGroupTab1(
          roomCode,
          activeGroupId,
          remaining.tab1Data
        );
        if (res.ok) {
          if (isStillSameDraft()) {
            clearGroupDraftTab(roomCode, activeGroupId, "tab1Data");
          }
        } else if (res.reason === "locked") {
          clearGroupDraft(roomCode, activeGroupId);
          return;
        } else {
          hadError = true;
        }
      }

      if (remaining.tab2Drawing && !cancelled) {
        const res = await updateGroupTab2(
          roomCode,
          activeGroupId,
          remaining.tab2Drawing
        );
        if (res.ok) {
          if (isStillSameDraft()) {
            clearGroupDraftTab(roomCode, activeGroupId, "tab2Drawing");
          }
        } else if (res.reason === "locked") {
          clearGroupDraft(roomCode, activeGroupId);
          return;
        } else {
          hadError = true;
        }
      }

      if (remaining.tab3Solution && !cancelled) {
        const res = await updateGroupTab3(
          roomCode,
          activeGroupId,
          remaining.tab3Solution
        );
        if (res.ok) {
          if (isStillSameDraft()) {
            clearGroupDraftTab(roomCode, activeGroupId, "tab3Solution");
          }
        } else if (res.reason === "locked") {
          clearGroupDraft(roomCode, activeGroupId);
          return;
        } else {
          hadError = true;
        }
      }

      if (hadError && syncingDraftAtRef.current === targetSavedAt) {
        syncingDraftAtRef.current = null;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    activeGroupId,
    canSyncForEffect,
    isReadOnly,
    roomCode,
    sessionResetAt,
  ]);

  const handleTab1DraftChange = useCallback(
    (draft: Tab1FieldData) => {
      setOverrides((prev) => ({
        resetAt: sessionResetAt,
        tab1: draft,
        tab2: prev.resetAt === sessionResetAt ? prev.tab2 : null,
        tab3: prev.resetAt === sessionResetAt ? prev.tab3 : null,
      }));
      saveGroupDraftPatch(roomCode, activeGroupId, { tab1Data: draft });
    },
    [activeGroupId, roomCode, sessionResetAt]
  );

  const handleTab2DraftChange = useCallback(
    (draft: Tab2DrawingData) => {
      setOverrides((prev) => ({
        resetAt: sessionResetAt,
        tab1: prev.resetAt === sessionResetAt ? prev.tab1 : null,
        tab2: draft,
        tab3: prev.resetAt === sessionResetAt ? prev.tab3 : null,
      }));
      saveGroupDraftPatch(roomCode, activeGroupId, { tab2Drawing: draft });
    },
    [activeGroupId, roomCode, sessionResetAt]
  );

  const handleTab3DraftChange = useCallback(
    (draft: Tab3SolutionData) => {
      setOverrides((prev) => ({
        resetAt: sessionResetAt,
        tab1: prev.resetAt === sessionResetAt ? prev.tab1 : null,
        tab2: prev.resetAt === sessionResetAt ? prev.tab2 : null,
        tab3: draft,
      }));
      saveGroupDraftPatch(roomCode, activeGroupId, { tab3Solution: draft });
    },
    [activeGroupId, roomCode, sessionResetAt]
  );

  const handleTab1Synced = useCallback(() => {
    setOverrides((prev) =>
      prev.resetAt === sessionResetAt ? { ...prev, tab1: null } : prev
    );
    clearGroupDraftTab(roomCode, activeGroupId, "tab1Data");
  }, [activeGroupId, roomCode, sessionResetAt]);

  const handleTab2Synced = useCallback(() => {
    setOverrides((prev) =>
      prev.resetAt === sessionResetAt ? { ...prev, tab2: null } : prev
    );
    clearGroupDraftTab(roomCode, activeGroupId, "tab2Drawing");
  }, [activeGroupId, roomCode, sessionResetAt]);

  const handleTab3Synced = useCallback(() => {
    setOverrides((prev) =>
      prev.resetAt === sessionResetAt ? { ...prev, tab3: null } : prev
    );
    clearGroupDraftTab(roomCode, activeGroupId, "tab3Solution");
  }, [activeGroupId, roomCode, sessionResetAt]);

  async function handleSignOut() {
    await Promise.all([
      flushTab1Ref.current?.().catch(() => undefined),
      flushTab2Ref.current?.().catch(() => undefined),
      flushTab3Ref.current?.().catch(() => undefined),
    ]);
    await markOffline();
    clearSession();
    router.replace("/");
  }

  async function handleConfirmSubmit() {
    setSubmitFeedback(null);
    await Promise.all([
      flushTab1Ref.current?.(),
      flushTab2Ref.current?.(),
      flushTab3Ref.current?.(),
    ]);

    const result = await submitReport();
    setShowSubmitModal(false);

    if (result.ok) {
      clearGroupDraft(roomCode, validGroup.id);
      setSubmitFeedback({
        kind: "success",
        text: UI_TEXT.studentSync.submitSuccess,
      });
      return;
    }

    if (result.reason === "session_stopped") {
      setSubmitFeedback({
        kind: "warning",
        text: UI_TEXT.studentSync.submitStoppedError,
      });
      return;
    }

    if (result.reason === "session_not_started") {
      setSubmitFeedback({
        kind: "warning",
        text: UI_TEXT.studentSync.submitNotStartedError,
      });
      return;
    }

    if (result.reason === "already_submitted") {
      clearGroupDraft(roomCode, validGroup.id);
      setSubmitFeedback({
        kind: "warning",
        text: UI_TEXT.studentSync.submitAlreadyDone,
      });
      return;
    }

    if (result.reason === "not_configured") {
      setSubmitFeedback({
        kind: "warning",
        text: UI_TEXT.studentSync.submitNeedFirebase,
      });
      return;
    }

    if (!isOnline || isTransientNetworkError(result.message)) {
      setSubmitFeedback({
        kind: "warning",
        text: UI_TEXT.networkBanner.title,
      });
      return;
    }

    setSubmitFeedback({
      kind: "error",
      text: {
        en: result.message
          ? `${UI_TEXT.studentSync.syncErrorTitle.en}: ${result.message}`
          : UI_TEXT.studentSync.syncErrorTitle.en,
        vi: result.message
          ? `${UI_TEXT.studentSync.syncErrorTitle.vi}: ${result.message}`
          : UI_TEXT.studentSync.syncErrorTitle.vi,
      },
    });
  }

  if (!group) {
    return <SessionCheckingCard isReady={true} />;
  }

  const project = PROJECTS[validGroup.project];
  const isTransientError = error !== null && isTransientNetworkError(error);
  const isReconnecting =
    connectionStatus !== "unconfigured" && (!isOnline || isTransientError);
  const badgeStatus: ConnectionStatus = isReconnecting
    ? "reconnecting"
    : connectionStatus;
  const canSync = isOnline && connectionStatus === "connected" && sessionExists;

  const timerFinished = isSubmitted && group.elapsedSec !== null;
  const timerText = timerFinished
    ? formatDurationMMSS(group.elapsedSec ?? 0)
    : sessionElapsed.elapsedSec !== null
      ? sessionElapsed.formattedTime
      : "00:00";
  const timerState: TimerDisplayState = timerFinished
    ? "finished"
    : sessionElapsed.isRunning
      ? "running"
      : sessionElapsed.isStopped
        ? "stopped"
        : "waiting";

  const matchedTab1Override =
    overrides.resetAt === sessionResetAt ? overrides.tab1 : null;
  const matchedTab2Override =
    overrides.resetAt === sessionResetAt ? overrides.tab2 : null;
  const matchedTab3Override =
    overrides.resetAt === sessionResetAt ? overrides.tab3 : null;

  const baseTab1Data = activeDraft?.tab1Data ?? group.tab1Data;
  const baseTab2Data = activeDraft?.tab2Drawing ?? group.tab2Drawing;
  const baseTab3Data = activeDraft?.tab3Solution ?? group.tab3Solution;

  const effectiveTab1Data = effectiveReadOnly
    ? group.tab1Data
    : (matchedTab1Override ?? baseTab1Data);
  const effectiveTab2Data = effectiveReadOnly
    ? group.tab2Drawing
    : (matchedTab2Override ?? baseTab2Data);
  const effectiveTab3Data = effectiveReadOnly
    ? group.tab3Solution
    : (matchedTab3Override ?? baseTab3Data);

  const resetInstanceKey = `${roomCode}-${validGroup.id}-${sessionResetAt ?? 0}`;

  const liveProgress = computeGroupProgress(
    effectiveTab1Data,
    effectiveTab2Data,
    effectiveTab3Data
  );

  const glowClass =
    validGroup.project === "flagpole"
      ? "winner-glow-red ring-2 ring-[var(--flagpole)] shadow-[0_10px_26px_-6px_var(--flagpole-ring-shadow)]"
      : "winner-glow-amber ring-2 ring-[var(--building)] shadow-[0_10px_26px_-6px_var(--building-ring-shadow)]";

  const submitDisabled = effectiveReadOnly || !canSync || isSubmitting;

  const statusBanners = (
    <>
      <FirebaseConfigNotice />

      <NetworkStatusBanner
        visible={isReconnecting}
        hasPendingDraft={activeDraft !== null}
      />

      {error && !isReconnecting ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border-2 border-[#FCA5A5] bg-[#FEF2F2] p-4 text-[#7F1D1D]"
        >
          <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]" />
          <div className="space-y-1">
            <BilingualText
              en={UI_TEXT.studentSync.syncErrorTitle.en}
              vi={UI_TEXT.studentSync.syncErrorTitle.vi}
              tone="danger"
              className="text-sm"
            />
            <p className="font-mono text-xs text-[#7F1D1D]">{error}</p>
          </div>
        </div>
      ) : null}

      {/* Waiting for Teacher to open room in Firestore */}
      {connectionStatus === "connected" && !sessionExists ? (
        <aside
          role="status"
          className="flex items-start gap-3 rounded-2xl border-2 border-[var(--border)] bg-[var(--card-bg)] p-4 shadow-xs"
        >
          <ClockIcon className="mt-0.5 h-5 w-5 shrink-0 text-[var(--muted)]" />
          <div className="space-y-1">
            <BilingualText
              as="h2"
              en={UI_TEXT.studentSync.waitingRoomTitle.en}
              vi={UI_TEXT.studentSync.waitingRoomTitle.vi}
              className="text-sm sm:text-base"
            />
            <BilingualText
              as="p"
              en={UI_TEXT.studentSync.waitingRoomBody.en}
              vi={UI_TEXT.studentSync.waitingRoomBody.vi}
              className="text-xs sm:text-sm"
              enClassName="font-medium text-[var(--muted)]"
            />
          </div>
        </aside>
      ) : null}

      {/* Waiting for Teacher START Banner */}
      {isWaitingStart && !isSubmitted ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border-2 border-[#FCD34D] bg-[#FFFBEB]/90 p-4 text-[#78350F] shadow-sm sm:p-5"
        >
          <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDE68A] text-[#78350F]">
            <LockIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <BilingualText
                en={UI_TEXT.studentSync.waitingStartTitle.en}
                vi={UI_TEXT.studentSync.waitingStartTitle.vi}
                className="text-sm sm:text-base"
                enClassName="font-extrabold text-[#78350F]"
              />
              <span className="rounded-md border border-[#FCD34D] bg-white px-2.5 py-0.5 text-xs font-bold text-[#78350F]">
                <BilingualText
                  mode="inline"
                  en={UI_TEXT.sync.readOnlyBadge.en}
                  vi={UI_TEXT.sync.readOnlyBadge.vi}
                />
              </span>
            </div>
            <BilingualText
              en={UI_TEXT.studentSync.waitingStartBody.en}
              vi={UI_TEXT.studentSync.waitingStartBody.vi}
              className="text-xs sm:text-sm"
              enClassName="font-medium text-[#78350F]"
            />
          </div>
        </div>
      ) : null}

      {/* Teacher Stopped Session Lock Banner */}
      {isStopped && !isSubmitted ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border-2 border-[#B45309] bg-[#FFFBEB] p-4 text-[#78350F] shadow-sm sm:p-5"
        >
          <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDE68A] text-[#78350F]">
            <LockIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <BilingualText
              en={UI_TEXT.studentSync.sessionStoppedBanner.en}
              vi={UI_TEXT.studentSync.sessionStoppedBanner.vi}
              tone="amber"
              className="text-sm sm:text-base"
              enClassName="font-extrabold text-[#78350F]"
            />
            <BilingualText
              en={UI_TEXT.studentSync.sessionStoppedHint.en}
              vi={UI_TEXT.studentSync.sessionStoppedHint.vi}
              tone="amber"
              className="text-xs sm:text-sm"
              enClassName="font-medium text-[#78350F]"
            />
          </div>
        </div>
      ) : null}

      {/* Submitted Confirmation Banner */}
      {isSubmitted ? (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-2xl border-2 p-4 shadow-sm sm:p-5 ${project.theme.cardBorderSelected} ${project.theme.cardBgSelected} ${
            isFirstSubmitted ? glowClass : ""
          }`}
        >
          <span
            className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white ${project.theme.iconText}`}
          >
            {isFirstSubmitted ? (
              <TrophyIcon className="h-5 w-5" />
            ) : (
              <CheckCircleIcon className="h-5 w-5" />
            )}
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <BilingualText
              en={UI_TEXT.studentSync.submittedBanner.en}
              vi={UI_TEXT.studentSync.submittedBanner.vi}
              tone={project.theme.subtitleTone}
              className="text-sm sm:text-base"
              enClassName={`font-extrabold ${project.theme.headingText}`}
            />
            <div className="flex flex-wrap items-center gap-2">
              {isFirstSubmitted ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#FCD34D] bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-bold text-[#78350F]">
                  <TrophyIcon className="h-3.5 w-3.5 text-[#B45309]" />
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.sync.firstSubmitted.en}
                    vi={UI_TEXT.sync.firstSubmitted.vi}
                    tone="amber"
                  />
                </span>
              ) : null}
              <span
                className={`rounded-md border px-2.5 py-0.5 text-xs font-bold ${project.theme.badgeBg}`}
              >
                <BilingualText
                  mode="inline"
                  en={UI_TEXT.sync.readOnlyBadge.en}
                  vi={UI_TEXT.sync.readOnlyBadge.vi}
                  tone={project.theme.subtitleTone}
                />
              </span>
              {group.submittedAt !== null ? (
                <span className="rounded-md border border-[var(--border)] bg-[var(--card-bg)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--text)]">
                  {formatClockTime(group.submittedAt)}
                </span>
              ) : null}
              {group.elapsedSec !== null ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--card-bg)] px-2.5 py-0.5 text-xs font-bold text-[var(--text)]">
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.teacherModes.totalTimeLabel.en}
                    vi={UI_TEXT.teacherModes.totalTimeLabel.vi}
                  />
                  <span className="font-mono">
                    {formatDurationMMSS(group.elapsedSec)}
                  </span>
                </span>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* Submit Feedback Alert */}
      {submitFeedback ? (
        <div
          role="status"
          className={`rounded-xl border-2 p-3.5 text-sm ${
            submitFeedback.kind === "success"
              ? "border-[var(--sync-border)] bg-[var(--sync-soft)] text-[var(--sync-text)]"
              : submitFeedback.kind === "warning"
                ? "border-[#FCD34D] bg-[#FFFBEB] text-[#78350F]"
                : "border-[#FCA5A5] bg-[#FEF2F2] text-[#7F1D1D]"
          }`}
        >
          <BilingualText
            en={submitFeedback.text.en}
            vi={submitFeedback.text.vi}
            tone={
              submitFeedback.kind === "success"
                ? "emerald"
                : submitFeedback.kind === "warning"
                  ? "amber"
                  : "danger"
            }
          />
        </div>
      ) : null}
    </>
  );

  return (
    <StudentWorksheetLayout
      isDemo={false}
      accountConfig={validGroup}
      roomCode={roomCode}
      tabChildGroupId={validGroup.id}
      resetInstanceKey={resetInstanceKey}
      activeTab={activeTab}
      onChangeTab={setActiveTab}
      timerText={timerText}
      timerState={timerState}
      badgeStatus={badgeStatus}
      submitDisabled={submitDisabled}
      isSubmitting={isSubmitting}
      showSubmitModal={showSubmitModal}
      onOpenSubmitModal={() => setShowSubmitModal(true)}
      onCloseSubmitModal={() => setShowSubmitModal(false)}
      onConfirmSubmit={() => void handleConfirmSubmit()}
      onSignOut={() => void handleSignOut()}
      statusBanners={statusBanners}
      baseTab1Data={baseTab1Data}
      baseTab2Data={baseTab2Data}
      baseTab3Data={baseTab3Data}
      effectiveTab1Data={effectiveTab1Data}
      liveProgress={liveProgress}
      effectiveReadOnly={effectiveReadOnly}
      canSync={canSync}
      onTab1DraftChange={handleTab1DraftChange}
      onTab2DraftChange={handleTab2DraftChange}
      onTab3DraftChange={handleTab3DraftChange}
      onTab1Synced={handleTab1Synced}
      onTab2Synced={handleTab2Synced}
      onTab3Synced={handleTab3Synced}
      registerFlushTab1={registerFlushTab1}
      registerFlushTab2={registerFlushTab2}
      registerFlushTab3={registerFlushTab3}
    />
  );
}

function StudentGroupContent() {
  const router = useRouter();
  const params = useParams();
  const groupIdParam = safeDecodeParam(params.groupId).toLowerCase();

  const { session: authSession, isReady } = useAuthSession();

  const isDemoRoute = isDemoGroupId(groupIdParam);
  const validGroup = isValidGroupId(groupIdParam)
    ? GROUPS_BY_ID[groupIdParam]
    : null;

  const isDemoAuthorized =
    isDemoRoute &&
    authSession !== null &&
    authSession.role === "student" &&
    authSession.groupId === DEMO_GROUP_ID;

  const isGroupAuthorized =
    validGroup !== null &&
    authSession !== null &&
    authSession.role === "student" &&
    authSession.groupId === validGroup.id;

  const isAuthorized = isDemoAuthorized || isGroupAuthorized;

  useEffect(() => {
    if (isReady && !isAuthorized) {
      router.replace("/");
    }
  }, [isReady, isAuthorized, router]);

  if (!isReady || !isAuthorized) {
    return <SessionCheckingCard isReady={isReady} />;
  }

  if (isDemoAuthorized) {
    return <DemoStudentWorkspace />;
  }

  if (validGroup) {
    return <RealStudentWorkspace validGroup={validGroup} />;
  }

  return <SessionCheckingCard isReady={isReady} />;
}

export default function StudentGroupPage() {
  return (
    <Suspense fallback={<SessionCheckingCard isReady={false} />}>
      <StudentGroupContent />
    </Suspense>
  );
}
