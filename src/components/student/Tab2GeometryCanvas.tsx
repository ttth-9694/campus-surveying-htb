"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { BilingualText } from "@/components/BilingualText";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  computeAngleArcData,
  computeAngleLabelPosOnBisector,
  computeRightAngleCorners,
  computeSegmentLabelPos,
  estimatePillWidth,
  formatDynamicDiagramLabel,
  GeometryLayers,
  GeometryViewer,
  GRID_SIZE,
  GROUND_Y,
  SVG_HEIGHT,
  SVG_WIDTH,
  type Point2D,
} from "@/components/GeometryViewer";
import {
  AlertTriangleIcon,
  AngleArcIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  CheckIcon,
  CloseIcon,
  CompassIcon,
  CursorPointerIcon,
  EraserIcon,
  GridIcon,
  LockIcon,
  PointDotIcon,
  RightAngleIcon,
  SegmentLineIcon,
  TextLabelIcon,
  TrashIcon,
  UndoIcon,
} from "@/components/ProjectIcons";
import { PROJECTS } from "@/lib/constants";
import { UI_TEXT, type BilingualString } from "@/lib/i18n";
import { isTransientNetworkError } from "@/hooks/useSessionSync";
import {
  createEmptyTab2Drawing,
  updateGroupTab2,
} from "@/lib/sessionService";
import type {
  DrawingAngleArc,
  DrawingLabel,
  DrawingPoint,
  DrawingRightAngle,
  DrawingSegment,
  GroupId,
  ProjectId,
  Tab1FieldData,
  Tab2DrawingData,
} from "@/types/surveying";

type SaveStatus = "idle" | "saving" | "saved" | "local" | "locked" | "error";

type DrawingStep = 1 | 2 | 3 | 4;

type GeometryTool =
  | "point"
  | "segment"
  | "angleArc"
  | "rightAngle"
  | "label"
  | "select"
  | "eraser";

type SelectTarget =
  | { readonly kind: "point"; readonly id: string }
  | { readonly kind: "segment"; readonly id: string }
  | { readonly kind: "rightAngle"; readonly id: string }
  | { readonly kind: "angleArc"; readonly id: string }
  | { readonly kind: "label"; readonly id: string };

interface DragState {
  readonly id: string;
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  readonly startSnapshot: Tab2DrawingData;
  moved: boolean;
}

const MAX_UNDO_STEPS = 30;
const POINT_TOLERANCE = 24;

const REQUIRED_POINTS = ["A", "B", "C", "H", "D", "E"] as const;
type RequiredPointName = (typeof REQUIRED_POINTS)[number];

const ANGLE_QUICK_LABELS = ["α", "β", "180° - α", "α - β"] as const;
const STEP4_DATA_LABELS = ["h₀", "AB"] as const;
type Step4DataLabelKey = (typeof STEP4_DATA_LABELS)[number];

const DEFAULT_STEP_TOOL: Record<DrawingStep, GeometryTool> = {
  1: "point",
  2: "segment",
  3: "angleArc",
  4: "label",
};

const ALLOWED_STEP_TOOLS: Record<DrawingStep, readonly GeometryTool[]> = {
  1: ["point"],
  2: ["segment", "eraser"],
  3: ["angleArc", "rightAngle", "eraser"],
  4: ["label", "select", "eraser"],
};

function createElementId(prefix: string): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10_000)}`;
}

function getPlacedRequiredPointsMap(
  points: readonly DrawingPoint[]
): Map<RequiredPointName, DrawingPoint> {
  const map = new Map<RequiredPointName, DrawingPoint>();
  for (const pt of points) {
    const upper = pt.label.trim().toUpperCase();
    if (
      (REQUIRED_POINTS as readonly string[]).includes(upper) &&
      !map.has(upper as RequiredPointName)
    ) {
      map.set(upper as RequiredPointName, pt);
    }
  }
  return map;
}

function getInitialDrawingStep(drawing: Tab2DrawingData): DrawingStep {
  const placed = getPlacedRequiredPointsMap(drawing.points);
  const hasAllSix = REQUIRED_POINTS.every((name) => placed.has(name));
  if (!hasAllSix) {
    return 1;
  }
  if (drawing.labels.length > 0) {
    return 4;
  }
  if (drawing.angleArcs.length > 0 || drawing.rightAngles.length > 0) {
    return 3;
  }
  return 2;
}

function getRequiredPointRole(
  pointName: RequiredPointName,
  project: ProjectId
): BilingualString {
  const roles = UI_TEXT.tab2.pointChecklist.roles;
  switch (pointName) {
    case "A":
      return roles.A;
    case "B":
      return roles.B;
    case "C":
      return project === "flagpole" ? roles.C_flagpole : roles.C_building;
    case "H":
      return project === "flagpole" ? roles.H_flagpole : roles.H_building;
    case "D":
      return roles.D;
    case "E":
      return roles.E;
  }
}

type PointValidationResult =
  | { readonly ok: true; readonly point: Point2D }
  | { readonly ok: false; readonly error: BilingualString };

function validateRequiredPointPlacement(
  pointName: RequiredPointName,
  pos: Point2D,
  placedMap: ReadonlyMap<RequiredPointName, DrawingPoint>,
  project: ProjectId
): PointValidationResult {
  const errs = UI_TEXT.tab2.pointChecklist.errors;

  if (pointName === "A") {
    if (pos.y >= GROUND_Y - POINT_TOLERANCE) {
      return { ok: false, error: errs.A_belowGround };
    }
    if (pos.y < 60 || pos.x < 40 || pos.x > SVG_WIDTH - 40) {
      return { ok: false, error: errs.A_tooCloseEdge };
    }
    return { ok: true, point: { x: pos.x, y: pos.y } };
  }

  if (pointName === "B") {
    const ptA = placedMap.get("A");
    if (!ptA) {
      return { ok: false, error: errs.A_belowGround };
    }
    if (Math.abs(pos.y - ptA.y) > POINT_TOLERANCE) {
      return { ok: false, error: errs.B_sameHeight };
    }
    if (Math.abs(pos.x - ptA.x) < 40) {
      return { ok: false, error: errs.B_tooCloseA };
    }
    return { ok: true, point: { x: pos.x, y: ptA.y } };
  }

  if (pointName === "C") {
    const ptA = placedMap.get("A");
    const ptB = placedMap.get("B");
    if (!ptA || !ptB) {
      return { ok: false, error: errs.B_sameHeight };
    }
    if (pos.y >= ptA.y - 30) {
      return {
        ok: false,
        error:
          project === "flagpole"
            ? errs.C_higherThanA_flagpole
            : errs.C_higherThanA_building,
      };
    }
    const sameCorrectSide = (pos.x - ptA.x) * (ptA.x - ptB.x) > 0;
    const clearOfVerticalA = Math.abs(pos.x - ptA.x) >= 20;
    if (!sameCorrectSide || !clearOfVerticalA) {
      return {
        ok: false,
        error:
          project === "flagpole"
            ? errs.C_wrongSide_flagpole
            : errs.C_wrongSide_building,
      };
    }
    return { ok: true, point: { x: pos.x, y: pos.y } };
  }

  if (pointName === "H") {
    const ptC = placedMap.get("C");
    if (!ptC) {
      return {
        ok: false,
        error:
          project === "flagpole"
            ? errs.H_position_flagpole
            : errs.H_position_building,
      };
    }
    if (
      Math.abs(pos.x - ptC.x) > POINT_TOLERANCE ||
      Math.abs(pos.y - GROUND_Y) > POINT_TOLERANCE
    ) {
      return {
        ok: false,
        error:
          project === "flagpole"
            ? errs.H_position_flagpole
            : errs.H_position_building,
      };
    }
    return { ok: true, point: { x: ptC.x, y: GROUND_Y } };
  }

  if (pointName === "D") {
    const ptA = placedMap.get("A");
    const ptC = placedMap.get("C");
    const ptH = placedMap.get("H");
    if (!ptA || !ptC || !ptH) {
      return { ok: false, error: errs.D_position };
    }
    const alignedWithA = Math.abs(pos.y - ptA.y) <= POINT_TOLERANCE;
    const onSegmentCH =
      Math.abs(pos.x - ptC.x) <= POINT_TOLERANCE &&
      ptC.y < ptA.y &&
      ptA.y < ptH.y;
    if (!alignedWithA || !onSegmentCH) {
      return { ok: false, error: errs.D_position };
    }
    return { ok: true, point: { x: ptC.x, y: ptA.y } };
  }

  // Point E
  const ptB = placedMap.get("B");
  if (!ptB) {
    return { ok: false, error: errs.E_position };
  }
  if (
    Math.abs(pos.x - ptB.x) > POINT_TOLERANCE ||
    Math.abs(pos.y - GROUND_Y) > POINT_TOLERANCE
  ) {
    return { ok: false, error: errs.E_position };
  }
  return { ok: true, point: { x: ptB.x, y: GROUND_Y } };
}

function cloneDrawing(drawing: Tab2DrawingData): Tab2DrawingData {
  return {
    points: drawing.points.map((p) => ({ ...p })),
    segments: drawing.segments.map((s) => ({ ...s })),
    rightAngles: drawing.rightAngles.map((ra) => ({ ...ra })),
    angleArcs: drawing.angleArcs.map((arc) => ({ ...arc })),
    labels: drawing.labels.map((lbl) => ({ ...lbl })),
  };
}

function isDrawingEmpty(drawing: Tab2DrawingData): boolean {
  return (
    drawing.points.length === 0 &&
    drawing.segments.length === 0 &&
    drawing.rightAngles.length === 0 &&
    drawing.angleArcs.length === 0 &&
    drawing.labels.length === 0
  );
}

interface DraftSyncState {
  readonly draft: Tab2DrawingData;
  readonly savedKey: string | null;
  readonly knownKeys: readonly string[];
}

interface PointErrorState {
  readonly id: number;
  readonly pointName: RequiredPointName;
  readonly message: BilingualString;
  readonly pos: Point2D;
  readonly showPulse: boolean;
}

export interface Tab2GeometryCanvasProps {
  readonly roomCode: string;
  readonly groupId: GroupId;
  readonly project: ProjectId;
  readonly data: Tab2DrawingData;
  readonly fieldData?: Tab1FieldData;
  readonly isReadOnly: boolean;
  readonly canSync: boolean;
  readonly onDraftChange?: (draft: Tab2DrawingData) => void;
  readonly onSynced?: () => void;
  readonly registerFlush?: (flush: () => Promise<void>) => void;
}

export function Tab2GeometryCanvas({
  roomCode,
  groupId,
  project,
  data,
  fieldData,
  isReadOnly,
  canSync,
  onDraftChange,
  onSynced,
  registerFlush,
}: Tab2GeometryCanvasProps) {
  const { t } = useLanguage();
  const [draftState, setDraftState] = useState<DraftSyncState | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [history, setHistory] = useState<readonly Tab2DrawingData[]>([]);

  const [drawingStep, setDrawingStep] = useState<DrawingStep>(() =>
    getInitialDrawingStep(data)
  );
  const [activeTool, setActiveTool] = useState<GeometryTool>(() =>
    DEFAULT_STEP_TOOL[getInitialDrawingStep(data)]
  );
  const [snapToGrid, setSnapToGrid] = useState(true);

  const [pendingPoints, setPendingPoints] = useState<readonly string[]>([]);
  const [pendingAngleTriple, setPendingAngleTriple] = useState<{
    readonly arm1Id: string;
    readonly vertexId: string;
    readonly arm2Id: string;
  } | null>(null);
  const [customAngleText, setCustomAngleText] = useState("");

  const [pendingLabelPos, setPendingLabelPos] = useState<Point2D | null>(null);
  const [activeLabelPreset, setActiveLabelPreset] =
    useState<Step4DataLabelKey | null>(null);

  const [pointError, setPointError] = useState<PointErrorState | null>(null);
  const [selectedLabelId, setSelectedLabelId] = useState<string | null>(null);
  const [hoveredDeleteId, setHoveredDeleteId] = useState<string | null>(null);
  const [cursorSvgPos, setCursorSvgPos] = useState<Point2D | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const latestDragDraftRef = useRef<Tab2DrawingData | null>(null);
  const debounceTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const errorSeqRef = useRef(0);
  const saveVersionRef = useRef(0);
  const latestPendingRef = useRef<Tab2DrawingData | null>(null);
  const isDirtyRef = useRef(false);

  const remoteKey = useMemo(() => JSON.stringify(data), [data]);
  const latestRemoteKeyRef = useRef(remoteKey);

  useEffect(() => {
    latestRemoteKeyRef.current = remoteKey;
  }, [remoteKey]);

  const remoteMatchesSaved =
    draftState !== null &&
    draftState.savedKey !== null &&
    remoteKey === draftState.savedKey;
  const remoteHasExternalEdit =
    draftState !== null &&
    draftState.savedKey !== null &&
    !draftState.knownKeys.includes(remoteKey);

  const current = isReadOnly
    ? data
    : draftState === null || remoteMatchesSaved || remoteHasExternalEdit
      ? data
      : draftState.draft;

  const theme = PROJECTS[project].theme;
  const accent = project === "flagpole" ? "red" : "amber";

  const placedPointsMap = useMemo(
    () => getPlacedRequiredPointsMap(current.points),
    [current.points]
  );
  const allSixPointsPlaced = REQUIRED_POINTS.every((name) =>
    placedPointsMap.has(name)
  );
  const nextRequiredPoint: RequiredPointName | null =
    REQUIRED_POINTS.find((name) => !placedPointsMap.has(name)) ?? null;

  const effectiveStep: DrawingStep = allSixPointsPlaced ? drawingStep : 1;
  const allowedTools = ALLOWED_STEP_TOOLS[effectiveStep];
  const effectiveTool: GeometryTool = allowedTools.includes(activeTool)
    ? activeTool
    : DEFAULT_STEP_TOOL[effectiveStep];

  const activePointError =
    effectiveStep === 1 &&
    pointError !== null &&
    pointError.pointName === nextRequiredPoint
      ? pointError
      : null;

  const commitDraft = useCallback(
    async (draftToSave: Tab2DrawingData, version: number) => {
      if (!canSync) {
        if (saveVersionRef.current === version) {
          setSaveStatus("local");
        }
        return;
      }

      const result = await updateGroupTab2(roomCode, groupId, draftToSave);
      if (saveVersionRef.current !== version) {
        return;
      }

      if (result.ok) {
        latestPendingRef.current = null;
        isDirtyRef.current = false;
        setSaveStatus("saved");
        const savedKey = JSON.stringify(draftToSave);
        setDraftState((prev) => ({
          draft: draftToSave,
          savedKey,
          knownKeys: [
            ...(prev?.knownKeys ?? []),
            latestRemoteKeyRef.current,
            savedKey,
          ].slice(-8),
        }));
        onSynced?.();
      } else if (result.reason === "not_configured") {
        isDirtyRef.current = false;
        setSaveStatus("local");
      } else if (result.reason === "locked") {
        latestPendingRef.current = null;
        isDirtyRef.current = false;
        setSaveStatus("locked");
        setDraftState(null);
      } else {
        const offlineOrTransient =
          (typeof navigator !== "undefined" && !navigator.onLine) ||
          isTransientNetworkError(result.message);
        setSaveStatus(offlineOrTransient ? "local" : "error");
      }
    },
    [canSync, groupId, onSynced, roomCode]
  );

  const flush = useCallback(async () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const pending = latestPendingRef.current;
    if (!isDirtyRef.current || !pending || isReadOnly || !canSync) {
      return;
    }
    setSaveStatus("saving");
    await commitDraft(pending, saveVersionRef.current);
  }, [canSync, commitDraft, isReadOnly]);

  useEffect(() => {
    registerFlush?.(flush);
  }, [flush, registerFlush]);

  useEffect(() => {
    if (isReadOnly) {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      latestPendingRef.current = null;
      latestDragDraftRef.current = null;
      isDirtyRef.current = false;
    }
  }, [isReadOnly]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
    };
  }, []);

  const triggerPointValidationError = useCallback(
    (
      pointName: RequiredPointName,
      message: BilingualString,
      pos: Point2D
    ) => {
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
      errorSeqRef.current += 1;
      const errId = errorSeqRef.current;
      setPointError({
        id: errId,
        pointName,
        message,
        pos,
        showPulse: true,
      });
      pulseTimerRef.current = window.setTimeout(() => {
        pulseTimerRef.current = null;
        setPointError((prev) =>
          prev && prev.id === errId ? { ...prev, showPulse: false } : prev
        );
      }, 2200);
    },
    []
  );

  const scheduleSave = useCallback(
    (nextDraft: Tab2DrawingData) => {
      if (isReadOnly) {
        return;
      }
      isDirtyRef.current = true;
      latestPendingRef.current = nextDraft;
      const nextKey = JSON.stringify(nextDraft);
      setDraftState((prev) => ({
        draft: nextDraft,
        savedKey: null,
        knownKeys: [
          ...(prev?.knownKeys ?? [latestRemoteKeyRef.current]),
          nextKey,
        ].slice(-8),
      }));
      onDraftChange?.(nextDraft);

      saveVersionRef.current += 1;
      const version = saveVersionRef.current;

      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }

      if (!canSync) {
        setSaveStatus("local");
        return;
      }

      setSaveStatus("saving");
      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        void commitDraft(nextDraft, version);
      }, 500);
    },
    [canSync, commitDraft, isReadOnly, onDraftChange]
  );

  const applyChange = useCallback(
    (nextDraft: Tab2DrawingData, pushToHistory = true) => {
      if (isReadOnly) {
        return;
      }
      if (pushToHistory) {
        const snapshot = cloneDrawing(current);
        setHistory((prev) => [...prev.slice(-(MAX_UNDO_STEPS - 1)), snapshot]);
      }
      scheduleSave(nextDraft);
    },
    [current, isReadOnly, scheduleSave]
  );

  const resetTransientInteraction = useCallback(() => {
    setPendingPoints([]);
    setPendingAngleTriple(null);
    setPendingLabelPos(null);
    setActiveLabelPreset(null);
    setSelectedLabelId(null);
    setHoveredDeleteId(null);
    setPointError(null);
    setConfirmClearOpen(false);
  }, []);

  const handleUndo = useCallback(() => {
    if (isReadOnly || history.length === 0) {
      return;
    }
    const previous = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    resetTransientInteraction();
    scheduleSave(previous);
  }, [history, isReadOnly, resetTransientInteraction, scheduleSave]);

  useEffect(() => {
    if (isReadOnly) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        resetTransientInteraction();
        return;
      }

      const target = event.target as HTMLElement | null;
      const isTextInput =
        target !== null &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if (
        !isTextInput &&
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "z" &&
        !event.shiftKey
      ) {
        event.preventDefault();
        handleUndo();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleUndo, isReadOnly, resetTransientInteraction]);

  function getSvgPoint(
    clientX: number,
    clientY: number,
    shouldSnap: boolean
  ): Point2D | null {
    const svg = svgRef.current;
    if (!svg) {
      return null;
    }

    let rawX: number | null = null;
    let rawY: number | null = null;

    const ctm = svg.getScreenCTM();
    if (ctm) {
      try {
        const inv = ctm.inverse();
        if (typeof DOMPoint !== "undefined") {
          const transformed = new DOMPoint(clientX, clientY).matrixTransform(
            inv
          );
          if (Number.isFinite(transformed.x) && Number.isFinite(transformed.y)) {
            rawX = transformed.x;
            rawY = transformed.y;
          }
        } else {
          const svgPt = svg.createSVGPoint();
          svgPt.x = clientX;
          svgPt.y = clientY;
          const transformed = svgPt.matrixTransform(inv);
          if (Number.isFinite(transformed.x) && Number.isFinite(transformed.y)) {
            rawX = transformed.x;
            rawY = transformed.y;
          }
        }
      } catch {
        // Fallback to getBoundingClientRect below if CTM is singular
      }
    }

    if (rawX === null || rawY === null) {
      const rect = svg.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        return null;
      }

      const scale = Math.min(rect.width / SVG_WIDTH, rect.height / SVG_HEIGHT);
      const offsetX = (rect.width - SVG_WIDTH * scale) / 2;
      const offsetY = (rect.height - SVG_HEIGHT * scale) / 2;

      rawX = (clientX - rect.left - offsetX) / scale;
      rawY = (clientY - rect.top - offsetY) / scale;
    }

    const clamp = (val: number, min: number, max: number) =>
      Math.max(min, Math.min(max, val));

    if (shouldSnap) {
      const sx = Math.round(rawX / GRID_SIZE) * GRID_SIZE;
      const sy = Math.round(rawY / GRID_SIZE) * GRID_SIZE;
      return {
        x: clamp(sx, GRID_SIZE, SVG_WIDTH - GRID_SIZE),
        y: clamp(sy, GRID_SIZE, SVG_HEIGHT - GRID_SIZE),
      };
    }

    return {
      x: Math.round(clamp(rawX, 16, SVG_WIDTH - 16)),
      y: Math.round(clamp(rawY, 16, SVG_HEIGHT - 16)),
    };
  }

  function handleSelectStep(step: DrawingStep) {
    if (step > 1 && !allSixPointsPlaced) {
      return;
    }
    setDrawingStep(step);
    setActiveTool(DEFAULT_STEP_TOOL[step]);
    resetTransientInteraction();
  }

  function handleSelectTool(tool: GeometryTool) {
    if (!allowedTools.includes(tool)) {
      return;
    }
    setActiveTool(tool);
    setPendingPoints([]);
    setPendingAngleTriple(null);
    setPendingLabelPos(null);
    setActiveLabelPreset(null);
    setHoveredDeleteId(null);
    setConfirmClearOpen(false);
    if (tool !== "select") {
      setSelectedLabelId(null);
    }
  }

  function deleteObjectByTarget(target: SelectTarget) {
    if (target.kind === "segment") {
      applyChange(
        {
          ...current,
          segments: current.segments.filter((s) => s.id !== target.id),
        },
        true
      );
    } else if (target.kind === "rightAngle") {
      applyChange(
        {
          ...current,
          rightAngles: current.rightAngles.filter((ra) => ra.id !== target.id),
        },
        true
      );
    } else if (target.kind === "angleArc") {
      applyChange(
        {
          ...current,
          angleArcs: current.angleArcs.filter((arc) => arc.id !== target.id),
        },
        true
      );
    } else if (target.kind === "label") {
      applyChange(
        {
          ...current,
          labels: current.labels.filter((lbl) => lbl.id !== target.id),
        },
        true
      );
      if (selectedLabelId === target.id) {
        setSelectedLabelId(null);
      }
    }
  }

  function handlePointClick(pointId: string) {
    if (effectiveTool === "segment") {
      if (pendingPoints.length === 0) {
        setPendingPoints([pointId]);
        return;
      }
      const firstId = pendingPoints[0];
      if (firstId === pointId) {
        setPendingPoints([]);
        return;
      }

      const duplicate = current.segments.some(
        (seg) =>
          (seg.fromId === firstId && seg.toId === pointId) ||
          (seg.fromId === pointId && seg.toId === firstId)
      );
      if (duplicate) {
        setPendingPoints([]);
        return;
      }

      const newSeg: DrawingSegment = {
        id: createElementId("seg"),
        fromId: firstId,
        toId: pointId,
        dashed: false,
      };
      setPendingPoints([]);
      applyChange(
        {
          ...current,
          segments: [...current.segments, newSeg],
        },
        true
      );
      return;
    }

    if (effectiveTool === "rightAngle") {
      if (pendingPoints.includes(pointId)) {
        return;
      }
      const nextPts = [...pendingPoints, pointId];
      if (nextPts.length < 3) {
        setPendingPoints(nextPts);
        return;
      }
      const [leg1Id, vertexId, leg2Id] = nextPts;
      const newRightAngle: DrawingRightAngle = {
        id: createElementId("ra"),
        leg1Id,
        vertexId,
        leg2Id,
      };
      setPendingPoints([]);
      applyChange(
        {
          ...current,
          rightAngles: [...current.rightAngles, newRightAngle],
        },
        true
      );
      return;
    }

    if (effectiveTool === "angleArc") {
      if (pendingAngleTriple !== null) {
        setPendingAngleTriple(null);
      }
      if (pendingPoints.includes(pointId)) {
        return;
      }
      const nextPts = [...pendingPoints, pointId];
      if (nextPts.length < 3) {
        setPendingPoints(nextPts);
        return;
      }
      const [arm1Id, vertexId, arm2Id] = nextPts;
      setPendingPoints([]);
      setPendingAngleTriple({ arm1Id, vertexId, arm2Id });
      setCustomAngleText("");
    }
  }

  function handleCommitAngleArc(labelText: string) {
    if (!pendingAngleTriple) {
      return;
    }
    const cleaned = labelText.trim();
    if (cleaned.length === 0) {
      return;
    }
    const newArc: DrawingAngleArc = {
      id: createElementId("arc"),
      arm1Id: pendingAngleTriple.arm1Id,
      vertexId: pendingAngleTriple.vertexId,
      arm2Id: pendingAngleTriple.arm2Id,
      label: cleaned,
    };
    setPendingAngleTriple(null);
    setCustomAngleText("");
    applyChange(
      {
        ...current,
        angleArcs: [...current.angleArcs, newArc],
      },
      true
    );
  }

  function placeDataLabelAt(pos: Point2D, labelKey: Step4DataLabelKey) {
    const newLabel: DrawingLabel = {
      id: createElementId("lbl"),
      x: pos.x,
      y: pos.y,
      text: labelKey,
    };
    setPendingLabelPos(null);
    setActiveLabelPreset(null);
    applyChange(
      {
        ...current,
        labels: [...current.labels, newLabel],
      },
      true
    );
  }

  function handleClickStep4LabelButton(labelKey: Step4DataLabelKey) {
    if (pendingLabelPos) {
      placeDataLabelAt(pendingLabelPos, labelKey);
      return;
    }
    setActiveLabelPreset((prev) => (prev === labelKey ? null : labelKey));
  }

  function handleCanvasBackgroundClick(
    event: ReactPointerEvent<SVGSVGElement>
  ) {
    if (isReadOnly) {
      return;
    }
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    if (effectiveTool === "select") {
      setSelectedLabelId(null);
      return;
    }

    if (effectiveTool === "point") {
      if (!nextRequiredPoint) {
        return;
      }
      const pos = getSvgPoint(event.clientX, event.clientY, snapToGrid);
      if (!pos) {
        return;
      }

      const validation = validateRequiredPointPlacement(
        nextRequiredPoint,
        pos,
        placedPointsMap,
        project
      );

      if (!validation.ok) {
        triggerPointValidationError(nextRequiredPoint, validation.error, pos);
        return;
      }

      setPointError(null);
      const newPoint: DrawingPoint = {
        id: createElementId("pt"),
        label: nextRequiredPoint,
        x: validation.point.x,
        y: validation.point.y,
      };
      applyChange(
        {
          ...current,
          points: [...current.points, newPoint],
        },
        true
      );
      return;
    }

    if (effectiveTool === "label") {
      const pos = getSvgPoint(event.clientX, event.clientY, snapToGrid);
      if (!pos) {
        return;
      }
      if (activeLabelPreset) {
        placeDataLabelAt(pos, activeLabelPreset);
        return;
      }
      setPendingLabelPos(pos);
      return;
    }

    if (
      effectiveTool === "segment" ||
      effectiveTool === "rightAngle" ||
      effectiveTool === "angleArc"
    ) {
      setPendingPoints([]);
      setPendingAngleTriple(null);
    }
  }

  function handleLabelPointerDown(
    event: ReactPointerEvent<SVGElement>,
    labelId: string
  ) {
    if (isReadOnly) {
      return;
    }
    event.stopPropagation();

    if (effectiveStep !== 4) {
      return;
    }

    if (effectiveTool === "eraser") {
      setHoveredDeleteId(null);
      deleteObjectByTarget({ kind: "label", id: labelId });
      return;
    }

    if (effectiveTool !== "select") {
      return;
    }

    setSelectedLabelId(labelId);
    const pos = getSvgPoint(event.clientX, event.clientY, snapToGrid);
    if (!pos) {
      return;
    }

    try {
      svgRef.current?.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic pointer events may not support pointer capture
    }

    dragStateRef.current = {
      id: labelId,
      pointerId: event.pointerId,
      startX: pos.x,
      startY: pos.y,
      startSnapshot: cloneDrawing(current),
      moved: false,
    };
    latestDragDraftRef.current = null;
  }

  function handleSvgPointerMove(event: ReactPointerEvent<SVGSVGElement>) {
    if (isReadOnly) {
      return;
    }

    const pos = getSvgPoint(event.clientX, event.clientY, snapToGrid);
    if (pos) {
      setCursorSvgPos(pos);
    }

    const drag = dragStateRef.current;
    if (!drag || !pos) {
      return;
    }

    if (Math.hypot(pos.x - drag.startX, pos.y - drag.startY) > 0.5) {
      drag.moved = true;
    }

    const nextDragDraft: Tab2DrawingData = {
      ...current,
      labels: current.labels.map((lbl) =>
        lbl.id === drag.id ? { ...lbl, x: pos.x, y: pos.y } : lbl
      ),
    };

    isDirtyRef.current = true;
    latestDragDraftRef.current = nextDragDraft;
    const dragKey = JSON.stringify(nextDragDraft);
    setDraftState((prev) => ({
      draft: nextDragDraft,
      savedKey: null,
      knownKeys: [
        ...(prev?.knownKeys ?? [latestRemoteKeyRef.current]),
        dragKey,
      ].slice(-8),
    }));
  }

  function handleSvgPointerUp(event: ReactPointerEvent<SVGSVGElement>) {
    const drag = dragStateRef.current;
    if (!drag) {
      return;
    }
    dragStateRef.current = null;
    const draggedDraft = latestDragDraftRef.current;
    latestDragDraftRef.current = null;

    try {
      if (svgRef.current?.hasPointerCapture(event.pointerId)) {
        svgRef.current.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    if (!drag.moved || !draggedDraft) {
      return;
    }

    setHistory((prev) => [
      ...prev.slice(-(MAX_UNDO_STEPS - 1)),
      drag.startSnapshot,
    ]);
    scheduleSave(draggedDraft);
  }

  function handleClearConfirm() {
    resetTransientInteraction();
    setDrawingStep(1);
    setActiveTool("point");
    if (isDrawingEmpty(current)) {
      return;
    }
    applyChange(createEmptyTab2Drawing(), true);
  }

  function handleChangeSelectedLabelKey(
    labelId: string,
    nextKey: Step4DataLabelKey
  ) {
    applyChange(
      {
        ...current,
        labels: current.labels.map((lbl) =>
          lbl.id === labelId ? { ...lbl, text: nextKey } : lbl
        ),
      },
      true
    );
  }

  const isDiagramComplete =
    current.points.length >= 3 && current.segments.length >= 3;

  const effectiveSaveStatus: SaveStatus = isReadOnly ? "locked" : saveStatus;
  const saveLabel = UI_TEXT.saveStatus[effectiveSaveStatus];

  const saveBadgeStyle =
    effectiveSaveStatus === "saved"
      ? "border-[var(--sync-border)] bg-[var(--sync-soft)] text-[var(--sync-text)]"
      : effectiveSaveStatus === "saving"
        ? "border-[var(--border-strong)] bg-[var(--page-bg)] text-[var(--text)]"
        : effectiveSaveStatus === "error"
          ? "border-[#FCA5A5] bg-[#FEF2F2] text-[#7F1D1D]"
          : effectiveSaveStatus === "locked" || effectiveSaveStatus === "local"
            ? "border-[#FCD34D] bg-[#FFFBEB] text-[#78350F]"
            : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)]";

  // Contextual hint text per step & tool
  let activeHint: BilingualString = UI_TEXT.tab2.hints.point;
  if (effectiveStep === 1) {
    activeHint = allSixPointsPlaced
      ? UI_TEXT.tab2.pointChecklist.allPlaced
      : UI_TEXT.tab2.hints.point;
  } else if (effectiveTool === "segment") {
    activeHint =
      pendingPoints.length === 0
        ? UI_TEXT.tab2.hints.segmentStep1
        : UI_TEXT.tab2.hints.segmentStep2;
  } else if (effectiveTool === "rightAngle") {
    activeHint =
      pendingPoints.length === 0
        ? UI_TEXT.tab2.hints.rightAngleStep1
        : pendingPoints.length === 1
          ? UI_TEXT.tab2.hints.rightAngleStep2
          : UI_TEXT.tab2.hints.rightAngleStep3;
  } else if (effectiveTool === "angleArc") {
    if (pendingAngleTriple) {
      activeHint = UI_TEXT.tab2.hints.angleArcPickLabel;
    } else if (pendingPoints.length === 0) {
      activeHint = UI_TEXT.tab2.hints.angleArcStep1;
    } else if (pendingPoints.length === 1) {
      activeHint = UI_TEXT.tab2.hints.angleArcStep2;
    } else {
      activeHint = UI_TEXT.tab2.hints.angleArcStep3;
    }
  } else if (effectiveTool === "label") {
    if (activeLabelPreset) {
      activeHint = UI_TEXT.tab2.labelStepBar.clickToPlaceSelected;
    } else if (pendingLabelPos) {
      activeHint = UI_TEXT.tab2.hints.labelPickText;
    } else {
      activeHint = UI_TEXT.tab2.hints.labelStep1;
    }
  } else if (effectiveTool === "select") {
    activeHint = selectedLabelId
      ? UI_TEXT.tab2.hints.selectActive
      : UI_TEXT.tab2.hints.selectEmpty;
  } else if (effectiveTool === "eraser") {
    activeHint =
      effectiveStep === 2
        ? UI_TEXT.tab2.hints.eraserSegments
        : effectiveStep === 3
          ? UI_TEXT.tab2.hints.eraserAngles
          : UI_TEXT.tab2.hints.eraserLabels;
  }

  const allToolsMeta: Record<
    GeometryTool,
    { readonly label: BilingualString; readonly icon: typeof PointDotIcon }
  > = {
    point: { label: UI_TEXT.tab2.tools.point, icon: PointDotIcon },
    segment: { label: UI_TEXT.tab2.tools.segment, icon: SegmentLineIcon },
    angleArc: { label: UI_TEXT.tab2.tools.angleArc, icon: AngleArcIcon },
    rightAngle: { label: UI_TEXT.tab2.tools.rightAngle, icon: RightAngleIcon },
    label: { label: UI_TEXT.tab2.tools.label, icon: TextLabelIcon },
    select: { label: UI_TEXT.tab2.tools.select, icon: CursorPointerIcon },
    eraser: { label: UI_TEXT.tab2.tools.eraser, icon: EraserIcon },
  };

  const stepTabs: readonly {
    readonly step: DrawingStep;
    readonly label: BilingualString;
  }[] = [
    { step: 1, label: UI_TEXT.tab2.steps.step1 },
    { step: 2, label: UI_TEXT.tab2.steps.step2 },
    { step: 3, label: UI_TEXT.tab2.steps.step3 },
    { step: 4, label: UI_TEXT.tab2.steps.step4 },
  ];

  const pointMap = new Map<string, DrawingPoint>();
  for (const pt of current.points) {
    pointMap.set(pt.id, pt);
  }

  // Hover validation preview for Step 1 Point Tool
  const hoverValidation =
    effectiveStep === 1 && nextRequiredPoint && cursorSvgPos
      ? validateRequiredPointPlacement(
          nextRequiredPoint,
          cursorSvgPos,
          placedPointsMap,
          project
        )
      : null;

  // Rubber-band line preview in segment mode (always solid style)
  const pendingStartPoint =
    effectiveTool === "segment" && pendingPoints.length === 1
      ? (pointMap.get(pendingPoints[0]) ?? null)
      : null;

  // Live arc preview when choosing an angle label
  const previewAngleGeo = pendingAngleTriple
    ? (() => {
        const v = pointMap.get(pendingAngleTriple.vertexId);
        const a1 = pointMap.get(pendingAngleTriple.arm1Id);
        const a2 = pointMap.get(pendingAngleTriple.arm2Id);
        return v && a1 && a2 ? computeAngleArcData(v, a1, a2, 34) : null;
      })()
    : null;

  const selectedLabelObj =
    effectiveStep === 4 && effectiveTool === "select" && selectedLabelId
      ? (current.labels.find((lbl) => lbl.id === selectedLabelId) ?? null)
      : null;

  const canGoPrevStep = effectiveStep > 1;
  const canGoNextStep =
    effectiveStep < 4 && (effectiveStep > 1 || allSixPointsPlaced);

  const canvasCursorClass =
    effectiveTool === "select"
      ? "cursor-grab active:cursor-grabbing"
      : effectiveTool === "eraser"
        ? "cursor-pointer"
        : effectiveStep === 1 && allSixPointsPlaced
          ? "cursor-default"
          : "cursor-crosshair";

  const pointHitTargetsActive =
    effectiveTool === "segment" ||
    effectiveTool === "rightAngle" ||
    effectiveTool === "angleArc";
  const segmentHitTargetsActive =
    effectiveStep === 2 && effectiveTool === "eraser";
  const angleHitTargetsActive =
    effectiveStep === 3 && effectiveTool === "eraser";
  const labelHitTargetsActive =
    effectiveStep === 4 &&
    (effectiveTool === "select" || effectiveTool === "eraser");

  return (
    <section className="overflow-hidden rounded-2xl border-2 border-[var(--border)] bg-[var(--card-bg)] shadow-sm">
      <div className={`h-1.5 w-full ${theme.accentBar}`} />

      {/* Compact Card Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border)] px-3 py-1.5">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${theme.iconBg} ${theme.iconText}`}
          >
            <CompassIcon className="h-4 w-4" />
          </span>
          <BilingualText
            as="h2"
            mode="inline"
            en={UI_TEXT.tab2.heading.en}
            vi={UI_TEXT.tab2.heading.vi}
            tone={theme.subtitleTone}
            className="text-sm sm:text-base"
            enClassName={`font-extrabold ${theme.headingText}`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isDiagramComplete ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--sync-border)] bg-[var(--sync-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--sync-text)]">
              <CheckCircleIcon className="h-3.5 w-3.5 text-[var(--sync)]" />
              <BilingualText
                mode="inline"
                en={UI_TEXT.tab2.readyBadge.en}
                vi={UI_TEXT.tab2.readyBadge.vi}
                tone="emerald"
              />
            </span>
          ) : (
            <span className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-xs text-[var(--muted)]">
              <BilingualText
                mode="inline"
                en={UI_TEXT.tab2.needMoreBadge.en}
                vi={UI_TEXT.tab2.needMoreBadge.vi}
              />
            </span>
          )}

          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-xs font-semibold ${saveBadgeStyle}`}
          >
            {effectiveSaveStatus === "locked" ? (
              <LockIcon className="h-3.5 w-3.5" />
            ) : null}
            <BilingualText
              mode="inline"
              en={saveLabel.en}
              vi={saveLabel.vi}
              tone={
                effectiveSaveStatus === "saved"
                  ? "emerald"
                  : effectiveSaveStatus === "error"
                    ? "danger"
                    : effectiveSaveStatus === "locked" ||
                        effectiveSaveStatus === "local"
                      ? "amber"
                      : "default"
              }
            />
          </span>
        </div>
      </div>

      {/* Read-Only View */}
      {isReadOnly ? (
        <div className="p-3 sm:p-4">
          <div className="relative flex items-center justify-center overflow-hidden rounded-xl border-2 border-[var(--border)] bg-[var(--surface-subtle)]">
            <GeometryViewer
              drawing={current}
              fieldData={fieldData}
              showGrid={false}
              valueOnly={true}
              accent={accent}
              className="max-h-[calc(100vh-165px)]"
            />
            {isDrawingEmpty(current) ? (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[var(--page-bg)] p-4 text-center">
                <BilingualText
                  en={UI_TEXT.tab2.emptyReadOnly.en}
                  vi={UI_TEXT.tab2.emptyReadOnly.vi}
                  className="items-center text-sm"
                />
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        /* 2-Column Left-Right Interactive Workspace */
        <div className="flex flex-col gap-2 p-2 lg:flex-row lg:items-start">
          {/* Left Column: 4-Step Guided Navigation + Step Tools + Shared Utilities */}
          <aside className="w-full shrink-0 space-y-2.5 lg:w-[292px]">
            {/* 1. 4-Step Stepper & Prev / Next Navigation */}
            <div className="space-y-2 rounded-xl border-2 border-[var(--border)] bg-[var(--page-bg)] p-2">
              <div
                role="tablist"
                aria-label={t(
                  "4-step guided drawing sequence",
                  "Quy trình vẽ hình 4 bước"
                )}
                className="grid grid-cols-2 gap-1.5"
              >
                {stepTabs.map(({ step, label }) => {
                  const isCurrent = effectiveStep === step;
                  const isLocked = step > 1 && !allSixPointsPlaced;
                  const isStep1Complete = step === 1 && allSixPointsPlaced;

                  const activeStepClass =
                    accent === "red"
                      ? "border-[var(--flagpole-hover)] bg-[var(--flagpole)] text-white shadow-xs"
                      : "border-[var(--building-hover)] bg-[var(--building)] text-white shadow-xs";

                  return (
                    <button
                      key={step}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      disabled={isLocked}
                      onClick={() => handleSelectStep(step)}
                      className={`flex items-center justify-between gap-1 rounded-lg border px-2 py-1.5 text-left text-[11px] transition ${
                        isCurrent
                          ? activeStepClass
                          : isLocked
                            ? "cursor-not-allowed border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--muted-light)] opacity-60"
                            : "cursor-pointer border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]"
                      }`}
                    >
                      <BilingualText
                        en={label.en}
                        vi={label.vi}
                        tone={isCurrent ? "onDark" : "default"}
                        className="min-w-0 leading-tight"
                      />
                      {isStep1Complete ? (
                        <CheckCircleIcon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isCurrent ? "text-white" : "text-[var(--sync)]"
                          }`}
                        />
                      ) : isLocked ? (
                        <LockIcon className="h-3 w-3 shrink-0 opacity-70" />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {/* Prev / Next Step Bar */}
              <div className="flex items-center justify-between gap-1.5 border-t border-[var(--border)] pt-1.5">
                <button
                  type="button"
                  disabled={!canGoPrevStep}
                  onClick={() => {
                    if (effectiveStep > 1) {
                      handleSelectStep((effectiveStep - 1) as DrawingStep);
                    }
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--text)] transition hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 rotate-180" />
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.tab2.steps.prevBtn.en}
                    vi={UI_TEXT.tab2.steps.prevBtn.vi}
                  />
                </button>

                <span className="font-mono text-[11px] font-extrabold text-[var(--muted)]">
                  {effectiveStep} / 4
                </span>

                <button
                  type="button"
                  disabled={!canGoNextStep}
                  onClick={() => {
                    if (effectiveStep < 4 && allSixPointsPlaced) {
                      handleSelectStep((effectiveStep + 1) as DrawingStep);
                    }
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-white shadow-2xs transition disabled:cursor-not-allowed disabled:bg-[var(--border)] disabled:text-[var(--muted)] ${theme.buttonBg}`}
                >
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.tab2.steps.nextBtn.en}
                    vi={UI_TEXT.tab2.steps.nextBtn.vi}
                    tone={canGoNextStep ? "onDark" : "default"}
                  />
                  <ArrowRightIcon className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>
            </div>

            {/* 2. Step-Scoped Tools Toolbar */}
            <div
              role="toolbar"
              aria-label={t("Step drawing tools", "Công cụ của bước hiện tại")}
              className={`grid gap-1.5 rounded-xl border-2 border-[var(--border)] bg-[var(--page-bg)] p-2 ${
                allowedTools.length === 1 ? "grid-cols-1" : "grid-cols-2"
              }`}
            >
              {allowedTools.map((toolId, idx) => {
                const toolMeta = allToolsMeta[toolId];
                const Icon = toolMeta.icon;
                const isActive = effectiveTool === toolId;
                const spanFull =
                  allowedTools.length === 3 && idx === 0 ? "col-span-2" : "";
                const activeClass =
                  toolId === "eraser"
                    ? "border-[var(--text)] bg-[var(--text)] text-white shadow-sm ring-2 ring-[var(--dot-offline)] ring-offset-1"
                    : accent === "red"
                      ? "border-[var(--flagpole-hover)] bg-[var(--flagpole)] text-white shadow-sm ring-2 ring-[var(--flagpole-border-strong)] ring-offset-1"
                      : "border-[var(--building-hover)] bg-[var(--building)] text-white shadow-sm ring-2 ring-[var(--building-border-strong)] ring-offset-1";

                return (
                  <button
                    key={toolId}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleSelectTool(toolId)}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border-2 px-2.5 py-1.5 text-left text-[11px] transition ${spanFull} ${
                      isActive
                        ? activeClass
                        : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)] hover:border-[var(--muted)] hover:bg-[var(--surface-subtle)]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <BilingualText
                      en={toolMeta.label.en}
                      vi={toolMeta.label.vi}
                      tone={isActive ? "onDark" : "default"}
                      className="min-w-0 leading-tight"
                    />
                  </button>
                );
              })}
            </div>

            {/* Step 1 Only: 6 Mandatory Points Checklist (A -> B -> C -> H -> D -> E) */}
            {effectiveStep === 1 ? (
              <div className="space-y-1.5 rounded-xl border-2 border-[var(--border)] bg-[var(--page-bg)] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.tab2.pointChecklist.heading.en}
                    vi={UI_TEXT.tab2.pointChecklist.heading.vi}
                    className="text-[11px] text-[var(--muted)]"
                  />
                  <span className="rounded bg-[var(--card-bg)] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[var(--text)]">
                    {placedPointsMap.size}/6
                  </span>
                </div>

                <ol className="space-y-1">
                  {REQUIRED_POINTS.map((ptName) => {
                    const isPlaced = placedPointsMap.has(ptName);
                    const isNext = nextRequiredPoint === ptName;
                    const roleDesc = getRequiredPointRole(ptName, project);

                    const rowClass = isPlaced
                      ? "border-[var(--sync-border)] bg-[var(--sync-soft)]"
                      : isNext
                        ? `${theme.cardBorderSelected} ${theme.cardBgSelected} shadow-2xs`
                        : "border-[var(--border)] bg-[var(--card-bg)] opacity-75";

                    const badgeClass = isPlaced
                      ? "bg-[var(--sync)] text-white"
                      : isNext
                        ? accent === "red"
                          ? "bg-[var(--flagpole)] text-white"
                          : "bg-[var(--building)] text-white"
                        : "border border-[var(--border-strong)] bg-[var(--page-bg)] text-[var(--muted)]";

                    return (
                      <li
                        key={ptName}
                        className={`flex items-start gap-2 rounded-lg border px-2 py-1.5 transition ${rowClass}`}
                      >
                        <span
                          className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-xs font-black ${badgeClass}`}
                        >
                          {isPlaced ? (
                            <CheckIcon className="h-3.5 w-3.5" />
                          ) : (
                            ptName
                          )}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-xs font-extrabold text-[var(--text)]">
                              {ptName}
                            </span>
                            {isNext ? (
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${theme.badgeBg}`}
                              >
                                <BilingualText
                                  mode="inline"
                                  en={UI_TEXT.tab2.pointChecklist.placeNow.en}
                                  vi={UI_TEXT.tab2.pointChecklist.placeNow.vi}
                                  tone={theme.subtitleTone}
                                />
                              </span>
                            ) : null}
                          </div>
                          <BilingualText
                            en={roleDesc.en}
                            vi={roleDesc.vi}
                            className="text-[11px] leading-snug"
                            enClassName="font-medium text-[var(--text)]"
                            viClassName="text-[10.5px]"
                          />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            ) : null}

            {/* Contextual Step Hint Box */}
            <div
              className={`rounded-xl border px-3 py-2 text-xs ${
                effectiveStep === 1 && allSixPointsPlaced
                  ? "border-[var(--sync-border)] bg-[var(--sync-soft)] text-[var(--sync-text)]"
                  : "border-[var(--border)] bg-[var(--page-bg)]"
              }`}
            >
              <BilingualText
                en={activeHint.en}
                vi={activeHint.vi}
                tone={
                  effectiveStep === 1 && allSixPointsPlaced
                    ? "emerald"
                    : "default"
                }
                className="leading-snug"
              />
            </div>

            {/* 3. Shared Compact Utilities (Snap 20px ON by default, Undo, Clear) */}
            <div className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--page-bg)] p-2">
              <button
                type="button"
                aria-pressed={snapToGrid}
                onClick={() => setSnapToGrid((prev) => !prev)}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border-2 px-2.5 py-1.5 text-xs transition ${
                  snapToGrid
                    ? "border-[var(--text)] bg-[var(--text)] text-white"
                    : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                }`}
              >
                <span className="flex items-center gap-2">
                  <GridIcon className="h-4 w-4 shrink-0" />
                  <BilingualText
                    en={UI_TEXT.tab2.snapLabel.en}
                    vi={UI_TEXT.tab2.snapLabel.vi}
                    tone={snapToGrid ? "onDark" : "default"}
                    className="text-left"
                  />
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                    snapToGrid
                      ? "bg-white/20 text-white"
                      : "bg-[var(--border)] text-[var(--muted)]"
                  }`}
                >
                  {snapToGrid ? "ON" : "OFF"}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={history.length === 0}
                  onClick={handleUndo}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[var(--border)] bg-[var(--card-bg)] px-2 py-1.5 text-[11px] text-[var(--text)] transition hover:border-[var(--muted)] hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <UndoIcon className="h-3.5 w-3.5 shrink-0" />
                  <BilingualText
                    en={UI_TEXT.tab2.undo.en}
                    vi={UI_TEXT.tab2.undo.vi}
                  />
                  {history.length > 0 ? (
                    <span className="rounded bg-[var(--border)] px-1 font-mono text-[10px] font-bold text-[var(--text)]">
                      {history.length}
                    </span>
                  ) : null}
                </button>

                <button
                  type="button"
                  disabled={isDrawingEmpty(current)}
                  onClick={() => setConfirmClearOpen((prev) => !prev)}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[var(--border)] bg-[var(--card-bg)] px-2 py-1.5 text-[11px] text-[#7F1D1D] transition hover:border-[#FCA5A5] hover:bg-[#FEF2F2] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <TrashIcon className="h-3.5 w-3.5 shrink-0" />
                  <BilingualText
                    en={UI_TEXT.tab2.clear.en}
                    vi={UI_TEXT.tab2.clear.vi}
                    tone="danger"
                  />
                </button>
              </div>
            </div>

            {/* Inline Clear Confirmation */}
            {confirmClearOpen ? (
              <div
                role="alert"
                className="space-y-2 rounded-xl border-2 border-[#FCA5A5] bg-[#FEF2F2] p-2.5 text-xs"
              >
                <BilingualText
                  en={UI_TEXT.tab2.clearConfirmText.en}
                  vi={UI_TEXT.tab2.clearConfirmText.vi}
                  tone="danger"
                />
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmClearOpen(false)}
                    className="rounded-lg border border-[#E5E0D5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1C1917] hover:bg-[#EFECE4]"
                  >
                    <BilingualText
                      mode="inline"
                      en={UI_TEXT.tab2.cancel.en}
                      vi={UI_TEXT.tab2.cancel.vi}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={handleClearConfirm}
                    className="rounded-lg bg-[#B91C1C] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#991B1B]"
                  >
                    <BilingualText
                      mode="inline"
                      en={UI_TEXT.tab2.clearConfirmBtn.en}
                      vi={UI_TEXT.tab2.clearConfirmBtn.vi}
                      tone="onDark"
                    />
                  </button>
                </div>
              </div>
            ) : null}
          </aside>

          {/* Right Column: Step Bars / Error Alert + SVG Canvas + Step 4 Inspector */}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            {/* Step 1 Invalid Placement Alert Banner */}
            {activePointError ? (
              <div
                role="alert"
                className="flex items-start justify-between gap-2.5 rounded-xl border-2 border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-[#7F1D1D] shadow-2xs"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" />
                  <BilingualText
                    en={activePointError.message.en}
                    vi={activePointError.message.vi}
                    tone="danger"
                    className="text-xs sm:text-sm"
                  />
                </div>
                <button
                  type="button"
                  aria-label={t("Dismiss error", "Đóng thông báo")}
                  onClick={() => setPointError(null)}
                  className="shrink-0 rounded-md p-1 text-[#7F1D1D] transition hover:bg-[#FEE2E2]"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}

            {/* Step 3: 1-Tap Angle Label Picker */}
            {effectiveStep === 3 && pendingAngleTriple ? (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-[#FCD34D] bg-[#FFFBEB] p-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {ANGLE_QUICK_LABELS.map((lbl) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => handleCommitAngleArc(lbl)}
                      className="cursor-pointer rounded-lg border-2 border-[#FCD34D] bg-white px-2.5 py-1 text-sm font-extrabold text-[#1C1917] transition hover:bg-[#FEF3C7]"
                    >
                      {formatDynamicDiagramLabel(lbl, fieldData)}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    handleCommitAngleArc(customAngleText);
                  }}
                  className="flex flex-1 flex-wrap items-center gap-1.5"
                >
                  <input
                    type="text"
                    placeholder={t(
                      UI_TEXT.tab2.pickers.customPlaceholder.en,
                      UI_TEXT.tab2.pickers.customPlaceholder.vi
                    )}
                    value={customAngleText}
                    onChange={(event) => setCustomAngleText(event.target.value)}
                    className="min-w-[140px] flex-1 rounded-lg border-2 border-[var(--border)] bg-[var(--card-bg)] px-2.5 py-1 text-sm font-semibold text-[var(--text)] focus:border-[var(--text)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={customAngleText.trim().length === 0}
                    className={`rounded-lg px-3 py-1 text-xs font-bold text-white transition disabled:opacity-45 ${theme.buttonBg}`}
                  >
                    <BilingualText
                      mode="inline"
                      en={UI_TEXT.tab2.pickers.addAngleBtn.en}
                      vi={UI_TEXT.tab2.pickers.addAngleBtn.vi}
                      tone="onDark"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingAngleTriple(null)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--card-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--muted)] hover:bg-[var(--surface-subtle)]"
                  >
                    <BilingualText
                      mode="inline"
                      en={UI_TEXT.tab2.cancel.en}
                      vi={UI_TEXT.tab2.cancel.vi}
                    />
                  </button>
                </form>
              </div>
            ) : null}

            {/* Step 4: Persistent 2-Button Data Label Bar (h₀ & AB only, value-only on diagram) */}
            {effectiveStep === 4 && effectiveTool === "label" ? (
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border-2 border-[#FCD34D] bg-[#FFFBEB] px-3 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.tab2.labelStepBar.title.en}
                    vi={UI_TEXT.tab2.labelStepBar.title.vi}
                    tone="amber"
                    className="text-xs"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    {STEP4_DATA_LABELS.map((labelKey) => {
                      const previewVal = formatDynamicDiagramLabel(
                        labelKey,
                        fieldData,
                        { valueOnly: true }
                      );
                      const isSelectedPreset = activeLabelPreset === labelKey;

                      return (
                        <button
                          key={labelKey}
                          type="button"
                          aria-pressed={isSelectedPreset}
                          onClick={() => handleClickStep4LabelButton(labelKey)}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-2 px-3 py-1 font-mono text-xs font-extrabold transition sm:text-sm ${
                            isSelectedPreset
                              ? `${theme.buttonBg} border-transparent text-white shadow-xs ring-2 ring-[#F59E0B] ring-offset-1`
                              : "border-[#FCD34D] bg-white text-[#1C1917] hover:bg-[#FEF3C7]"
                          }`}
                        >
                          <span>{labelKey}</span>
                          <span
                            className={
                              isSelectedPreset
                                ? "text-white/85"
                                : "text-[#78350F]"
                            }
                          >
                            ({previewVal})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {pendingLabelPos || activeLabelPreset ? (
                  <div className="flex items-center gap-2">
                    <BilingualText
                      mode="inline"
                      en={
                        activeLabelPreset
                          ? UI_TEXT.tab2.labelStepBar.clickToPlaceSelected.en
                          : UI_TEXT.tab2.labelStepBar.tapChipForPin.en
                      }
                      vi={
                        activeLabelPreset
                          ? UI_TEXT.tab2.labelStepBar.clickToPlaceSelected.vi
                          : UI_TEXT.tab2.labelStepBar.tapChipForPin.vi
                      }
                      tone="amber"
                      className="text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPendingLabelPos(null);
                        setActiveLabelPreset(null);
                      }}
                      className="rounded-lg border border-[var(--border)] bg-white px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)] hover:bg-[var(--surface-subtle)]"
                    >
                      <BilingualText
                        mode="inline"
                        en={UI_TEXT.tab2.cancel.en}
                        vi={UI_TEXT.tab2.cancel.vi}
                      />
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Interactive SVG Canvas */}
            <div className="flex items-center justify-center overflow-hidden rounded-xl border-2 border-[var(--border)] bg-[var(--surface-subtle)] shadow-inner">
              <svg
                ref={svgRef}
                viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
                preserveAspectRatio="xMidYMid meet"
                pointerEvents="all"
                onPointerDown={handleCanvasBackgroundClick}
                onPointerMove={handleSvgPointerMove}
                onPointerUp={handleSvgPointerUp}
                onPointerCancel={handleSvgPointerUp}
                onPointerLeave={() => {
                  setCursorSvgPos(null);
                  setHoveredDeleteId(null);
                }}
                className={`block aspect-[5/3] max-h-[calc(100vh-165px)] w-full touch-none select-none bg-[var(--card-bg)] ${canvasCursorClass}`}
              >
                <GeometryLayers
                  drawing={current}
                  fieldData={fieldData}
                  showGrid={true}
                  valueOnly={true}
                  accent={accent}
                  selectedId={
                    effectiveStep === 4 && effectiveTool === "select"
                      ? selectedLabelId
                      : null
                  }
                  highlightedPointIds={pendingPoints}
                  hoveredDeleteId={
                    effectiveTool === "eraser" ? hoveredDeleteId : null
                  }
                />

                {/* Preview Snap Dot + Next Point Letter for Step 1 Point Tool */}
                {effectiveStep === 1 &&
                nextRequiredPoint &&
                cursorSvgPos &&
                hoverValidation ? (
                  <g pointerEvents="none">
                    <circle
                      cx={
                        hoverValidation.ok
                          ? hoverValidation.point.x
                          : cursorSvgPos.x
                      }
                      cy={
                        hoverValidation.ok
                          ? hoverValidation.point.y
                          : cursorSvgPos.y
                      }
                      r={6.5}
                      fill={
                        hoverValidation.ok
                          ? "rgba(21, 128, 61, 0.28)"
                          : "rgba(28, 25, 23, 0.22)"
                      }
                      stroke={hoverValidation.ok ? "#15803D" : "#57534E"}
                      strokeWidth={1.8}
                    />
                    <text
                      x={
                        (hoverValidation.ok
                          ? hoverValidation.point.x
                          : cursorSvgPos.x) + 12
                      }
                      y={
                        (hoverValidation.ok
                          ? hoverValidation.point.y
                          : cursorSvgPos.y) - 10
                      }
                      fontSize={14}
                      fontWeight={800}
                      fill={hoverValidation.ok ? "#15803D" : "#57534E"}
                      paintOrder="stroke"
                      stroke="#FFFFFF"
                      strokeWidth={3.5}
                    >
                      {nextRequiredPoint}
                    </text>
                  </g>
                ) : null}

                {/* Subtle Warning Marker at Invalid Click Location in Step 1 */}
                {activePointError && activePointError.showPulse ? (
                  <g pointerEvents="none">
                    <circle
                      cx={activePointError.pos.x}
                      cy={activePointError.pos.y}
                      r={16}
                      fill="rgba(185, 28, 28, 0.14)"
                      stroke="#B91C1C"
                      strokeWidth={2}
                      strokeDasharray="4 3"
                    />
                    <path
                      d={`M ${activePointError.pos.x - 5} ${activePointError.pos.y - 5} L ${activePointError.pos.x + 5} ${activePointError.pos.y + 5} M ${activePointError.pos.x + 5} ${activePointError.pos.y - 5} L ${activePointError.pos.x - 5} ${activePointError.pos.y + 5}`}
                      stroke="#B91C1C"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                    />
                  </g>
                ) : null}

                {/* Rubber-band Solid Line Preview for Step 2 Segment Tool */}
                {pendingStartPoint && cursorSvgPos ? (
                  <line
                    x1={pendingStartPoint.x}
                    y1={pendingStartPoint.y}
                    x2={cursorSvgPos.x}
                    y2={cursorSvgPos.y}
                    stroke="#0369A1"
                    strokeWidth={2.2}
                    strokeDasharray="4 3"
                    pointerEvents="none"
                  />
                ) : null}

                {/* Live Arc Preview while picking angle label in Step 3 */}
                {previewAngleGeo ? (
                  <g pointerEvents="none">
                    <path
                      d={previewAngleGeo.sectorPath}
                      fill="rgba(180, 83, 9, 0.2)"
                    />
                    <path
                      d={previewAngleGeo.arcPath}
                      fill="none"
                      stroke="#B45309"
                      strokeWidth={2.5}
                    />
                  </g>
                ) : null}

                {/* Pin Marker while placing Step 4 Value Label */}
                {effectiveStep === 4 && pendingLabelPos ? (
                  <g pointerEvents="none">
                    <circle
                      cx={pendingLabelPos.x}
                      cy={pendingLabelPos.y}
                      r={7}
                      fill="rgba(3, 105, 161, 0.22)"
                      stroke="#0369A1"
                      strokeWidth={2}
                    />
                  </g>
                ) : null}

                {/* Step-Scoped Transparent Interactive Hit Targets */}
                <g>
                  {/* Step 2 Eraser: Segment Hit Targets */}
                  <g pointerEvents={segmentHitTargetsActive ? "auto" : "none"}>
                    {current.segments.map((seg) => {
                      const p1 = pointMap.get(seg.fromId);
                      const p2 = pointMap.get(seg.toId);
                      if (!p1 || !p2) {
                        return null;
                      }
                      const displaySegLabel =
                        seg.label && seg.label.trim().length > 0
                          ? formatDynamicDiagramLabel(seg.label, fieldData, {
                              valueOnly: true,
                            })
                          : "";
                      const lblPos = displaySegLabel
                        ? computeSegmentLabelPos(p1, p2)
                        : null;
                      const segHitW = displaySegLabel
                        ? estimatePillWidth(displaySegLabel, 38) + 12
                        : 0;
                      const segHitX = lblPos
                        ? Math.max(
                            segHitW / 2 + 4,
                            Math.min(SVG_WIDTH - segHitW / 2 - 4, lblPos.x)
                          )
                        : 0;

                      return (
                        <g
                          key={`hit-${seg.id}`}
                          onPointerEnter={() => {
                            if (segmentHitTargetsActive) {
                              setHoveredDeleteId(seg.id);
                            }
                          }}
                          onPointerLeave={() => {
                            if (hoveredDeleteId === seg.id) {
                              setHoveredDeleteId(null);
                            }
                          }}
                          onPointerDown={(event) => {
                            event.stopPropagation();
                            if (segmentHitTargetsActive) {
                              setHoveredDeleteId(null);
                              deleteObjectByTarget({
                                kind: "segment",
                                id: seg.id,
                              });
                            }
                          }}
                          className="cursor-pointer"
                        >
                          <line
                            x1={p1.x}
                            y1={p1.y}
                            x2={p2.x}
                            y2={p2.y}
                            stroke="transparent"
                            strokeWidth={18}
                          />
                          {lblPos ? (
                            <rect
                              x={segHitX - segHitW / 2}
                              y={lblPos.y - 16}
                              width={segHitW}
                              height={32}
                              fill="transparent"
                            />
                          ) : null}
                        </g>
                      );
                    })}
                  </g>

                  {/* Step 3 Eraser: Right Angle & Angle Arc Hit Targets */}
                  <g pointerEvents={angleHitTargetsActive ? "auto" : "none"}>
                    {current.rightAngles.map((ra) => {
                      const v = pointMap.get(ra.vertexId);
                      const leg1 = pointMap.get(ra.leg1Id);
                      const leg2 = pointMap.get(ra.leg2Id);
                      if (!v || !leg1 || !leg2) {
                        return null;
                      }
                      const geo = computeRightAngleCorners(v, leg1, leg2, 14);
                      if (!geo) {
                        return null;
                      }

                      return (
                        <circle
                          key={`hit-${ra.id}`}
                          cx={geo.c2.x}
                          cy={geo.c2.y}
                          r={18}
                          fill="transparent"
                          onPointerEnter={() => {
                            if (angleHitTargetsActive) {
                              setHoveredDeleteId(ra.id);
                            }
                          }}
                          onPointerLeave={() => {
                            if (hoveredDeleteId === ra.id) {
                              setHoveredDeleteId(null);
                            }
                          }}
                          onPointerDown={(event) => {
                            event.stopPropagation();
                            if (angleHitTargetsActive) {
                              setHoveredDeleteId(null);
                              deleteObjectByTarget({
                                kind: "rightAngle",
                                id: ra.id,
                              });
                            }
                          }}
                          className="cursor-pointer"
                        />
                      );
                    })}

                    {current.angleArcs.map((arc) => {
                      const v = pointMap.get(arc.vertexId);
                      const arm1 = pointMap.get(arc.arm1Id);
                      const arm2 = pointMap.get(arc.arm2Id);
                      if (!v || !arm1 || !arm2) {
                        return null;
                      }
                      const geo = computeAngleArcData(v, arm1, arm2, 34);
                      if (!geo) {
                        return null;
                      }

                      const displayArcLabel = formatDynamicDiagramLabel(
                        arc.label,
                        fieldData,
                        { valueOnly: true }
                      );
                      const arcLabelW =
                        displayArcLabel.trim().length > 0
                          ? estimatePillWidth(displayArcLabel, 28)
                          : 28;
                      const arcHitW = arcLabelW + 12;
                      const arcLabelPos = computeAngleLabelPosOnBisector(
                        v,
                        arm1,
                        arm2,
                        geo,
                        arcLabelW,
                        22,
                        true
                      );

                      return (
                        <g
                          key={`hit-${arc.id}`}
                          onPointerEnter={() => {
                            if (angleHitTargetsActive) {
                              setHoveredDeleteId(arc.id);
                            }
                          }}
                          onPointerLeave={() => {
                            if (hoveredDeleteId === arc.id) {
                              setHoveredDeleteId(null);
                            }
                          }}
                          onPointerDown={(event) => {
                            event.stopPropagation();
                            if (angleHitTargetsActive) {
                              setHoveredDeleteId(null);
                              deleteObjectByTarget({
                                kind: "angleArc",
                                id: arc.id,
                              });
                            }
                          }}
                          className="cursor-pointer"
                        >
                          <path
                            d={geo.arcPath}
                            fill="none"
                            stroke="transparent"
                            strokeWidth={18}
                          />
                          <rect
                            x={arcLabelPos.x - arcHitW / 2}
                            y={arcLabelPos.y - 16}
                            width={arcHitW}
                            height={32}
                            fill="transparent"
                          />
                        </g>
                      );
                    })}
                  </g>

                  {/* Step 4 Select/Move & Eraser: Free Value Label Hit Targets */}
                  <g pointerEvents={labelHitTargetsActive ? "auto" : "none"}>
                    {current.labels.map((lbl) => {
                      const displayText = formatDynamicDiagramLabel(
                        lbl.text,
                        fieldData,
                        { valueOnly: true }
                      );
                      const pillW = estimatePillWidth(displayText, 38);
                      const width = pillW + 14;
                      const labelX = Math.max(
                        pillW / 2 + 4,
                        Math.min(SVG_WIDTH - pillW / 2 - 4, lbl.x)
                      );
                      return (
                        <rect
                          key={`hit-${lbl.id}`}
                          x={labelX - width / 2}
                          y={lbl.y - 18}
                          width={width}
                          height={36}
                          fill="transparent"
                          onPointerEnter={() => {
                            if (effectiveTool === "eraser") {
                              setHoveredDeleteId(lbl.id);
                            }
                          }}
                          onPointerLeave={() => {
                            if (hoveredDeleteId === lbl.id) {
                              setHoveredDeleteId(null);
                            }
                          }}
                          onPointerDown={(event) =>
                            handleLabelPointerDown(event, lbl.id)
                          }
                          className={
                            effectiveTool === "select"
                              ? "cursor-grab active:cursor-grabbing"
                              : "cursor-pointer"
                          }
                        />
                      );
                    })}
                  </g>

                  {/* Steps 2 & 3 Segment / Angle Creation: Point Hit Targets */}
                  <g pointerEvents={pointHitTargetsActive ? "auto" : "none"}>
                    {current.points.map((pt) => (
                      <circle
                        key={`hit-${pt.id}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={16}
                        fill="transparent"
                        onPointerDown={(event) => {
                          event.stopPropagation();
                          handlePointClick(pt.id);
                        }}
                        className="cursor-pointer"
                      />
                    ))}
                  </g>
                </g>
              </svg>
            </div>

            {/* Step 4 Select/Move Mode: Selected Label Quick Bar */}
            {selectedLabelObj ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[var(--border)] bg-[var(--page-bg)] px-3.5 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.tab2.pickers.selectedLabel.en}
                    vi={UI_TEXT.tab2.pickers.selectedLabel.vi}
                    className="text-xs sm:text-sm"
                  />
                  {STEP4_DATA_LABELS.map((labelKey) => {
                    const isCurrentKey =
                      selectedLabelObj.text.trim().toLowerCase() ===
                      labelKey.toLowerCase();
                    const previewVal = formatDynamicDiagramLabel(
                      labelKey,
                      fieldData,
                      { valueOnly: true }
                    );
                    return (
                      <button
                        key={labelKey}
                        type="button"
                        onClick={() =>
                          handleChangeSelectedLabelKey(
                            selectedLabelObj.id,
                            labelKey
                          )
                        }
                        className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-xs font-extrabold transition ${
                          isCurrentKey
                            ? `${theme.buttonBg} border-transparent text-white`
                            : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                        }`}
                      >
                        {labelKey} ({previewVal})
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    deleteObjectByTarget({
                      kind: "label",
                      id: selectedLabelObj.id,
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#FCA5A5] bg-white px-3 py-1 text-xs font-bold text-[#7F1D1D] transition hover:bg-[#FEF2F2]"
                >
                  <TrashIcon className="h-3.5 w-3.5" />
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.tab2.pickers.deleteItem.en}
                    vi={UI_TEXT.tab2.pickers.deleteItem.vi}
                    tone="danger"
                  />
                </button>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
