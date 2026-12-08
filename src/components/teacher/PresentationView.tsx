"use client";

import { useCallback, useEffect, useState } from "react";
import { BilingualText } from "@/components/BilingualText";
import { GeometryViewer } from "@/components/GeometryViewer";
import { LatexDisplay } from "@/components/LatexDisplay";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  ArrowRightIcon,
  BuildingIcon,
  CalculatorIcon,
  CheckCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  ClipboardListIcon,
  CompareIcon,
  CompassIcon,
  EyeIcon,
  EyeOffIcon,
  FlagpoleIcon,
  PresentationIcon,
  TrophyIcon,
} from "@/components/ProjectIcons";
import {
  GROUPS,
  GROUPS_BY_ID,
  GROUPS_BY_PROJECT,
  PROJECTS,
  type ProjectConfig,
} from "@/lib/constants";
import { UI_TEXT } from "@/lib/i18n";
import { parseNumericInput } from "@/lib/sessionService";
import type {
  GroupDoc,
  GroupId,
  ProjectId,
  ReferenceHeights,
  Tab3SolutionData,
} from "@/types/surveying";

export interface PresentationViewProps {
  readonly groups: Record<GroupId, GroupDoc>;
  readonly firstSubmittedGroupIds?: Record<ProjectId, GroupId | null>;
  readonly referenceHeights: ReferenceHeights;
  readonly revealReference: boolean;
  readonly canSync: boolean;
  readonly busyAction: string | null;
  readonly selectedGroupId: GroupId;
  readonly onSelectGroup: (groupId: GroupId) => void;
  readonly onSaveReferenceHeights: (heights: ReferenceHeights) => Promise<void>;
  readonly onToggleRevealReference: (reveal: boolean) => Promise<void>;
}

type PresentationSubMode = "single" | "compare";
type PresentationSlideStep = 1 | 2 | 3;

function formatNumber(value: number, decimals = 2): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(decimals);
}

function formatRefValue(value: number | null): string {
  return value !== null && Number.isFinite(value) ? String(value) : "";
}

function hasAnyDrawing(group: GroupDoc): boolean {
  const { points, segments, rightAngles, angleArcs, labels } = group.tab2Drawing;
  return (
    points.length > 0 ||
    segments.length > 0 ||
    rightAngles.length > 0 ||
    angleArcs.length > 0 ||
    labels.length > 0
  );
}

interface UnifiedSolutionCardProps {
  readonly solution: Tab3SolutionData;
  readonly project: ProjectConfig;
  readonly parsedHeight: number | null;
  readonly compact?: boolean;
  readonly size?: "compact" | "default" | "stage";
}

function UnifiedSolutionCard({
  solution,
  project,
  parsedHeight,
  compact = false,
  size,
}: UnifiedSolutionCardProps) {
  const { t } = useLanguage();
  const resolvedSize = size ?? (compact ? "compact" : "default");
  const isCompact = resolvedSize === "compact";
  const isStage = resolvedSize === "stage";
  const allLines = [
    ...solution.step1Angles,
    ...solution.step2LawOfSines,
    ...solution.step3EyeHeight,
    ...solution.step4TotalHeight,
  ].filter(
    (line) => line.latex.trim().length > 0 || line.caption.trim().length > 0
  );

  return (
    <div
      className={`flex flex-1 flex-col justify-between border border-[var(--border)] bg-[var(--page-bg)] ${
        isStage ? "rounded-2xl p-5 sm:p-6" : "rounded-xl p-4"
      }`}
    >
      {allLines.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-8 text-center">
          <p
            className={`italic text-[var(--muted-light)] ${
              isStage ? "text-base sm:text-lg" : "text-xs sm:text-sm"
            }`}
          >
            <BilingualText
              mode="inline"
              en={UI_TEXT.presentation.noFormulaYet.en}
              vi={UI_TEXT.presentation.noFormulaYet.vi}
            />
          </p>
        </div>
      ) : (
        <div
          className={`border border-[var(--border)] bg-[var(--card-bg)] shadow-2xs ${
            isStage
              ? "space-y-4 rounded-2xl p-5 sm:p-7"
              : "space-y-3 rounded-xl p-4"
          }`}
        >
          {allLines.map((line) => (
            <div
              key={line.id}
              className={`border-b border-[var(--surface-subtle)] last:border-b-0 last:pb-0 ${
                isStage ? "pb-4" : "pb-2.5"
              }`}
            >
              {line.caption.trim() ? (
                <p
                  className={
                    isStage
                      ? "mb-1.5 text-lg font-semibold text-[var(--muted)] md:text-xl"
                      : "mb-1 text-xs font-medium text-[var(--muted)]"
                  }
                >
                  {line.caption}
                </p>
              ) : null}
              <LatexDisplay
                latex={line.latex}
                className={
                  isStage
                    ? "text-2xl md:text-3xl"
                    : isCompact
                      ? "text-base sm:text-lg"
                      : "text-lg sm:text-xl"
                }
              />
            </div>
          ))}
        </div>
      )}

      {/* Conclusion Box anchored cleanly at bottom-right */}
      <div className={isStage ? "mt-6 flex justify-end" : "mt-4 flex justify-end"}>
        <div
          className={`inline-flex flex-col items-end border-2 ${
            isStage
              ? "rounded-2xl px-6 py-3.5 shadow-sm"
              : "rounded-xl px-4 py-2.5 shadow-xs"
          } ${project.theme.cardBorderSelected} ${project.theme.cardBgSelected}`}
        >
          <BilingualText
            enClassName={
              isStage
                ? "text-xs font-bold uppercase tracking-wider text-[var(--muted)] sm:text-sm"
                : "text-[11px] font-bold uppercase tracking-wide text-[var(--muted)]"
            }
            viClassName={
              isStage
                ? "text-xs italic text-[var(--muted)]"
                : "text-[10px] italic text-[var(--muted)]"
            }
            en={UI_TEXT.presentation.conclusionLabel.en}
            vi={UI_TEXT.presentation.conclusionLabel.vi}
          />
          <p
            className={`font-mono ${
              isStage
                ? "mt-1 text-3xl font-extrabold md:text-4xl"
                : isCompact
                  ? "mt-0.5 text-xl font-black"
                  : "mt-0.5 text-2xl font-black sm:text-3xl"
            } ${project.theme.headingText}`}
          >
            {parsedHeight !== null
              ? `${formatNumber(parsedHeight)} m`
              : t(
                  UI_TEXT.presentation.notEntered.en,
                  UI_TEXT.presentation.notEntered.vi
                )}
          </p>
        </div>
      </div>
    </div>
  );
}

interface FieldRowsProps {
  readonly group: GroupDoc;
  readonly compact?: boolean;
}

function getMeasurementRows(group: GroupDoc) {
  return [
    {
      symbol: "h₀",
      labelEn: UI_TEXT.tab1.h0Label.en,
      labelVi: UI_TEXT.tab1.h0Label.vi,
      value: group.tab1Data.h0.trim(),
      unit: "m",
    },
    {
      symbol: "BC",
      labelEn: UI_TEXT.tab1.bcLabel.en,
      labelVi: UI_TEXT.tab1.bcLabel.vi,
      value: group.tab1Data.bc.trim(),
      unit: "m",
    },
    {
      symbol: "β",
      labelEn: UI_TEXT.tab1.betaLabel.en,
      labelVi: UI_TEXT.tab1.betaLabel.vi,
      value: group.tab1Data.beta.trim(),
      unit: "°",
    },
    {
      symbol: "α",
      labelEn: UI_TEXT.tab1.alphaLabel.en,
      labelVi: UI_TEXT.tab1.alphaLabel.vi,
      value: group.tab1Data.alpha.trim(),
      unit: "°",
    },
  ];
}

function FieldMeasurementsTable({ group, compact = false }: FieldRowsProps) {
  const rows = getMeasurementRows(group);

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card-bg)]">
      <table className="w-full text-left text-sm">
        <tbody className="divide-y divide-[var(--surface-subtle)]">
          {rows.map((row) => (
            <tr key={row.symbol}>
              <td className="w-14 px-3 py-2 font-mono text-sm font-bold text-[var(--text)]">
                {row.symbol}
              </td>
              <td className="px-2 py-2">
                <BilingualText
                  enClassName={compact ? "text-xs font-medium text-[var(--muted)]" : "text-xs font-semibold text-[var(--muted)]"}
                  viClassName="text-[11px] italic text-[var(--muted)]"
                  en={row.labelEn}
                  vi={row.labelVi}
                />
              </td>
              <td className="px-3 py-2 text-right font-mono text-base font-bold text-[var(--text)]">
                {row.value ? (
                  <span>
                    {row.value} <span className="text-xs font-normal text-[var(--muted)]">{row.unit}</span>
                  </span>
                ) : (
                  <span className="text-xs font-normal italic text-[var(--muted-light)]">
                    —
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {group.tab1Data.note.trim() ? (
        <div className="border-t border-[var(--surface-subtle)] bg-[var(--page-bg)] px-3 py-2 text-xs text-[var(--muted)]">
          <span className="font-semibold text-[var(--muted)]">
            <BilingualText
              mode="inline"
              en={UI_TEXT.tab1.noteLabel.en}
              vi={UI_TEXT.tab1.noteLabel.vi}
            />
            :{" "}
          </span>
          {group.tab1Data.note.trim()}
        </div>
      ) : null}
    </div>
  );
}

function FieldMeasurementsSlide({
  group,
  project,
}: {
  readonly group: GroupDoc;
  readonly project: ProjectConfig;
}) {
  const rows = getMeasurementRows(group);

  return (
    <div className="flex flex-1 flex-col justify-between gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
        {rows.map((row) => (
          <div
            key={row.symbol}
            className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-[var(--border)] bg-[var(--page-bg)] p-5 shadow-2xs sm:p-6"
          >
            <div className="flex items-start gap-3.5">
              <span
                className={`inline-flex h-11 min-w-14 shrink-0 items-center justify-center rounded-xl border-2 px-3 font-mono text-xl font-black ${project.theme.badgeBg}`}
              >
                {row.symbol}
              </span>
              <BilingualText
                enClassName="text-base font-bold leading-snug text-[var(--text)] md:text-lg"
                viClassName="mt-0.5 text-sm italic leading-snug text-[var(--muted)] md:text-base"
                en={row.labelEn}
                vi={row.labelVi}
              />
            </div>

            <div className="flex items-baseline justify-end border-t border-[var(--border)] pt-3">
              {row.value ? (
                <p className="font-mono text-4xl font-extrabold tracking-tight text-[var(--text)] md:text-5xl">
                  {row.value}
                  <span className="ml-1.5 text-2xl font-bold text-[var(--muted)] md:text-3xl">
                    {row.unit}
                  </span>
                </p>
              ) : (
                <span className="font-mono text-3xl font-bold italic text-[var(--muted-light)] md:text-4xl">
                  —
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {group.tab1Data.note.trim() ? (
        <div className="rounded-2xl border-2 border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-4 text-base text-[var(--text)] md:text-lg">
          <span className="font-bold text-[var(--text)]">
            <BilingualText
              mode="inline"
              en={UI_TEXT.tab1.noteLabel.en}
              vi={UI_TEXT.tab1.noteLabel.vi}
            />
            :{" "}
          </span>
          <span className="text-[var(--muted)]">{group.tab1Data.note.trim()}</span>
        </div>
      ) : null}
    </div>
  );
}

export function PresentationView({
  groups,
  firstSubmittedGroupIds,
  referenceHeights,
  revealReference,
  canSync,
  busyAction,
  selectedGroupId,
  onSelectGroup,
  onSaveReferenceHeights,
  onToggleRevealReference,
}: PresentationViewProps) {
  const { t } = useLanguage();
  const [subMode, setSubMode] = useState<PresentationSubMode>("single");
  const [slideState, setSlideState] = useState<{
    readonly groupId: GroupId;
    readonly step: PresentationSlideStep;
  }>({
    groupId: selectedGroupId,
    step: 1,
  });
  const [compareProject, setCompareProject] = useState<ProjectId>("flagpole");
  const [setupOpen, setSetupOpen] = useState(false);
  const [maskInputs, setMaskInputs] = useState(true);
  const [questionsOpen, setQuestionsOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const activeSlide: PresentationSlideStep =
    slideState.groupId === selectedGroupId ? slideState.step : 1;

  const setActiveSlide = useCallback(
    (
      next:
        | PresentationSlideStep
        | ((prev: PresentationSlideStep) => PresentationSlideStep)
    ) => {
      setSlideState((prev) => {
        const currentStep: PresentationSlideStep =
          prev.groupId === selectedGroupId ? prev.step : 1;
        const nextStep = typeof next === "function" ? next(currentStep) : next;
        return { groupId: selectedGroupId, step: nextStep };
      });
    },
    [selectedGroupId]
  );

  useEffect(() => {
    if (subMode !== "single") {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      if (event.target instanceof HTMLElement) {
        const tag = event.target.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          event.target.isContentEditable
        ) {
          return;
        }
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setActiveSlide((prev) =>
          prev > 1 ? ((prev - 1) as PresentationSlideStep) : prev
        );
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setActiveSlide((prev) =>
          prev < 3 ? ((prev + 1) as PresentationSlideStep) : prev
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [setActiveSlide, subMode]);

  // Offline preview fallback state when Firebase is not configured
  const [localRefHeights, setLocalRefHeights] = useState<ReferenceHeights>({
    flagpole: null,
    building: null,
  });
  const [localReveal, setLocalReveal] = useState(false);

  // Nullable draft avoids calling setState in useEffect when remote props update
  const [refDraft, setRefDraft] = useState<{
    flagpole: string;
    building: string;
  } | null>(null);

  const effectiveRefHeights = canSync ? referenceHeights : localRefHeights;
  const effectiveReveal = canSync ? revealReference : localReveal;

  const flagpoleInputValue =
    refDraft?.flagpole ?? formatRefValue(effectiveRefHeights.flagpole);
  const buildingInputValue =
    refDraft?.building ?? formatRefValue(effectiveRefHeights.building);

  const handleFieldChange = (field: ProjectId, value: string) => {
    setSavedNotice(false);
    setRefDraft((prev) => ({
      flagpole:
        field === "flagpole"
          ? value
          : prev?.flagpole ?? formatRefValue(effectiveRefHeights.flagpole),
      building:
        field === "building"
          ? value
          : prev?.building ?? formatRefValue(effectiveRefHeights.building),
    }));
  };

  const handleSaveReferences = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextHeights: ReferenceHeights = {
      flagpole: parseNumericInput(flagpoleInputValue),
      building: parseNumericInput(buildingInputValue),
    };
    if (canSync) {
      await onSaveReferenceHeights(nextHeights);
    } else {
      setLocalRefHeights(nextHeights);
    }
    setRefDraft(null);
    setSavedNotice(true);
  };

  const handleToggleReveal = async () => {
    const nextReveal = !effectiveReveal;
    if (canSync) {
      await onToggleRevealReference(nextReveal);
    } else {
      setLocalReveal(nextReveal);
    }
  };

  const activeGroup = groups[selectedGroupId];
  const activeGroupMeta = GROUPS_BY_ID[selectedGroupId];
  const activeProject = PROJECTS[activeGroupMeta.project];
  const activeAccent: "red" | "amber" =
    activeGroupMeta.project === "flagpole" ? "red" : "amber";
  const activeParsedHeight = parseNumericInput(
    activeGroup.tab3Solution.finalHeightMeters
  );

  // Compare project computations
  const comparePairConfigs = GROUPS_BY_PROJECT[compareProject];
  const compareMetaA = comparePairConfigs[0];
  const compareMetaB = comparePairConfigs[1];
  const compareGroupA = groups[compareMetaA.id];
  const compareGroupB = groups[compareMetaB.id];
  const compareTheme = PROJECTS[compareProject];
  const compareAccent: "red" | "amber" =
    compareProject === "flagpole" ? "red" : "amber";
  const heightA = parseNumericInput(compareGroupA.tab3Solution.finalHeightMeters);
  const heightB = parseNumericInput(compareGroupB.tab3Solution.finalHeightMeters);
  const betweenGroupDiff =
    heightA !== null && heightB !== null ? Math.abs(heightA - heightB) : null;

  const isSavingRef = busyAction === "reference:save";
  const isTogglingReveal =
    busyAction === "reference:reveal:true" ||
    busyAction === "reference:reveal:false";

  return (
    <div className="space-y-6">
      {/* Sub-mode Header & Switcher */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--flagpole-soft)] text-[var(--flagpole)]">
              <PresentationIcon className="h-5 w-5" />
            </span>
            <BilingualText
              enClassName="text-base font-bold text-[var(--text)] sm:text-lg"
              viClassName="text-xs italic text-[var(--muted)]"
              en={UI_TEXT.presentation.heading.en}
              vi={UI_TEXT.presentation.heading.vi}
            />
          </div>

          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-1">
            <button
              type="button"
              onClick={() => setSubMode("single")}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                subMode === "single"
                  ? "bg-[var(--card-bg)] text-[var(--text)] shadow-sm"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              <PresentationIcon className="h-4 w-4" />
              <BilingualText
                mode="inline"
                en={UI_TEXT.presentation.singleMode.en}
                vi={UI_TEXT.presentation.singleMode.vi}
              />
            </button>
            <button
              type="button"
              onClick={() => setSubMode("compare")}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                subMode === "compare"
                  ? "bg-[var(--card-bg)] text-[var(--text)] shadow-sm"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              <CompareIcon className="h-4 w-4" />
              <BilingualText
                mode="inline"
                en={UI_TEXT.presentation.compareMode.en}
                vi={UI_TEXT.presentation.compareMode.vi}
              />
            </button>
          </div>
        </div>

        {/* Selector bar depending on sub-mode */}
        {subMode === "single" ? (
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {GROUPS.map((groupMeta) => {
              const doc = groups[groupMeta.id];
              const proj = PROJECTS[groupMeta.project];
              const isSelected = selectedGroupId === groupMeta.id;
              const isFlagpole = groupMeta.project === "flagpole";
              return (
                <button
                  key={groupMeta.id}
                  type="button"
                  onClick={() => {
                    setSlideState({ groupId: groupMeta.id, step: 1 });
                    onSelectGroup(groupMeta.id);
                  }}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition ${
                    isSelected
                      ? `${proj.theme.cardBorderSelected} ${proj.theme.cardBgSelected} shadow-sm`
                      : "border-[var(--border)] bg-[var(--page-bg)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${proj.theme.iconBg} ${proj.theme.iconText}`}
                    >
                      {isFlagpole ? (
                        <FlagpoleIcon className="h-3.5 w-3.5" />
                      ) : (
                        <BuildingIcon className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <BilingualText
                        enClassName="text-sm font-bold text-[var(--text)] truncate"
                        viClassName="text-[11px] italic text-[var(--muted)] truncate"
                        en={groupMeta.name.en}
                        vi={groupMeta.name.vi}
                      />
                    </div>
                  </div>
                  {doc.status === "submitted" ? (
                    <TrophyIcon className="h-4 w-4 shrink-0 text-[#B45309]" />
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setCompareProject("flagpole")}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                compareProject === "flagpole"
                  ? "border-[var(--flagpole)] bg-[var(--flagpole-soft)] text-[var(--flagpole-text)] shadow-xs"
                  : "border-[var(--border)] bg-[var(--page-bg)] text-[var(--muted)] hover:bg-[var(--surface-subtle)]"
              }`}
            >
              <FlagpoleIcon className="h-4 w-4 text-[var(--flagpole)]" />
              <BilingualText
                mode="inline"
                en={UI_TEXT.presentation.compareFlagpole.en}
                vi={UI_TEXT.presentation.compareFlagpole.vi}
                tone={compareProject === "flagpole" ? "flagpole" : "default"}
              />
            </button>
            <button
              type="button"
              onClick={() => setCompareProject("building")}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                compareProject === "building"
                  ? "border-[var(--building)] bg-[var(--building-soft)] text-[var(--building-text)] shadow-xs"
                  : "border-[var(--border)] bg-[var(--page-bg)] text-[var(--muted)] hover:bg-[var(--surface-subtle)]"
              }`}
            >
              <BuildingIcon className="h-4 w-4 text-[var(--building)]" />
              <BilingualText
                mode="inline"
                en={UI_TEXT.presentation.compareBuilding.en}
                vi={UI_TEXT.presentation.compareBuilding.vi}
                tone={compareProject === "building" ? "building" : "default"}
              />
            </button>
          </div>
        )}
      </section>

      {/* Main Critique Viewport */}
      {subMode === "single" ? (
        <section className="space-y-4">
          {/* Group Header & 3-Step Slide Indicator */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-4 shadow-sm sm:px-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${activeProject.theme.iconBg} ${activeProject.theme.iconText}`}
              >
                {activeGroupMeta.project === "flagpole" ? (
                  <FlagpoleIcon className="h-5 w-5" />
                ) : (
                  <BuildingIcon className="h-5 w-5" />
                )}
              </span>

              <div>
                <BilingualText
                  enClassName="text-base font-extrabold text-[var(--text)] sm:text-lg"
                  viClassName="text-xs italic text-[var(--muted)] sm:text-sm"
                  en={`${activeGroupMeta.name.en} · ${activeProject.name.en}`}
                  vi={`${activeGroupMeta.name.vi} · ${activeProject.name.vi}`}
                />
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${activeProject.theme.badgeBg}`}
              >
                {activeGroup.status === "submitted" ? (
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.sync.statusSubmitted.en}
                    vi={UI_TEXT.sync.statusSubmitted.vi}
                    tone={activeProject.theme.subtitleTone}
                  />
                ) : activeGroup.status === "working" ? (
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.sync.statusWorking.en}
                    vi={UI_TEXT.sync.statusWorking.vi}
                    tone={activeProject.theme.subtitleTone}
                  />
                ) : (
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.sync.statusIdle.en}
                    vi={UI_TEXT.sync.statusIdle.vi}
                    tone={activeProject.theme.subtitleTone}
                  />
                )}
              </span>

              {firstSubmittedGroupIds?.[activeGroupMeta.project] ===
                selectedGroupId && activeGroup.status === "submitted" ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#FCD34D] bg-[#FEF3C7] px-3 py-1 text-xs font-bold text-[#78350F]">
                  <TrophyIcon className="h-3.5 w-3.5 text-[#B45309]" />
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.sync.firstSubmitted.en}
                    vi={UI_TEXT.sync.firstSubmitted.vi}
                    tone="amber"
                  />
                </span>
              ) : null}
            </div>

            {/* Clickable Step 1 · Step 2 · Step 3 Bar */}
            <div
              role="tablist"
              aria-label={t("Presentation slide steps", "Các bước trình chiếu")}
              className="grid grid-cols-1 gap-2 sm:grid-cols-3"
            >
              {[
                {
                  step: 1 as const,
                  badge: UI_TEXT.studentTabs.step1Badge,
                  name: UI_TEXT.studentTabs.step1Name,
                  Icon: ClipboardListIcon,
                },
                {
                  step: 2 as const,
                  badge: UI_TEXT.studentTabs.step2Badge,
                  name: UI_TEXT.studentTabs.step2Name,
                  Icon: CompassIcon,
                },
                {
                  step: 3 as const,
                  badge: UI_TEXT.studentTabs.step3Badge,
                  name: UI_TEXT.studentTabs.step3Name,
                  Icon: CalculatorIcon,
                },
              ].map(({ step, badge, name, Icon }) => {
                const isSelected = activeSlide === step;
                return (
                  <button
                    key={step}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveSlide(step)}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                      isSelected
                        ? `${activeProject.theme.buttonBg} border-transparent font-bold text-white shadow-sm`
                        : "border-[var(--border)] bg-[var(--page-bg)] font-semibold text-[var(--muted)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <BilingualText
                      mode="inline"
                      en={`${badge.en} · ${name.en}`}
                      vi={`${badge.vi} · ${name.vi}`}
                      tone={isSelected ? "onDark" : "default"}
                      className="leading-snug"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Flanking Previous / Stage / Next Layout */}
          <div className="flex items-stretch gap-3 sm:gap-4">
            {/* Left Previous Rail (Desktop / Tablet) */}
            <button
              type="button"
              disabled={activeSlide === 1}
              onClick={() =>
                setActiveSlide((prev) =>
                  prev > 1 ? ((prev - 1) as PresentationSlideStep) : prev
                )
              }
              aria-label={t(
                UI_TEXT.studentTabs.prevStepBtn.en,
                UI_TEXT.studentTabs.prevStepBtn.vi
              )}
              className="hidden w-24 shrink-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-[var(--border)] bg-[var(--card-bg)] px-2 py-4 text-center text-sm font-bold text-[var(--text)] shadow-sm transition hover:border-[var(--border-strong)] hover:bg-[var(--page-bg)] focus-visible:ring-2 focus-visible:ring-[var(--text)] focus-visible:outline-none active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-35 md:flex lg:w-28"
            >
              <ArrowRightIcon className="h-7 w-7 rotate-180" />
              <BilingualText
                en={UI_TEXT.studentTabs.prevStepBtn.en}
                vi={UI_TEXT.studentTabs.prevStepBtn.vi}
                className="items-center text-xs lg:text-sm"
              />
            </button>

            {/* Central Presentation Stage */}
            <div
              className={`flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border-2 bg-[var(--card-bg)] shadow-sm ${activeProject.theme.cardBorder}`}
            >
              <div className={`h-2 w-full ${activeProject.theme.accentBar}`} />

              {/* Slide Heading */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--surface-subtle)] px-5 py-3.5 sm:px-6">
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${activeProject.theme.iconBg} ${activeProject.theme.iconText}`}
                  >
                    {activeSlide === 1 ? (
                      <ClipboardListIcon className="h-5 w-5" />
                    ) : activeSlide === 2 ? (
                      <CompassIcon className="h-5 w-5" />
                    ) : (
                      <CalculatorIcon className="h-5 w-5" />
                    )}
                  </span>
                  <BilingualText
                    enClassName="text-base font-extrabold text-[var(--text)] md:text-lg"
                    viClassName="text-xs italic text-[var(--muted)] md:text-sm"
                    en={
                      activeSlide === 1
                        ? UI_TEXT.presentation.fieldTableHeading.en
                        : activeSlide === 2
                          ? UI_TEXT.presentation.diagramHeading.en
                          : UI_TEXT.presentation.rightColHeading.en
                    }
                    vi={
                      activeSlide === 1
                        ? UI_TEXT.presentation.fieldTableHeading.vi
                        : activeSlide === 2
                          ? UI_TEXT.presentation.diagramHeading.vi
                          : UI_TEXT.presentation.rightColHeading.vi
                    }
                  />
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="hidden font-mono text-xs text-[var(--muted-light)] md:inline">
                    ← / →
                  </span>
                  <span
                    className={`rounded-lg border px-3 py-1 font-mono text-sm font-extrabold ${activeProject.theme.badgeBg}`}
                  >
                    {activeSlide} / 3
                  </span>
                </div>
              </div>

              {/* Slide Content Body */}
              <div className="flex min-h-[58vh] flex-1 flex-col p-5 sm:p-6">
                {activeSlide === 1 ? (
                  <FieldMeasurementsSlide
                    group={activeGroup}
                    project={activeProject}
                  />
                ) : activeSlide === 2 ? (
                  hasAnyDrawing(activeGroup) ? (
                    <div className="flex flex-1 items-center justify-center rounded-2xl border-2 border-[var(--border)] bg-[var(--page-bg)] p-3 sm:p-4">
                      <GeometryViewer
                        drawing={activeGroup.tab2Drawing}
                        showGrid={true}
                        accent={activeAccent}
                        stageMode={true}
                        className="rounded-xl"
                      />
                    </div>
                  ) : (
                    <div className="flex min-h-[56vh] flex-1 items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--page-bg)] p-6 text-center">
                      <BilingualText
                        enClassName="text-lg font-medium text-[var(--muted)]"
                        viClassName="text-sm italic text-[var(--muted-light)]"
                        en={UI_TEXT.presentation.noDiagramYet.en}
                        vi={UI_TEXT.presentation.noDiagramYet.vi}
                      />
                    </div>
                  )
                ) : (
                  <UnifiedSolutionCard
                    solution={activeGroup.tab3Solution}
                    project={activeProject}
                    parsedHeight={activeParsedHeight}
                    size="stage"
                  />
                )}
              </div>
            </div>

            {/* Right Next Rail (Desktop / Tablet) */}
            <button
              type="button"
              disabled={activeSlide === 3}
              onClick={() =>
                setActiveSlide((prev) =>
                  prev < 3 ? ((prev + 1) as PresentationSlideStep) : prev
                )
              }
              aria-label={t(
                UI_TEXT.studentTabs.nextStepBtn.en,
                UI_TEXT.studentTabs.nextStepBtn.vi
              )}
              className={`hidden w-24 shrink-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-transparent px-2 py-4 text-center text-sm font-bold text-white shadow-sm transition focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.98] disabled:cursor-not-allowed disabled:border-[var(--border)] disabled:bg-[var(--surface-subtle)] disabled:text-[var(--muted)] disabled:opacity-45 md:flex lg:w-28 ${activeProject.theme.buttonBg} ${activeProject.theme.focusRing}`}
            >
              <ArrowRightIcon className="h-7 w-7" />
              <BilingualText
                en={UI_TEXT.studentTabs.nextStepBtn.en}
                vi={UI_TEXT.studentTabs.nextStepBtn.vi}
                tone={activeSlide === 3 ? "default" : "onDark"}
                className="items-center text-xs lg:text-sm"
              />
            </button>
          </div>

          {/* Mobile Previous / Next Bar */}
          <div className="flex items-center justify-between gap-3 md:hidden">
            <button
              type="button"
              disabled={activeSlide === 1}
              onClick={() =>
                setActiveSlide((prev) =>
                  prev > 1 ? ((prev - 1) as PresentationSlideStep) : prev
                )
              }
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-[var(--border)] bg-[var(--card-bg)] px-4 py-2.5 text-sm font-bold text-[var(--text)] shadow-xs transition hover:bg-[var(--page-bg)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowRightIcon className="h-4 w-4 shrink-0 rotate-180" />
              <BilingualText
                mode="inline"
                en={UI_TEXT.studentTabs.prevStepBtn.en}
                vi={UI_TEXT.studentTabs.prevStepBtn.vi}
              />
            </button>

            <span className="font-mono text-sm font-bold text-[var(--muted)]">
              {activeSlide} / 3
            </span>

            <button
              type="button"
              disabled={activeSlide === 3}
              onClick={() =>
                setActiveSlide((prev) =>
                  prev < 3 ? ((prev + 1) as PresentationSlideStep) : prev
                )
              }
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-xs transition disabled:cursor-not-allowed disabled:bg-[var(--border)] disabled:text-[var(--muted)] ${activeProject.theme.buttonBg}`}
            >
              <BilingualText
                mode="inline"
                en={UI_TEXT.studentTabs.nextStepBtn.en}
                vi={UI_TEXT.studentTabs.nextStepBtn.vi}
                tone={activeSlide === 3 ? "default" : "onDark"}
              />
              <ArrowRightIcon className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </section>
      ) : (
        /* Compare Project Split View */
        <section className="space-y-4">
          {/* Difference Strip */}
          <div
            className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-5 py-3.5 shadow-sm ${compareTheme.theme.cardBorder} ${compareTheme.theme.cardBgSelected}`}
          >
            <BilingualText
              enClassName={`text-sm font-bold ${compareTheme.theme.headingText}`}
              viClassName="text-xs italic text-[var(--muted)]"
              en={UI_TEXT.presentation.differenceBannerLabel.en}
              vi={UI_TEXT.presentation.differenceBannerLabel.vi}
            />
            {betweenGroupDiff !== null ? (
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-semibold text-[var(--muted)]">
                  |{formatNumber(heightA!)} − {formatNumber(heightB!)}| =
                </span>
                <span className="rounded-xl bg-[var(--card-bg)] px-4 py-1.5 font-mono text-xl font-black text-[var(--text)] shadow-xs">
                  {formatNumber(betweenGroupDiff)} m
                </span>
              </div>
            ) : (
              <BilingualText
                enClassName="text-xs font-semibold text-[var(--muted)]"
                viClassName="text-[11px] italic text-[var(--muted)]"
                en={UI_TEXT.presentation.differenceMissing.en}
                vi={UI_TEXT.presentation.differenceMissing.vi}
              />
            )}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {[
              { doc: compareGroupA, meta: compareMetaA, height: heightA },
              { doc: compareGroupB, meta: compareMetaB, height: heightB },
            ].map(({ doc, meta, height }) => {
              const isFirstInCompare =
                doc.status === "submitted" &&
                firstSubmittedGroupIds?.[compareProject] === meta.id;

              return (
              <article
                key={meta.id}
                className={`flex flex-col space-y-4 rounded-2xl border bg-[var(--card-bg)] p-5 shadow-sm ${compareTheme.theme.cardBorder}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--surface-subtle)] pb-3">
                  <BilingualText
                    enClassName="text-base font-bold text-[var(--text)]"
                    viClassName="text-xs italic text-[var(--muted)]"
                    en={meta.name.en}
                    vi={meta.name.vi}
                  />
                  {isFirstInCompare ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#FCD34D] bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-bold text-[#78350F]">
                      <TrophyIcon className="h-3.5 w-3.5 text-[#B45309]" />
                      <BilingualText
                        mode="inline"
                        en={UI_TEXT.sync.firstSubmitted.en}
                        vi={UI_TEXT.sync.firstSubmitted.vi}
                        tone="amber"
                      />
                    </span>
                  ) : doc.status === "submitted" ? (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${compareTheme.theme.badgeBg}`}
                    >
                      <CheckCircleIcon className="h-3.5 w-3.5" />
                      <BilingualText
                        mode="inline"
                        en={UI_TEXT.sync.statusSubmitted.en}
                        vi={UI_TEXT.sync.statusSubmitted.vi}
                        tone={compareTheme.theme.subtitleTone}
                      />
                    </span>
                  ) : null}
                </div>

                <div>
                  <div className="mb-2 flex items-center gap-1.5">
                    <ClipboardListIcon className="h-3.5 w-3.5 text-[var(--muted)]" />
                    <BilingualText
                      enClassName="text-[11px] font-bold uppercase tracking-wide text-[var(--muted)]"
                      viClassName="text-[10px] italic text-[var(--muted)]"
                      en={UI_TEXT.presentation.fieldTableHeading.en}
                      vi={UI_TEXT.presentation.fieldTableHeading.vi}
                    />
                  </div>
                  <FieldMeasurementsTable group={doc} compact />
                </div>

                <div>
                  <div className="mb-2 flex items-center gap-1.5">
                    <CompassIcon className="h-3.5 w-3.5 text-[var(--muted)]" />
                    <BilingualText
                      enClassName="text-[11px] font-bold uppercase tracking-wide text-[var(--muted)]"
                      viClassName="text-[10px] italic text-[var(--muted)]"
                      en={UI_TEXT.presentation.diagramHeading.en}
                      vi={UI_TEXT.presentation.diagramHeading.vi}
                    />
                  </div>
                  {hasAnyDrawing(doc) ? (
                    <GeometryViewer
                      drawing={doc.tab2Drawing}
                      showGrid={true}
                      accent={compareAccent}
                    />
                  ) : (
                    <div className="flex min-h-36 items-center justify-center rounded-xl border border-dashed border-[var(--border)] bg-[var(--page-bg)] p-4 text-center">
                      <BilingualText
                        enClassName="text-xs font-medium text-[var(--muted)]"
                        viClassName="text-[11px] italic text-[var(--muted-light)]"
                        en={UI_TEXT.presentation.noDiagramYet.en}
                        vi={UI_TEXT.presentation.noDiagramYet.vi}
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <CalculatorIcon className="h-3.5 w-3.5 text-[var(--muted)]" />
                    <BilingualText
                      enClassName="text-[11px] font-bold uppercase tracking-wide text-[var(--muted)]"
                      viClassName="text-[10px] italic text-[var(--muted)]"
                      en={UI_TEXT.presentation.rightColHeading.en}
                      vi={UI_TEXT.presentation.rightColHeading.vi}
                    />
                  </div>
                  <UnifiedSolutionCard
                    solution={doc.tab3Solution}
                    project={compareTheme}
                    parsedHeight={height}
                    compact
                  />
                </div>
              </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Official Reference Heights & Error Comparison */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--building-soft)] text-[var(--building)]">
              <CheckCircleIcon className="h-5 w-5" />
            </span>
            <BilingualText
              enClassName="text-base font-bold text-[var(--text)]"
              viClassName="text-xs italic text-[var(--muted)]"
              en={UI_TEXT.presentation.referenceCardTitle.en}
              vi={UI_TEXT.presentation.referenceCardTitle.vi}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSetupOpen((prev) => !prev)}
              className="rounded-xl border border-[var(--border)] bg-[var(--card-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--muted)] transition hover:bg-[var(--surface-subtle)]"
            >
              <BilingualText
                mode="inline"
                en={
                  setupOpen
                    ? UI_TEXT.presentation.setupToggleClose.en
                    : UI_TEXT.presentation.setupToggleOpen.en
                }
                vi={
                  setupOpen
                    ? UI_TEXT.presentation.setupToggleClose.vi
                    : UI_TEXT.presentation.setupToggleOpen.vi
                }
              />
            </button>

            <button
              type="button"
              disabled={isTogglingReveal}
              onClick={() => void handleToggleReveal()}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold shadow-sm transition disabled:opacity-60 ${
                effectiveReveal
                  ? "border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] hover:bg-[var(--border)]"
                  : "bg-[var(--flagpole)] text-white hover:bg-[var(--flagpole-hover)]"
              }`}
            >
              {effectiveReveal ? (
                <EyeOffIcon className="h-4 w-4" />
              ) : (
                <EyeIcon className="h-4 w-4" />
              )}
              <BilingualText
                mode="inline"
                en={
                  effectiveReveal
                    ? UI_TEXT.presentation.revealBtnHide.en
                    : UI_TEXT.presentation.revealBtnShow.en
                }
                vi={
                  effectiveReveal
                    ? UI_TEXT.presentation.revealBtnHide.vi
                    : UI_TEXT.presentation.revealBtnShow.vi
                }
                tone={effectiveReveal ? "default" : "onDark"}
              />
            </button>
          </div>
        </div>

        {/* Collapsible Secret Reference Input Form */}
        {setupOpen ? (
          <form
            onSubmit={(e) => void handleSaveReferences(e)}
            className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--page-bg)] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--muted)]">
                <input
                  type="checkbox"
                  checked={maskInputs}
                  onChange={(e) => setMaskInputs(e.target.checked)}
                  className="h-4 w-4 rounded border-[var(--border)] text-[var(--flagpole)] accent-[var(--flagpole)] focus:ring-[var(--flagpole)]"
                />
                <BilingualText
                  mode="inline"
                  en={UI_TEXT.presentation.maskLabel.en}
                  vi={UI_TEXT.presentation.maskLabel.vi}
                />
              </label>
              {savedNotice ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sync-pill)] px-2.5 py-0.5 text-xs font-semibold text-[var(--sync-text)]">
                  <CheckIcon className="h-3.5 w-3.5" />
                  <BilingualText
                    mode="inline"
                    en={UI_TEXT.presentation.savedBadge.en}
                    vi={UI_TEXT.presentation.savedBadge.vi}
                    tone="emerald"
                  />
                </span>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ref-flagpole"
                  className="mb-1.5 block text-xs font-semibold text-[var(--muted)]"
                >
                  <BilingualText
                    en={UI_TEXT.presentation.flagpoleRefLabel.en}
                    vi={UI_TEXT.presentation.flagpoleRefLabel.vi}
                  />
                </label>
                <input
                  id="ref-flagpole"
                  type={maskInputs ? "password" : "text"}
                  inputMode="decimal"
                  value={flagpoleInputValue}
                  onChange={(e) => handleFieldChange("flagpole", e.target.value)}
                  placeholder={t("e.g. 12.5", "VD: 12.5")}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--card-bg)] px-3.5 py-2 font-mono text-base font-semibold text-[var(--text)] focus:border-[var(--flagpole)] focus:outline-none focus:ring-2 focus:ring-[var(--flagpole-border)]"
                />
              </div>

              <div>
                <label
                  htmlFor="ref-building"
                  className="mb-1.5 block text-xs font-semibold text-[var(--muted)]"
                >
                  <BilingualText
                    en={UI_TEXT.presentation.buildingRefLabel.en}
                    vi={UI_TEXT.presentation.buildingRefLabel.vi}
                  />
                </label>
                <input
                  id="ref-building"
                  type={maskInputs ? "password" : "text"}
                  inputMode="decimal"
                  value={buildingInputValue}
                  onChange={(e) => handleFieldChange("building", e.target.value)}
                  placeholder={t("e.g. 16.2", "VD: 16.2")}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--card-bg)] px-3.5 py-2 font-mono text-base font-semibold text-[var(--text)] focus:border-[var(--building)] focus:outline-none focus:ring-2 focus:ring-[var(--building-border)]"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                disabled={isSavingRef}
                className="rounded-xl bg-[var(--text)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--text-hover)] disabled:opacity-60"
              >
                <BilingualText
                  mode="inline"
                  en={
                    isSavingRef
                      ? UI_TEXT.presentation.savingReferenceBtn.en
                      : UI_TEXT.presentation.saveReferenceBtn.en
                  }
                  vi={
                    isSavingRef
                      ? UI_TEXT.presentation.savingReferenceBtn.vi
                      : UI_TEXT.presentation.saveReferenceBtn.vi
                  }
                  tone="onDark"
                />
              </button>
            </div>
          </form>
        ) : null}

        {/* Hidden vs Revealed Error Table */}
        {!effectiveReveal ? (
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-dashed border-[var(--border)] bg-[var(--page-bg)] px-4 py-4">
            <EyeOffIcon className="h-5 w-5 shrink-0 text-[var(--muted-light)]" />
            <BilingualText
              enClassName="text-sm font-semibold text-[var(--muted)]"
              viClassName="text-xs italic text-[var(--muted)]"
              en={UI_TEXT.presentation.hiddenBannerTitle.en}
              vi={UI_TEXT.presentation.hiddenBannerTitle.vi}
            />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--border)]">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-[var(--page-bg)] text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">
                    <BilingualText
                      en={UI_TEXT.presentation.errorTableCols.group.en}
                      vi={UI_TEXT.presentation.errorTableCols.group.vi}
                    />
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <BilingualText
                      en={UI_TEXT.presentation.errorTableCols.object.en}
                      vi={UI_TEXT.presentation.errorTableCols.object.vi}
                    />
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">
                    <BilingualText
                      en={UI_TEXT.presentation.errorTableCols.measured.en}
                      vi={UI_TEXT.presentation.errorTableCols.measured.vi}
                    />
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">
                    <BilingualText
                      en={UI_TEXT.presentation.errorTableCols.official.en}
                      vi={UI_TEXT.presentation.errorTableCols.official.vi}
                    />
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">
                    <BilingualText
                      en={UI_TEXT.presentation.errorTableCols.absError.en}
                      vi={UI_TEXT.presentation.errorTableCols.absError.vi}
                    />
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">
                    <BilingualText
                      en={UI_TEXT.presentation.errorTableCols.relError.en}
                      vi={UI_TEXT.presentation.errorTableCols.relError.vi}
                    />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-subtle)] bg-[var(--card-bg)]">
                {GROUPS.map((groupMeta) => {
                  const doc = groups[groupMeta.id];
                  const proj = PROJECTS[groupMeta.project];
                  const measured = parseNumericInput(
                    doc.tab3Solution.finalHeightMeters
                  );
                  const official = effectiveRefHeights[groupMeta.project];
                  const absError =
                    measured !== null && official !== null
                      ? Math.abs(measured - official)
                      : null;
                  const relError =
                    absError !== null && official !== null && official > 0
                      ? (absError / official) * 100
                      : null;

                  const relBadge =
                    relError === null
                      ? null
                      : relError < 5
                        ? {
                            cls: "bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]",
                            label: UI_TEXT.presentation.errorTierGood,
                          }
                        : relError <= 10
                          ? {
                              cls: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
                              label: UI_TEXT.presentation.errorTierFair,
                            }
                          : {
                              cls: "bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]",
                              label: UI_TEXT.presentation.errorTierHigh,
                            };

                  return (
                    <tr key={groupMeta.id} className="hover:bg-[var(--page-bg)]">
                      <td className="px-4 py-3">
                        <BilingualText
                          enClassName="font-bold text-[var(--text)]"
                          viClassName="text-xs italic text-[var(--muted)]"
                          en={groupMeta.name.en}
                          vi={groupMeta.name.vi}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${proj.theme.badgeBg}`}
                        >
                          <BilingualText
                            mode="inline"
                            en={proj.name.en}
                            vi={proj.name.vi}
                            tone={proj.theme.subtitleTone}
                          />
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-base font-bold text-[var(--text)]">
                        {measured !== null ? `${formatNumber(measured)} m` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-base font-bold text-[var(--muted)]">
                        {official !== null ? `${formatNumber(official)} m` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-base font-bold text-[var(--text)]">
                        {absError !== null ? `${formatNumber(absError)} m` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {relError !== null && relBadge ? (
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-sm font-bold ${relBadge.cls}`}
                          >
                            {relError.toFixed(1)}%
                            <span className="font-sans text-[11px] font-semibold">
                              ({t(relBadge.label.en, relBadge.label.vi)})
                            </span>
                          </span>
                        ) : (
                          <span className="font-mono text-[var(--muted-light)]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Collapsible 4 Guiding Critique Questions */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] shadow-sm">
        <button
          type="button"
          onClick={() => setQuestionsOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-[var(--page-bg)]"
        >
          <BilingualText
            enClassName="text-sm font-bold text-[var(--text)]"
            viClassName="text-xs italic text-[var(--muted)]"
            en={UI_TEXT.presentation.critiqueToggleShow.en}
            vi={UI_TEXT.presentation.critiqueToggleShow.vi}
          />
          <ChevronDownIcon
            className={`h-5 w-5 text-[var(--muted)] transition-transform ${
              questionsOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {questionsOpen ? (
          <div className="grid grid-cols-1 gap-3 border-t border-[var(--surface-subtle)] p-5 md:grid-cols-2">
            {UI_TEXT.presentation.critiqueQuestions.map((question) => (
              <div
                key={question.en}
                className="rounded-xl border border-[var(--border)] bg-[var(--page-bg)] p-4"
              >
                <BilingualText
                  enClassName="text-sm font-semibold text-[var(--text)]"
                  viClassName="mt-1 text-xs italic text-[var(--muted)]"
                  en={question.en}
                  vi={question.vi}
                />
              </div>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
