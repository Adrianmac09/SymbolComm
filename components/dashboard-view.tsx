"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { CATEGORY_IDS, CATEGORY_LABELS, type CategoryId } from "@/lib/catalog";
import { copyFor } from "@/lib/i18n";
import { averageMs, everMastered, recentScore, stageUnlocked, trialsForStage } from "@/lib/mastery";
import { loadLocalVoices, speakText } from "@/lib/speech";
import { addToDraft, boardSymbols, togglePin, useDB } from "@/lib/store";
import { stripLimit, todayKey, type BoardSymbol } from "@/lib/types";
import { SymbolCard } from "@/components/symbol-card";

const STAGE_KEYS = ["s1", "s2", "s3", "s4", "s5", "s6"] as const;
const CORE_FILL = ["want", "more", "help", "stop", "yes", "no", "go", "eat"];

export function DashboardView() {
  const db = useDB();
  const t = copyFor(db.settings.language);
  const symbols = useMemo(() => boardSymbols(db), [db]);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<"core" | CategoryId>("core");
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [guideStatus, setGuideStatus] = useState("");

  const byId = useMemo(() => new Map(symbols.map((symbol) => [symbol.id, symbol])), [symbols]);
  const today = useSyncExternalStore(
    () => () => {},
    () => todayKey(),
    () => "",
  );
  const day = db.progress.days[today] ?? { spoken: 0, tries: 0, correct: 0 };
  const stars = db.progress.spoken + db.progress.trials.filter((trial) => trial.correct).length;
  const used = db.progress.pinned.length > 0 || Object.keys(db.progress.usage).length > 0;

  const mine = useMemo(() => {
    const ids = [
      ...db.progress.pinned,
      ...Object.entries(db.progress.usage)
        .sort((a, b) => b[1] - a[1])
        .map(([id]) => id),
    ];
    const unique = ids.filter((id, index) => ids.indexOf(id) === index && byId.has(id));
    CORE_FILL.forEach((id) => {
      if (unique.length < 8 && byId.has(id) && !unique.includes(id)) unique.push(id);
    });
    return unique.slice(0, 12).map((id) => byId.get(id)!);
  }, [byId, db.progress.pinned, db.progress.usage]);

  const visible = symbols.filter((symbol) => {
    const hay = `${symbol.label} ${symbol.speech}`.toLowerCase();
    if (query && !hay.includes(query.trim().toLowerCase())) return false;
    if (!query && group === "core" && !symbol.core) return false;
    if (!query && group !== "core" && symbol.category !== group) return false;
    return true;
  });

  const current = selected ? byId.get(selected) : undefined;

  async function hear(symbol: BoardSymbol) {
    const voices = await loadLocalVoices();
    const result = await speakText({
      text: symbol.speech,
      rate: db.settings.rate,
      pitch: db.settings.pitch,
      lang: db.settings.language === "es" ? "es-ES" : "en-US",
      voiceURI: db.settings.voiceURI,
    });
    setStatus(result === "spoken" && voices.length ? symbol.speech : `${symbol.speech}. ${t.voiceMissing}`);
  }

  return (
    <div data-screen="dashboard" className="space-y-5">
      <section className="card grid gap-4 md:grid-cols-[auto_1fr] md:items-center">
        <Pip />
        <div>
          <h1 className="text-3xl font-extrabold">{t.guideTitle}</h1>
          <p className="mt-2 max-w-xl text-lg text-sc-muted">{t.guideBody}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setGuideStatus(t.guideTitle);
                void speakText({
                  text: t.guideTitle,
                  rate: db.settings.rate,
                  pitch: db.settings.pitch,
                  lang: db.settings.language === "es" ? "es-ES" : "en-US",
                  voiceURI: db.settings.voiceURI,
                }).then((result) => {
                  setGuideStatus(result === "spoken" ? t.guideTitle : `${t.guideTitle}. ${t.voiceMissing}`);
                });
              }}
            >
              {t.hearGuide}
            </button>
            <Link className="btn btn-secondary" href="/builder">
              {t.openBuild}
            </Link>
            <Link className="btn btn-secondary" href="/modules">
              {t.openLearn}
            </Link>
          </div>
          {guideStatus ? (
            <p className="mt-3 font-bold" role="status">
              {guideStatus}
            </p>
          ) : null}
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-[1.2fr_0.8fr]">
        <div className="card">
          <h2 className="text-xl font-extrabold">{t.stagesTitle}</h2>
          <ol className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {STAGE_KEYS.map((key, index) => {
              const stage = index + 1;
              const trials = trialsForStage(db.progress.trials, stage);
              const recent = recentScore(trials);
              const open = stageUnlocked(db.progress.trials, stage);
              const done = everMastered(trials);
              const label = t[key];
              return (
                <li key={key} className="rounded-2xl border border-sc-line p-2">
                  <p className="text-sm font-bold">{label}</p>
                  <p className="text-xs text-sc-muted">
                    {done ? t.mastered : open ? `${recent.correct}/${recent.total || 0}` : t.notOpen}
                  </p>
                  <div className="mt-2 h-2 rounded-full bg-sc-soft" aria-hidden>
                    <div
                      className="h-2 rounded-full bg-sc-accent"
                      style={{ width: recent.total ? `${(recent.correct / recent.total) * 100}%` : "0%" }}
                    />
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="sr-only">
            {STAGE_KEYS.map((key, index) => {
              const trials = trialsForStage(db.progress.trials, index + 1);
              const recent = recentScore(trials);
              return `${t[key]} ${recent.correct} ${t.of} ${recent.total}. ${averageMs(trials) ?? ""}`;
            }).join(" ")}
          </p>
        </div>
        <div className="card">
          <h2 className="text-xl font-extrabold">{t.today}</h2>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div>
              <dt className="text-sm text-sc-muted">{t.messagesToday}</dt>
              <dd className="text-2xl font-extrabold">{day.spoken}</dd>
            </div>
            <div>
              <dt className="text-sm text-sc-muted">{t.triesToday}</dt>
              <dd className="text-2xl font-extrabold">{day.tries}</dd>
            </div>
            <div>
              <dt className="text-sm text-sc-muted">{t.starsLabel}</dt>
              <dd className="text-2xl font-extrabold">{stars}</dd>
            </div>
          </dl>
          <p className="mt-2 text-sm text-sc-muted">
            {t.todayAccuracy}: {day.tries ? Math.round((day.correct / day.tries) * 100) : 0}%
          </p>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-extrabold">{t.mySymbols}</h2>
        <p className="text-sc-muted">{used ? t.mySymbolsUsed : t.mySymbolsCore}</p>
        <div className="symbol-grid mt-3">
          {mine.map((symbol) => (
            <SymbolCard
              key={symbol.id}
              symbol={symbol}
              pressed={selected === symbol.id}
              onClick={() => setSelected(symbol.id)}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <label className="block font-bold" htmlFor="symbol-search">
          {t.searchLabel}
        </label>
        <input
          id="symbol-search"
          className="w-full rounded-2xl border-2 border-sc-line bg-sc-card px-4 py-3 text-lg"
          value={query}
          placeholder={t.searchPlaceholder}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="chip-row" role="toolbar" aria-label={t.category}>
          <button type="button" className="chip" aria-pressed={group === "core"} onClick={() => setGroup("core")}>
            {t.coreChip}
          </button>
          {CATEGORY_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className={`chip cat-${id}`}
              aria-pressed={group === id}
              onClick={() => setGroup(id)}
            >
              {CATEGORY_LABELS[id][db.settings.language]}
            </button>
          ))}
        </div>
        {current ? (
          <div className="card flex flex-wrap gap-2" role="region" aria-label={current.label}>
            <p className="w-full font-extrabold">
              {current.label} · {current.core ? t.coreWord : t.specificWord}
            </p>
            <button type="button" className="btn btn-secondary" onClick={() => void hear(current)}>
              {t.hearWord}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const result = addToDraft(current.id);
                setStatus(result === "full" ? t.limitNote.replace("{n}", String(stripLimit(db.settings.difficulty))) : t.added);
              }}
            >
              {t.addSentence}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => togglePin(current.id)}>
              {db.progress.pinned.includes(current.id) ? t.unpin : t.pin}
            </button>
          </div>
        ) : null}
        {visible.length === 0 ? <p>{t.noMatches}</p> : null}
        <div className="symbol-grid">
          {visible.map((symbol) => (
            <SymbolCard
              key={symbol.id}
              symbol={symbol}
              pressed={selected === symbol.id}
              onClick={() => setSelected(symbol.id)}
            />
          ))}
        </div>
      </section>
      <p className="sr-only" role="status">
        {status}
      </p>
      {status ? <p className="reward-banner">{status}</p> : null}
    </div>
  );
}

function Pip() {
  return (
    <svg className="pip-float h-28 w-28" viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="42" r="26" fill="#1F8A8A" />
      <circle cx="40" cy="46" r="16" fill="#D9F4F2" />
      <circle cx="32" cy="40" r="3" fill="#142033" />
      <circle cx="48" cy="40" r="3" fill="#142033" />
      <path d="M34 50c3 4 9 4 12 0" fill="none" stroke="#142033" strokeWidth="3" strokeLinecap="round" />
      <path d="M18 24c8-14 36-14 44 0" fill="none" stroke="#0f6b4c" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
