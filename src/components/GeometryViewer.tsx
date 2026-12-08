"use client";

import { useId } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { UI_TEXT } from "@/lib/i18n";
import type {
  DrawingPoint,
  DrawingSegment,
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

export function computeSegmentLabelPos(p1: Point2D, p2: Point2D): Point2D {
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) {
    return { x: mx, y: my - 15 };
  }
  let nx = -dy / len;
  let ny = dx / len;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  return {
    x: mx + nx * 16,
    y: my + ny * 16,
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
  let oy = -19;

  if (count > 0) {
    const mag = Math.hypot(sumX, sumY);
    if (mag > 0.25) {
      ox = (-sumX / mag) * 20;
      oy = (-sumY / mag) * 20;
    } else {
      ox = 0;
      oy = point.y >= GROUND_Y - 25 ? 21 : -19;
    }
  }

  return {
    x: Math.max(16, Math.min(SVG_WIDTH - 16, point.x + ox)),
    y: Math.max(18, Math.min(SVG_HEIGHT - 14, point.y + oy)),
  };
}

export function estimatePillWidth(text: string, minWidth = 28): number {
  return Math.max(minWidth, text.length * 8.4 + 14);
}

export interface GeometryLayersProps {
  readonly drawing: Tab2DrawingData;
  readonly showGrid?: boolean;
  readonly accent?: "red" | "amber";
  readonly selectedId?: string | null;
  readonly highlightedPointIds?: readonly string[];
  readonly hoveredDeleteId?: string | null;
}

export function GeometryLayers({
  drawing,
  showGrid = false,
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

      {showGrid ? (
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
              {arc.label.trim().length > 0 ? (
                <text
                  x={geo.labelPos.x}
                  y={geo.labelPos.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={14}
                  fontWeight={800}
                  fill={textColor}
                  paintOrder="stroke"
                  stroke="#FFFFFF"
                  strokeWidth={4}
                  strokeLinejoin="round"
                >
                  {arc.label}
                </text>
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

          const labelPos =
            seg.label && seg.label.trim().length > 0
              ? computeSegmentLabelPos(p1, p2)
              : null;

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
              {labelPos && seg.label ? (
                <g>
                  <rect
                    x={labelPos.x - estimatePillWidth(seg.label, 24) / 2}
                    y={labelPos.y - 11}
                    width={estimatePillWidth(seg.label, 24)}
                    height={22}
                    rx={6}
                    fill="rgba(255, 255, 255, 0.94)"
                    stroke="var(--border)"
                    strokeWidth={1}
                  />
                  <text
                    x={labelPos.x}
                    y={labelPos.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={13}
                    fontWeight={700}
                    fill={isDeleteHover ? "#7F1D1D" : "var(--text)"}
                  >
                    {seg.label}
                  </text>
                </g>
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
          const width = estimatePillWidth(lbl.text, 34);

          return (
            <g key={lbl.id}>
              <rect
                x={lbl.x - width / 2}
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
                x={lbl.x}
                y={lbl.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={14}
                fontWeight={700}
                fill={isDeleteHover ? "#7F1D1D" : "var(--text)"}
              >
                {lbl.text}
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
                  r={12}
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
                  fontSize={15}
                  fontWeight={800}
                  fill={isDeleteHover ? "#7F1D1D" : "var(--text)"}
                  paintOrder="stroke"
                  stroke="#FFFFFF"
                  strokeWidth={4.5}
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
  readonly showGrid?: boolean;
  readonly className?: string;
  readonly accent?: "red" | "amber";
  readonly stageMode?: boolean;
}

export function GeometryViewer({
  drawing,
  showGrid = false,
  className = "",
  accent,
  stageMode = false,
}: GeometryViewerProps) {
  const { t } = useLanguage();

  return (
    <svg
      viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={t(
        "Geometric surveying diagram",
        "Hình vẽ mô phỏng đo đạc"
      )}
      className={`block w-full bg-[var(--card-bg)] ${
        stageMode ? "h-[62vh] max-h-[65vh]" : "h-auto"
      } ${className}`}
    >
      <GeometryLayers
        drawing={drawing}
        showGrid={showGrid}
        accent={accent}
      />
    </svg>
  );
}
