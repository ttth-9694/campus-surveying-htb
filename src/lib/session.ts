"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  isValidStudentGroupId,
  type StudentGroupId,
} from "@/lib/constants";

export const SESSION_STORAGE_KEY = "htb_math10_session_v1";
const SESSION_CHANGE_EVENT = "htb-math10-session-change";

export interface StudentSession {
  readonly role: "student";
  readonly groupId: StudentGroupId;
  readonly loggedInAt: string;
}

export interface TeacherSession {
  readonly role: "teacher";
  readonly loggedInAt: string;
}

export type AuthSession = StudentSession | TeacherSession;

export function parseSession(raw: string | null): AuthSession | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return null;
    }
    const candidate = parsed as Record<string, unknown>;
    if (typeof candidate.loggedInAt !== "string") {
      return null;
    }

    if (candidate.role === "teacher") {
      return {
        role: "teacher",
        loggedInAt: candidate.loggedInAt,
      };
    }

    if (
      candidate.role === "student" &&
      typeof candidate.groupId === "string" &&
      isValidStudentGroupId(candidate.groupId)
    ) {
      return {
        role: "student",
        groupId: candidate.groupId,
        loggedInAt: candidate.loggedInAt,
      };
    }

    return null;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function clearSession(): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
  } catch {
    // Ignore storage access errors
  }
}

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === SESSION_STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(SESSION_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(SESSION_CHANGE_EVENT, callback);
  };
}

function getSnapshot(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.sessionStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

function getServerSnapshot(): undefined {
  return undefined;
}

export function useAuthSession(): {
  session: AuthSession | null;
  isReady: boolean;
} {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isReady = raw !== undefined;
  const session = useMemo(() => (raw ? parseSession(raw) : null), [raw]);

  return { session, isReady };
}
