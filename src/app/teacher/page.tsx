"use client";

import { useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { BilingualText } from "@/components/BilingualText";
import { ConnectionBadge } from "@/components/ConnectionBadge";
import { FirebaseConfigNotice } from "@/components/FirebaseConfigNotice";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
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
      <div className="rounded-2xl border-2 border-slate-300 bg-white px-6 py-5 text-center shadow-sm">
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
        cls: "border-red-300 bg-red-100 text-red-900",
        tone: "danger" as const,
      }
    : sessionElapsed.isRunning
      ? {
          label: UI_TEXT.sync.sessionRunning,
          cls: "border-emerald-400 bg-emerald-100 text-emerald-950",
          tone: "emerald" as const,
        }
      : {
          label: UI_TEXT.sync.sessionWaiting,
          cls: "border-slate-300 bg-slate-100 text-slate-800",
          tone: "default" as const,
        };

  return (
    <div className="bg-survey-grid flex min-h-screen flex-col">
      <div className="h-2 w-full bg-gradient-to-r from-red-700 via-red-600 to-amber-500" />

      <header className="border-b-2 border-slate-300 bg-white shadow-xs">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: School Logo + Title */}
          <div className="flex items-center gap-3">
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
                className="text-xs uppercase text-slate-700"
              />
              <BilingualText
                as="h1"
                en={UI_TEXT.teacherPage.title.en}
                vi={UI_TEXT.teacherPage.title.vi}
                className="text-lg sm:text-xl"
                enClassName="font-extrabold text-slate-950"
              />
            </div>
          </div>

          {/* Right: Live Sync, Reset, Sign Out, EN|VI|BI */}
          <div className="flex flex-wrap items-center gap-2.5">
            <ConnectionBadge status={badgeStatus} />

            {/* Reset */}
            <button
              type="button"
              disabled={controlsDisabled}
              onClick={() => setResetModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-900 transition hover:border-red-400 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <TrashIcon className="h-4 w-4 shrink-0 text-red-700" />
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
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 transition hover:border-red-400 hover:bg-red-50 hover:text-red-950"
            >
              <SignOutIcon className="h-4 w-4 shrink-0" />
              <BilingualText
                en={UI_TEXT.common.signOut.en}
                vi={UI_TEXT.common.signOut.vi}
                className="text-left"
              />
            </button>

            {/* Far top-right Language Switcher */}
            <LanguageSwitcher />
          </div>
        </div>

        {/* 3-Mode Bilingual Navigation Bar */}
        <nav
          aria-label={t(
            "Teacher workspace modes",
            "Chế độ làm việc của giáo viên"
          )}
          className="border-t border-slate-200 bg-slate-50/90"
        >
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-2 px-4 py-2.5 sm:grid-cols-3 sm:px-6">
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
                      ? "border-red-700 bg-red-700 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-800 hover:border-amber-300 hover:bg-amber-50/70"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-amber-200" : "text-red-700"
                    }`}
                  />
                  <BilingualText
                    enClassName={`text-xs font-bold sm:text-sm ${
                      active ? "text-white" : "text-slate-900"
                    }`}
                    viClassName={`text-[11px] italic ${
                      active ? "text-amber-100" : "text-slate-500"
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

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6">
        <FirebaseConfigNotice />

        <NetworkStatusBanner visible={isReconnecting} />

        {showResetSuccessBanner ? (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl border-2 border-emerald-400 bg-emerald-50 px-4 py-3 text-emerald-950 shadow-xs"
          >
            <CheckCircleIcon className="h-5 w-5 shrink-0 text-emerald-700" />
            <BilingualText
              en={UI_TEXT.teacherModes.resetRoomSuccess.en}
              vi={UI_TEXT.teacherModes.resetRoomSuccess.vi}
              tone="emerald"
              className="text-sm"
              enClassName="font-bold text-emerald-950"
            />
          </div>
        ) : null}

        {syncErrorText && !isReconnecting ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border-2 border-red-400 bg-red-50 p-4 text-red-950"
          >
            <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
            <div className="space-y-1">
              <BilingualText
                en={UI_TEXT.studentSync.syncErrorTitle.en}
                vi={UI_TEXT.studentSync.syncErrorTitle.vi}
                tone="danger"
                className="text-sm"
              />
              <p className="font-mono text-xs text-red-900">{syncErrorText}</p>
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
              ? "border-red-300 bg-red-50/70"
              : sessionElapsed.isRunning
                ? "border-emerald-300 bg-white"
                : "border-slate-300 bg-white"
          }`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-red-800 bg-red-700 text-amber-200">
                <ClockIcon className="h-6 w-6" />
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.sync.sessionControlTitle.en}
                    vi={UI_TEXT.sync.sessionControlTitle.vi}
                    className="text-sm text-slate-800"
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
                    className="text-xs text-slate-500"
                  />
                  <span className="font-mono text-2xl font-black tracking-wider tabular-nums text-slate-950 sm:text-3xl">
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
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-extrabold tracking-wide text-white shadow-xs transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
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
                className="inline-flex items-center gap-2 rounded-xl bg-red-700 px-5 py-2.5 text-xs font-extrabold tracking-wide text-white shadow-xs transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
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
                ? "winner-glow-red ring-2 ring-red-500 shadow-lg shadow-red-200/70"
                : "winner-glow-amber ring-2 ring-amber-500 shadow-lg shadow-amber-200/80";
            const winnerChipBg =
              projectId === "flagpole"
                ? "border-red-700 bg-red-600 text-white"
                : "border-amber-600 bg-amber-500 text-amber-950";
            const doneSegmentClass =
              projectId === "flagpole"
                ? "border-red-700 bg-red-600 text-white shadow-2xs"
                : "border-amber-600 bg-amber-500 text-amber-950 shadow-2xs";

            return (
              <div
                key={projectId}
                className={`flex flex-col overflow-hidden rounded-2xl border-2 bg-white shadow-sm ${project.theme.cardBorder}`}
              >
                <div className={`h-2 w-full ${project.theme.accentBar}`} />

                {/* Project Column Header */}
                <div
                  className={`flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-200 px-5 py-4 ${project.theme.cardBgSelected}`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white ${project.theme.iconText}`}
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
                        : "border-slate-300 bg-white text-slate-800"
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
                        ? `${project.theme.cardBorderSelected} bg-white`
                        : isStoppedLocked
                          ? "border-slate-300 bg-slate-100/90"
                          : `${project.theme.cardBorder} bg-white`;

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
                                    ? "text-slate-800"
                                    : project.theme.headingText
                                }`}
                              />

                              {/* Online/Offline Presence Pill */}
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] ${
                                  online
                                    ? "border-emerald-400 bg-emerald-50 text-emerald-950"
                                    : "border-slate-300 bg-white text-slate-600"
                                }`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`h-2 w-2 rounded-full ${
                                    online ? "bg-emerald-600" : "bg-slate-400"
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
                              <p className="text-xs font-semibold text-slate-700">
                                <BilingualText
                                  mode="inline"
                                  en={UI_TEXT.sync.submittedAt.en}
                                  vi={UI_TEXT.sync.submittedAt.vi}
                                  tone={project.theme.subtitleTone}
                                />{" "}
                                <span className="font-mono font-bold text-slate-950">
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
                                tone={
                                  projectId === "flagpole" ? "onDark" : "amber"
                                }
                              />
                            </span>
                          ) : isSubmitted ? (
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-bold ${project.theme.badgeBg}`}
                            >
                              <CheckCircleIcon className="h-4 w-4 shrink-0 text-emerald-600" />
                              <BilingualText
                                mode="inline"
                                en={UI_TEXT.sync.statusSubmitted.en}
                                vi={UI_TEXT.sync.statusSubmitted.vi}
                                tone={project.theme.subtitleTone}
                              />
                            </span>
                          ) : isStoppedLocked ? (
                            <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-400 bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-900">
                              <LockIcon className="h-4 w-4 shrink-0 text-slate-700" />
                              <BilingualText
                                mode="inline"
                                en={UI_TEXT.sync.statusLocked.en}
                                vi={UI_TEXT.sync.statusLocked.vi}
                              />
                            </span>
                          ) : groupDoc.status === "working" ? (
                            <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-amber-400 bg-white px-3 py-1.5 text-xs font-bold text-amber-950">
                              <span
                                aria-hidden="true"
                                className="h-2 w-2 rounded-full bg-amber-500"
                              />
                              <BilingualText
                                mode="inline"
                                en={UI_TEXT.sync.statusWorking.en}
                                vi={UI_TEXT.sync.statusWorking.vi}
                                tone="amber"
                              />
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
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
                            <span className="font-mono text-sm font-extrabold text-slate-950">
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
                                    : "border-slate-300 bg-slate-100 text-slate-600"
                                }`}
                              >
                                {tab.done ? (
                                  <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white">
                                    <CheckCircleIcon className="h-3.5 w-3.5 text-emerald-600" />
                                  </span>
                                ) : null}
                                <BilingualText
                                  en={`Step ${idx + 1}: ${tab.label.en}`}
                                  vi={`Bước ${idx + 1}: ${tab.label.vi}`}
                                  tone={
                                    tab.done
                                      ? projectId === "flagpole"
                                        ? "onDark"
                                        : "amber"
                                      : "default"
                                  }
                                  className="items-center text-center text-[11px] leading-tight"
                                />
                              </div>
                            ))}
                          </div>

                          {/* Total Time & Present Shortcut */}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3">
                            <div>
                              <BilingualText
                                enClassName="text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                                viClassName="text-[10px] italic text-slate-400"
                                en={UI_TEXT.teacherModes.totalTimeLabel.en}
                                vi={UI_TEXT.teacherModes.totalTimeLabel.vi}
                              />
                              <p
                                className={`font-mono text-base font-extrabold tabular-nums ${
                                  resolvedElapsedSec !== null
                                    ? "text-slate-950"
                                    : sessionElapsed.isRunning
                                      ? "text-slate-700"
                                      : "text-slate-400"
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
                              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${project.theme.cardBorder} bg-white ${project.theme.headingText} hover:bg-slate-50`}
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
