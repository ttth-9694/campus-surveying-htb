"use client";

import { useId } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { UI_TEXT } from "@/lib/i18n";
import type {
  DrawingPoint,
  DrawingSegment,
  Tab1FieldData,
  Tab2DrawingData,
} from "@/types/surveying";

export const SVG_WIDTH = 800;
export const SVG_HEIGHT = 480;
export const GRID_SIZE = 20;
export const GROUND_Y = 400;

export interface Point2D {
  readonly x: number;
  readonly y: number;
}

export interface RightAngleGeometry {
  readonly c1: Point2D;
  readonly c2: Point2D;
  readonly c3: Point2D;
  readonly polyPath: string;
  readonly linePath: string;
}

export interface AngleArcGeometry {
  readonly start: Point2D;
  readonly end: Point2D;
  readonly r: number;
  readonly sweepFlag: 0 | 1;
  readonly sectorPath: string;
  readonly arcPath: string;
  readonly labelPos: Point2D;
  readonly midAngle: number;
  readonly absDiff: number;
}

export function computeRightAngleCorners(
  v: Point2D,
  leg1: Point2D,
  leg2: Point2D,
  size = 14
): RightAngleGeometry | null {
  const dx1 = leg1.x - v.x;
  const dy1 = leg1.y - v.y;
  const l1 = Math.hypot(dx1, dy1);

  const dx2 = leg2.x - v.x;
  const dy2 = leg2.y - v.y;
  const l2 = Math.hypot(dx2, dy2);

  if (l1 < 1 || l2 < 1) {
    return null;
  }

  const u1x = dx1 / l1;
  const u1y = dy1 / l1;
  const u2x = dx2 / l2;
  const u2y = dy2 / l2;

  const cross = Math.abs(u1x * u2y - u1y * u2x);
  if (cross < 0.05) {
    return null;
  }

  const s = Math.min(size, l1 * 0.45, l2 * 0.45);
  const c1: Point2D = { x: v.x + u1x * s, y: v.y + u1y * s };
  const c2: Point2D = { x: v.x + (u1x + u2x) * s, y: v.y + (u1y + u2y) * s };
  const c3: Point2D = { x: v.x + u2x * s, y: v.y + u2y * s };

  return {
    c1,
    c2,
    c3,
    polyPath: `M ${v.x} ${v.y} L ${c1.x} ${c1.y} L ${c2.x} ${c2.y} L ${c3.x} ${c3.y} Z`,
    linePath: `M ${c1.x} ${c1.y} L ${c2.x} ${c2.y} L ${c3.x} ${c3.y}`,
  };
}

export function computeAngleArcData(
  v: Point2D,
  arm1: Point2D,
  arm2: Point2D,
  radius = 34
): AngleArcGeometry | null {
  const l1 = Math.hypot(arm1.x - v.x, arm1.y - v.y);
  const l2 = Math.hypot(arm2.x - v.x, arm2.y - v.y);
  if (l1 < 2 || l2 < 2) {
    return null;
  }

  const r = Math.min(radius, l1 * 0.65, l2 * 0.65);
  if (r < 6) {
    return null;
  }

  const a1 = Math.atan2(arm1.y - v.y, arm1.x - v.x);
  const a2 = Math.atan2(arm2.y - v.y, arm2.x - v.x);

  let diff = a2 - a1;
  while (diff <= -Math.PI) {
    diff += Math.PI * 2;
  }
  while (diff > Math.PI) {
    diff -= Math.PI * 2;
  }

  const absDiff = Math.abs(diff);
  if (absDiff < 0.02) {
    return null;
  }

  const start: Point2D = {
    x: v.x + r * Math.cos(a1),
    y: v.y + r * Math.sin(a1),
  };
  const end: Point2D = {
    x: v.x + r * Math.cos(a1 + diff),
    y: v.y + r * Math.sin(a1 + diff),
  };
  const sweepFlag: 0 | 1 = diff >= 0 ? 1 : 0;

  const midAngle = a1 + diff / 2;
  const labelDist = r + (absDiff < 0.45 ? 24 : 18);
  const labelPos: Point2D = {
    x: Math.max(24, Math.min(SVG_WIDTH - 24, v.x + labelDist * Math.cos(midAngle))),
    y: Math.max(18, Math.min(SVG_HEIGHT - 16, v.y + labelDist * Math.sin(midAngle))),
  };

  return {
    start,
    end,
    r,
    sweepFlag,
    arcPath: `M ${start.x} ${start.y} A ${r} ${r} 0 0 ${sweepFlag} ${end.x} ${end.y}`,
    sectorPath: `M ${v.x} ${v.y} L ${start.x} ${start.y} A ${r} ${r} 0 0 ${sweepFlag} ${end.x} ${end.y} Z`,
    labelPos,
    midAngle,
    absDiff,
  };
}

export function computeAngleLabelPosOnBisector(
  v: Point2D,
  arm1: Point2D,
  arm2: Point2D,
  geo: AngleArcGeometry,
  labelW: number,
  labelH: number,
  clampToCanvas = true
): Point2D {
  const a1 = Math.atan2(arm1.y - v.y, arm1.x - v.x);
  const a2 = Math.atan2(arm2.y - v.y, arm2.x - v.x);
  const l1 = Math.hypot(arm1.x - v.x, arm1.y - v.y);
  const l2 = Math.hypot(arm2.x - v.x, arm2.y - v.y);

  const sinHalf = Math.sin(geo.absDiff / 2);
  const e1 =
    (labelW / 2) * Math.abs(Math.sin(a1)) +
    (labelH / 2) * Math.abs(Math.cos(a1));
  const e2 =
    (labelW / 2) * Math.abs(Math.sin(a2)) +
    (labelH / 2) * Math.abs(Math.cos(a2));

  const requiredDist =
    sinHalf > 0.05 ? (Math.max(e1, e2) + 5) / sinHalf : geo.r + 56;
  const maxArmDist = Math.max(geo.r + 24, Math.min(l1, l2) * 0.68);
  const labelDist = Math.min(
    Math.max(geo.r + 18, requiredDist),
    maxArmDist,
    geo.r + 76
  );

  const rawX = v.x + labelDist * Math.cos(geo.midAngle);
  const rawY = v.y + labelDist * Math.sin(geo.midAngle);

  if (!clampToCanvas) {
    return { x: rawX, y: rawY };
  }

  return {
    x: Math.max(labelW / 2 + 6, Math.min(SVG_WIDTH - labelW / 2 - 6, rawX)),
    y: Math.max(labelH / 2 + 4, Math.min(SVG_HEIGHT - labelH / 2 - 4, rawY)),
  };
}

export function computeSegmentLabelPos(
  p1: Point2D,
  p2: Point2D,
  offset = 16
): Point2D {
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) {
    return { x: mx, y: my - offset };
  }
  let nx = -dy / len;
  let ny = dx / len;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  return {
    x: mx + nx * offset,
    y: my + ny * offset,
  };
}

export function computePointLabelPos(
  point: DrawingPoint,
  segments: readonly DrawingSegment[],
  pointMap: ReadonlyMap<string, DrawingPoint>
): Point2D {
  let sumX = 0;
  let sumY = 0;
  let count = 0;

  for (const seg of segments) {
    let other: DrawingPoint | undefined;
    if (seg.fromId === point.id) {
      other = pointMap.get(seg.toId);
    } else if (seg.toId === point.id) {
      other = pointMap.get(seg.fromId);
    }
    if (!other) {
      continue;
    }
    const dx = other.x - point.x;
    const dy = other.y - point.y;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      sumX += dx / len;
      sumY += dy / len;
      count += 1;
    }
  }

  let ox = 0;
  let oy = -24;

  if (count > 0) {
    const mag = Math.hypot(sumX, sumY);
    if (mag > 0.25) {
      ox = (-sumX / mag) * 25;
      oy = (-sumY / mag) * 25;
    } else {
      ox = 0;
      oy = point.y >= GROUND_Y - 25 ? 25 : -24;
    }
  }

  return {
    x: Math.max(20, Math.min(SVG_WIDTH - 20, point.x + ox)),
    y: Math.max(22, Math.min(SVG_HEIGHT - 18, point.y + oy)),
  };
}

export function formatDynamicDiagramLabel(
  rawText: string,
  fieldData?: Tab1FieldData,
  options?: { readonly valueOnly?: boolean }
): string {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return rawText;
  }
  const lower = trimmed.toLowerCase();
  const valueOnly = options?.valueOnly ?? false;

  if (lower === "α" || lower === "alpha") {
    const val = fieldData?.alpha?.trim() ?? "";
    if (!val) {
      return "α";
    }
    const formatted = val.endsWith("°") ? val : `${val}°`;
    return valueOnly ? formatted : `α = ${formatted}`;
  }

  if (lower === "β" || lower === "beta") {
    const val = fieldData?.beta?.trim() ?? "";
    if (!val) {
      return "β";
    }
    const formatted = val.endsWith("°") ? val : `${val}°`;
    return valueOnly ? formatted : `β = ${formatted}`;
  }

  if (lower === "ab") {
    const val = fieldData?.bc?.trim() ?? "";
    if (!val) {
      return valueOnly ? "— m" : "AB = — m";
    }
    const formatted = /m$/i.test(val) ? val : `${val} m`;
    return valueOnly ? formatted : `AB = ${formatted}`;
  }

  if (lower === "h₀" || lower === "h0" || lower === "h_0") {
    const val = fieldData?.h0?.trim() ?? "";
    if (!val) {
      return valueOnly ? "— m" : "h₀ = — m";
    }
    const formatted = /m$/i.test(val) ? val : `${val} m`;
    return valueOnly ? formatted : `h₀ = ${formatted}`;
  }

  return rawText;
}

export function estimatePillWidth(text: string, minWidth = 38): number {
  return Math.max(minWidth, Math.ceil(text.length * 8.5 + 18));
}

export function estimateTextWidth(text: string, fontSize = 15): number {
  return Math.max(18, Math.ceil(text.length * (fontSize * 0.6) + 4));
}

export interface DrawingViewBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export function computeDrawingViewBox(
  drawing: Tab2DrawingData,
  fieldData?: Tab1FieldData,
  options?: { readonly valueOnly?: boolean; readonly hideLabelBoxes?: boolean }
): DrawingViewBox {
  if (drawing.points.length === 0 && drawing.labels.length === 0) {
    return { x: 0, y: 0, width: SVG_WIDTH, height: SVG_HEIGHT };
  }

  const valueOnly = options?.valueOnly ?? false;
  const hideLabelBoxes = options?.hideLabelBoxes ?? false;

  const pointMap = new Map<string, DrawingPoint>();
  for (const pt of drawing.points) {
    pointMap.set(pt.id, pt);
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const includeRect = (
    cx: number,
    cy: number,
    halfW: number,
    halfH: number
  ) => {
    minX = Math.min(minX, cx - halfW);
    maxX = Math.max(maxX, cx + halfW);
    minY = Math.min(minY, cy - halfH);
    maxY = Math.max(maxY, cy + halfH);
  };

  const padX = 75;
  const padY = 50;

  // Include all points (with full padX/padY guarantee AND their rendered label boxes)
  for (const pt of drawing.points) {
    includeRect(pt.x, pt.y, padX, padY);
    if (pt.label.trim().length > 0) {
      const labelPos = computePointLabelPos(pt, drawing.segments, pointMap);
      const halfW = Math.max(20, pt.label.trim().length * 9 + 10);
      includeRect(labelPos.x, labelPos.y, halfW + 20, 32);
    }
  }

  // Include all free labels (accounting for half box/text width + safe breathing margin)
  for (const lbl of drawing.labels) {
    const displayText = formatDynamicDiagramLabel(lbl.text, fieldData, {
      valueOnly,
    });
    const boxW = hideLabelBoxes
      ? estimateTextWidth(displayText, 22)
      : estimatePillWidth(displayText, 38);
    includeRect(lbl.x, lbl.y, Math.max(padX, boxW / 2 + 28), padY);
  }

  // Include formatted segment labels
  for (const seg of drawing.segments) {
    if (!seg.label || seg.label.trim().length === 0) {
      continue;
    }
    const p1 = pointMap.get(seg.fromId);
    const p2 = pointMap.get(seg.toId);
    if (!p1 || !p2) {
      continue;
    }
    const displaySegLabel = formatDynamicDiagramLabel(seg.label, fieldData, {
      valueOnly,
    });
    const segBoxW = hideLabelBoxes
      ? estimateTextWidth(displaySegLabel, 22)
      : estimatePillWidth(displaySegLabel, 38);
    const labelPos = computeSegmentLabelPos(p1, p2, hideLabelBoxes ? 20 : 16);
    includeRect(labelPos.x, labelPos.y, segBoxW / 2 + 28, hideLabelBoxes ? 34 : 30);
  }

  // Include angle arcs and their bisector-placed labels
  for (const arc of drawing.angleArcs) {
    const v = pointMap.get(arc.vertexId);
    const arm1 = pointMap.get(arc.arm1Id);
    const arm2 = pointMap.get(arc.arm2Id);
    if (!v || !arm1 || !arm2) {
      continue;
    }
    const geo = computeAngleArcData(v, arm1, arm2, 34);
    if (!geo) {
      continue;
    }
    includeRect(geo.start.x, geo.start.y, 16, 16);
    includeRect(geo.end.x, geo.end.y, 16, 16);
    const displayArcLabel = formatDynamicDiagramLabel(arc.label, fieldData, {
      valueOnly,
    });
    if (displayArcLabel.trim().length > 0) {
      const arcLabelW = hideLabelBoxes
        ? estimateTextWidth(displayArcLabel, 22)
        : estimatePillWidth(displayArcLabel, 28);
      const arcLabelH = hideLabelBoxes ? 26 : 22;
      const arcLabelPos = computeAngleLabelPosOnBisector(
        v,
        arm1,
        arm2,
        geo,
        arcLabelW,
        arcLabelH,
        false
      );
      includeRect(
        arcLabelPos.x,
        arcLabelPos.y,
        arcLabelW / 2 + 28,
        hideLabelBoxes ? 34 : 30
      );
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) {
    return { x: 0, y: 0, width: SVG_WIDTH, height: SVG_HEIGHT };
  }

  // Guard minimum viewBox dimensions so a single-point drawing doesn't over-zoom
  let width = maxX - minX;
  let height = maxY - minY;
  const minBoxW = 240;
  const minBoxH = 160;
  if (width < minBoxW) {
    const cx = (minX + maxX) / 2;
    minX = cx - minBoxW / 2;
    width = minBoxW;
  }
  if (height < minBoxH) {
    const cy = (minY + maxY) / 2;
    minY = cy - minBoxH / 2;
    height = minBoxH;
  }

  return {
    x: Math.round(minX),
    y: Math.round(minY),
    width: Math.round(width),
    height: Math.round(height),
  };
}

export interface GeometryLayersProps {
  readonly drawing: Tab2DrawingData;
  readonly fieldData?: Tab1FieldData;
  readonly showGrid?: boolean;
  readonly valueOnly?: boolean;
  readonly hideLabelBoxes?: boolean;
  readonly clampLabelsToCanvas?: boolean;
  readonly accent?: "red" | "amber";
  readonly selectedId?: string | null;
  readonly highlightedPointIds?: readonly string[];
  readonly hoveredDeleteId?: string | null;
}

export function GeometryLayers({
  drawing,
  fieldData,
  showGrid = false,
  valueOnly = true,
  hideLabelBoxes = false,
  clampLabelsToCanvas = true,
  accent,
  selectedId = null,
  highlightedPointIds = [],
  hoveredDeleteId = null,
}: GeometryLayersProps) {
  const { t } = useLanguage();
  const uid = useId().replace(/:/g, "");
  const fineGridId = `grid-fine-${uid}`;
  const majorGridId = `grid-major-${uid}`;

  const pointMap = new Map<string, DrawingPoint>();
  for (const pt of drawing.points) {
    pointMap.set(pt.id, pt);
  }

  const accentStroke =
    accent === "red"
      ? "var(--flagpole)"
      : accent === "amber"
        ? "var(--building)"
        : "var(--flagpole)";
  const accentFill =
    accent === "red"
      ? "var(--flagpole-fill)"
      : accent === "amber"
        ? "var(--building-fill)"
        : "var(--flagpole-fill)";
  const accentText =
    accent === "red"
      ? "var(--flagpole-text)"
      : accent === "amber"
        ? "var(--building-text)"
        : "var(--flagpole-text)";

  return (
    <>
      {showGrid ? (
        <>
          <defs>
            <pattern
              id={fineGridId}
              width={GRID_SIZE}
              height={GRID_SIZE}
              patternUnits="userSpaceOnUse"
            >
              <path
                d={`M ${GRID_SIZE} 0 L 0 0 0 ${GRID_SIZE}`}
                fill="none"
                stroke="var(--border)"
                strokeWidth={1}
              />
            </pattern>
            <pattern
              id={majorGridId}
              width={GRID_SIZE * 5}
              height={GRID_SIZE * 5}
              patternUnits="userSpaceOnUse"
            >
              <rect
                width={GRID_SIZE * 5}
                height={GRID_SIZE * 5}
                fill={`url(#${fineGridId})`}
              />
              <path
                d={`M ${GRID_SIZE * 5} 0 L 0 0 0 ${GRID_SIZE * 5}`}
                fill="none"
                stroke="var(--border)"
                strokeWidth={1.1}
              />
            </pattern>
          </defs>

          <rect
            width={SVG_WIDTH}
            height={SVG_HEIGHT}
            fill="var(--card-bg)"
            pointerEvents="none"
          />

          <g aria-hidden="true" pointerEvents="none">
            <rect
              width={SVG_WIDTH}
              height={SVG_HEIGHT}
              fill={`url(#${majorGridId})`}
            />
            <rect
              x={0.75}
              y={0.75}
              width={SVG_WIDTH - 1.5}
              height={SVG_HEIGHT - 1.5}
              fill="none"
              stroke="var(--border)"
              strokeWidth={1.5}
            />
            <line
              x1={20}
              y1={GROUND_Y}
              x2={SVG_WIDTH - 20}
              y2={GROUND_Y}
              stroke="var(--dot-offline)"
              strokeWidth={1.5}
              strokeDasharray="8 6"
            />
            <text
              x={SVG_WIDTH - 24}
              y={GROUND_Y - 7}
              textAnchor="end"
              fontSize={11}
              fontWeight={600}
              fill="var(--muted)"
            >
              {t(UI_TEXT.tab2.groundRef.en, UI_TEXT.tab2.groundRef.vi)}
            </text>
          </g>
        </>
      ) : null}

      {/* Angle Arcs */}
      <g pointerEvents="none">
        {drawing.angleArcs.map((arc) => {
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

          const isSelected = selectedId === arc.id;
          const isDeleteHover = hoveredDeleteId === arc.id;
          const stroke = isDeleteHover
            ? "#B91C1C"
            : isSelected
              ? "#0369A1"
              : accentStroke;
          const fill = isDeleteHover
            ? "rgba(185, 28, 28, 0.16)"
            : isSelected
              ? "rgba(3, 105, 161, 0.16)"
              : accentFill;
          const textColor = isDeleteHover ? "#7F1D1D" : accentText;

          const displayArcLabel = formatDynamicDiagramLabel(arc.label, fieldData, {
            valueOnly,
          });
          const hasArcLabel = displayArcLabel.trim().length > 0;
          const arcLabelW = hasArcLabel
            ? hideLabelBoxes
              ? estimateTextWidth(displayArcLabel, 22)
              : estimatePillWidth(displayArcLabel, 28)
            : 0;
          const arcLabelH = hideLabelBoxes ? 26 : 22;
          const arcLabelPos = hasArcLabel
            ? computeAngleLabelPosOnBisector(
                v,
                arm1,
                arm2,
                geo,
                arcLabelW,
                arcLabelH,
                clampLabelsToCanvas
              )
            : geo.labelPos;

          return (
            <g key={arc.id}>
              <path d={geo.sectorPath} fill={fill} />
              <path
                d={geo.arcPath}
                fill="none"
                stroke={stroke}
                strokeWidth={isSelected || isDeleteHover ? 3 : 2.3}
                strokeLinecap="round"
              />
              {hasArcLabel ? (
                hideLabelBoxes ? (
                  <text
                    x={arcLabelPos.x}
                    y={arcLabelPos.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={22}
                    fontWeight={800}
                    fill={textColor}
                    paintOrder="stroke"
                    stroke="#FFFFFF"
                    strokeWidth={5}
                    strokeLinejoin="round"
                  >
                    {displayArcLabel}
                  </text>
                ) : (
                  <g>
                    <rect
                      x={arcLabelPos.x - arcLabelW / 2}
                      y={arcLabelPos.y - 11}
                      width={arcLabelW}
                      height={22}
                      rx={6}
                      fill="rgba(255, 255, 255, 0.94)"
                      stroke={stroke}
                      strokeWidth={1.1}
                    />
                    <text
                      x={arcLabelPos.x}
                      y={arcLabelPos.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={13.5}
                      fontWeight={800}
                      fill={textColor}
                    >
                      {displayArcLabel}
                    </text>
                  </g>
                )
              ) : null}
            </g>
          );
        })}
      </g>

      {/* Right Angles */}
      <g pointerEvents="none">
        {drawing.rightAngles.map((ra) => {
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

          const isSelected = selectedId === ra.id;
          const isDeleteHover = hoveredDeleteId === ra.id;
          const stroke = isDeleteHover
            ? "#B91C1C"
            : isSelected
              ? "#0369A1"
              : "var(--text)";
          const fill = isDeleteHover
            ? "rgba(185, 28, 28, 0.16)"
            : isSelected
              ? "rgba(3, 105, 161, 0.16)"
              : "rgba(28, 25, 23, 0.07)";

          return (
            <g key={ra.id}>
              <path d={geo.polyPath} fill={fill} />
              <path
                d={geo.linePath}
                fill="none"
                stroke={stroke}
                strokeWidth={isSelected || isDeleteHover ? 2.6 : 2}
                strokeLinejoin="miter"
              />
            </g>
          );
        })}
      </g>

      {/* Line Segments */}
      <g pointerEvents="none">
        {drawing.segments.map((seg) => {
          const p1 = pointMap.get(seg.fromId);
          const p2 = pointMap.get(seg.toId);
          if (!p1 || !p2) {
            return null;
          }

          const isSelected = selectedId === seg.id;
          const isDeleteHover = hoveredDeleteId === seg.id;
          const stroke = isDeleteHover
            ? "#B91C1C"
            : isSelected
              ? "#0369A1"
              : seg.dashed
                ? "var(--muted)"
                : "var(--text)";

          const displaySegLabel =
            seg.label && seg.label.trim().length > 0
              ? formatDynamicDiagramLabel(seg.label, fieldData, { valueOnly })
              : "";
          const labelPos = displaySegLabel
            ? computeSegmentLabelPos(p1, p2, hideLabelBoxes ? 20 : 16)
            : null;
          const segBoxW = displaySegLabel
            ? hideLabelBoxes
              ? estimateTextWidth(displaySegLabel, 22)
              : estimatePillWidth(displaySegLabel, 38)
            : 0;
          const segLabelX = labelPos
            ? clampLabelsToCanvas
              ? Math.max(
                  segBoxW / 2 + 6,
                  Math.min(SVG_WIDTH - segBoxW / 2 - 6, labelPos.x)
                )
              : labelPos.x
            : 0;

          return (
            <g key={seg.id}>
              {isSelected ? (
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="rgba(3, 105, 161, 0.24)"
                  strokeWidth={8}
                  strokeLinecap="round"
                />
              ) : null}
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={stroke}
                strokeWidth={seg.dashed ? 2.2 : 2.5}
                strokeDasharray={seg.dashed ? "6 6" : undefined}
                strokeLinecap="round"
              />
              {labelPos && displaySegLabel ? (
                hideLabelBoxes ? (
                  <text
                    x={segLabelX}
                    y={labelPos.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={22}
                    fontWeight={800}
                    fill={isDeleteHover ? "#7F1D1D" : "var(--text)"}
                    paintOrder="stroke"
                    stroke="#FFFFFF"
                    strokeWidth={5}
                    strokeLinejoin="round"
                  >
                    {displaySegLabel}
                  </text>
                ) : (
                  <g>
                    <rect
                      x={segLabelX - segBoxW / 2}
                      y={labelPos.y - 12}
                      width={segBoxW}
                      height={24}
                      rx={6}
                      fill="rgba(255, 255, 255, 0.94)"
                      stroke="var(--border)"
                      strokeWidth={1}
                    />
                    <text
                      x={segLabelX}
                      y={labelPos.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={13}
                      fontWeight={700}
                      fill={isDeleteHover ? "#7F1D1D" : "var(--text)"}
                    >
                      {displaySegLabel}
                    </text>
                  </g>
                )
              ) : null}
            </g>
          );
        })}
      </g>

      {/* Free Labels */}
      <g pointerEvents="none">
        {drawing.labels.map((lbl) => {
          const isSelected = selectedId === lbl.id;
          const isDeleteHover = hoveredDeleteId === lbl.id;
          const displayText = formatDynamicDiagramLabel(lbl.text, fieldData, {
            valueOnly,
          });
          const width = hideLabelBoxes
            ? estimateTextWidth(displayText, 22)
            : estimatePillWidth(displayText, 38);
          const labelX = clampLabelsToCanvas
            ? Math.max(
                width / 2 + 4,
                Math.min(SVG_WIDTH - width / 2 - 4, lbl.x)
              )
            : lbl.x;

          if (hideLabelBoxes) {
            return (
              <text
                key={lbl.id}
                x={labelX}
                y={lbl.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={22}
                fontWeight={800}
                fill={isDeleteHover ? "#7F1D1D" : "var(--text)"}
                paintOrder="stroke"
                stroke="#FFFFFF"
                strokeWidth={5}
                strokeLinejoin="round"
              >
                {displayText}
              </text>
            );
          }

          return (
            <g key={lbl.id}>
              <rect
                x={labelX - width / 2}
                y={lbl.y - 13}
                width={width}
                height={26}
                rx={7}
                fill={
                  isDeleteHover
                    ? "rgba(254, 226, 226, 0.95)"
                    : "rgba(255, 255, 255, 0.92)"
                }
                stroke={
                  isDeleteHover
                    ? "#B91C1C"
                    : isSelected
                      ? "#0369A1"
                      : "var(--dot-offline)"
                }
                strokeWidth={isSelected || isDeleteHover ? 2 : 1.2}
              />
              <text
                x={labelX}
                y={lbl.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={14}
                fontWeight={700}
                fill={isDeleteHover ? "#7F1D1D" : "var(--text)"}
              >
                {displayText}
              </text>
            </g>
          );
        })}
      </g>

      {/* Points (drawn last so vertex circles sit cleanly above segment endpoints) */}
      <g pointerEvents="none">
        {drawing.points.map((pt) => {
          const isSelected = selectedId === pt.id;
          const isDeleteHover = hoveredDeleteId === pt.id;
          const stepIndex = highlightedPointIds.indexOf(pt.id);
          const isStepHighlighted = stepIndex !== -1;
          const labelPos = computePointLabelPos(
            pt,
            drawing.segments,
            pointMap
          );

          const fill = isDeleteHover
            ? "#B91C1C"
            : isSelected
              ? "#0369A1"
              : accentStroke;

          return (
            <g key={pt.id}>
              {isSelected || isStepHighlighted || isDeleteHover ? (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={13}
                  fill="none"
                  stroke={
                    isDeleteHover
                      ? "#B91C1C"
                      : isStepHighlighted
                        ? "#B45309"
                        : "#0369A1"
                  }
                  strokeWidth={2.5}
                />
              ) : null}

              <circle
                cx={pt.x}
                cy={pt.y}
                r={6}
                fill={fill}
                stroke="#FFFFFF"
                strokeWidth={2.5}
              />

              {pt.label.trim().length > 0 ? (
                <text
                  x={labelPos.x}
                  y={labelPos.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={22}
                  fontWeight={800}
                  fill={isDeleteHover ? "#7F1D1D" : "var(--text)"}
                  paintOrder="stroke"
                  stroke="#FFFFFF"
                  strokeWidth={4}
                  strokeLinejoin="round"
                >
                  {pt.label}
                </text>
              ) : null}

              {isStepHighlighted ? (
                <g>
                  <circle cx={pt.x + 11} cy={pt.y - 11} r={8} fill="#B45309" />
                  <text
                    x={pt.x + 11}
                    y={pt.y - 11}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={10}
                    fontWeight={800}
                    fill="#FFFFFF"
                  >
                    {stepIndex + 1}
                  </text>
                </g>
              ) : null}
            </g>
          );
        })}
      </g>
    </>
  );
}

export interface GeometryViewerProps {
  readonly drawing: Tab2DrawingData;
  readonly fieldData?: Tab1FieldData;
  readonly showGrid?: boolean;
  readonly autoCrop?: boolean;
  readonly valueOnly?: boolean;
  readonly hideLabelBoxes?: boolean;
  readonly className?: string;
  readonly accent?: "red" | "amber";
  readonly stageMode?: boolean;
}

export function GeometryViewer({
  drawing,
  fieldData,
  showGrid = false,
  autoCrop = false,
  valueOnly = true,
  hideLabelBoxes = false,
  className = "",
  accent,
  stageMode = false,
}: GeometryViewerProps) {
  const { t } = useLanguage();
  const effectiveShowGrid = showGrid && !autoCrop;
  const viewBox = autoCrop
    ? computeDrawingViewBox(drawing, fieldData, { valueOnly, hideLabelBoxes })
    : { x: 0, y: 0, width: SVG_WIDTH, height: SVG_HEIGHT };

  return (
    <svg
      viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={t(
        "Geometric surveying diagram",
        "Hình vẽ mô phỏng đo đạc"
      )}
      className={`block w-full ${
        effectiveShowGrid ? "bg-[var(--card-bg)]" : "bg-transparent"
      } ${stageMode ? "h-[62vh] max-h-[65vh]" : "h-auto"} ${className}`}
    >
      <GeometryLayers
        drawing={drawing}
        fieldData={fieldData}
        showGrid={effectiveShowGrid}
        valueOnly={valueOnly}
        hideLabelBoxes={hideLabelBoxes}
        clampLabelsToCanvas={!autoCrop}
        accent={accent}
      />
    </svg>
  );
}
