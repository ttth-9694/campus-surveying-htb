"use client";

import { useState } from "react";
import { BilingualText } from "@/components/BilingualText";
import { GeometryViewer } from "@/components/GeometryViewer";
import { LatexDisplay } from "@/components/LatexDisplay";
import { useLanguage } from "@/contexts/LanguageContext";
import {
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
}

function UnifiedSolutionCard({
  solution,
  project,
  parsedHeight,
  compact = false,
}: UnifiedSolutionCardProps) {
  const { t } = useLanguage();
  const allLines = [
    ...solution.step1Angles,
    ...solution.step2LawOfSines,
    ...solution.step3EyeHeight,
    ...solution.step4TotalHeight,
  ].filter(
    (line) => line.latex.trim().length > 0 || line.caption.trim().length > 0
  );

  return (
    <div className="flex flex-1 flex-col justify-between rounded-xl border border-[#E5E0D5] bg-[#F7F5F0]/70 p-4">
      {allLines.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-8 text-center">
          <p className="text-xs italic text-[#78716C] sm:text-sm">
            <BilingualText
              mode="inline"
              en={UI_TEXT.presentation.noFormulaYet.en}
              vi={UI_TEXT.presentation.noFormulaYet.vi}
            />
          </p>
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-[#E5E0D5]/90 bg-white p-4 shadow-2xs">
          {allLines.map((line) => (
            <div
              key={line.id}
              className="border-b border-[#EFECE4] pb-2.5 last:border-b-0 last:pb-0"
            >
              {line.caption.trim() ? (
                <p className="mb-1 text-xs font-medium text-[#57534E]">
                  {line.caption}
                </p>
              ) : null}
              <LatexDisplay
                latex={line.latex}
                className={compact ? "text-base sm:text-lg" : "text-lg sm:text-xl"}
              />
            </div>
          ))}
        </div>
      )}

      {/* Conclusion Box anchored cleanly at bottom-right */}
      <div className="mt-4 flex justify-end">
        <div
          className={`inline-flex flex-col items-end rounded-xl border-2 px-4 py-2.5 shadow-xs ${project.theme.cardBorderSelected} ${project.theme.cardBgSelected}`}
        >
          <BilingualText
            enClassName="text-[11px] font-bold uppercase tracking-wide text-[#57534E]"
            viClassName="text-[10px] italic text-[#57534E]"
            en={UI_TEXT.presentation.conclusionLabel.en}
            vi={UI_TEXT.presentation.conclusionLabel.vi}
          />
          <p
            className={`mt-0.5 font-mono font-black ${
              compact ? "text-xl" : "text-2xl sm:text-3xl"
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

function FieldMeasurementsTable({ group, compact = false }: FieldRowsProps) {
  const rows = [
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

  return (
    <div className="overflow-hidden rounded-xl border border-[#E5E0D5] bg-white">
      <table className="w-full text-left text-sm">
        <tbody className="divide-y divide-[#EFECE4]">
          {rows.map((row) => (
            <tr key={row.symbol}>
              <td className="w-14 px-3 py-2 font-mono text-sm font-bold text-[#1C1917]">
                {row.symbol}
              </td>
              <td className="px-2 py-2">
                <BilingualText
                  enClassName={compact ? "text-xs font-medium text-[#57534E]" : "text-xs font-semibold text-[#57534E]"}
                  viClassName="text-[11px] italic text-[#57534E]"
                  en={row.labelEn}
                  vi={row.labelVi}
                />
              </td>
              <td className="px-3 py-2 text-right font-mono text-base font-bold text-[#1C1917]">
                {row.value ? (
                  <span>
                    {row.value} <span className="text-xs font-normal text-[#57534E]">{row.unit}</span>
                  </span>
                ) : (
                  <span className="text-xs font-normal italic text-[#78716C]">
                    —
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {group.tab1Data.note.trim() ? (
        <div className="border-t border-[#EFECE4] bg-[#F7F5F0] px-3 py-2 text-xs text-[#57534E]">
          <span className="font-semibold text-[#57534E]">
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
  const [compareProject, setCompareProject] = useState<ProjectId>("flagpole");
  const [setupOpen, setSetupOpen] = useState(false);
  const [maskInputs, setMaskInputs] = useState(true);
  const [questionsOpen, setQuestionsOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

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
      <section className="rounded-2xl border border-[#E5E0D5] bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#B91C1C]">
              <PresentationIcon className="h-5 w-5" />
            </span>
            <BilingualText
              enClassName="text-base font-bold text-[#1C1917] sm:text-lg"
              viClassName="text-xs italic text-[#57534E]"
              en={UI_TEXT.presentation.heading.en}
              vi={UI_TEXT.presentation.heading.vi}
            />
          </div>

          <div className="inline-flex rounded-xl border border-[#E5E0D5] bg-[#EFECE4] p-1">
            <button
              type="button"
              onClick={() => setSubMode("single")}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                subMode === "single"
                  ? "bg-white text-[#1C1917] shadow-sm"
                  : "text-[#57534E] hover:text-[#1C1917]"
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
                  ? "bg-white text-[#1C1917] shadow-sm"
                  : "text-[#57534E] hover:text-[#1C1917]"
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
                  onClick={() => onSelectGroup(groupMeta.id)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition ${
                    isSelected
                      ? `${proj.theme.cardBorderSelected} ${proj.theme.cardBgSelected} shadow-sm`
                      : "border-[#E5E0D5] bg-[#F7F5F0]/70 hover:bg-[#EFECE4]"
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
                        enClassName="text-sm font-bold text-[#1C1917] truncate"
                        viClassName="text-[11px] italic text-[#57534E] truncate"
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
                  ? "border-[#B91C1C] bg-[#FEF2F2]/70 text-[#7F1D1D] shadow-xs"
                  : "border-[#E5E0D5] bg-[#F7F5F0] text-[#57534E] hover:bg-[#EFECE4]"
              }`}
            >
              <FlagpoleIcon className="h-4 w-4 text-[#B91C1C]" />
              <BilingualText
                mode="inline"
                en={UI_TEXT.presentation.compareFlagpole.en}
                vi={UI_TEXT.presentation.compareFlagpole.vi}
                tone={compareProject === "flagpole" ? "red" : "default"}
              />
            </button>
            <button
              type="button"
              onClick={() => setCompareProject("building")}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                compareProject === "building"
                  ? "border-[#B45309] bg-[#FFFBEB]/80 text-[#78350F] shadow-xs"
                  : "border-[#E5E0D5] bg-[#F7F5F0] text-[#57534E] hover:bg-[#EFECE4]"
              }`}
            >
              <BuildingIcon className="h-4 w-4 text-[#B45309]" />
              <BilingualText
                mode="inline"
                en={UI_TEXT.presentation.compareBuilding.en}
                vi={UI_TEXT.presentation.compareBuilding.vi}
                tone={compareProject === "building" ? "amber" : "default"}
              />
            </button>
          </div>
        )}
      </section>

      {/* Main Critique Viewport */}
      {subMode === "single" ? (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Field Data & Geometry Viewer */}
          <div className="space-y-4 rounded-2xl border border-[#E5E0D5] bg-white p-5 shadow-sm lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE4] pb-3">
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${activeProject.theme.iconBg} ${activeProject.theme.iconText}`}
                >
                  <ClipboardListIcon className="h-4 w-4" />
                </span>
                <div>
                  <BilingualText
                    enClassName="text-sm font-bold text-[#1C1917]"
                    viClassName="text-xs italic text-[#57534E]"
                    en={`${activeGroupMeta.name.en} · ${activeProject.name.en}`}
                    vi={`${activeGroupMeta.name.vi} · ${activeProject.name.vi}`}
                  />
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${activeProject.theme.badgeBg}`}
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
            </div>

            <div>
              <div className="mb-2 flex items-center gap-1.5">
                <ClipboardListIcon className="h-4 w-4 text-[#57534E]" />
                <BilingualText
                  enClassName="text-xs font-bold uppercase tracking-wide text-[#57534E]"
                  viClassName="text-[11px] italic text-[#57534E]"
                  en={UI_TEXT.presentation.fieldTableHeading.en}
                  vi={UI_TEXT.presentation.fieldTableHeading.vi}
                />
              </div>
              <FieldMeasurementsTable group={activeGroup} />
            </div>

            <div>
              <div className="mb-2 flex items-center gap-1.5">
                <CompassIcon className="h-4 w-4 text-[#57534E]" />
                <BilingualText
                  enClassName="text-xs font-bold uppercase tracking-wide text-[#57534E]"
                  viClassName="text-[11px] italic text-[#57534E]"
                  en={UI_TEXT.presentation.diagramHeading.en}
                  vi={UI_TEXT.presentation.diagramHeading.vi}
                />
              </div>
              {hasAnyDrawing(activeGroup) ? (
                <GeometryViewer
                  drawing={activeGroup.tab2Drawing}
                  showGrid={true}
                  accent={activeAccent}
                />
              ) : (
                <div className="flex min-h-48 items-center justify-center rounded-xl border border-dashed border-[#E5E0D5] bg-[#F7F5F0] p-6 text-center">
                  <BilingualText
                    enClassName="text-sm font-medium text-[#57534E]"
                    viClassName="text-xs italic text-[#78716C]"
                    en={UI_TEXT.presentation.noDiagramYet.en}
                    vi={UI_TEXT.presentation.noDiagramYet.vi}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Unified Step 3 Solution + Bottom-Right Conclusion */}
          <div className="flex flex-col space-y-4 rounded-2xl border border-[#E5E0D5] bg-white p-5 shadow-sm lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE4] pb-3">
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${activeProject.theme.iconBg} ${activeProject.theme.iconText}`}
                >
                  <CalculatorIcon className="h-4 w-4" />
                </span>
                <BilingualText
                  enClassName="text-sm font-bold text-[#1C1917]"
                  viClassName="text-xs italic text-[#57534E]"
                  en={UI_TEXT.presentation.rightColHeading.en}
                  vi={UI_TEXT.presentation.rightColHeading.vi}
                />
              </div>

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

            <UnifiedSolutionCard
              solution={activeGroup.tab3Solution}
              project={activeProject}
              parsedHeight={activeParsedHeight}
            />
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
              viClassName="text-xs italic text-[#57534E]"
              en={UI_TEXT.presentation.differenceBannerLabel.en}
              vi={UI_TEXT.presentation.differenceBannerLabel.vi}
            />
            {betweenGroupDiff !== null ? (
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-semibold text-[#57534E]">
                  |{formatNumber(heightA!)} − {formatNumber(heightB!)}| =
                </span>
                <span className="rounded-xl bg-white px-4 py-1.5 font-mono text-xl font-black text-[#1C1917] shadow-xs">
                  {formatNumber(betweenGroupDiff)} m
                </span>
              </div>
            ) : (
              <BilingualText
                enClassName="text-xs font-semibold text-[#57534E]"
                viClassName="text-[11px] italic text-[#57534E]"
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
                className={`flex flex-col space-y-4 rounded-2xl border bg-white p-5 shadow-sm ${compareTheme.theme.cardBorder}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE4] pb-3">
                  <BilingualText
                    enClassName="text-base font-bold text-[#1C1917]"
                    viClassName="text-xs italic text-[#57534E]"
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
                    <ClipboardListIcon className="h-3.5 w-3.5 text-[#57534E]" />
                    <BilingualText
                      enClassName="text-[11px] font-bold uppercase tracking-wide text-[#57534E]"
                      viClassName="text-[10px] italic text-[#57534E]"
                      en={UI_TEXT.presentation.fieldTableHeading.en}
                      vi={UI_TEXT.presentation.fieldTableHeading.vi}
                    />
                  </div>
                  <FieldMeasurementsTable group={doc} compact />
                </div>

                <div>
                  <div className="mb-2 flex items-center gap-1.5">
                    <CompassIcon className="h-3.5 w-3.5 text-[#57534E]" />
                    <BilingualText
                      enClassName="text-[11px] font-bold uppercase tracking-wide text-[#57534E]"
                      viClassName="text-[10px] italic text-[#57534E]"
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
                    <div className="flex min-h-36 items-center justify-center rounded-xl border border-dashed border-[#E5E0D5] bg-[#F7F5F0] p-4 text-center">
                      <BilingualText
                        enClassName="text-xs font-medium text-[#57534E]"
                        viClassName="text-[11px] italic text-[#78716C]"
                        en={UI_TEXT.presentation.noDiagramYet.en}
                        vi={UI_TEXT.presentation.noDiagramYet.vi}
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <CalculatorIcon className="h-3.5 w-3.5 text-[#57534E]" />
                    <BilingualText
                      enClassName="text-[11px] font-bold uppercase tracking-wide text-[#57534E]"
                      viClassName="text-[10px] italic text-[#57534E]"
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
      <section className="rounded-2xl border border-[#E5E0D5] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFFBEB] text-[#B45309]">
              <CheckCircleIcon className="h-5 w-5" />
            </span>
            <BilingualText
              enClassName="text-base font-bold text-[#1C1917]"
              viClassName="text-xs italic text-[#57534E]"
              en={UI_TEXT.presentation.referenceCardTitle.en}
              vi={UI_TEXT.presentation.referenceCardTitle.vi}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSetupOpen((prev) => !prev)}
              className="rounded-xl border border-[#E5E0D5] bg-white px-3.5 py-2 text-xs font-semibold text-[#57534E] transition hover:bg-[#EFECE4]"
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
                  ? "border border-[#E5E0D5] bg-[#EFECE4] text-[#1C1917] hover:bg-[#E5E0D5]"
                  : "bg-[#B91C1C] text-white hover:bg-[#991B1B]"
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
            className="mt-4 rounded-xl border border-[#E5E0D5] bg-[#F7F5F0] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#57534E]">
                <input
                  type="checkbox"
                  checked={maskInputs}
                  onChange={(e) => setMaskInputs(e.target.checked)}
                  className="h-4 w-4 rounded border-[#E5E0D5] text-[#B91C1C] focus:ring-[#B91C1C]"
                />
                <BilingualText
                  mode="inline"
                  en={UI_TEXT.presentation.maskLabel.en}
                  vi={UI_TEXT.presentation.maskLabel.vi}
                />
              </label>
              {savedNotice ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-semibold text-[#166534]">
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
                  className="mb-1.5 block text-xs font-semibold text-[#57534E]"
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
                  className="w-full rounded-xl border border-[#E5E0D5] bg-white px-3.5 py-2 font-mono text-base font-semibold text-[#1C1917] focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-[#FECACA]"
                />
              </div>

              <div>
                <label
                  htmlFor="ref-building"
                  className="mb-1.5 block text-xs font-semibold text-[#57534E]"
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
                  className="w-full rounded-xl border border-[#E5E0D5] bg-white px-3.5 py-2 font-mono text-base font-semibold text-[#1C1917] focus:border-[#B45309] focus:outline-none focus:ring-2 focus:ring-[#FDE68A]"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                disabled={isSavingRef}
                className="rounded-xl bg-[#1C1917] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#292524] disabled:opacity-60"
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
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-dashed border-[#E5E0D5] bg-[#F7F5F0] px-4 py-4">
            <EyeOffIcon className="h-5 w-5 shrink-0 text-[#78716C]" />
            <BilingualText
              enClassName="text-sm font-semibold text-[#57534E]"
              viClassName="text-xs italic text-[#57534E]"
              en={UI_TEXT.presentation.hiddenBannerTitle.en}
              vi={UI_TEXT.presentation.hiddenBannerTitle.vi}
            />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-xl border border-[#E5E0D5]">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-[#F7F5F0] text-xs uppercase text-[#57534E]">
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
              <tbody className="divide-y divide-[#EFECE4] bg-white">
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
                    <tr key={groupMeta.id} className="hover:bg-[#F7F5F0]/70">
                      <td className="px-4 py-3">
                        <BilingualText
                          enClassName="font-bold text-[#1C1917]"
                          viClassName="text-xs italic text-[#57534E]"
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
                      <td className="px-4 py-3 text-right font-mono text-base font-bold text-[#1C1917]">
                        {measured !== null ? `${formatNumber(measured)} m` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-base font-bold text-[#57534E]">
                        {official !== null ? `${formatNumber(official)} m` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-base font-bold text-[#1C1917]">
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
                          <span className="font-mono text-[#78716C]">—</span>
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
      <section className="rounded-2xl border border-[#E5E0D5] bg-white shadow-sm">
        <button
          type="button"
          onClick={() => setQuestionsOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-[#F7F5F0]"
        >
          <BilingualText
            enClassName="text-sm font-bold text-[#1C1917]"
            viClassName="text-xs italic text-[#57534E]"
            en={UI_TEXT.presentation.critiqueToggleShow.en}
            vi={UI_TEXT.presentation.critiqueToggleShow.vi}
          />
          <ChevronDownIcon
            className={`h-5 w-5 text-[#57534E] transition-transform ${
              questionsOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {questionsOpen ? (
          <div className="grid grid-cols-1 gap-3 border-t border-[#EFECE4] p-5 md:grid-cols-2">
            {UI_TEXT.presentation.critiqueQuestions.map((question) => (
              <div
                key={question.en}
                className="rounded-xl border border-[#E5E0D5] bg-[#F7F5F0]/70 p-4"
              >
                <BilingualText
                  enClassName="text-sm font-semibold text-[#1C1917]"
                  viClassName="mt-1 text-xs italic text-[#57534E]"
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
