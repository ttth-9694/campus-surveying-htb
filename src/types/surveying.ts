export type ProjectId = "flagpole" | "building";
export type GroupId = "group1" | "group2" | "group3" | "group4";
export type DemoGroupId = "demo";
export type StudentGroupId = GroupId | DemoGroupId;
export type SessionStatus = "waiting" | "active" | "presenting" | "finished";
export type GroupStatus = "idle" | "working" | "submitted";

export interface ProjectLockState {
  locked: boolean;
  winnerGroupId: GroupId | null;
  lockedAt: number | null;
}

export interface ReferenceHeights {
  flagpole: number | null;
  building: number | null;
}

export interface SessionDoc {
  roomCode: string;
  status: SessionStatus;
  timerDurationSec: number;
  timerRunning: boolean;
  timerEndAtMs: number | null;
  timerRemainingSec: number;
  sessionStartedAtMs: number | null;
  sessionStoppedAtMs: number | null;
  isStopped: boolean;
  firstSubmittedGroupIds: Record<ProjectId, GroupId | null>;
  projectLocks: Record<ProjectId, ProjectLockState>;
  referenceHeights: ReferenceHeights;
  revealReference: boolean;
  createdAt: number;
  updatedAt: number;
  lastResetAt: number | null;
}

export interface Tab1FieldData {
  h0: string;
  bc: string;
  beta: string;
  alpha: string;
  note: string;
}

export interface DrawingPoint {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface DrawingSegment {
  id: string;
  fromId: string;
  toId: string;
  dashed: boolean;
  label?: string;
}

export interface DrawingRightAngle {
  id: string;
  vertexId: string;
  leg1Id: string;
  leg2Id: string;
}

export interface DrawingAngleArc {
  id: string;
  vertexId: string;
  arm1Id: string;
  arm2Id: string;
  label: string;
}

export interface DrawingLabel {
  id: string;
  x: number;
  y: number;
  text: string;
}

export interface Tab2DrawingData {
  points: DrawingPoint[];
  segments: DrawingSegment[];
  rightAngles: DrawingRightAngle[];
  angleArcs: DrawingAngleArc[];
  labels: DrawingLabel[];
}

export interface SolutionLine {
  id: string;
  caption: string;
  latex: string;
}

export interface Tab3SolutionData {
  step1Angles: SolutionLine[];
  step2LawOfSines: SolutionLine[];
  step3EyeHeight: SolutionLine[];
  step4TotalHeight: SolutionLine[];
  finalHeightMeters: string;
}

export interface GroupProgress {
  tab1Done: boolean;
  tab2Done: boolean;
  tab3Done: boolean;
  percent: number;
}

export interface GroupDoc {
  groupId: GroupId;
  project: ProjectId;
  online: boolean;
  lastActiveAt: number;
  status: GroupStatus;
  startedAt: number | null;
  submittedAt: number | null;
  elapsedSec: number | null;
  progress: GroupProgress;
  tab1Data: Tab1FieldData;
  tab2Drawing: Tab2DrawingData;
  tab3Solution: Tab3SolutionData;
}

export type ConnectionStatus =
  | "unconfigured"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "error";

export type SubmitGroupResult =
  | { ok: true; submittedAt: number; elapsedSec: number }
  | { ok: false; reason: "session_not_started" }
  | { ok: false; reason: "session_stopped" }
  | { ok: false; reason: "already_submitted" }
  | {
      ok: false;
      reason: "not_configured" | "session_not_found" | "error";
      message?: string;
    };

export type UpdateTabResult =
  | { ok: true; progress: GroupProgress }
  | {
      ok: false;
      reason: "locked" | "not_configured" | "session_not_found" | "error";
      message?: string;
    };
