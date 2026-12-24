"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  GROUPS_BY_ID,
  PRESENCE_HEARTBEAT_MS,
  PRESENCE_STALE_MS,
  isValidRoomCode,
} from "@/lib/constants";
import { isFirebaseConfigured } from "@/lib/firebase";
import {
  createDefaultGroupDoc,
  createDefaultGroupsRecord,
  createDefaultSessionDoc,
  ensureSessionExists,
  resetRoomData,
  setRevealReference,
  startReportingSession,
  stopReportingSession,
  submitGroupReport,
  subscribeGroup,
  subscribeGroups,
  subscribeSession,
  updateGroupPresence,
  updateReferenceHeights,
} from "@/lib/sessionService";
import type {
  ConnectionStatus,
  GroupDoc,
  GroupId,
  ReferenceHeights,
  SessionDoc,
  SubmitGroupResult,
} from "@/types/surveying";

export function formatDurationMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

const TRANSIENT_NETWORK_REGEX =
  /offline|unavailable|network|failed to get document|could not reach|client is offline|deadline[- ]?exceeded|timeout|aborted|failed to fetch|transport|backend/i;

export function isTransientNetworkError(
  message: string | null | undefined
): boolean {
  if (!message) {
    return false;
  }
  return TRANSIENT_NETWORK_REGEX.test(message);
}

function subscribeOnlineStatus(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot(): boolean {
  return typeof navigator !== "undefined" ? navigator.onLine : true;
}

function getOnlineServerSnapshot(): boolean {
  return true;
}

export function useOnlineStatus(): boolean {
  return useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getOnlineServerSnapshot
  );
}

export interface SessionElapsedState {
  readonly elapsedSec: number | null;
  readonly formattedTime: string;
  readonly isRunning: boolean;
  readonly isStopped: boolean;
}

export function useSessionElapsed(
  session: SessionDoc | null
): SessionElapsedState {
  const [tick, setTick] = useState<{
    readonly startedAtMs: number;
    readonly nowMs: number;
  } | null>(null);

  const startedAtMs = session?.sessionStartedAtMs ?? null;
  const isStopped = Boolean(session?.isStopped);

  useEffect(() => {
    if (startedAtMs === null || isStopped) {
      return;
    }

    const syncNow = () => {
      setTick({ startedAtMs, nowMs: Date.now() });
    };

    const initialId = window.setTimeout(syncNow, 0);
    const intervalId = window.setInterval(syncNow, 1000);

    return () => {
      window.clearTimeout(initialId);
      window.clearInterval(intervalId);
    };
  }, [isStopped, startedAtMs]);

  if (!session || startedAtMs === null) {
    return {
      elapsedSec: null,
      formattedTime: "--:--",
      isRunning: false,
      isStopped,
    };
  }

  if (isStopped) {
    const endMs =
      session.sessionStoppedAtMs ??
      (tick && tick.startedAtMs === startedAtMs ? tick.nowMs : startedAtMs);
    const elapsedSec = Math.max(0, Math.floor((endMs - startedAtMs) / 1000));
    return {
      elapsedSec,
      formattedTime: formatDurationMMSS(elapsedSec),
      isRunning: false,
      isStopped: true,
    };
  }

  const nowMs =
    tick && tick.startedAtMs === startedAtMs ? tick.nowMs : startedAtMs;
  const elapsedSec = Math.max(0, Math.floor((nowMs - startedAtMs) / 1000));

  return {
    elapsedSec,
    formattedTime: formatDurationMMSS(elapsedSec),
    isRunning: true,
    isStopped: false,
  };
}

export interface DemoPracticeTimerState {
  readonly elapsedSec: number;
  readonly formattedTime: string;
}

export function useDemoPracticeTimer(
  enabled: boolean,
  isPaused: boolean,
  resetNonce: number
): DemoPracticeTimerState {
  const [clock, setClock] = useState<{
    readonly nonce: number;
    readonly elapsedSec: number;
  }>({ nonce: resetNonce, elapsedSec: 0 });

  useEffect(() => {
    if (!enabled || isPaused) {
      return;
    }

    const originMs = Date.now();
    const syncElapsed = () => {
      const nextSec = Math.max(0, Math.floor((Date.now() - originMs) / 1000));
      setClock({ nonce: resetNonce, elapsedSec: nextSec });
    };

    const initialId = window.setTimeout(syncElapsed, 0);
    const intervalId = window.setInterval(syncElapsed, 1000);

    return () => {
      window.clearTimeout(initialId);
      window.clearInterval(intervalId);
    };
  }, [enabled, isPaused, resetNonce]);

  const elapsedSec = clock.nonce === resetNonce ? clock.elapsedSec : 0;

  return {
    elapsedSec,
    formattedTime: formatDurationMMSS(elapsedSec),
  };
}

interface TeacherSyncState {
  readonly roomCode: string;
  readonly session: SessionDoc | null;
  readonly groups: Record<GroupId, GroupDoc>;
  readonly status: "connecting" | "connected" | "error";
  readonly error: string | null;
}

export function useTeacherSession(roomCode: string, enabled = true) {
  const normalizedRoomCode = roomCode.trim().toUpperCase();
  const canSubscribe =
    enabled && isFirebaseConfigured && isValidRoomCode(normalizedRoomCode);

  const [syncState, setSyncState] = useState<TeacherSyncState>(() => ({
    roomCode: normalizedRoomCode,
    session: null,
    groups: createDefaultGroupsRecord(),
    status: "connecting",
    error: null,
  }));

  const [presenceNowMs, setPresenceNowMs] = useState<number | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!canSubscribe) {
      return;
    }

    const syncPresenceClock = () => {
      setPresenceNowMs(Date.now());
    };
    const initialId = window.setTimeout(syncPresenceClock, 0);
    const intervalId = window.setInterval(syncPresenceClock, 15_000);

    return () => {
      window.clearTimeout(initialId);
      window.clearInterval(intervalId);
    };
  }, [canSubscribe]);

  useEffect(() => {
    if (!canSubscribe) {
      return;
    }

    let cancelled = false;

    void ensureSessionExists(normalizedRoomCode).catch((err: unknown) => {
      if (cancelled) {
        return;
      }
      setSyncState((prev) => ({
        ...prev,
        roomCode: normalizedRoomCode,
        status: "error",
        error: err instanceof Error ? err.message : String(err),
      }));
    });

    const unsubSession = subscribeSession(
      normalizedRoomCode,
      (nextSession) => {
        if (cancelled) {
          return;
        }
        setSyncState((prev) => ({
          ...prev,
          roomCode: normalizedRoomCode,
          session: nextSession,
          status: "connected",
          error: null,
        }));
      },
      (err) => {
        if (cancelled) {
          return;
        }
        setSyncState((prev) => ({
          ...prev,
          roomCode: normalizedRoomCode,
          status: "error",
          error: err.message,
        }));
      }
    );

    const unsubGroups = subscribeGroups(
      normalizedRoomCode,
      (nextGroups) => {
        if (cancelled) {
          return;
        }
        setSyncState((prev) => ({
          ...prev,
          roomCode: normalizedRoomCode,
          groups: nextGroups,
          status: "connected",
          error: null,
        }));
      },
      (err) => {
        if (cancelled) {
          return;
        }
        setSyncState((prev) => ({
          ...prev,
          roomCode: normalizedRoomCode,
          status: "error",
          error: err.message,
        }));
      }
    );

    return () => {
      cancelled = true;
      unsubSession();
      unsubGroups();
    };
  }, [canSubscribe, normalizedRoomCode]);

  const isRoomMatched = syncState.roomCode === normalizedRoomCode;

  const connectionStatus: ConnectionStatus = !isFirebaseConfigured
    ? "unconfigured"
    : !canSubscribe
      ? "connecting"
      : isRoomMatched
        ? syncState.status
        : "connecting";

  const session: SessionDoc = !isFirebaseConfigured
    ? createDefaultSessionDoc(normalizedRoomCode)
    : isRoomMatched && syncState.session
      ? syncState.session
      : createDefaultSessionDoc(normalizedRoomCode);

  const groups: Record<GroupId, GroupDoc> = !isFirebaseConfigured
    ? createDefaultGroupsRecord()
    : isRoomMatched
      ? syncState.groups
      : createDefaultGroupsRecord();

  const isGroupOnline = useCallback(
    (group: GroupDoc): boolean => {
      if (!group.online) {
        return false;
      }
      if (presenceNowMs === null) {
        return true;
      }
      return presenceNowMs - group.lastActiveAt <= PRESENCE_STALE_MS;
    },
    [presenceNowMs]
  );

  const runAction = useCallback(
    async (actionName: string, fn: () => Promise<void>) => {
      if (!canSubscribe) {
        return;
      }
      setBusyAction(actionName);
      setActionError(null);
      try {
        await fn();
      } catch (err) {
        setActionError(err instanceof Error ? err.message : String(err));
      } finally {
        setBusyAction(null);
      }
    },
    [canSubscribe]
  );

  const handleStartSession = useCallback(
    () => runAction("session:start", () => startReportingSession(normalizedRoomCode)),
    [normalizedRoomCode, runAction]
  );

  const handleStopSession = useCallback(
    () => runAction("session:stop", () => stopReportingSession(normalizedRoomCode)),
    [normalizedRoomCode, runAction]
  );

  const handleUpdateReferenceHeights = useCallback(
    (referenceHeights: ReferenceHeights) =>
      runAction("reference:save", () =>
        updateReferenceHeights(normalizedRoomCode, referenceHeights)
      ),
    [normalizedRoomCode, runAction]
  );

  const handleSetRevealReference = useCallback(
    (reveal: boolean) =>
      runAction(`reference:reveal:${reveal}`, () =>
        setRevealReference(normalizedRoomCode, reveal)
      ),
    [normalizedRoomCode, runAction]
  );

  const handleResetRoomData = useCallback(
    () => runAction("room:reset", () => resetRoomData(normalizedRoomCode)),
    [normalizedRoomCode, runAction]
  );

  return {
    session,
    groups,
    connectionStatus,
    error: isRoomMatched ? syncState.error : null,
    actionError,
    busyAction,
    isGroupOnline,
    startSession: handleStartSession,
    stopSession: handleStopSession,
    updateReferenceHeights: handleUpdateReferenceHeights,
    setRevealReference: handleSetRevealReference,
    resetRoomData: handleResetRoomData,
  };
}

interface StudentSyncState {
  readonly key: string;
  readonly session: SessionDoc | null;
  readonly sessionLoaded: boolean;
  readonly group: GroupDoc | null;
  readonly status: "connecting" | "connected" | "error";
  readonly error: string | null;
}

export function useStudentGroupSession(
  roomCode: string,
  groupId: GroupId | null,
  enabled = true,
  disableFirestore = false
) {
  const normalizedRoomCode = roomCode.trim().toUpperCase();
  const stateKey = `${normalizedRoomCode}:${groupId ?? ""}`;
  const canSubscribe =
    enabled &&
    !disableFirestore &&
    isFirebaseConfigured &&
    groupId !== null &&
    isValidRoomCode(normalizedRoomCode);

  const [syncState, setSyncState] = useState<StudentSyncState>(() => ({
    key: stateKey,
    session: null,
    sessionLoaded: false,
    group: null,
    status: "connecting",
    error: null,
  }));

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!canSubscribe || groupId === null) {
      return;
    }

    let cancelled = false;

    const unsubSession = subscribeSession(
      normalizedRoomCode,
      (nextSession) => {
        if (cancelled) {
          return;
        }
        setSyncState((prev) => ({
          ...prev,
          key: stateKey,
          session: nextSession,
          sessionLoaded: true,
          status: "connected",
          error: null,
        }));
      },
      (err) => {
        if (cancelled) {
          return;
        }
        setSyncState((prev) => ({
          ...prev,
          key: stateKey,
          status: "error",
          error: err.message,
        }));
      }
    );

    const unsubGroup = subscribeGroup(
      normalizedRoomCode,
      groupId,
      (nextGroup) => {
        if (cancelled) {
          return;
        }
        setSyncState((prev) => ({
          ...prev,
          key: stateKey,
          group: nextGroup,
          status: "connected",
          error: null,
        }));
      },
      (err) => {
        if (cancelled) {
          return;
        }
        setSyncState((prev) => ({
          ...prev,
          key: stateKey,
          status: "error",
          error: err.message,
        }));
      }
    );

    return () => {
      cancelled = true;
      unsubSession();
      unsubGroup();
    };
  }, [canSubscribe, groupId, normalizedRoomCode, stateKey]);

  const isKeyMatched = syncState.key === stateKey;
  const sessionExists = Boolean(
    isFirebaseConfigured &&
      isKeyMatched &&
      syncState.sessionLoaded &&
      syncState.session !== null
  );

  // Presence heartbeat (every 30s) + offline cleanup on leave
  useEffect(() => {
    if (!canSubscribe || groupId === null || !sessionExists) {
      return;
    }

    void updateGroupPresence(normalizedRoomCode, groupId, true);

    const intervalId = window.setInterval(() => {
      void updateGroupPresence(normalizedRoomCode, groupId, true);
    }, PRESENCE_HEARTBEAT_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void updateGroupPresence(normalizedRoomCode, groupId, true);
      }
    };

    const handleUnload = () => {
      void updateGroupPresence(normalizedRoomCode, groupId, false);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handleUnload);
    window.addEventListener("beforeunload", handleUnload);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handleUnload);
      window.removeEventListener("beforeunload", handleUnload);
      void updateGroupPresence(normalizedRoomCode, groupId, false);
    };
  }, [canSubscribe, groupId, normalizedRoomCode, sessionExists]);

  const connectionStatus: ConnectionStatus = !isFirebaseConfigured
    ? "unconfigured"
    : !canSubscribe
      ? "connecting"
      : isKeyMatched
        ? syncState.status
        : "connecting";

  const session: SessionDoc = !isFirebaseConfigured
    ? createDefaultSessionDoc(normalizedRoomCode)
    : isKeyMatched && syncState.session
      ? syncState.session
      : createDefaultSessionDoc(normalizedRoomCode);

  const group: GroupDoc | null =
    groupId === null
      ? null
      : !isFirebaseConfigured
        ? createDefaultGroupDoc(groupId)
        : isKeyMatched && syncState.group
          ? syncState.group
          : createDefaultGroupDoc(groupId);

  const project = groupId ? GROUPS_BY_ID[groupId].project : null;
  const firstSubmittedGroupId = project
    ? session.firstSubmittedGroupIds[project]
    : null;
  const isSubmitted = Boolean(group?.status === "submitted");
  const isFirstSubmitted = Boolean(
    isSubmitted && groupId !== null && firstSubmittedGroupId === groupId
  );
  const isStopped = Boolean(session.isStopped);
  const isWaitingStart = Boolean(
    isFirebaseConfigured &&
      sessionExists &&
      session.sessionStartedAtMs === null &&
      !session.isStopped
  );
  const isWaitingForRoom = Boolean(
    isFirebaseConfigured && connectionStatus === "connected" && !sessionExists
  );
  const isReadOnly =
    isSubmitted || isStopped || isWaitingStart || isWaitingForRoom;

  const markOffline = useCallback(async () => {
    if (!canSubscribe || groupId === null) {
      return;
    }
    await updateGroupPresence(normalizedRoomCode, groupId, false);
  }, [canSubscribe, groupId, normalizedRoomCode]);

  const submitReport = useCallback(async (): Promise<SubmitGroupResult> => {
    if (!isFirebaseConfigured) {
      return { ok: false, reason: "not_configured" };
    }
    if (!canSubscribe || groupId === null) {
      return { ok: false, reason: "session_not_found" };
    }
    setIsSubmitting(true);
    try {
      return await submitGroupReport(normalizedRoomCode, groupId);
    } finally {
      setIsSubmitting(false);
    }
  }, [canSubscribe, groupId, normalizedRoomCode]);

  return {
    session,
    group,
    sessionExists,
    connectionStatus,
    error: isKeyMatched ? syncState.error : null,
    isStopped,
    isWaitingStart,
    isSubmitted,
    isFirstSubmitted,
    firstSubmittedGroupId,
    isReadOnly,
    isSubmitting,
    markOffline,
    submitReport,
  };
}
