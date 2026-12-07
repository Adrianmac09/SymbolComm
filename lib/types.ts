import type { CategoryId } from "@/lib/catalog";
import type { TrialRecord } from "@/lib/mastery";

export type Difficulty = "beginner" | "intermediate" | "advanced";
export type ThemeChoice = "system" | "light" | "dark";
export type Lang = "en" | "es";

export type Settings = {
  difficulty: Difficulty;
  symbolSize: number;
  theme: ThemeChoice;
  language: Lang;
  rate: number;
  pitch: number;
  voiceURI: string;
  speakEach: boolean;
  modelMode: boolean;
};

export type PinRecord = { salt: string; hash: string } | null;

export type DayStat = { spoken: number; tries: number; correct: number };

export type Progress = {
  trials: TrialRecord[];
  usage: Record<string, number>;
  spoken: number;
  pinned: string[];
  days: Record<string, DayStat>;
};

export type CustomSymbol = {
  id: string;
  label: string;
  speech: string;
  category: CategoryId;
  imageDataUrl?: string;
};

export type SymbolOverride = {
  en?: string;
  es?: string;
  speechEn?: string;
  speechEs?: string;
  hidden?: boolean;
};

export type DraftItem = { uid: string; symbolId: string } | { uid: string; typed: string };

export type DB = {
  version: 1;
  settings: Settings;
  pin: PinRecord;
  progress: Progress;
  custom: CustomSymbol[];
  overrides: Record<string, SymbolOverride>;
  draft: DraftItem[];
};

export type BoardSymbol = {
  id: string;
  label: string;
  speech: string;
  category: CategoryId;
  core: boolean;
  src: string;
  custom: boolean;
};

export type Chip = {
  uid: string;
  symbolId: string;
  label: string;
  speech: string;
  category: CategoryId | "typed";
  src: string;
};

export const STORAGE_KEY = "symbolcomm.v1";
export const SESSION_KEY = "symbolcomm.admin";

export const DEFAULT_SETTINGS: Settings = {
  difficulty: "beginner",
  symbolSize: 150,
  theme: "system",
  language: "en",
  rate: 0.92,
  pitch: 1.05,
  voiceURI: "",
  speakEach: false,
  modelMode: true,
};

export function stripLimit(difficulty: Difficulty): number {
  if (difficulty === "beginner") return 2;
  if (difficulty === "intermediate") return 4;
  return 6;
}

export function todayKey(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}
