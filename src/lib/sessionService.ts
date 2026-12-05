import {
  collection,
  doc,
  onSnapshot,
  runTransaction,
  updateDoc,
  type DocumentData,
  type Unsubscribe,
} from "firebase/firestore";
import {
  DEFAULT_TIMER_DURATION_SEC,
  GROUP_IDS,
  GROUPS_BY_ID,
  isValidGroupId,
} from "@/lib/constants";
import { db } from "@/lib/firebase";
import type {
  DrawingAngleArc,
  DrawingLabel,
  DrawingPoint,
  DrawingRightAngle,
  DrawingSegment,
  GroupDoc,
  GroupId,
  GroupProgress,
  GroupStatus,
  ProjectId,
  ProjectLockState,
  ReferenceHeights,
  SessionDoc,
  SessionStatus,
  SolutionLine,
  SubmitGroupResult,
  Tab1FieldData,
  Tab2DrawingData,
  Tab3SolutionData,
  UpdateTabResult,
} from "@/types/surveying";

const SESSIONS_COLLECTION = "sessions";
const GROUPS_SUBCOLLECTION = "groups";

function normalizeRoomCode(roomCode: string): string {
  return roomCode.trim().toUpperCase();
}

export function createEmptyTab1Data(): Tab1FieldData {
  return {
    h0: "",
    bc: "",
    beta: "",
    alpha: "",
    note: "",
  };
}

export function createEmptyTab2Drawing(): Tab2DrawingData {
  return {
    points: [],
    segments: [],
    rightAngles: [],
    angleArcs: [],
    labels: [],
  };
}

export function createEmptyTab3Solution(): Tab3SolutionData {
  return {
    step1Angles: [],
    step2LawOfSines: [],
    step3EyeHeight: [],
    step4TotalHeight: [],
    finalHeightMeters: "",
  };
}

export function createDefaultProjectLocks(): Record<
  ProjectId,
  ProjectLockState
> {
  return {
    flagpole: {
      locked: false,
      winnerGroupId: null,
      lockedAt: null,
    },
    building: {
      locked: false,
      winnerGroupId: null,
      lockedAt: null,
    },
  };
}

export function createDefaultSessionDoc(
  roomCode: string,
  now = 0
): SessionDoc {
  return {
    roomCode: normalizeRoomCode(roomCode),
    status: "waiting",
    timerDurationSec: DEFAULT_TIMER_DURATION_SEC,
    timerRunning: false,
    timerEndAtMs: null,
    timerRemainingSec: DEFAULT_TIMER_DURATION_SEC,
    sessionStartedAtMs: null,
    sessionStoppedAtMs: null,
    isStopped: false,
    firstSubmittedGroupIds: {
      flagpole: null,
      building: null,
    },
    projectLocks: createDefaultProjectLocks(),
    referenceHeights: {
      flagpole: null,
      building: null,
    },
    revealReference: false,
    createdAt: now,
    updatedAt: now,
    lastResetAt: null,
  };
}

export function createDefaultGroupDoc(groupId: GroupId, now = 0): GroupDoc {
  return {
    groupId,
    project: GROUPS_BY_ID[groupId].project,
    online: false,
    lastActiveAt: now,
    status: "idle",
    startedAt: null,
    submittedAt: null,
    elapsedSec: null,
    progress: {
      tab1Done: false,
      tab2Done: false,
      tab3Done: false,
      percent: 0,
    },
    tab1Data: createEmptyTab1Data(),
    tab2Drawing: createEmptyTab2Drawing(),
    tab3Solution: createEmptyTab3Solution(),
  };
}

export function createDefaultGroupsRecord(
  now = 0
): Record<GroupId, GroupDoc> {
  return {
    group1: createDefaultGroupDoc("group1", now),
    group2: createDefaultGroupDoc("group2", now),
    group3: createDefaultGroupDoc("group3", now),
    group4: createDefaultGroupDoc("group4", now),
  };
}

export function parseNumericInput(raw: string): number | null {
  const normalized = raw.trim().replace(",", ".");
  if (normalized.length === 0) {
    return null;
  }
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

export function computeGroupProgress(
  tab1: Tab1FieldData,
  tab2: Tab2DrawingData,
  tab3: Tab3SolutionData
): GroupProgress {
  const h0 = parseNumericInput(tab1.h0);
  const bc = parseNumericInput(tab1.bc);
  const beta = parseNumericInput(tab1.beta);
  const alpha = parseNumericInput(tab1.alpha);

  const tab1Done =
    h0 !== null &&
    h0 > 0 &&
    bc !== null &&
    bc > 0 &&
    beta !== null &&
    beta > 0 &&
    beta < 90 &&
    alpha !== null &&
    alpha > 0 &&
    alpha < 90 &&
    alpha > beta;

  const tab2Done = tab2.points.length >= 3 && tab2.segments.length >= 3;

  const allLines = [
    ...tab3.step1Angles,
    ...tab3.step2LawOfSines,
    ...tab3.step3EyeHeight,
    ...tab3.step4TotalHeight,
  ];
  const hasFormula = allLines.some((line) => line.latex.trim().length > 0);
  const finalH = parseNumericInput(tab3.finalHeightMeters);
  const tab3Done = hasFormula && finalH !== null && finalH > 0;

  const completedCount =
    Number(tab1Done) + Number(tab2Done) + Number(tab3Done);
  const percent = Math.round((completedCount / 3) * 100);

  return {
    tab1Done,
    tab2Done,
    tab3Done,
    percent,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toFiniteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function toNullableFiniteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function toStringValue(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function normalizeProjectLock(value: unknown): ProjectLockState {
  if (!isRecord(value)) {
    return { locked: false, winnerGroupId: null, lockedAt: null };
  }
  const winnerRaw = value.winnerGroupId;
  const winnerGroupId =
    typeof winnerRaw === "string" && isValidGroupId(winnerRaw)
      ? winnerRaw
      : null;

  return {
    locked: Boolean(value.locked),
    winnerGroupId,
    lockedAt: toNullableFiniteNumber(value.lockedAt),
  };
}

function isValidSessionStatus(value: unknown): value is SessionStatus {
  return (
    value === "waiting" ||
    value === "active" ||
    value === "presenting" ||
    value === "finished"
  );
}

function isValidGroupStatus(value: unknown): value is GroupStatus {
  return value === "idle" || value === "working" || value === "submitted";
}

function normalizeSessionDoc(
  roomCode: string,
  data: DocumentData
): SessionDoc {
  const defaults = createDefaultSessionDoc(roomCode);
  const locksRaw = isRecord(data.projectLocks) ? data.projectLocks : {};
  const firstRaw = isRecord(data.firstSubmittedGroupIds)
    ? data.firstSubmittedGroupIds
    : {};
  const refsRaw = isRecord(data.referenceHeights) ? data.referenceHeights : {};

  const flagpoleLock = normalizeProjectLock(locksRaw.flagpole);
  const buildingLock = normalizeProjectLock(locksRaw.building);

  const firstFlagpole =
    typeof firstRaw.flagpole === "string" && isValidGroupId(firstRaw.flagpole)
      ? firstRaw.flagpole
      : flagpoleLock.winnerGroupId;
  const firstBuilding =
    typeof firstRaw.building === "string" && isValidGroupId(firstRaw.building)
      ? firstRaw.building
      : buildingLock.winnerGroupId;

  return {
    roomCode:
      typeof data.roomCode === "string" && data.roomCode.trim().length > 0
        ? normalizeRoomCode(data.roomCode)
        : defaults.roomCode,
    status: isValidSessionStatus(data.status) ? data.status : defaults.status,
    timerDurationSec: Math.max(
      1,
      toFiniteNumber(data.timerDurationSec, defaults.timerDurationSec)
    ),
    timerRunning: Boolean(data.timerRunning),
    timerEndAtMs: toNullableFiniteNumber(data.timerEndAtMs),
    timerRemainingSec: Math.max(
      0,
      toFiniteNumber(data.timerRemainingSec, defaults.timerRemainingSec)
    ),
    sessionStartedAtMs: toNullableFiniteNumber(data.sessionStartedAtMs),
    sessionStoppedAtMs: toNullableFiniteNumber(data.sessionStoppedAtMs),
    isStopped: Boolean(data.isStopped),
    firstSubmittedGroupIds: {
      flagpole: firstFlagpole,
      building: firstBuilding,
    },
    projectLocks: {
      flagpole: flagpoleLock,
      building: buildingLock,
    },
    referenceHeights: {
      flagpole: toNullableFiniteNumber(refsRaw.flagpole),
      building: toNullableFiniteNumber(refsRaw.building),
    },
    revealReference: Boolean(data.revealReference),
    createdAt: toFiniteNumber(data.createdAt, defaults.createdAt),
    updatedAt: toFiniteNumber(data.updatedAt, defaults.updatedAt),
    lastResetAt: toNullableFiniteNumber(data.lastResetAt),
  };
}

function normalizeSolutionLines(value: unknown): SolutionLine[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const lines: SolutionLine[] = [];
  for (const item of value) {
    if (isRecord(item)) {
      lines.push({
        id: toStringValue(item.id),
        caption: toStringValue(item.caption),
        latex: toStringValue(item.latex),
      });
    }
  }
  return lines;
}

function normalizeDrawingPoints(value: unknown): DrawingPoint[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const result: DrawingPoint[] = [];
  for (const item of value) {
    if (isRecord(item)) {
      result.push({
        id: toStringValue(item.id),
        label: toStringValue(item.label),
        x: toFiniteNumber(item.x, 0),
        y: toFiniteNumber(item.y, 0),
      });
    }
  }
  return result;
}

function normalizeDrawingSegments(value: unknown): DrawingSegment[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const result: DrawingSegment[] = [];
  for (const item of value) {
    if (isRecord(item)) {
      const seg: DrawingSegment = {
        id: toStringValue(item.id),
        fromId: toStringValue(item.fromId),
        toId: toStringValue(item.toId),
        dashed: Boolean(item.dashed),
      };
      if (typeof item.label === "string") {
        seg.label = item.label;
      }
      result.push(seg);
    }
  }
  return result;
}

function normalizeDrawingRightAngles(value: unknown): DrawingRightAngle[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const result: DrawingRightAngle[] = [];
  for (const item of value) {
    if (isRecord(item)) {
      result.push({
        id: toStringValue(item.id),
        vertexId: toStringValue(item.vertexId),
        leg1Id: toStringValue(item.leg1Id),
        leg2Id: toStringValue(item.leg2Id),
      });
    }
  }
  return result;
}

function normalizeDrawingAngleArcs(value: unknown): DrawingAngleArc[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const result: DrawingAngleArc[] = [];
  for (const item of value) {
    if (isRecord(item)) {
      result.push({
        id: toStringValue(item.id),
        vertexId: toStringValue(item.vertexId),
        arm1Id: toStringValue(item.arm1Id),
        arm2Id: toStringValue(item.arm2Id),
        label: toStringValue(item.label),
      });
    }
  }
  return result;
}

function normalizeDrawingLabels(value: unknown): DrawingLabel[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const result: DrawingLabel[] = [];
  for (const item of value) {
    if (isRecord(item)) {
      result.push({
        id: toStringValue(item.id),
        x: toFiniteNumber(item.x, 0),
        y: toFiniteNumber(item.y, 0),
        text: toStringValue(item.text),
      });
    }
  }
  return result;
}

function normalizeGroupDoc(groupId: GroupId, data: DocumentData): GroupDoc {
  const defaults = createDefaultGroupDoc(groupId);
  const tab1Raw = isRecord(data.tab1Data) ? data.tab1Data : {};
  const tab2Raw = isRecord(data.tab2Drawing) ? data.tab2Drawing : {};
  const tab3Raw = isRecord(data.tab3Solution) ? data.tab3Solution : {};

  const tab1Data: Tab1FieldData = {
    h0: toStringValue(tab1Raw.h0),
    bc: toStringValue(tab1Raw.bc),
    beta: toStringValue(tab1Raw.beta),
    alpha: toStringValue(tab1Raw.alpha),
    note: toStringValue(tab1Raw.note),
  };

  const tab2Drawing: Tab2DrawingData = {
    points: normalizeDrawingPoints(tab2Raw.points),
    segments: normalizeDrawingSegments(tab2Raw.segments),
    rightAngles: normalizeDrawingRightAngles(tab2Raw.rightAngles),
    angleArcs: normalizeDrawingAngleArcs(tab2Raw.angleArcs),
    labels: normalizeDrawingLabels(tab2Raw.labels),
  };

  const tab3Solution: Tab3SolutionData = {
    step1Angles: normalizeSolutionLines(tab3Raw.step1Angles),
    step2LawOfSines: normalizeSolutionLines(tab3Raw.step2LawOfSines),
    step3EyeHeight: normalizeSolutionLines(tab3Raw.step3EyeHeight),
    step4TotalHeight: normalizeSolutionLines(tab3Raw.step4TotalHeight),
    finalHeightMeters: toStringValue(tab3Raw.finalHeightMeters),
  };

  const progress = computeGroupProgress(tab1Data, tab2Drawing, tab3Solution);

  return {
    groupId,
    project: GROUPS_BY_ID[groupId].project,
    online: Boolean(data.online),
    lastActiveAt: toFiniteNumber(data.lastActiveAt, defaults.lastActiveAt),
    status: isValidGroupStatus(data.status) ? data.status : defaults.status,
    startedAt: toNullableFiniteNumber(data.startedAt),
    submittedAt: toNullableFiniteNumber(data.submittedAt),
    elapsedSec: toNullableFiniteNumber(data.elapsedSec),
    progress,
    tab1Data,
    tab2Drawing,
    tab3Solution,
  };
}

function sanitizeTab2Drawing(drawing: Tab2DrawingData): Tab2DrawingData {
  return {
    points: drawing.points.map((p) => ({
      id: p.id,
      label: p.label,
      x: p.x,
      y: p.y,
    })),
    segments: drawing.segments.map((seg) => {
      const clean: DrawingSegment = {
        id: seg.id,
        fromId: seg.fromId,
        toId: seg.toId,
        dashed: seg.dashed,
      };
      if (seg.label !== undefined) {
        clean.label = seg.label;
      }
      return clean;
    }),
    rightAngles: drawing.rightAngles.map((ra) => ({
      id: ra.id,
      vertexId: ra.vertexId,
      leg1Id: ra.leg1Id,
      leg2Id: ra.leg2Id,
    })),
    angleArcs: drawing.angleArcs.map((arc) => ({
      id: arc.id,
      vertexId: arc.vertexId,
      arm1Id: arc.arm1Id,
      arm2Id: arc.arm2Id,
      label: arc.label,
    })),
    labels: drawing.labels.map((lbl) => ({
      id: lbl.id,
      x: lbl.x,
      y: lbl.y,
      text: lbl.text,
    })),
  };
}

export async function ensureSessionExists(roomCode: string): Promise<void> {
  if (!db) {
    return;
  }
  const firestore = db;
  const normalizedCode = normalizeRoomCode(roomCode);
  const sessionRef = doc(firestore, SESSIONS_COLLECTION, normalizedCode);

  await runTransaction(firestore, async (transaction) => {
    const sessionSnap = await transaction.get(sessionRef);
    const groupRefs = GROUP_IDS.map((groupId) => ({
      groupId,
      ref: doc(
        firestore,
        SESSIONS_COLLECTION,
        normalizedCode,
        GROUPS_SUBCOLLECTION,
        groupId
      ),
    }));
    const groupSnaps = await Promise.all(
      groupRefs.map((entry) => transaction.get(entry.ref))
    );

    const now = Date.now();
    if (!sessionSnap.exists()) {
      transaction.set(
        sessionRef,
        createDefaultSessionDoc(normalizedCode, now)
      );
    }

    groupRefs.forEach((entry, index) => {
      if (!groupSnaps[index].exists()) {
        transaction.set(
          entry.ref,
          createDefaultGroupDoc(entry.groupId, now)
        );
      }
    });
  });
}

export function subscribeSession(
  roomCode: string,
  onChange: (session: SessionDoc | null) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  if (!db) {
    return () => {};
  }
  const normalizedCode = normalizeRoomCode(roomCode);
  const sessionRef = doc(db, SESSIONS_COLLECTION, normalizedCode);

  return onSnapshot(
    sessionRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onChange(null);
        return;
      }
      onChange(normalizeSessionDoc(normalizedCode, snapshot.data()));
    },
    (error) => {
      onError?.(error);
    }
  );
}

export function subscribeGroups(
  roomCode: string,
  onChange: (groups: Record<GroupId, GroupDoc>) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  if (!db) {
    return () => {};
  }
  const normalizedCode = normalizeRoomCode(roomCode);
  const groupsCol = collection(
    db,
    SESSIONS_COLLECTION,
    normalizedCode,
    GROUPS_SUBCOLLECTION
  );

  return onSnapshot(
    groupsCol,
    (snapshot) => {
      const result = createDefaultGroupsRecord();
      snapshot.forEach((docSnap) => {
        if (isValidGroupId(docSnap.id)) {
          result[docSnap.id] = normalizeGroupDoc(docSnap.id, docSnap.data());
        }
      });
      onChange(result);
    },
    (error) => {
      onError?.(error);
    }
  );
}

export function subscribeGroup(
  roomCode: string,
  groupId: GroupId,
  onChange: (group: GroupDoc | null) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  if (!db) {
    return () => {};
  }
  const normalizedCode = normalizeRoomCode(roomCode);
  const groupRef = doc(
    db,
    SESSIONS_COLLECTION,
    normalizedCode,
    GROUPS_SUBCOLLECTION,
    groupId
  );

  return onSnapshot(
    groupRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onChange(null);
        return;
      }
      onChange(normalizeGroupDoc(groupId, snapshot.data()));
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function submitGroupReport(
  roomCode: string,
  groupId: GroupId
): Promise<SubmitGroupResult> {
  if (!db) {
    return { ok: false, reason: "not_configured" };
  }
  const firestore = db;
  const normalizedCode = normalizeRoomCode(roomCode);
  const sessionRef = doc(firestore, SESSIONS_COLLECTION, normalizedCode);
  const groupRef = doc(
    firestore,
    SESSIONS_COLLECTION,
    normalizedCode,
    GROUPS_SUBCOLLECTION,
    groupId
  );
  const project = GROUPS_BY_ID[groupId].project;

  try {
    return await runTransaction(firestore, async (transaction) => {
      const sessionSnap = await transaction.get(sessionRef);
      const groupSnap = await transaction.get(groupRef);

      if (!sessionSnap.exists()) {
        return { ok: false, reason: "session_not_found" } as const;
      }

      const session = normalizeSessionDoc(normalizedCode, sessionSnap.data());
      if (session.isStopped) {
        return { ok: false, reason: "session_stopped" } as const;
      }
      if (session.sessionStartedAtMs === null) {
        return { ok: false, reason: "session_not_started" } as const;
      }

      const existingGroup = groupSnap.exists()
        ? normalizeGroupDoc(groupId, groupSnap.data())
        : null;

      if (existingGroup?.status === "submitted") {
        return { ok: false, reason: "already_submitted" } as const;
      }

      const now = Date.now();
      const originMs =
        session.sessionStartedAtMs ??
        existingGroup?.startedAt ??
        (session.createdAt > 0 ? session.createdAt : now);
      const elapsedSec = Math.max(0, Math.round((now - originMs) / 1000));
      const resolvedStartedAt = existingGroup?.startedAt ?? originMs;

      if (groupSnap.exists()) {
        transaction.update(groupRef, {
          status: "submitted",
          startedAt: resolvedStartedAt,
          submittedAt: now,
          elapsedSec,
          online: true,
          lastActiveAt: now,
        });
      } else {
        const baseGroup = createDefaultGroupDoc(groupId, now);
        transaction.set(groupRef, {
          ...baseGroup,
          status: "submitted",
          startedAt: resolvedStartedAt,
          submittedAt: now,
          elapsedSec,
          online: true,
          lastActiveAt: now,
        });
      }

      const sessionPatch: Record<string, unknown> = {
        updatedAt: now,
      };
      if (session.firstSubmittedGroupIds[project] === null) {
        sessionPatch[`firstSubmittedGroupIds.${project}`] = groupId;
        sessionPatch[`projectLocks.${project}`] = {
          locked: false,
          winnerGroupId: groupId,
          lockedAt: now,
        };
      }

      transaction.update(sessionRef, sessionPatch);

      return { ok: true, submittedAt: now, elapsedSec } as const;
    });
  } catch (error) {
    return {
      ok: false,
      reason: "error",
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function startReportingSession(roomCode: string): Promise<void> {
  if (!db) {
    return;
  }
  const firestore = db;
  const normalizedCode = normalizeRoomCode(roomCode);
  const sessionRef = doc(firestore, SESSIONS_COLLECTION, normalizedCode);

  await runTransaction(firestore, async (transaction) => {
    const sessionSnap = await transaction.get(sessionRef);
    if (!sessionSnap.exists()) {
      return;
    }

    const now = Date.now();
    transaction.update(sessionRef, {
      sessionStartedAtMs: now,
      sessionStoppedAtMs: null,
      isStopped: false,
      status: "active",
      updatedAt: now,
    });
  });
}

export async function stopReportingSession(roomCode: string): Promise<void> {
  if (!db) {
    return;
  }
  const firestore = db;
  const normalizedCode = normalizeRoomCode(roomCode);
  const sessionRef = doc(firestore, SESSIONS_COLLECTION, normalizedCode);

  await runTransaction(firestore, async (transaction) => {
    const sessionSnap = await transaction.get(sessionRef);
    if (!sessionSnap.exists()) {
      return;
    }

    const now = Date.now();
    transaction.update(sessionRef, {
      isStopped: true,
      sessionStoppedAtMs: now,
      status: "finished",
      updatedAt: now,
    });
  });
}

async function updateGroupTabField(
  roomCode: string,
  groupId: GroupId,
  patch: Partial<Pick<GroupDoc, "tab1Data" | "tab2Drawing" | "tab3Solution">>
): Promise<UpdateTabResult> {
  if (!db) {
    return { ok: false, reason: "not_configured" };
  }
  const firestore = db;
  const normalizedCode = normalizeRoomCode(roomCode);
  const sessionRef = doc(firestore, SESSIONS_COLLECTION, normalizedCode);
  const groupRef = doc(
    firestore,
    SESSIONS_COLLECTION,
    normalizedCode,
    GROUPS_SUBCOLLECTION,
    groupId
  );

  try {
    return await runTransaction(firestore, async (transaction) => {
      const sessionSnap = await transaction.get(sessionRef);
      const groupSnap = await transaction.get(groupRef);

      if (!sessionSnap.exists()) {
        return { ok: false, reason: "session_not_found" } as const;
      }

      const session = normalizeSessionDoc(normalizedCode, sessionSnap.data());
      const now = Date.now();
      const baseGroup = groupSnap.exists()
        ? normalizeGroupDoc(groupId, groupSnap.data())
        : createDefaultGroupDoc(groupId, now);

      if (
        session.sessionStartedAtMs === null ||
        session.isStopped ||
        baseGroup.status === "submitted"
      ) {
        return { ok: false, reason: "locked" } as const;
      }

      const nextTab1 = patch.tab1Data ?? baseGroup.tab1Data;
      const nextTab2 = patch.tab2Drawing ?? baseGroup.tab2Drawing;
      const nextTab3 = patch.tab3Solution ?? baseGroup.tab3Solution;
      const progress = computeGroupProgress(nextTab1, nextTab2, nextTab3);
      const nextStatus: GroupStatus =
        baseGroup.status === "idle" ? "working" : baseGroup.status;
      const resolvedStartedAt = baseGroup.startedAt ?? now;

      if (groupSnap.exists()) {
        transaction.update(groupRef, {
          ...patch,
          progress,
          status: nextStatus,
          startedAt: resolvedStartedAt,
          online: true,
          lastActiveAt: now,
        });
      } else {
        transaction.set(groupRef, {
          ...baseGroup,
          ...patch,
          progress,
          status: nextStatus,
          startedAt: resolvedStartedAt,
          online: true,
          lastActiveAt: now,
        });
      }

      return { ok: true, progress } as const;
    });
  } catch (error) {
    return {
      ok: false,
      reason: "error",
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function updateGroupTab1(
  roomCode: string,
  groupId: GroupId,
  tab1Data: Tab1FieldData
): Promise<UpdateTabResult> {
  return updateGroupTabField(roomCode, groupId, { tab1Data });
}

export async function updateGroupTab2(
  roomCode: string,
  groupId: GroupId,
  tab2Drawing: Tab2DrawingData
): Promise<UpdateTabResult> {
  return updateGroupTabField(roomCode, groupId, {
    tab2Drawing: sanitizeTab2Drawing(tab2Drawing),
  });
}

export async function updateGroupTab3(
  roomCode: string,
  groupId: GroupId,
  tab3Solution: Tab3SolutionData
): Promise<UpdateTabResult> {
  return updateGroupTabField(roomCode, groupId, { tab3Solution });
}

export async function updateGroupPresence(
  roomCode: string,
  groupId: GroupId,
  online: boolean
): Promise<void> {
  if (!db) {
    return;
  }
  const normalizedCode = normalizeRoomCode(roomCode);
  const groupRef = doc(
    db,
    SESSIONS_COLLECTION,
    normalizedCode,
    GROUPS_SUBCOLLECTION,
    groupId
  );

  try {
    await updateDoc(groupRef, {
      online,
      lastActiveAt: Date.now(),
    });
  } catch {
    // Ignore missing room or transient disconnect errors during unload
  }
}

function sanitizeReferenceValue(value: number | null): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  return Math.round(value * 1000) / 1000;
}

export async function updateReferenceHeights(
  roomCode: string,
  referenceHeights: ReferenceHeights
): Promise<void> {
  if (!db) {
    return;
  }
  const firestore = db;
  const normalizedCode = normalizeRoomCode(roomCode);
  const sessionRef = doc(firestore, SESSIONS_COLLECTION, normalizedCode);

  const sanitized: ReferenceHeights = {
    flagpole: sanitizeReferenceValue(referenceHeights.flagpole),
    building: sanitizeReferenceValue(referenceHeights.building),
  };

  await runTransaction(firestore, async (transaction) => {
    const snap = await transaction.get(sessionRef);
    if (!snap.exists()) {
      return;
    }
    transaction.update(sessionRef, {
      referenceHeights: sanitized,
      updatedAt: Date.now(),
    });
  });
}

export async function setRevealReference(
  roomCode: string,
  reveal: boolean
): Promise<void> {
  if (!db) {
    return;
  }
  const firestore = db;
  const normalizedCode = normalizeRoomCode(roomCode);
  const sessionRef = doc(firestore, SESSIONS_COLLECTION, normalizedCode);

  await runTransaction(firestore, async (transaction) => {
    const snap = await transaction.get(sessionRef);
    if (!snap.exists()) {
      return;
    }
    transaction.update(sessionRef, {
      revealReference: Boolean(reveal),
      updatedAt: Date.now(),
    });
  });
}

export async function resetRoomData(roomCode: string): Promise<void> {
  if (!db) {
    return;
  }
  const firestore = db;
  const normalizedCode = normalizeRoomCode(roomCode);
  const sessionRef = doc(firestore, SESSIONS_COLLECTION, normalizedCode);

  await runTransaction(firestore, async (transaction) => {
    const snap = await transaction.get(sessionRef);
    const now = Date.now();
    const existingData = snap.exists() ? snap.data() : null;
    const existingCreatedAt = existingData
      ? toFiniteNumber(existingData.createdAt, now)
      : now;

    const resetSession: SessionDoc = {
      ...createDefaultSessionDoc(normalizedCode, now),
      createdAt: existingCreatedAt,
      updatedAt: now,
      lastResetAt: now,
    };

    transaction.set(sessionRef, resetSession);

    for (const gid of GROUP_IDS) {
      const groupRef = doc(
        firestore,
        SESSIONS_COLLECTION,
        normalizedCode,
        GROUPS_SUBCOLLECTION,
        gid
      );
      transaction.set(groupRef, createDefaultGroupDoc(gid, now));
    }
  });
}
