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
      cardBorder: "border-red-300",
      cardBorderSelected: "border-red-500",
      cardBgSelected: "bg-red-50/70",
      cardHover: "hover:border-red-500 hover:bg-red-50/50",
      badgeBg: "bg-red-100 text-red-900 border-red-400",
      headingText: "text-red-900",
      subtitleTone: "red",
      accentBar: "bg-gradient-to-r from-red-700 to-red-500",
      buttonBg: "bg-red-600 hover:bg-red-700",
      focusRing: "focus-visible:ring-red-600",
      iconBg: "bg-red-100",
      iconText: "text-red-700",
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
      cardBorder: "border-amber-400",
      cardBorderSelected: "border-amber-500",
      cardBgSelected: "bg-amber-50/80",
      cardHover: "hover:border-amber-500 hover:bg-amber-50/60",
      badgeBg: "bg-amber-100 text-amber-950 border-amber-400",
      headingText: "text-amber-950",
      subtitleTone: "amber",
      accentBar: "bg-gradient-to-r from-amber-600 to-amber-500",
      buttonBg: "bg-amber-600 hover:bg-amber-700",
      focusRing: "focus-visible:ring-amber-600",
      iconBg: "bg-amber-100",
      iconText: "text-amber-800",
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
