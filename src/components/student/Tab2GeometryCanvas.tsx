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
  SVG_HEIGHT,
  SVG_WIDTH,
  type Point2D,
} from "@/components/GeometryViewer";
import {
  AngleArcIcon,
  CheckCircleIcon,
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

type GeometryTool =
  | "select"
  | "point"
  | "segment"
  | "rightAngle"
  | "angleArc"
  | "label"
  | "eraser";

type SelectTarget =
  | { readonly kind: "point"; readonly id: string }
  | { readonly kind: "segment"; readonly id: string }
  | { readonly kind: "rightAngle"; readonly id: string }
  | { readonly kind: "angleArc"; readonly id: string }
  | { readonly kind: "label"; readonly id: string };

interface DragState {
  readonly kind: "point" | "label";
  readonly id: string;
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  readonly startSnapshot: Tab2DrawingData;
  moved: boolean;
}

const MAX_UNDO_STEPS = 30;
const POINT_QUICK_NAMES = ["A", "B", "C", "H"] as const;
const AUTO_POINT_NAMES = [
  "A",
  "B",
  "C",
  "H",
  "D",
  "E",
  "F",
  "G",
  "K",
  "M",
  "N",
  "P",
  "Q",
  "R",
  "S",
] as const;

const ANGLE_QUICK_LABELS = ["α", "β", "180° - α", "α - β"] as const;
const TEXT_QUICK_SUGGESTIONS = [
  { en: "BC", vi: "BC" },
  { en: "h₀", vi: "h₀" },
  { en: "AH", vi: "AH" },
  { en: "Flagpole", vi: "Cột cờ" },
  { en: "Building", vi: "Tòa nhà" },
] as const;

function createElementId(prefix: string): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10_000)}`;
}

function getNextPointName(points: readonly DrawingPoint[]): string {
  const used = new Set(points.map((p) => p.label.trim().toUpperCase()));
  for (const name of AUTO_POINT_NAMES) {
    if (!used.has(name)) {
      return name;
    }
  }
  let idx = 1;
  while (used.has(`P${idx}`)) {
    idx += 1;
  }
  return `P${idx}`;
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
  const { lang, t } = useLanguage();
  const [draftState, setDraftState] = useState<DraftSyncState | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [history, setHistory] = useState<readonly Tab2DrawingData[]>([]);

  const [activeTool, setActiveTool] = useState<GeometryTool>(() =>
    data.points.length === 0 ? "point" : "select"
  );
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [segmentDashed, setSegmentDashed] = useState(false);

  const [pendingPoints, setPendingPoints] = useState<readonly string[]>([]);
  const [pendingAngleTriple, setPendingAngleTriple] = useState<{
    readonly arm1Id: string;
    readonly vertexId: string;
    readonly arm2Id: string;
  } | null>(null);
  const [customAngleText, setCustomAngleText] = useState("");

  const [pendingLabelPos, setPendingLabelPos] = useState<Point2D | null>(null);
  const [customLabelText, setCustomLabelText] = useState("");

  const [selected, setSelected] = useState<SelectTarget | null>(null);
  const [customPointName, setCustomPointName] = useState<string | null>(null);
  const [hoveredDeleteId, setHoveredDeleteId] = useState<string | null>(null);
  const [cursorSvgPos, setCursorSvgPos] = useState<Point2D | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const renamePointInputRef = useRef<HTMLInputElement | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const latestDragDraftRef = useRef<Tab2DrawingData | null>(null);
  const debounceTimerRef = useRef<number | null>(null);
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
  const autoPointName = getNextPointName(current.points);
  const nextPointNameInput = customPointName ?? autoPointName;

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
    };
  }, []);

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

  const handleUndo = useCallback(() => {
    if (isReadOnly || history.length === 0) {
      return;
    }
    const previous = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setPendingPoints([]);
    setPendingAngleTriple(null);
    setPendingLabelPos(null);
    setSelected(null);
    setConfirmClearOpen(false);
    scheduleSave(previous);
  }, [history, isReadOnly, scheduleSave]);

  useEffect(() => {
    if (isReadOnly) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPendingPoints([]);
        setPendingAngleTriple(null);
        setPendingLabelPos(null);
        setSelected(null);
        setConfirmClearOpen(false);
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
  }, [handleUndo, isReadOnly]);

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
          const transformed = new DOMPoint(clientX, clientY).matrixTransform(inv);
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

  function handleSelectTool(tool: GeometryTool) {
    setActiveTool(tool);
    setPendingPoints([]);
    setPendingAngleTriple(null);
    setPendingLabelPos(null);
    setHoveredDeleteId(null);
    setConfirmClearOpen(false);
    if (tool !== "select") {
      setSelected(null);
    }
  }

  function deleteObjectByTarget(target: SelectTarget) {
    if (target.kind === "point") {
      const next: Tab2DrawingData = {
        ...current,
        points: current.points.filter((p) => p.id !== target.id),
        segments: current.segments.filter(
          (s) => s.fromId !== target.id && s.toId !== target.id
        ),
        rightAngles: current.rightAngles.filter(
          (ra) =>
            ra.vertexId !== target.id &&
            ra.leg1Id !== target.id &&
            ra.leg2Id !== target.id
        ),
        angleArcs: current.angleArcs.filter(
          (arc) =>
            arc.vertexId !== target.id &&
            arc.arm1Id !== target.id &&
            arc.arm2Id !== target.id
        ),
      };
      if (selected?.id === target.id) {
        setSelected(null);
      }
      applyChange(next, true);
      return;
    }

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
    }

    if (selected?.id === target.id) {
      setSelected(null);
    }
  }

  function handlePointClick(pointId: string) {
    if (activeTool === "eraser") {
      setHoveredDeleteId(null);
      deleteObjectByTarget({ kind: "point", id: pointId });
      return;
    }

    if (activeTool === "segment") {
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
        dashed: segmentDashed,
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

    if (activeTool === "rightAngle") {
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

    if (activeTool === "angleArc") {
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

  function handleCommitLabel(labelText: string) {
    if (!pendingLabelPos) {
      return;
    }
    const cleaned = labelText.trim();
    if (cleaned.length === 0) {
      return;
    }
    const newLabel: DrawingLabel = {
      id: createElementId("lbl"),
      x: pendingLabelPos.x,
      y: pendingLabelPos.y,
      text: cleaned,
    };
    setPendingLabelPos(null);
    setCustomLabelText("");
    applyChange(
      {
        ...current,
        labels: [...current.labels, newLabel],
      },
      true
    );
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

    if (activeTool === "select") {
      setSelected(null);
      return;
    }

    if (activeTool === "point") {
      const pos = getSvgPoint(event.clientX, event.clientY, snapToGrid);
      if (!pos) {
        return;
      }
      // Avoid placing two points at exact same spot
      const overlaps = current.points.some(
        (p) => Math.hypot(p.x - pos.x, p.y - pos.y) < 10
      );
      if (overlaps) {
        return;
      }
      const fallbackLabel = getNextPointName(current.points);
      const customTrimmed = customPointName?.trim() ?? "";
      const newPoint: DrawingPoint = {
        id: createElementId("pt"),
        label: customTrimmed.length > 0 ? customTrimmed : fallbackLabel,
        x: pos.x,
        y: pos.y,
      };
      setCustomPointName(null);
      applyChange(
        {
          ...current,
          points: [...current.points, newPoint],
        },
        true
      );
      return;
    }

    if (activeTool === "label") {
      const pos = getSvgPoint(event.clientX, event.clientY, snapToGrid);
      if (!pos) {
        return;
      }
      setPendingLabelPos(pos);
      setCustomLabelText("");
      return;
    }

    if (
      activeTool === "segment" ||
      activeTool === "rightAngle" ||
      activeTool === "angleArc"
    ) {
      setPendingPoints([]);
      setPendingAngleTriple(null);
    }
  }

  function handleStartDrag(
    event: ReactPointerEvent<SVGElement>,
    kind: "point" | "label",
    id: string
  ) {
    if (isReadOnly) {
      return;
    }
    event.stopPropagation();

    if (activeTool === "eraser") {
      setHoveredDeleteId(null);
      deleteObjectByTarget({ kind, id });
      return;
    }

    if (activeTool !== "select") {
      if (kind === "point") {
        handlePointClick(id);
      }
      return;
    }

    setSelected({ kind, id });
    const pos = getSvgPoint(event.clientX, event.clientY, snapToGrid);
    if (!pos) {
      return;
    }

    try {
      svgRef.current?.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic pointer events in tests may not support pointer capture
    }

    dragStateRef.current = {
      kind,
      id,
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

    const nextDragDraft: Tab2DrawingData =
      drag.kind === "point"
        ? {
            ...current,
            points: current.points.map((pt) =>
              pt.id === drag.id ? { ...pt, x: pos.x, y: pos.y } : pt
            ),
          }
        : {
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
    setConfirmClearOpen(false);
    setPendingPoints([]);
    setPendingAngleTriple(null);
    setPendingLabelPos(null);
    setSelected(null);
    setCustomPointName(null);
    setActiveTool("point");
    if (isDrawingEmpty(current)) {
      return;
    }
    applyChange(createEmptyTab2Drawing(), true);
  }

  function handleDoubleClickPoint(pointId: string) {
    if (isReadOnly) {
      return;
    }
    setActiveTool("select");
    setSelected({ kind: "point", id: pointId });
    setPendingPoints([]);
    setPendingAngleTriple(null);
    setPendingLabelPos(null);
    window.requestAnimationFrame(() => {
      renamePointInputRef.current?.focus();
      renamePointInputRef.current?.select();
    });
  }

  function handleUpdateSelectedPointLabel(id: string, label: string) {
    applyChange(
      {
        ...current,
        points: current.points.map((pt) =>
          pt.id === id ? { ...pt, label } : pt
        ),
      },
      true
    );
  }

  function handleUpdateSelectedSegment(
    id: string,
    patch: { readonly dashed?: boolean; readonly label?: string }
  ) {
    applyChange(
      {
        ...current,
        segments: current.segments.map((seg) => {
          if (seg.id !== id) {
            return seg;
          }
          const updated: DrawingSegment = {
            id: seg.id,
            fromId: seg.fromId,
            toId: seg.toId,
            dashed: patch.dashed !== undefined ? patch.dashed : seg.dashed,
          };
          const nextLabel =
            patch.label !== undefined ? patch.label : seg.label;
          if (nextLabel !== undefined && nextLabel.length > 0) {
            updated.label = nextLabel;
          }
          return updated;
        }),
      },
      true
    );
  }

  function handleUpdateSelectedAngleLabel(id: string, label: string) {
    applyChange(
      {
        ...current,
        angleArcs: current.angleArcs.map((arc) =>
          arc.id === id ? { ...arc, label } : arc
        ),
      },
      true
    );
  }

  function handleUpdateSelectedFreeLabel(id: string, text: string) {
    applyChange(
      {
        ...current,
        labels: current.labels.map((lbl) =>
          lbl.id === id ? { ...lbl, text } : lbl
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

  // Contextual hint text
  let activeHint: BilingualString = UI_TEXT.tab2.hints.point;
  if (activeTool === "select") {
    activeHint = selected
      ? UI_TEXT.tab2.hints.selectActive
      : UI_TEXT.tab2.hints.selectEmpty;
  } else if (activeTool === "point") {
    activeHint = UI_TEXT.tab2.hints.point;
  } else if (activeTool === "segment") {
    activeHint =
      pendingPoints.length === 0
        ? UI_TEXT.tab2.hints.segmentStep1
        : UI_TEXT.tab2.hints.segmentStep2;
  } else if (activeTool === "rightAngle") {
    activeHint =
      pendingPoints.length === 0
        ? UI_TEXT.tab2.hints.rightAngleStep1
        : pendingPoints.length === 1
          ? UI_TEXT.tab2.hints.rightAngleStep2
          : UI_TEXT.tab2.hints.rightAngleStep3;
  } else if (activeTool === "angleArc") {
    if (pendingAngleTriple) {
      activeHint = UI_TEXT.tab2.hints.angleArcPickLabel;
    } else if (pendingPoints.length === 0) {
      activeHint = UI_TEXT.tab2.hints.angleArcStep1;
    } else if (pendingPoints.length === 1) {
      activeHint = UI_TEXT.tab2.hints.angleArcStep2;
    } else {
      activeHint = UI_TEXT.tab2.hints.angleArcStep3;
    }
  } else if (activeTool === "label") {
    activeHint = pendingLabelPos
      ? UI_TEXT.tab2.hints.labelPickText
      : UI_TEXT.tab2.hints.labelStep1;
  } else if (activeTool === "eraser") {
    activeHint = UI_TEXT.tab2.hints.eraser;
  }

  const tools: readonly {
    readonly id: GeometryTool;
    readonly label: BilingualString;
    readonly icon: typeof PointDotIcon;
  }[] = [
    { id: "select", label: UI_TEXT.tab2.tools.select, icon: CursorPointerIcon },
    { id: "point", label: UI_TEXT.tab2.tools.point, icon: PointDotIcon },
    { id: "segment", label: UI_TEXT.tab2.tools.segment, icon: SegmentLineIcon },
    {
      id: "rightAngle",
      label: UI_TEXT.tab2.tools.rightAngle,
      icon: RightAngleIcon,
    },
    {
      id: "angleArc",
      label: UI_TEXT.tab2.tools.angleArc,
      icon: AngleArcIcon,
    },
    { id: "label", label: UI_TEXT.tab2.tools.label, icon: TextLabelIcon },
    { id: "eraser", label: UI_TEXT.tab2.tools.eraser, icon: EraserIcon },
  ];

  const pointMap = new Map<string, DrawingPoint>();
  for (const pt of current.points) {
    pointMap.set(pt.id, pt);
  }

  // Rubber-band line preview in segment mode
  const pendingStartPoint =
    activeTool === "segment" && pendingPoints.length === 1
      ? pointMap.get(pendingPoints[0]) ?? null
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

  const selectedPointObj =
    selected?.kind === "point"
      ? current.points.find((p) => p.id === selected.id) ?? null
      : null;
  const selectedSegmentObj =
    selected?.kind === "segment"
      ? current.segments.find((s) => s.id === selected.id) ?? null
      : null;
  const selectedRightAngleObj =
    selected?.kind === "rightAngle"
      ? current.rightAngles.find((ra) => ra.id === selected.id) ?? null
      : null;
  const selectedAngleArcObj =
    selected?.kind === "angleArc"
      ? current.angleArcs.find((arc) => arc.id === selected.id) ?? null
      : null;
  const selectedLabelObj =
    selected?.kind === "label"
      ? current.labels.find((lbl) => lbl.id === selected.id) ?? null
      : null;

  const canvasCursorClass =
    activeTool === "select"
      ? "cursor-grab active:cursor-grabbing"
      : activeTool === "eraser"
        ? "cursor-pointer"
        : "cursor-crosshair";

  return (
    <section className="overflow-hidden rounded-2xl border-2 border-[var(--border)] bg-[var(--card-bg)] shadow-sm">
      <div className={`h-1.5 w-full ${theme.accentBar}`} />

      {/* Compact Card Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border)] px-4 py-2.5 sm:px-5">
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
                en={`${UI_TEXT.tab2.needMoreBadge.en} (${current.points.length}/3 · ${current.segments.length}/3)`}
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
              accent={accent}
              className="max-h-[calc(100vh-210px)]"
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
        <div className="flex flex-col gap-3 p-3 lg:flex-row lg:items-start">
          {/* Left Column: Vertical Compact Toolbar (~256px) */}
          <aside className="w-full shrink-0 space-y-2.5 lg:w-[256px]">
            {/* 7 Drawing Tools */}
            <div
              role="toolbar"
              aria-label={t(
                "Geometry drawing tools",
                "Công cụ vẽ hình học"
              )}
              className="grid grid-cols-2 gap-1.5 rounded-xl border-2 border-[var(--border)] bg-[var(--page-bg)] p-2"
            >
              {tools.map((tool) => {
                const Icon = tool.icon;
                const isActive = activeTool === tool.id;
                const activeClass =
                  tool.id === "eraser"
                    ? "border-[var(--text)] bg-[var(--text)] text-white shadow-md ring-2 ring-[var(--dot-offline)] ring-offset-1"
                    : accent === "red"
                      ? "border-[var(--flagpole-hover)] bg-[var(--flagpole)] text-white shadow-md ring-2 ring-[var(--flagpole-border-strong)] ring-offset-1"
                      : "border-[var(--building-hover)] bg-[var(--building)] text-white shadow-md ring-2 ring-[var(--building-border-strong)] ring-offset-1";

                return (
                  <button
                    key={tool.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleSelectTool(tool.id)}
                    className={`flex items-center gap-2 rounded-lg border-2 px-2.5 py-2 text-left text-[11px] transition ${
                      tool.id === "select" ? "col-span-2" : ""
                    } ${
                      isActive
                        ? activeClass
                        : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)] hover:border-[var(--muted)] hover:bg-[var(--surface-subtle)]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <BilingualText
                      en={tool.label.en}
                      vi={tool.label.vi}
                      tone={isActive ? "onDark" : "default"}
                      className="min-w-0 leading-tight"
                    />
                  </button>
                );
              })}
            </div>

            {/* Custom Next Point Name Input (Point mode) */}
            {activeTool === "point" ? (
              <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--page-bg)] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="tab2-next-point-name"
                    className="text-[11px] font-semibold text-[var(--text)]"
                  >
                    <BilingualText
                      mode="inline"
                      en={UI_TEXT.tab2.pickers.nextPointName.en}
                      vi={UI_TEXT.tab2.pickers.nextPointName.vi}
                    />
                  </label>
                  <input
                    id="tab2-next-point-name"
                    type="text"
                    maxLength={8}
                    placeholder={autoPointName}
                    value={nextPointNameInput}
                    onChange={(event) => setCustomPointName(event.target.value)}
                    className="w-16 rounded-lg border-2 border-[var(--border)] bg-[var(--card-bg)] px-2 py-1 text-center font-mono text-sm font-extrabold text-[var(--text)] focus:border-[var(--text)] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {POINT_QUICK_NAMES.map((chip) => {
                    const isChipActive =
                      nextPointNameInput.trim().toUpperCase() === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setCustomPointName(chip)}
                        className={`cursor-pointer rounded-md border py-1 font-mono text-xs font-extrabold transition ${
                          isChipActive
                            ? `${theme.buttonBg} border-transparent text-white shadow-2xs`
                            : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                        }`}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Segment Solid / Dashed Toggle */}
            {activeTool === "segment" ? (
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--page-bg)] p-2">
                <button
                  type="button"
                  aria-pressed={!segmentDashed}
                  onClick={() => setSegmentDashed(false)}
                  className={`rounded-lg border-2 px-2 py-1.5 text-center text-xs font-bold transition ${
                    !segmentDashed
                      ? "border-[var(--text)] bg-[var(--text)] text-white"
                      : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  <BilingualText
                    en={UI_TEXT.tab2.solid.en}
                    vi={UI_TEXT.tab2.solid.vi}
                    tone={!segmentDashed ? "onDark" : "default"}
                    className="items-center"
                  />
                </button>
                <button
                  type="button"
                  aria-pressed={segmentDashed}
                  onClick={() => setSegmentDashed(true)}
                  className={`rounded-lg border-2 px-2 py-1.5 text-center text-xs font-bold transition ${
                    segmentDashed
                      ? "border-[var(--text)] bg-[var(--text)] text-white"
                      : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  <BilingualText
                    en={UI_TEXT.tab2.dashed.en}
                    vi={UI_TEXT.tab2.dashed.vi}
                    tone={segmentDashed ? "onDark" : "default"}
                    className="items-center"
                  />
                </button>
              </div>
            ) : null}

            {/* Snap, Undo, Clear */}
            <div className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--page-bg)] p-2">
              <button
                type="button"
                aria-pressed={snapToGrid}
                onClick={() => setSnapToGrid((prev) => !prev)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg border-2 px-2.5 py-1.5 text-xs transition ${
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
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border-2 border-[var(--border)] bg-[var(--card-bg)] px-2 py-1.5 text-[11px] text-[var(--text)] transition hover:border-[var(--muted)] hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-45"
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
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border-2 border-[var(--border)] bg-[var(--card-bg)] px-2 py-1.5 text-[11px] text-[#7F1D1D] transition hover:border-[#FCA5A5] hover:bg-[#FEF2F2] disabled:cursor-not-allowed disabled:opacity-45"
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

            {/* Inline Clear Confirmation (Sidebar) */}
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

            {/* Contextual Hint Box */}
            <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--page-bg)] px-3 py-2.5 text-xs">
              <BilingualText
                en={activeHint.en}
                vi={activeHint.vi}
                className="leading-snug"
              />
              {activeTool === "point" ? (
                <div
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${theme.badgeBg}`}
                >
                  <BilingualText
                    mode="inline"
                    en={`Next: ${getNextPointName(current.points)}`}
                    vi={`Tiếp theo: ${getNextPointName(current.points)}`}
                    tone={theme.subtitleTone}
                  />
                </div>
              ) : null}
            </div>
          </aside>

          {/* Right Column: Pickers + SVG Canvas + Selection Inspector */}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            {/* 1-Tap Angle Label Picker */}
            {pendingAngleTriple ? (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-[#FCD34D] bg-[#FFFBEB] p-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {ANGLE_QUICK_LABELS.map((lbl) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => handleCommitAngleArc(lbl)}
                      className="rounded-lg border-2 border-[#FCD34D] bg-white px-2.5 py-1 text-sm font-extrabold text-[#1C1917] transition hover:bg-[#FEF3C7]"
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

            {/* 1-Tap Free Label Picker */}
            {pendingLabelPos ? (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-[#FCD34D] bg-[#FFFBEB] p-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {TEXT_QUICK_SUGGESTIONS.map((item) => {
                    const rawLabel =
                      item.en === item.vi
                        ? item.en
                        : lang === "vi"
                          ? item.vi
                          : item.en;
                    const displayQuickLabel = formatDynamicDiagramLabel(
                      item.en === item.vi ? item.en : t(item.en, item.vi),
                      fieldData
                    );
                    return (
                      <button
                        key={item.en}
                        type="button"
                        onClick={() => handleCommitLabel(rawLabel)}
                        className="rounded-lg border-2 border-[#FCD34D] bg-white px-2.5 py-1 text-xs font-extrabold text-[#1C1917] transition hover:bg-[#FEF3C7] sm:text-sm"
                      >
                        {displayQuickLabel}
                      </button>
                    );
                  })}
                </div>
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    handleCommitLabel(customLabelText);
                  }}
                  className="flex flex-1 flex-wrap items-center gap-1.5"
                >
                  <input
                    type="text"
                    placeholder={t(
                      UI_TEXT.tab2.pickers.customPlaceholder.en,
                      UI_TEXT.tab2.pickers.customPlaceholder.vi
                    )}
                    value={customLabelText}
                    onChange={(event) => setCustomLabelText(event.target.value)}
                    className="min-w-[140px] flex-1 rounded-lg border-2 border-[var(--border)] bg-[var(--card-bg)] px-2.5 py-1 text-sm font-semibold text-[var(--text)] focus:border-[var(--text)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={customLabelText.trim().length === 0}
                    className={`rounded-lg px-3 py-1 text-xs font-bold text-white transition disabled:opacity-45 ${theme.buttonBg}`}
                  >
                    <BilingualText
                      mode="inline"
                      en={UI_TEXT.tab2.pickers.addLabelBtn.en}
                      vi={UI_TEXT.tab2.pickers.addLabelBtn.vi}
                      tone="onDark"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingLabelPos(null)}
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
                className={`block aspect-[5/3] max-h-[calc(100vh-210px)] w-full touch-none select-none bg-[var(--card-bg)] ${canvasCursorClass}`}
              >
                <GeometryLayers
                  drawing={current}
                  fieldData={fieldData}
                  showGrid={true}
                  accent={accent}
                  selectedId={selected?.id ?? null}
                  highlightedPointIds={pendingPoints}
                  hoveredDeleteId={
                    activeTool === "eraser" ? hoveredDeleteId : null
                  }
                />

                {/* Preview Snap Dot for Point Tool */}
                {activeTool === "point" && cursorSvgPos ? (
                  <circle
                    cx={cursorSvgPos.x}
                    cy={cursorSvgPos.y}
                    r={6}
                    fill="rgba(28, 25, 23, 0.25)"
                    stroke="#1C1917"
                    strokeWidth={1.5}
                    pointerEvents="none"
                  />
                ) : null}

                {/* Rubber-band Line Preview for Segment Tool */}
                {pendingStartPoint && cursorSvgPos ? (
                  <line
                    x1={pendingStartPoint.x}
                    y1={pendingStartPoint.y}
                    x2={cursorSvgPos.x}
                    y2={cursorSvgPos.y}
                    stroke="#0369A1"
                    strokeWidth={2}
                    strokeDasharray={segmentDashed ? "6 6" : "4 3"}
                    pointerEvents="none"
                  />
                ) : null}

                {/* Live Arc Preview while picking angle label */}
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

                {/* Pin Marker while typing Free Label */}
                {pendingLabelPos ? (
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

                {/* Transparent Interactive Hit Targets (Segments -> Angles -> Labels -> Points) */}
                <g>
                  <g
                    pointerEvents={
                      activeTool === "select" || activeTool === "eraser"
                        ? "auto"
                        : "none"
                    }
                  >
                    {current.segments.map((seg) => {
                    const p1 = pointMap.get(seg.fromId);
                    const p2 = pointMap.get(seg.toId);
                    if (!p1 || !p2) {
                      return null;
                    }
                    const displaySegLabel =
                      seg.label && seg.label.trim().length > 0
                        ? formatDynamicDiagramLabel(seg.label, fieldData)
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
                          if (activeTool === "eraser") {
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
                          if (activeTool === "eraser") {
                            setHoveredDeleteId(null);
                            deleteObjectByTarget({
                              kind: "segment",
                              id: seg.id,
                            });
                          } else if (activeTool === "select") {
                            setSelected({ kind: "segment", id: seg.id });
                          }
                        }}
                        className={
                          activeTool === "select" || activeTool === "eraser"
                            ? "cursor-pointer"
                            : undefined
                        }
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
                          if (activeTool === "eraser") {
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
                          if (activeTool === "eraser") {
                            setHoveredDeleteId(null);
                            deleteObjectByTarget({
                              kind: "rightAngle",
                              id: ra.id,
                            });
                          } else if (activeTool === "select") {
                            setSelected({ kind: "rightAngle", id: ra.id });
                          }
                        }}
                        className={
                          activeTool === "select" || activeTool === "eraser"
                            ? "cursor-pointer"
                            : undefined
                        }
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
                      fieldData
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
                          if (activeTool === "eraser") {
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
                          if (activeTool === "eraser") {
                            setHoveredDeleteId(null);
                            deleteObjectByTarget({
                              kind: "angleArc",
                              id: arc.id,
                            });
                          } else if (activeTool === "select") {
                            setSelected({ kind: "angleArc", id: arc.id });
                          }
                        }}
                        className={
                          activeTool === "select" || activeTool === "eraser"
                            ? "cursor-pointer"
                            : undefined
                        }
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

                  {current.labels.map((lbl) => {
                    const displayText = formatDynamicDiagramLabel(
                      lbl.text,
                      fieldData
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
                          if (activeTool === "eraser") {
                            setHoveredDeleteId(lbl.id);
                          }
                        }}
                        onPointerLeave={() => {
                          if (hoveredDeleteId === lbl.id) {
                            setHoveredDeleteId(null);
                          }
                        }}
                        onPointerDown={(event) =>
                          handleStartDrag(event, "label", lbl.id)
                        }
                        className={
                          activeTool === "select"
                            ? "cursor-grab active:cursor-grabbing"
                            : activeTool === "eraser"
                              ? "cursor-pointer"
                              : undefined
                        }
                      />
                    );
                  })}
                  </g>

                  <g
                    pointerEvents={
                      activeTool === "label"
                        ? "none"
                        : "auto"
                    }
                  >
                    {current.points.map((pt) => (
                      <circle
                        key={`hit-${pt.id}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={16}
                        fill="transparent"
                        onPointerEnter={() => {
                          if (activeTool === "eraser") {
                            setHoveredDeleteId(pt.id);
                          }
                        }}
                        onPointerLeave={() => {
                          if (hoveredDeleteId === pt.id) {
                            setHoveredDeleteId(null);
                          }
                        }}
                        onPointerDown={(event) =>
                          handleStartDrag(event, "point", pt.id)
                        }
                        onDoubleClick={(event) => {
                          event.stopPropagation();
                          handleDoubleClickPoint(pt.id);
                        }}
                        className={
                          activeTool === "select"
                            ? "cursor-grab active:cursor-grabbing"
                            : "cursor-pointer"
                        }
                      />
                    ))}
                  </g>
                </g>
              </svg>
            </div>

            {/* Selection Inspector Bar (in Select / Move mode) */}
            {activeTool === "select" && selected ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[var(--border)] bg-[var(--page-bg)] p-3.5">
                {selectedPointObj ? (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <BilingualText
                      as="label"
                      htmlFor="tab2-rename-point-input"
                      mode="inline"
                      en={UI_TEXT.tab2.pickers.renamePoint.en}
                      vi={UI_TEXT.tab2.pickers.renamePoint.vi}
                      className="text-xs sm:text-sm"
                    />
                    <input
                      ref={renamePointInputRef}
                      id="tab2-rename-point-input"
                      type="text"
                      maxLength={8}
                      aria-label={t(
                        UI_TEXT.tab2.pickers.renamePoint.en,
                        UI_TEXT.tab2.pickers.renamePoint.vi
                      )}
                      value={selectedPointObj.label}
                      onChange={(event) =>
                        handleUpdateSelectedPointLabel(
                          selectedPointObj.id,
                          event.target.value
                        )
                      }
                      className="w-24 rounded-lg border-2 border-[var(--border)] bg-[var(--card-bg)] px-2.5 py-1 font-mono text-sm font-bold text-[var(--text)] focus:border-[var(--text)] focus:outline-none"
                    />
                    <div className="flex items-center gap-1">
                      {POINT_QUICK_NAMES.map((chip) => {
                        const isActiveChip =
                          selectedPointObj.label.trim().toUpperCase() === chip;
                        return (
                          <button
                            key={chip}
                            type="button"
                            onClick={() =>
                              handleUpdateSelectedPointLabel(
                                selectedPointObj.id,
                                chip
                              )
                            }
                            className={`cursor-pointer rounded-md border px-2 py-0.5 font-mono text-xs font-extrabold transition ${
                              isActiveChip
                                ? `${theme.buttonBg} border-transparent text-white`
                                : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                            }`}
                          >
                            {chip}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : selectedSegmentObj ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <BilingualText
                      mode="inline"
                      en={UI_TEXT.tab2.pickers.selectedSegment.en}
                      vi={UI_TEXT.tab2.pickers.selectedSegment.vi}
                      className="text-xs sm:text-sm"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateSelectedSegment(selectedSegmentObj.id, {
                            dashed: false,
                          })
                        }
                        className={`rounded-lg border-2 px-2.5 py-1 text-xs font-bold ${
                          !selectedSegmentObj.dashed
                            ? "border-[var(--text)] bg-[var(--text)] text-white"
                            : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)]"
                        }`}
                      >
                        <BilingualText
                          mode="inline"
                          en={UI_TEXT.tab2.solid.en}
                          vi={UI_TEXT.tab2.solid.vi}
                          tone={!selectedSegmentObj.dashed ? "onDark" : "default"}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateSelectedSegment(selectedSegmentObj.id, {
                            dashed: true,
                          })
                        }
                        className={`rounded-lg border-2 px-2.5 py-1 text-xs font-bold ${
                          selectedSegmentObj.dashed
                            ? "border-[var(--text)] bg-[var(--text)] text-white"
                            : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)]"
                        }`}
                      >
                        <BilingualText
                          mode="inline"
                          en={UI_TEXT.tab2.dashed.en}
                          vi={UI_TEXT.tab2.dashed.vi}
                          tone={selectedSegmentObj.dashed ? "onDark" : "default"}
                        />
                      </button>
                    </div>
                    <input
                      type="text"
                      maxLength={20}
                      placeholder={t(
                        UI_TEXT.tab2.pickers.nameField.en,
                        UI_TEXT.tab2.pickers.nameField.vi
                      )}
                      value={selectedSegmentObj.label ?? ""}
                      onChange={(event) =>
                        handleUpdateSelectedSegment(selectedSegmentObj.id, {
                          label: event.target.value,
                        })
                      }
                      className="w-36 rounded-lg border-2 border-[var(--border)] bg-[var(--card-bg)] px-2.5 py-1 text-sm font-semibold text-[var(--text)] focus:border-[var(--text)] focus:outline-none"
                    />
                  </div>
                ) : selectedAngleArcObj ? (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <BilingualText
                      mode="inline"
                      en={UI_TEXT.tab2.pickers.selectedAngleArc.en}
                      vi={UI_TEXT.tab2.pickers.selectedAngleArc.vi}
                      className="text-xs sm:text-sm"
                    />
                    <input
                      type="text"
                      maxLength={20}
                      value={selectedAngleArcObj.label}
                      onChange={(event) =>
                        handleUpdateSelectedAngleLabel(
                          selectedAngleArcObj.id,
                          event.target.value
                        )
                      }
                      className="w-28 rounded-lg border-2 border-[var(--border)] bg-[var(--card-bg)] px-2.5 py-1 text-sm font-bold text-[var(--text)] focus:border-[var(--text)] focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1">
                      {ANGLE_QUICK_LABELS.map((lbl) => (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() =>
                            handleUpdateSelectedAngleLabel(
                              selectedAngleArcObj.id,
                              lbl
                            )
                          }
                          className="rounded-md border border-[var(--border)] bg-[var(--card-bg)] px-2 py-0.5 text-xs font-bold text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                        >
                          {formatDynamicDiagramLabel(lbl, fieldData)}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : selectedRightAngleObj ? (
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.tab2.pickers.selectedRightAngle.en}
                    vi={UI_TEXT.tab2.pickers.selectedRightAngle.vi}
                    className="text-xs sm:text-sm"
                  />
                ) : selectedLabelObj ? (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <BilingualText
                      mode="inline"
                      en={UI_TEXT.tab2.pickers.selectedLabel.en}
                      vi={UI_TEXT.tab2.pickers.selectedLabel.vi}
                      className="text-xs sm:text-sm"
                    />
                    <input
                      type="text"
                      maxLength={32}
                      value={selectedLabelObj.text}
                      onChange={(event) =>
                        handleUpdateSelectedFreeLabel(
                          selectedLabelObj.id,
                          event.target.value
                        )
                      }
                      className="w-44 rounded-lg border-2 border-[var(--border)] bg-[var(--card-bg)] px-2.5 py-1 text-sm font-semibold text-[var(--text)] focus:border-[var(--text)] focus:outline-none"
                    />
                  </div>
                ) : null}

                <button
                  type="button"
                  onClick={() => deleteObjectByTarget(selected)}
                  className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#FCA5A5] bg-white px-3 py-1.5 text-xs font-bold text-[#7F1D1D] transition hover:bg-[#FEF2F2]"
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
