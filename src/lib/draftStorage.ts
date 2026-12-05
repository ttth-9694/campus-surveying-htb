"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type {
  GroupId,
  Tab1FieldData,
  Tab2DrawingData,
  Tab3SolutionData,
} from "@/types/surveying";

const DRAFT_KEY_PREFIX = "htb_math10_draft_v1";
const DRAFT_CHANGE_EVENT = "htb-math10-draft-change";

export interface StoredGroupDraft {
  readonly version: 1;
  readonly roomCode: string;
  readonly groupId: GroupId;
  readonly savedAt: number;
  readonly tab1Data?: Tab1FieldData;
  readonly tab2Drawing?: Tab2DrawingData;
  readonly tab3Solution?: Tab3SolutionData;
}

export type DraftTabKey = "tab1Data" | "tab2Drawing" | "tab3Solution";

function normalizeCode(roomCode: string): string {
  return roomCode.trim().toUpperCase();
}

export function getDraftStorageKey(roomCode: string, groupId: GroupId): string {
  return `${DRAFT_KEY_PREFIX}:${normalizeCode(roomCode)}:${groupId}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidTab1Data(value: unknown): value is Tab1FieldData {
  if (!isRecord(value)) {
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

function isValidTab2Drawing(value: unknown): value is Tab2DrawingData {
  if (!isRecord(value)) {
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

function isValidTab3Solution(value: unknown): value is Tab3SolutionData {
  if (!isRecord(value)) {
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

export function parseStoredGroupDraft(
  raw: string | null,
  roomCode: string,
  groupId: GroupId
): StoredGroupDraft | null {
  if (!raw) {
    return null;
  }
  const normalizedCode = normalizeCode(roomCode);
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return null;
    }
    if (
      parsed.version !== 1 ||
      typeof parsed.roomCode !== "string" ||
      normalizeCode(parsed.roomCode) !== normalizedCode ||
      parsed.groupId !== groupId ||
      typeof parsed.savedAt !== "number" ||
      !Number.isFinite(parsed.savedAt)
    ) {
      return null;
    }

    const tab1Data = isValidTab1Data(parsed.tab1Data)
      ? parsed.tab1Data
      : undefined;
    const tab2Drawing = isValidTab2Drawing(parsed.tab2Drawing)
      ? parsed.tab2Drawing
      : undefined;
    const tab3Solution = isValidTab3Solution(parsed.tab3Solution)
      ? parsed.tab3Solution
      : undefined;

    if (!tab1Data && !tab2Drawing && !tab3Solution) {
      return null;
    }

    return {
      version: 1,
      roomCode: normalizedCode,
      groupId,
      savedAt: parsed.savedAt,
      ...(tab1Data ? { tab1Data } : {}),
      ...(tab2Drawing ? { tab2Drawing } : {}),
      ...(tab3Solution ? { tab3Solution } : {}),
    };
  } catch {
    return null;
  }
}

export function loadGroupDraft(
  roomCode: string,
  groupId: GroupId
): StoredGroupDraft | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(
      getDraftStorageKey(roomCode, groupId)
    );
    return parseStoredGroupDraft(raw, roomCode, groupId);
  } catch {
    return null;
  }
}

function dispatchDraftChange(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(DRAFT_CHANGE_EVENT));
  }
}

export function saveGroupDraftPatch(
  roomCode: string,
  groupId: GroupId,
  patch: Partial<Pick<StoredGroupDraft, DraftTabKey>>
): void {
  if (typeof window === "undefined") {
    return;
  }
  const normalizedCode = normalizeCode(roomCode);
  const key = getDraftStorageKey(normalizedCode, groupId);
  try {
    const existing = loadGroupDraft(normalizedCode, groupId);
    const nextDraft: StoredGroupDraft = {
      version: 1,
      roomCode: normalizedCode,
      groupId,
      savedAt: Date.now(),
      ...(existing?.tab1Data ? { tab1Data: existing.tab1Data } : {}),
      ...(existing?.tab2Drawing ? { tab2Drawing: existing.tab2Drawing } : {}),
      ...(existing?.tab3Solution ? { tab3Solution: existing.tab3Solution } : {}),
      ...patch,
    };
    window.localStorage.setItem(key, JSON.stringify(nextDraft));
    dispatchDraftChange();
  } catch {
    // Ignore localStorage quota or private-mode errors
  }
}

export function clearGroupDraftTab(
  roomCode: string,
  groupId: GroupId,
  tabKey: DraftTabKey
): void {
  if (typeof window === "undefined") {
    return;
  }
  const normalizedCode = normalizeCode(roomCode);
  const key = getDraftStorageKey(normalizedCode, groupId);
  try {
    const existing = loadGroupDraft(normalizedCode, groupId);
    if (!existing || !existing[tabKey]) {
      return;
    }

    const nextDraft: StoredGroupDraft = {
      version: 1,
      roomCode: normalizedCode,
      groupId,
      savedAt: existing.savedAt,
      ...(tabKey !== "tab1Data" && existing.tab1Data
        ? { tab1Data: existing.tab1Data }
        : {}),
      ...(tabKey !== "tab2Drawing" && existing.tab2Drawing
        ? { tab2Drawing: existing.tab2Drawing }
        : {}),
      ...(tabKey !== "tab3Solution" && existing.tab3Solution
        ? { tab3Solution: existing.tab3Solution }
        : {}),
    };

    if (!nextDraft.tab1Data && !nextDraft.tab2Drawing && !nextDraft.tab3Solution) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(nextDraft));
    }
    dispatchDraftChange();
  } catch {
    // Ignore storage access errors
  }
}

export function clearGroupDraft(roomCode: string, groupId: GroupId): void {
  if (typeof window === "undefined") {
    return;
  }
  const key = getDraftStorageKey(roomCode, groupId);
  try {
    if (window.localStorage.getItem(key) !== null) {
      window.localStorage.removeItem(key);
      dispatchDraftChange();
    }
  } catch {
    // Ignore storage access errors
  }
}

function getDraftServerSnapshot(): string | null {
  return null;
}

export function useStoredGroupDraft(
  roomCode: string,
  groupId: GroupId | null
): StoredGroupDraft | null {
  const storageKey =
    groupId && roomCode.trim().length > 0
      ? getDraftStorageKey(roomCode, groupId)
      : null;

  const subscribe = useCallback(
    (callback: () => void) => {
      if (typeof window === "undefined" || !storageKey) {
        return () => {};
      }
      const handleStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === storageKey) {
          callback();
        }
      };
      window.addEventListener("storage", handleStorage);
      window.addEventListener(DRAFT_CHANGE_EVENT, callback);
      return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(DRAFT_CHANGE_EVENT, callback);
      };
    },
    [storageKey]
  );

  const getSnapshot = useCallback((): string | null => {
    if (typeof window === "undefined" || !storageKey) {
      return null;
    }
    try {
      return window.localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  }, [storageKey]);

  const raw = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getDraftServerSnapshot
  );

  return useMemo(() => {
    if (!groupId || !roomCode.trim()) {
      return null;
    }
    return parseStoredGroupDraft(raw, roomCode, groupId);
  }, [groupId, raw, roomCode]);
}
