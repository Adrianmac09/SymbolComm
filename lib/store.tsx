"use client";

import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { STARTER, starterById, symbolUrl, type CategoryId } from "@/lib/catalog";
import type { TrialRecord } from "@/lib/mastery";
import {
  DEFAULT_SETTINGS,
  SESSION_KEY,
  STORAGE_KEY,
  stripLimit,
  todayKey,
  uid,
  type BoardSymbol,
  type Chip,
  type CustomSymbol,
  type DB,
  type DraftItem,
  type PinRecord,
  type Settings,
  type SymbolOverride,
  type ThemeChoice,
} from "@/lib/types";

const DEFAULT_DB: DB = {
  version: 1,
  settings: DEFAULT_SETTINGS,
  pin: null,
  progress: { trials: [], usage: {}, spoken: 0, pinned: [], days: {} },
  custom: [],
  overrides: {},
  draft: [],
};

type Snapshot = { db: DB; error: string | null };

const SERVER_SNAPSHOT: Snapshot = { db: DEFAULT_DB, error: null };
let snapshot: Snapshot = SERVER_SNAPSHOT;
let loaded = false;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function knownIds(db: DB): Set<string> {
  const ids = new Set(STARTER.map((item) => item.id));
  db.custom.forEach((item) => ids.add(item.id));
  return ids;
}

function cleanDraft(db: DB): void {
  const hidden = new Set(
    Object.entries(db.overrides)
      .filter(([, value]) => value.hidden)
      .map(([id]) => id),
  );
  const ids = knownIds(db);
  db.draft = db.draft.filter((item) => {
    if ("typed" in item) return cleanText(item.typed, 24).length > 0;
    return ids.has(item.symbolId) && !hidden.has(item.symbolId);
  });
}

function sanitize(input: unknown): DB {
  const source = isRecord(input) ? input : {};
  const settingsIn = isRecord(source.settings) ? source.settings : {};
  const difficulty = settingsIn.difficulty;
  const theme = settingsIn.theme;
  const language = settingsIn.language;
  const settings: Settings = {
    difficulty:
      difficulty === "intermediate" || difficulty === "advanced" ? difficulty : "beginner",
    symbolSize: clamp(settingsIn.symbolSize, 100, 200, 150),
    theme: theme === "light" || theme === "dark" || theme === "system" ? theme : "system",
    language: language === "es" ? "es" : "en",
    rate: clamp(settingsIn.rate, 0.6, 1.3, 0.92),
    pitch: clamp(settingsIn.pitch, 0.7, 1.5, 1.05),
    voiceURI: cleanText(settingsIn.voiceURI, 180),
    speakEach: settingsIn.speakEach === true,
    modelMode: settingsIn.modelMode !== false,
  };

  let pin: PinRecord = null;
  if (isRecord(source.pin)) {
    const salt = cleanText(source.pin.salt, 64);
    const hash = cleanText(source.pin.hash, 64);
    if (/^[a-f0-9]{32}$/.test(salt) && /^[a-f0-9]{64}$/.test(hash)) pin = { salt, hash };
  }

  const progressIn = isRecord(source.progress) ? source.progress : {};
  const trials = Array.isArray(progressIn.trials)
    ? progressIn.trials
        .map((item) => {
          if (!isRecord(item)) return null;
          const stage = Number(item.stage);
          if (!Number.isInteger(stage) || stage < 1 || stage > 6) return null;
          const record: TrialRecord = {
            stage,
            correct: item.correct === true,
            ms: clamp(item.ms, 0, 120000, 0),
            at: cleanText(item.at, 40),
            prompt: cleanText(item.prompt, 160),
          };
          return record;
        })
        .filter((item): item is TrialRecord => item !== null)
        .slice(-500)
    : [];

  const usage: Record<string, number> = {};
  if (isRecord(progressIn.usage)) {
    Object.entries(progressIn.usage).forEach(([key, value]) => {
      const count = clamp(value, 0, 100000, 0);
      if (cleanText(key, 40)) usage[cleanText(key, 40)] = count;
    });
  }

  const days: DB["progress"]["days"] = {};
  if (isRecord(progressIn.days)) {
    Object.entries(progressIn.days)
      .filter(([key]) => /^\d{4}-\d{2}-\d{2}$/.test(key))
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-60)
      .forEach(([key, value]) => {
        const stat = isRecord(value) ? value : {};
        days[key] = {
          spoken: clamp(stat.spoken, 0, 100000, 0),
          tries: clamp(stat.tries, 0, 100000, 0),
          correct: clamp(stat.correct, 0, 100000, 0),
        };
      });
  }

  const custom = Array.isArray(source.custom)
    ? source.custom
        .map((item) => {
          if (!isRecord(item)) return null;
          const id = cleanText(item.id, 40);
          const label = cleanText(item.label, 32);
          const category = item.category;
          if (!id.startsWith("custom-") || !label) return null;
          if (!CATEGORY_OK(category)) return null;
          const image = typeof item.imageDataUrl === "string" && item.imageDataUrl.startsWith("data:image/")
            ? item.imageDataUrl.slice(0, 400_000)
            : undefined;
          const symbol: CustomSymbol = {
            id,
            label,
            speech: cleanText(item.speech, 80) || label,
            category,
            imageDataUrl: image,
          };
          return symbol;
        })
        .filter((item): item is CustomSymbol => item !== null)
        .slice(0, 40)
    : [];

  const overrides: Record<string, SymbolOverride> = {};
  if (isRecord(source.overrides)) {
    Object.entries(source.overrides).forEach(([key, value]) => {
      if (!starterById(key) || !isRecord(value)) return;
      const next: SymbolOverride = {};
      const en = cleanText(value.en, 32);
      const es = cleanText(value.es, 32);
      const speechEn = cleanText(value.speechEn, 80);
      const speechEs = cleanText(value.speechEs, 80);
      if (en) next.en = en;
      if (es) next.es = es;
      if (speechEn) next.speechEn = speechEn;
      if (speechEs) next.speechEs = speechEs;
      if (value.hidden === true) next.hidden = true;
      if (Object.keys(next).length) overrides[key] = next;
    });
  }

  const draft = Array.isArray(source.draft)
    ? source.draft
        .map((item) => {
          if (!isRecord(item)) return null;
          const itemUid = cleanText(item.uid, 40);
          if (!itemUid) return null;
          if (typeof item.typed === "string") {
            const typed = cleanText(item.typed, 24);
            if (!typed) return null;
            return { uid: itemUid, typed } satisfies DraftItem;
          }
          const symbolId = cleanText(item.symbolId, 40);
          if (!symbolId) return null;
          return { uid: itemUid, symbolId } satisfies DraftItem;
        })
        .filter((item): item is DraftItem => item !== null)
        .slice(0, 12)
    : [];

  const db: DB = {
    version: 1,
    settings,
    pin,
    progress: {
      trials,
      usage,
      spoken: clamp(progressIn.spoken, 0, 100000, 0),
      pinned: Array.isArray(progressIn.pinned)
        ? progressIn.pinned.map((item) => cleanText(item, 40)).filter(Boolean).slice(0, 40)
        : [],
      days,
    },
    custom,
    overrides,
    draft,
  };
  cleanDraft(db);
  return db;
}

function CATEGORY_OK(value: unknown): value is CategoryId {
  return (
    value === "needs" ||
    value === "people" ||
    value === "actions" ||
    value === "emotions" ||
    value === "objects" ||
    value === "food" ||
    value === "places" ||
    value === "social"
  );
}

function load(): void {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    snapshot = { db: raw ? sanitize(JSON.parse(raw)) : structuredClone(DEFAULT_DB), error: null };
  } catch {
    snapshot = { db: structuredClone(DEFAULT_DB), error: null };
  }
}

function persist(db: DB): string | null {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    return null;
  } catch {
    return "full";
  }
}

function commit(db: DB): string | null {
  const error = persist(db);
  if (error) {
    snapshot = { db: snapshot.db, error };
    emit();
    return error;
  }
  snapshot = { db, error: null };
  emit();
  return null;
}

function update(mutator: (db: DB) => void): string | null {
  load();
  const next = structuredClone(snapshot.db);
  mutator(next);
  cleanDraft(next);
  return commit(next);
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot(): Snapshot {
  load();
  return snapshot;
}

export function getServerSnapshot(): Snapshot {
  return SERVER_SNAPSHOT;
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    loaded = false;
    load();
    emit();
  });
}

export function boardSymbols(db: DB): BoardSymbol[] {
  const lang = db.settings.language;
  const symbols: BoardSymbol[] = [];
  STARTER.forEach((item) => {
    const override = db.overrides[item.id];
    if (override?.hidden) return;
    const label = (lang === "es" ? override?.es : override?.en) || (lang === "es" ? item.es : item.en);
    const speech =
      (lang === "es" ? override?.speechEs : override?.speechEn) || label;
    symbols.push({
      id: item.id,
      label,
      speech,
      category: item.category,
      core: item.core,
      src: symbolUrl(item.source, item.file),
      custom: false,
    });
  });
  db.custom.forEach((item) => {
    symbols.push({
      id: item.id,
      label: item.label,
      speech: item.speech || item.label,
      category: item.category,
      core: false,
      src: item.imageDataUrl ?? "",
      custom: true,
    });
  });
  return symbols;
}

export function resolveDraft(db: DB, symbols: BoardSymbol[]): Chip[] {
  const byId = new Map(symbols.map((symbol) => [symbol.id, symbol]));
  const chips: Chip[] = [];
  db.draft.forEach((item) => {
    if ("typed" in item) {
      chips.push({
        uid: item.uid,
        symbolId: "",
        label: item.typed,
        speech: item.typed,
        category: "typed",
        src: "",
      });
      return;
    }
    const symbol = byId.get(item.symbolId);
    if (!symbol) return;
    chips.push({
      uid: item.uid,
      symbolId: symbol.id,
      label: symbol.label,
      speech: symbol.speech,
      category: symbol.category,
      src: symbol.src,
    });
  });
  return chips;
}

export function setSettings(patch: Partial<Settings>): void {
  update((db) => {
    db.settings = { ...db.settings, ...patch };
    db.settings.symbolSize = clamp(db.settings.symbolSize, 100, 200, 150);
    db.settings.rate = clamp(db.settings.rate, 0.6, 1.3, 0.92);
    db.settings.pitch = clamp(db.settings.pitch, 0.7, 1.5, 1.05);
  });
}

export function setPin(pin: PinRecord): void {
  update((db) => {
    db.pin = pin;
  });
}

export function addToDraft(symbolId: string, index?: number): "ok" | "full" {
  load();
  if (snapshot.db.draft.length >= stripLimit(snapshot.db.settings.difficulty)) return "full";
  update((db) => {
    const item = { uid: uid("d"), symbolId };
    if (index === undefined || index >= db.draft.length) db.draft.push(item);
    else db.draft.splice(index, 0, item);
  });
  return "ok";
}

export function addTyped(text: string): "ok" | "full" | "empty" {
  const typed = cleanText(text, 24);
  if (!typed) return "empty";
  load();
  if (snapshot.db.draft.length >= stripLimit(snapshot.db.settings.difficulty)) return "full";
  update((db) => {
    db.draft.push({ uid: uid("d"), typed });
  });
  return "ok";
}

export function moveDraft(from: number, to: number): void {
  update((db) => {
    if (from < 0 || from >= db.draft.length) return;
    const [item] = db.draft.splice(from, 1);
    let dest = to;
    if (from < to) dest -= 1;
    dest = Math.max(0, Math.min(dest, db.draft.length));
    db.draft.splice(dest, 0, item);
  });
}

export function removeDraft(index: number): void {
  update((db) => {
    db.draft.splice(index, 1);
  });
}

export function clearDraft(): void {
  update((db) => {
    db.draft = [];
  });
}

export function togglePin(id: string): void {
  update((db) => {
    if (db.progress.pinned.includes(id)) {
      db.progress.pinned = db.progress.pinned.filter((item) => item !== id);
    } else {
      db.progress.pinned.unshift(id);
    }
  });
}

export function logSpoken(symbolIds: string[]): void {
  update((db) => {
    db.progress.spoken += 1;
    symbolIds.forEach((id) => {
      if (!id) return;
      db.progress.usage[id] = (db.progress.usage[id] ?? 0) + 1;
    });
    const key = todayKey();
    const day = db.progress.days[key] ?? { spoken: 0, tries: 0, correct: 0 };
    day.spoken += 1;
    db.progress.days[key] = day;
  });
}

export function logTrial(record: TrialRecord, usedIds: string[]): void {
  update((db) => {
    db.progress.trials.push(record);
    if (db.progress.trials.length > 500) {
      db.progress.trials.splice(0, db.progress.trials.length - 500);
    }
    if (record.correct) {
      usedIds.forEach((id) => {
        db.progress.usage[id] = (db.progress.usage[id] ?? 0) + 1;
      });
    }
    const key = todayKey();
    const day = db.progress.days[key] ?? { spoken: 0, tries: 0, correct: 0 };
    day.tries += 1;
    if (record.correct) day.correct += 1;
    db.progress.days[key] = day;
  });
}

export function addCustom(symbol: CustomSymbol): "ok" | "full" | "storage" {
  load();
  if (snapshot.db.custom.length >= 40) return "full";
  const error = update((db) => {
    db.custom.push(symbol);
  });
  return error ? "storage" : "ok";
}

export function updateCustom(id: string, patch: Partial<CustomSymbol>): void {
  update((db) => {
    db.custom = db.custom.map((item) => (item.id === id ? { ...item, ...patch, id } : item));
  });
}

export function deleteCustom(id: string): void {
  update((db) => {
    db.custom = db.custom.filter((item) => item.id !== id);
    db.draft = db.draft.filter((item) => !("symbolId" in item) || item.symbolId !== id);
    db.progress.pinned = db.progress.pinned.filter((item) => item !== id);
  });
}

export function setOverride(id: string, patch: SymbolOverride): void {
  update((db) => {
    const next = { ...db.overrides[id], ...patch };
    if (!next.en) delete next.en;
    if (!next.es) delete next.es;
    if (!next.speechEn) delete next.speechEn;
    if (!next.speechEs) delete next.speechEs;
    if (!next.hidden) delete next.hidden;
    if (Object.keys(next).length === 0) delete db.overrides[id];
    else db.overrides[id] = next;
  });
}

export function resetProgress(): void {
  update((db) => {
    db.progress = { trials: [], usage: {}, spoken: 0, pinned: [], days: {} };
  });
}

export function isAdminUnlocked(): boolean {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(SESSION_KEY) === "ok";
}

export function setAdminUnlocked(open: boolean): void {
  if (open) sessionStorage.setItem(SESSION_KEY, "ok");
  else sessionStorage.removeItem(SESSION_KEY);
  emit();
}

function subscribeSession(listener: () => void): () => void {
  return subscribe(listener);
}

export function useDB(): DB {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot).db;
}

export function useStorageError(): string | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot).error;
}

export function useAdminUnlocked(): boolean {
  return useSyncExternalStore(subscribeSession, isAdminUnlocked, () => false);
}

export function themeIsDark(theme: ThemeChoice): boolean {
  if (theme === "dark") return true;
  if (theme === "light") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function applyTheme(theme: ThemeChoice): void {
  const dark = themeIsDark(theme);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}

const StoreContext = createContext<DB | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const db = useDB();
  useLayoutEffect(() => {
    applyTheme(db.settings.theme);
    document.documentElement.lang = db.settings.language === "es" ? "es" : "en";
    if (db.settings.theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [db.settings.theme, db.settings.language]);

  const value = useMemo(() => db, [db]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): DB {
  const value = useContext(StoreContext);
  if (!value) throw new Error("Missing store");
  return value;
}
