"use client";

import { useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { BilingualText } from "@/components/BilingualText";
import { ConnectionBadge } from "@/components/ConnectionBadge";
import { FirebaseConfigNotice } from "@/components/FirebaseConfigNotice";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { NetworkStatusBanner } from "@/components/NetworkStatusBanner";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  AlertTriangleIcon,
  BookOpenIcon,
  BuildingIcon,
  CheckCircleIcon,
  ClockIcon,
  FlagpoleIcon,
  LockIcon,
  PlayIcon,
  PresentationIcon,
  SignOutIcon,
  StopIcon,
  TrashIcon,
  TrophyIcon,
} from "@/components/ProjectIcons";
import { PresentationView } from "@/components/teacher/PresentationView";
import { ResetRoomModal } from "@/components/teacher/ResetRoomModal";
import { SummaryView } from "@/components/teacher/SummaryView";
import {
  DEFAULT_ROOM_CODE,
  GROUP_IDS,
  GROUPS_BY_PROJECT,
  PROJECT_IDS,
  PROJECTS,
} from "@/lib/constants";
import { clearGroupDraft } from "@/lib/draftStorage";
import {
  formatDurationMMSS,
  isTransientNetworkError,
  useOnlineStatus,
  useSessionElapsed,
  useTeacherSession,
} from "@/hooks/useSessionSync";
import { UI_TEXT } from "@/lib/i18n";
import { clearSession, useAuthSession } from "@/lib/session";
import type { ConnectionStatus, GroupId } from "@/types/surveying";

type TeacherMode = "monitor" | "presentation" | "summary";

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

function TeacherRoomContent() {
  const router = useRouter();
  const roomCode = DEFAULT_ROOM_CODE;

  const { session: authSession, isReady } = useAuthSession();
  const { t } = useLanguage();
  const [mode, setMode] = useState<TeacherMode>("monitor");
  const [presentGroupId, setPresentGroupId] = useState<GroupId>("group1");
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetNoticeVisible, setResetNoticeVisible] = useState(false);
  const resetNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  useEffect(() => {
    return () => {
      if (resetNoticeTimerRef.current) {
        clearTimeout(resetNoticeTimerRef.current);
      }
    };
  }, []);

  const isAuthorized = authSession !== null && authSession.role === "teacher";

  useEffect(() => {
    if (isReady && !isAuthorized) {
      router.replace("/");
    }
  }, [isReady, isAuthorized, router]);

  const {
    session,
    groups,
    connectionStatus,
    error,
    actionError,
    busyAction,
    isGroupOnline,
    startSession,
    stopSession,
    updateReferenceHeights,
    setRevealReference,
    resetRoomData,
  } = useTeacherSession(roomCode, isAuthorized);

  const sessionElapsed = useSessionElapsed(session);
  const isOnline = useOnlineStatus();

  function handleSignOut() {
    clearSession();
    router.replace("/");
  }

  function handlePresentGroup(groupId: GroupId) {
    setPresentGroupId(groupId);
    setMode("presentation");
  }

  async function handleConfirmResetRoom() {
    await resetRoomData();
    GROUP_IDS.forEach((gid) => clearGroupDraft(roomCode, gid));
    setResetModalOpen(false);
    setMode("monitor");
    setResetNoticeVisible(true);
    if (resetNoticeTimerRef.current) {
      clearTimeout(resetNoticeTimerRef.current);
    }
    resetNoticeTimerRef.current = setTimeout(() => {
      setResetNoticeVisible(false);
    }, 4500);
  }

  if (!isReady || !isAuthorized) {
    return <SessionCheckingCard isReady={isReady} />;
  }

  const syncErrorText = error ?? actionError;
  const isTransientError =
    syncErrorText !== null && isTransientNetworkError(syncErrorText);
  const isReconnecting =
    connectionStatus !== "unconfigured" && (!isOnline || isTransientError);
  const badgeStatus: ConnectionStatus = isReconnecting
    ? "reconnecting"
    : connectionStatus;
  const controlsDisabled =
    !isOnline || connectionStatus !== "connected" || busyAction !== null;
  const showResetSuccessBanner = resetNoticeVisible && !actionError;

  const sessionStatusBadge = sessionElapsed.isStopped
    ? {
        label: UI_TEXT.sync.sessionStopped,
        cls: "border-[#FCA5A5] bg-[#FEE2E2] text-[#7F1D1D]",
        tone: "danger" as const,
      }
    : sessionElapsed.isRunning
      ? {
          label: UI_TEXT.sync.sessionRunning,
          cls: "border-[var(--sync-border)] bg-[var(--sync-pill)] text-[var(--sync-text)]",
          tone: "emerald" as const,
        }
      : {
          label: UI_TEXT.sync.sessionWaiting,
          cls: "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)]",
          tone: "default" as const,
        };

  const isFullWidthMode = mode === "presentation" || mode === "summary";

  return (
    <div className="bg-survey-grid flex min-h-screen flex-col">
      <div className="h-2 w-full bg-gradient-to-r from-[var(--flagpole)] via-[var(--flagpole)] to-[var(--building)]" />

      <header className="border-b-2 border-[var(--border)] bg-[var(--card-bg)] shadow-xs">
        <div
          className={`flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between ${
            isFullWidthMode
              ? "w-full max-w-none px-2 py-2.5 md:px-4"
              : "mx-auto max-w-7xl px-4 py-3.5 sm:px-6"
          }`}
        >
          {/* Left: Switchers + School Logo + Title */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex w-fit shrink-0 flex-col gap-1.5">
              <LanguageSwitcher className="w-full" />
              <ThemeSwitcher className="w-full" />
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.jpg"
              alt={t("School Logo", "Logo trường")}
              className="h-10 w-10 shrink-0 rounded-lg object-contain"
            />
            <div className="space-y-0.5">
              <BilingualText
                mode="inline"
                en={UI_TEXT.school.en}
                vi={UI_TEXT.school.vi}
                className="text-xs uppercase text-[var(--muted)]"
              />
              <BilingualText
                as="h1"
                en={UI_TEXT.teacherPage.title.en}
                vi={UI_TEXT.teacherPage.title.vi}
                className="text-lg sm:text-xl"
                enClassName="font-extrabold text-[var(--text)]"
              />
            </div>
          </div>

          {/* Right: Live Sync, Reset, Sign Out */}
          <div className="flex flex-wrap items-center gap-2.5">
            <ConnectionBadge status={badgeStatus} />

            {/* Reset */}
            <button
              type="button"
              disabled={controlsDisabled}
              onClick={() => setResetModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#7F1D1D] transition hover:border-[#FCA5A5] hover:bg-[#FEE2E2] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <TrashIcon className="h-4 w-4 shrink-0 text-[#B91C1C]" />
              <BilingualText
                en={UI_TEXT.teacherModes.resetRoomBtn.en}
                vi={UI_TEXT.teacherModes.resetRoomBtn.vi}
                tone="danger"
                className="text-left"
              />
            </button>

            {/* Sign Out */}
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--border)] bg-[var(--card-bg)] px-3 py-2 text-xs text-[var(--text)] transition hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#7F1D1D]"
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

        {/* 3-Mode Bilingual Navigation Bar */}
        <nav
          aria-label={t(
            "Teacher workspace modes",
            "Chế độ làm việc của giáo viên"
          )}
          className="border-t border-[var(--border)] bg-[var(--page-bg)]"
        >
          <div
            className={`grid grid-cols-1 gap-2 sm:grid-cols-3 ${
              isFullWidthMode
                ? "w-full max-w-none px-2 py-2 md:px-4"
                : "mx-auto max-w-6xl px-4 py-2.5 sm:px-6"
            }`}
          >
            {[
              {
                id: "monitor" as const,
                label: UI_TEXT.teacherModes.monitor,
                Icon: ClockIcon,
              },
              {
                id: "presentation" as const,
                label: UI_TEXT.teacherModes.presentation,
                Icon: PresentationIcon,
              },
              {
                id: "summary" as const,
                label: UI_TEXT.teacherModes.summary,
                Icon: BookOpenIcon,
              },
            ].map(({ id, label, Icon }) => {
              const active = mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMode(id)}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 text-left transition ${
                    active
                      ? "border-[var(--flagpole)] bg-[var(--flagpole)] text-white shadow-sm"
                      : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-[var(--nav-active-icon)]" : "text-[var(--flagpole)]"
                    }`}
                  />
                  <BilingualText
                    enClassName={`text-xs font-bold sm:text-sm ${
                      active ? "text-white" : "text-[var(--text)]"
                    }`}
                    viClassName={`text-[11px] italic ${
                      active ? "text-white/90" : "text-[var(--muted)]"
                    }`}
                    en={label.en}
                    vi={label.vi}
                  />
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      <main
        className={`flex w-full flex-1 flex-col ${
          isFullWidthMode
            ? "max-w-none gap-3 px-2 py-3 md:px-4"
            : "mx-auto max-w-6xl gap-5 px-4 py-6 sm:px-6"
        }`}
      >
        <FirebaseConfigNotice />

        <NetworkStatusBanner visible={isReconnecting} />

        {showResetSuccessBanner ? (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl border-2 border-[var(--sync-border)] bg-[var(--sync-soft)] px-4 py-3 text-[var(--sync-text)] shadow-xs"
          >
            <CheckCircleIcon className="h-5 w-5 shrink-0 text-[var(--sync)]" />
            <BilingualText
              en={UI_TEXT.teacherModes.resetRoomSuccess.en}
              vi={UI_TEXT.teacherModes.resetRoomSuccess.vi}
              tone="emerald"
              className="text-sm"
              enClassName="font-bold text-[var(--sync-text)]"
            />
          </div>
        ) : null}

        {syncErrorText && !isReconnecting ? (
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
              <p className="font-mono text-xs text-[#7F1D1D]">{syncErrorText}</p>
            </div>
          </div>
        ) : null}

        {mode === "monitor" ? (
          <>
        {/* Reporting Session START / STOP Control Bar */}
        <section
          aria-label={t(
            UI_TEXT.sync.sessionControlTitle.en,
            UI_TEXT.sync.sessionControlTitle.vi
          )}
          className={`rounded-2xl border-2 p-4 shadow-sm transition-colors sm:px-5 ${
            sessionElapsed.isStopped
              ? "border-[#FCA5A5] bg-[#FEF2F2]"
              : sessionElapsed.isRunning
                ? "border-[var(--sync-border)] bg-[var(--card-bg)]"
                : "border-[var(--border)] bg-[var(--card-bg)]"
          }`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[var(--text)] bg-[var(--text)] text-[var(--nav-active-icon)]">
                <ClockIcon className="h-6 w-6" />
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.sync.sessionControlTitle.en}
                    vi={UI_TEXT.sync.sessionControlTitle.vi}
                    className="text-sm text-[var(--text)]"
                  />
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs ${sessionStatusBadge.cls}`}
                  >
                    <BilingualText
                      mode="inline"
                      en={sessionStatusBadge.label.en}
                      vi={sessionStatusBadge.label.vi}
                      tone={sessionStatusBadge.tone}
                    />
                  </span>
                </div>

                <div className="flex items-baseline gap-2.5">
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.sync.elapsedLabel.en}
                    vi={UI_TEXT.sync.elapsedLabel.vi}
                    className="text-xs text-[var(--muted)]"
                  />
                  <span className="font-mono text-2xl font-black tracking-wider tabular-nums text-[var(--text)] sm:text-3xl">
                    {sessionElapsed.formattedTime}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={controlsDisabled || sessionElapsed.isRunning}
                onClick={() => void startSession()}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--sync)] px-5 py-2.5 text-xs font-extrabold tracking-wide text-white shadow-xs transition hover:bg-[var(--sync-hover)] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
              >
                <PlayIcon className="h-4 w-4 shrink-0" />
                <BilingualText
                  mode="inline"
                  en={UI_TEXT.sync.startBtn.en}
                  vi={UI_TEXT.sync.startBtn.vi}
                  tone="onDark"
                />
              </button>

              <button
                type="button"
                disabled={controlsDisabled || session.isStopped}
                onClick={() => void stopSession()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#B91C1C] px-5 py-2.5 text-xs font-extrabold tracking-wide text-white shadow-xs transition hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
              >
                <StopIcon className="h-4 w-4 shrink-0" />
                <BilingualText
                  mode="inline"
                  en={UI_TEXT.sync.stopBtn.en}
                  vi={UI_TEXT.sync.stopBtn.vi}
                  tone="onDark"
                />
              </button>
            </div>
          </div>
        </section>

        {/* 2-Column Project Monitoring Grid */}
        <section
          aria-label={t(
            UI_TEXT.teacherPage.groupsOverview.en,
            UI_TEXT.teacherPage.groupsOverview.vi
          )}
          className="grid grid-cols-1 gap-6 lg:grid-cols-2"
        >
          {PROJECT_IDS.map((projectId) => {
            const project = PROJECTS[projectId];
            const projectGroups = GROUPS_BY_PROJECT[projectId];
            const firstSubmittedId = session.firstSubmittedGroupIds[projectId];
            const submittedCount = projectGroups.filter(
              (cfg) => groups[cfg.id].status === "submitted"
            ).length;
            const ProjectIcon =
              projectId === "flagpole" ? FlagpoleIcon : BuildingIcon;

            const glowClass =
              projectId === "flagpole"
                ? "winner-glow-red ring-2 ring-[var(--flagpole)] shadow-[0_10px_26px_-6px_var(--flagpole-ring-shadow)]"
                : "winner-glow-amber ring-2 ring-[var(--building)] shadow-[0_10px_26px_-6px_var(--building-ring-shadow)]";
            const winnerChipBg =
              projectId === "flagpole"
                ? "border-[var(--flagpole-hover)] bg-[var(--flagpole)] text-white"
                : "border-[var(--building-hover)] bg-[var(--building)] text-white";
            const doneSegmentClass =
              projectId === "flagpole"
                ? "border-[var(--flagpole-hover)] bg-[var(--flagpole)] text-white shadow-2xs"
                : "border-[var(--building-hover)] bg-[var(--building)] text-white shadow-2xs";

            return (
              <div
                key={projectId}
                className={`flex flex-col overflow-hidden rounded-2xl border-2 bg-[var(--card-bg)] shadow-sm ${project.theme.cardBorder}`}
              >
                <div className={`h-2 w-full ${project.theme.accentBar}`} />

                {/* Project Column Header */}
                <div
                  className={`flex flex-wrap items-center justify-between gap-3 border-b-2 border-[var(--border)] px-5 py-4 ${project.theme.cardBgSelected}`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card-bg)] ${project.theme.iconText}`}
                    >
                      <ProjectIcon className="h-5 w-5" />
                    </span>
                    <div>
                      <span
                        className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-bold ${project.theme.badgeBg}`}
                      >
                        <BilingualText
                          mode="inline"
                          en={project.label.en}
                          vi={project.label.vi}
                          tone={project.theme.subtitleTone}
                        />
                      </span>
                      <BilingualText
                        as="h2"
                        en={project.name.en}
                        vi={project.name.vi}
                        tone={project.theme.subtitleTone}
                        className="mt-1 text-base sm:text-lg"
                        enClassName={`font-extrabold ${project.theme.headingText}`}
                      />
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs font-bold ${
                      submittedCount > 0
                        ? project.theme.badgeBg
                        : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)]"
                    }`}
                  >
                    <BilingualText
                      mode="inline"
                      en={`${submittedCount}/2 ${UI_TEXT.teacherModes.submittedCountLabel.en}`}
                      vi={`${submittedCount}/2 ${UI_TEXT.teacherModes.submittedCountLabel.vi}`}
                      tone={
                        submittedCount > 0
                          ? project.theme.subtitleTone
                          : "default"
                      }
                    />
                  </span>
                </div>

                {/* Group Cards in this Project */}
                <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
                  {projectGroups.map((groupCfg) => {
                    const groupDoc = groups[groupCfg.id];
                    const online = isGroupOnline(groupDoc);
                    const isSubmitted = groupDoc.status === "submitted";
                    const isFirst =
                      isSubmitted && firstSubmittedId === groupCfg.id;
                    const isStoppedLocked = !isSubmitted && session.isStopped;

                    const cardClass = isFirst
                      ? `${project.theme.cardBorderSelected} ${project.theme.cardBgSelected} ${glowClass}`
                      : isSubmitted
                        ? `${project.theme.cardBorderSelected} bg-[var(--card-bg)]`
                        : isStoppedLocked
                          ? "border-[var(--border)] bg-[var(--surface-subtle)]"
                          : `${project.theme.cardBorder} bg-[var(--card-bg)]`;

                    const resolvedElapsedSec = isSubmitted
                      ? (groupDoc.elapsedSec ??
                        (groupDoc.submittedAt !== null
                          ? Math.max(
                              0,
                              Math.round(
                                (groupDoc.submittedAt -
                                  (session.sessionStartedAtMs ??
                                    groupDoc.startedAt ??
                                    (session.createdAt > 0
                                      ? session.createdAt
                                      : groupDoc.submittedAt))) /
                                  1000
                              )
                            )
                          : null))
                      : null;

                    const tabItems = [
                      {
                        key: "tab1",
                        label: UI_TEXT.sync.tab1Short,
                        done: groupDoc.progress.tab1Done,
                      },
                      {
                        key: "tab2",
                        label: UI_TEXT.sync.tab2Short,
                        done: groupDoc.progress.tab2Done,
                      },
                      {
                        key: "tab3",
                        label: UI_TEXT.sync.tab3Short,
                        done: groupDoc.progress.tab3Done,
                      },
                    ] as const;

                    return (
                      <article
                        key={groupCfg.id}
                        className={`rounded-2xl border-2 p-4 transition-all ${cardClass}`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <BilingualText
                                en={groupCfg.name.en}
                                vi={groupCfg.name.vi}
                                tone={
                                  isStoppedLocked
                                    ? "default"
                                    : project.theme.subtitleTone
                                }
                                className="text-lg"
                                enClassName={`font-extrabold ${
                                  isStoppedLocked
                                    ? "text-[var(--text)]"
                                    : project.theme.headingText
                                }`}
                              />

                              {/* Online/Offline Presence Pill */}
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] ${
                                  online
                                    ? "border-[var(--sync-border)] bg-[var(--sync-soft)] text-[var(--sync-text)]"
                                    : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--muted)]"
                                }`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`h-2 w-2 rounded-full ${
                                    online ? "bg-[var(--sync)]" : "bg-[var(--dot-offline)]"
                                  }`}
                                />
                                <BilingualText
                                  mode="inline"
                                  en={
                                    online
                                      ? UI_TEXT.sync.online.en
                                      : UI_TEXT.sync.offline.en
                                  }
                                  vi={
                                    online
                                      ? UI_TEXT.sync.online.vi
                                      : UI_TEXT.sync.offline.vi
                                  }
                                  tone={online ? "emerald" : "default"}
                                />
                              </span>
                            </div>

                            {isSubmitted && groupDoc.submittedAt !== null ? (
                              <p className="text-xs font-semibold text-[var(--muted)]">
                                <BilingualText
                                  mode="inline"
                                  en={UI_TEXT.sync.submittedAt.en}
                                  vi={UI_TEXT.sync.submittedAt.vi}
                                  tone={project.theme.subtitleTone}
                                />{" "}
                                <span className="font-mono font-bold text-[var(--text)]">
                                  {formatClockTime(groupDoc.submittedAt)}
                                </span>
                              </p>
                            ) : null}
                          </div>

                          {/* Group Status Badge */}
                          {isFirst ? (
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold shadow-xs ${winnerChipBg}`}
                            >
                              <TrophyIcon className="h-4 w-4 shrink-0" />
                              <BilingualText
                                mode="inline"
                                en={UI_TEXT.sync.firstSubmitted.en}
                                vi={UI_TEXT.sync.firstSubmitted.vi}
                                tone="onDark"
                              />
                            </span>
                          ) : isSubmitted ? (
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-bold ${project.theme.badgeBg}`}
                            >
                              <CheckCircleIcon className="h-4 w-4 shrink-0 text-[var(--sync)]" />
                              <BilingualText
                                mode="inline"
                                en={UI_TEXT.sync.statusSubmitted.en}
                                vi={UI_TEXT.sync.statusSubmitted.vi}
                                tone={project.theme.subtitleTone}
                              />
                            </span>
                          ) : isStoppedLocked ? (
                            <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--border)] px-3 py-1.5 text-xs font-bold text-[var(--text)]">
                              <LockIcon className="h-4 w-4 shrink-0 text-[var(--muted)]" />
                              <BilingualText
                                mode="inline"
                                en={UI_TEXT.sync.statusLocked.en}
                                vi={UI_TEXT.sync.statusLocked.vi}
                              />
                            </span>
                          ) : groupDoc.status === "working" ? (
                            <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[var(--border)] bg-[var(--page-bg)] px-3 py-1.5 text-xs font-bold text-[var(--text)]">
                              <span
                                aria-hidden="true"
                                className="h-2 w-2 rounded-full bg-[var(--building)]"
                              />
                              <BilingualText
                                mode="inline"
                                en={UI_TEXT.sync.statusWorking.en}
                                vi={UI_TEXT.sync.statusWorking.vi}
                              />
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--page-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)]">
                              <BilingualText
                                mode="inline"
                                en={UI_TEXT.sync.statusIdle.en}
                                vi={UI_TEXT.sync.statusIdle.vi}
                              />
                            </span>
                          )}
                        </div>

                        {/* Centered 3-Segment Step Progress Bar */}
                        <div className="mt-4 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <BilingualText
                              mode="inline"
                              en={UI_TEXT.sync.progress.en}
                              vi={UI_TEXT.sync.progress.vi}
                            />
                            <span className="font-mono text-sm font-extrabold text-[var(--text)]">
                              {groupDoc.progress.percent}%
                            </span>
                          </div>

                          <div
                            role="progressbar"
                            aria-valuenow={groupDoc.progress.percent}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            className="grid grid-cols-3 gap-1.5"
                          >
                            {tabItems.map((tab, idx) => (
                              <div
                                key={tab.key}
                                className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl border-2 px-2 py-1.5 text-center transition-all duration-300 ${
                                  tab.done
                                    ? doneSegmentClass
                                    : "border-[var(--border)] bg-[var(--page-bg)] text-[var(--muted)]"
                                }`}
                              >
                                {tab.done ? (
                                  <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white">
                                    <CheckCircleIcon className="h-3.5 w-3.5 text-[var(--sync)]" />
                                  </span>
                                ) : null}
                                <BilingualText
                                  en={`Step ${idx + 1}: ${tab.label.en}`}
                                  vi={`Bước ${idx + 1}: ${tab.label.vi}`}
                                  tone={tab.done ? "onDark" : "default"}
                                  className="items-center text-center text-[11px] leading-tight"
                                />
                              </div>
                            ))}
                          </div>

                          {/* Total Time & Present Shortcut */}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                            <div>
                              <BilingualText
                                enClassName="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]"
                                viClassName="text-[10px] italic text-[var(--muted-light)]"
                                en={UI_TEXT.teacherModes.totalTimeLabel.en}
                                vi={UI_TEXT.teacherModes.totalTimeLabel.vi}
                              />
                              <p
                                className={`font-mono text-base font-extrabold tabular-nums ${
                                  resolvedElapsedSec !== null
                                    ? "text-[var(--text)]"
                                    : sessionElapsed.isRunning
                                      ? "text-[var(--muted)]"
                                      : "text-[var(--muted-light)]"
                                }`}
                              >
                                {resolvedElapsedSec !== null
                                  ? formatDurationMMSS(resolvedElapsedSec)
                                  : sessionElapsed.isRunning
                                    ? sessionElapsed.formattedTime
                                    : "--:--"}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => handlePresentGroup(groupCfg.id)}
                              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${project.theme.cardBorder} bg-[var(--card-bg)] ${project.theme.headingText} hover:bg-[var(--page-bg)]`}
                            >
                              <PresentationIcon className="h-3.5 w-3.5" />
                              <BilingualText
                                mode="inline"
                                en={UI_TEXT.teacherModes.presentGroupBtn.en}
                                vi={UI_TEXT.teacherModes.presentGroupBtn.vi}
                                tone={project.theme.subtitleTone}
                              />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
          </>
        ) : mode === "presentation" ? (
          <PresentationView
            groups={groups}
            firstSubmittedGroupIds={session.firstSubmittedGroupIds}
            referenceHeights={session.referenceHeights}
            revealReference={session.revealReference}
            canSync={isOnline && connectionStatus === "connected"}
            busyAction={busyAction}
            selectedGroupId={presentGroupId}
            onSelectGroup={setPresentGroupId}
            onSaveReferenceHeights={updateReferenceHeights}
            onToggleRevealReference={setRevealReference}
          />
        ) : (
          <SummaryView />
        )}
      </main>

      <ResetRoomModal
        open={resetModalOpen}
        isResetting={busyAction === "room:reset"}
        onConfirm={() => void handleConfirmResetRoom()}
        onClose={() => setResetModalOpen(false)}
      />
    </div>
  );
}

export default function TeacherRoomPage() {
  return (
    <Suspense fallback={<SessionCheckingCard isReady={false} />}>
      <TeacherRoomContent />
    </Suspense>
  );
}
