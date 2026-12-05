import type { BilingualString } from "@/lib/i18n";
import type { GroupId, ProjectId } from "@/types/surveying";

export type { GroupId, ProjectId };
export type ProjectType = ProjectId;
export type UserRole = "student" | "teacher";

export interface ProjectTheme {
  readonly cardBorder: string;
  readonly cardBorderSelected: string;
  readonly cardBgSelected: string;
  readonly cardHover: string;
  readonly badgeBg: string;
  readonly headingText: string;
  readonly subtitleTone: "red" | "amber";
  readonly accentBar: string;
  readonly buttonBg: string;
  readonly focusRing: string;
  readonly iconBg: string;
  readonly iconText: string;
}

export interface ProjectConfig {
  readonly id: ProjectType;
  readonly label: BilingualString;
  readonly name: BilingualString;
  readonly groupRange: BilingualString;
  readonly theme: ProjectTheme;
}

export interface GroupConfig {
  readonly id: GroupId;
  readonly name: BilingualString;
  readonly project: ProjectType;
  readonly defaultPin: string;
}

export const PROJECTS: Record<ProjectType, ProjectConfig> = {
  flagpole: {
    id: "flagpole",
    label: {
      en: "Project 1",
      vi: "Dự án 1",
    },
    name: {
      en: "School Flagpole",
      vi: "Cột cờ của trường",
    },
    groupRange: {
      en: "Group 1 & Group 2",
      vi: "Tổ 1 & Tổ 2",
    },
    theme: {
      cardBorder: "border-[#FCA5A5]",
      cardBorderSelected: "border-[#B91C1C]",
      cardBgSelected: "bg-[#FEF2F2]",
      cardHover: "hover:border-[#B91C1C] hover:bg-[#FEF2F2]/70",
      badgeBg: "bg-[#FEF2F2] text-[#7F1D1D] border-[#FCA5A5]",
      headingText: "text-[#7F1D1D]",
      subtitleTone: "red",
      accentBar: "bg-gradient-to-r from-[#991B1B] to-[#B91C1C]",
      buttonBg: "bg-[#B91C1C] hover:bg-[#991B1B]",
      focusRing: "focus-visible:ring-[#B91C1C]",
      iconBg: "bg-[#FEF2F2]",
      iconText: "text-[#B91C1C]",
    },
  },
  building: {
    id: "building",
    label: {
      en: "Project 2",
      vi: "Dự án 2",
    },
    name: {
      en: "Classroom Building",
      vi: "Tòa nhà lớp học",
    },
    groupRange: {
      en: "Group 3 & Group 4",
      vi: "Tổ 3 & Tổ 4",
    },
    theme: {
      cardBorder: "border-[#FCD34D]",
      cardBorderSelected: "border-[#B45309]",
      cardBgSelected: "bg-[#FFFBEB]",
      cardHover: "hover:border-[#B45309] hover:bg-[#FFFBEB]/80",
      badgeBg: "bg-[#FFFBEB] text-[#78350F] border-[#FCD34D]",
      headingText: "text-[#78350F]",
      subtitleTone: "amber",
      accentBar: "bg-gradient-to-r from-[#B45309] to-[#92400E]",
      buttonBg: "bg-[#B45309] hover:bg-[#92400E]",
      focusRing: "focus-visible:ring-[#B45309]",
      iconBg: "bg-[#FFFBEB]",
      iconText: "text-[#B45309]",
    },
  },
};

export const GROUPS: readonly GroupConfig[] = [
  {
    id: "group1",
    name: { en: "Group 1", vi: "Tổ 1" },
    project: "flagpole",
    defaultPin: "1111",
  },
  {
    id: "group2",
    name: { en: "Group 2", vi: "Tổ 2" },
    project: "flagpole",
    defaultPin: "2222",
  },
  {
    id: "group3",
    name: { en: "Group 3", vi: "Tổ 3" },
    project: "building",
    defaultPin: "3333",
  },
  {
    id: "group4",
    name: { en: "Group 4", vi: "Tổ 4" },
    project: "building",
    defaultPin: "4444",
  },
] as const;

export const GROUP_IDS: readonly GroupId[] = [
  "group1",
  "group2",
  "group3",
  "group4",
] as const;

export const PROJECT_IDS: readonly ProjectId[] = [
  "flagpole",
  "building",
] as const;

export const GROUPS_BY_ID: Record<GroupId, GroupConfig> = {
  group1: GROUPS[0],
  group2: GROUPS[1],
  group3: GROUPS[2],
  group4: GROUPS[3],
};

export const GROUPS_BY_PROJECT: Record<ProjectId, readonly GroupConfig[]> = {
  flagpole: [GROUPS[0], GROUPS[1]],
  building: [GROUPS[2], GROUPS[3]],
};

export const DEFAULT_TIMER_DURATION_SEC = 900;
export const TIMER_PRESETS_SEC = [240, 600, 900] as const;
export const PRESENCE_HEARTBEAT_MS = 30_000;
export const PRESENCE_STALE_MS = 90_000;

export const DEFAULT_ROOM_CODE = "MAIN";

export const DEFAULT_TEACHER_PIN = "2026";

export function getTeacherPin(): string {
  const configured = process.env.NEXT_PUBLIC_TEACHER_PIN?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_TEACHER_PIN;
}

export const ROOM_CODE_MIN_LENGTH = 4;
export const ROOM_CODE_MAX_LENGTH = 6;
export const GROUP_PIN_LENGTH = 4;
export const ROOM_CODE_REGEX = /^[A-Z0-9]{4,6}$/;

export function sanitizeRoomCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, ROOM_CODE_MAX_LENGTH);
}

export function sanitizeGroupPin(input: string): string {
  return input.replace(/\D/g, "").slice(0, GROUP_PIN_LENGTH);
}

export function isValidRoomCode(code: string): boolean {
  return ROOM_CODE_REGEX.test(code);
}

export function isValidGroupId(value: string): value is GroupId {
  return Object.prototype.hasOwnProperty.call(GROUPS_BY_ID, value);
}

export function safeDecodeParam(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const CODE_DIGITS = "23456789";

export function generateRoomCode(previousCode?: string): string {
  for (let attempt = 0; attempt < 10; attempt++) {
    let code = "";
    for (let i = 0; i < 3; i++) {
      code += CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)];
    }
    code += CODE_DIGITS[Math.floor(Math.random() * CODE_DIGITS.length)];
    if (code !== previousCode) {
      return code;
    }
  }
  return "HTB4";
}
