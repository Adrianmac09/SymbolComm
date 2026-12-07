"use client";

import { useMemo, useRef, useState } from "react";
import { elapsedMs, isoNow, nowMs } from "@/lib/clock";
import { CATEGORY_LABELS } from "@/lib/catalog";
import { copyFor, type Copy } from "@/lib/i18n";
import { adaptTrial, sameOrder, trialsForStage as stageBank } from "@/lib/lessons";
import { averageMs, everMastered, recentScore, stageUnlocked, trialsForStage } from "@/lib/mastery";
import { speakText } from "@/lib/speech";
import { boardSymbols, logTrial, useDB } from "@/lib/store";
import type { BoardSymbol } from "@/lib/types";
import { SymbolCard, SymbolFace } from "@/components/symbol-card";

const STAGE_KEYS = ["s1", "s2", "s3", "s4", "s5", "s6"] as const;
const BLURBS = ["s1b", "s2b", "s3b", "s4b", "s5b", "s6b"] as const;

export function ModulesView() {
  const db = useDB();
  const t = copyFor(db.settings.language);
  const [stage, setStage] = useState<number | null>(null);
  const open = stage !== null && stageUnlocked(db.progress.trials, stage);

  return (
    <div data-screen="modules" className="space-y-4">
      <header>
        <h1 className="text-3xl font-extrabold">{t.modulesTitle}</h1>
        <p className="mt-2 max-w-3xl text-lg text-sc-muted">{t.modulesIntro}</p>
      </header>
      {stage && open ? (
        <Lesson stage={stage} onBack={() => setStage(null)} />
      ) : (
        <ol className="grid gap-3 md:grid-cols-2">
          {STAGE_KEYS.map((key, index) => {
            const number = index + 1;
            const trials = trialsForStage(db.progress.trials, number);
            const recent = recentScore(trials);
            const unlocked = stageUnlocked(db.progress.trials, number);
            const mastered = everMastered(trials);
            const avg = averageMs(trials);
            return (
              <li key={key} className="card">
                <p className="text-sm font-bold text-sc-muted">
                  {t.stageWord} {number}
                </p>
                <h2 className="text-2xl font-extrabold">{t[key]}</h2>
                <p className="mt-1 text-sc-muted">{t[BLURBS[index]]}</p>
                <p className="mt-2 font-bold">
                  {mastered ? t.mastered : unlocked ? t.learning : t.notOpen}
                  {" · "}
                  {t.recentAccuracy} {recent.correct}/{recent.total || 0}
                </p>
                <p className="text-sm text-sc-muted">
                  {t.tries}: {trials.length}
                  {avg !== null ? ` · ${t.avgTime}: ${Math.round(avg / 100) / 10}${t.seconds}` : ""}
                </p>
                <button
                  type="button"
                  className="btn btn-primary mt-3"
                  disabled={!unlocked}
                  onClick={() => setStage(number)}
                >
                  {unlocked ? t.openLearn : t.lockedNote}
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function Lesson({ stage, onBack }: { stage: number; onBack: () => void }) {
  const db = useDB();
  const t = copyFor(db.settings.language);
  const symbols = useMemo(() => boardSymbols(db), [db]);
  const byId = useMemo(() => new Map(symbols.map((symbol) => [symbol.id, symbol])), [symbols]);
  const bank = stageBank(stage);
  const [index, setIndex] = useState(0);
  const [cursor, setCursor] = useState(0);
  const template = bank[index % bank.length];
  const adapted = adaptTrial(template, db.settings.difficulty);
  const [built, setBuilt] = useState<string[]>([]);
  const [categoryOpen, setCategoryOpen] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<"correct" | "model" | null>(null);
  const [showModel, setShowModel] = useState(false);
  const [justUnlocked, setJustUnlocked] = useState(false);
  const started = useRef(nowMs());

  const trials = trialsForStage(db.progress.trials, stage);
  const recent = recentScore(trials);
  const low = recent.total < 2 || (recent.total > 0 && recent.correct / recent.total < 0.6);
  const modelVisible = showModel || (template.kind === "build" && low && db.settings.modelMode);
  const targetSymbols = adapted.target.map((id) => byId.get(id)).filter((item): item is BoardSymbol => Boolean(item));
  const prompt = db.settings.language === "es" ? template.es : template.en;
  const targetSymbol = byId.get(adapted.target[0]);
  const beginnerFind =
    template.kind === "find" && db.settings.difficulty === "beginner" && targetSymbol
      ? t.groupLook.replace("{group}", CATEGORY_LABELS[targetSymbol.category][db.settings.language])
      : "";

  function finish(correct: boolean) {
    const before = everMastered(trialsForStage(db.progress.trials, stage));
    logTrial(
      {
        stage,
        correct,
        ms: elapsedMs(started.current),
        at: isoNow(),
        prompt,
      },
      correct ? adapted.target : [],
    );
    setFeedback(correct ? "correct" : "model");
    setShowModel(true);
    const afterTrials = [
      ...db.progress.trials,
      { stage, correct, ms: 0, at: "", prompt },
    ];
    if (!before && everMastered(trialsForStage(afterTrials, stage)) && stage < 6) setJustUnlocked(true);
  }

  function pick(id: string) {
    if (feedback) return;
    finish(id === adapted.target[0]);
  }

  const choices = adapted.choices.map((id) => byId.get(id)).filter((item): item is BoardSymbol => Boolean(item));
  const findSymbols = targetSymbol
    ? symbols.filter((symbol) => symbol.category === targetSymbol.category)
    : [];

  return (
    <section className="space-y-4">
      <button type="button" className="btn btn-secondary" onClick={onBack}>
        {t.backStages}
      </button>
      <div className="card">
        <p className="text-sm font-bold text-sc-muted">
          {t.stageWord} {stage} · {t.recentAccuracy} {recent.correct}/{recent.total || 0} · {t.masteryRule}
        </p>
        <h2 className="mt-1 text-2xl font-extrabold">{prompt}</h2>
        {beginnerFind ? <p className="mt-1 font-bold">{beginnerFind}</p> : null}
        <p className="text-sm text-sc-muted">{t.findHelp}</p>
      </div>
      {modelVisible ? (
        <div className="card">
          <p className="font-bold">{t.modelLead}</p>
          <div className="mt-2 flex gap-2 overflow-x-auto">
            {targetSymbols.map((symbol) => (
              <div key={symbol.id} className={`strip-chip cat-${symbol.category}`}>
                <SymbolFace symbol={symbol} />
                <span className="text-sm font-bold">{symbol.label}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      {db.settings.modelMode ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-secondary" onClick={() => setShowModel(true)}>
            {t.showMe}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setShowModel(true);
              void speakText({
                text: targetSymbols.map((symbol) => symbol.speech).join(" "),
                rate: db.settings.rate,
                pitch: db.settings.pitch,
                lang: db.settings.language === "es" ? "es-ES" : "en-US",
                voiceURI: db.settings.voiceURI,
              });
            }}
          >
            {t.hearModel}
          </button>
        </div>
      ) : null}

      {template.kind === "find" && !categoryOpen ? (
        <div className="symbol-grid">
          {(Object.keys(CATEGORY_LABELS) as Array<keyof typeof CATEGORY_LABELS>).map((id) => (
            <button key={id} type="button" className={`symbol-btn cat-${id}`} onClick={() => setCategoryOpen(id)}>
              <span className="symbol-label">{CATEGORY_LABELS[id][db.settings.language]}</span>
            </button>
          ))}
        </div>
      ) : null}
      {template.kind === "find" && categoryOpen ? (
        <div className="space-y-3">
          <button type="button" className="btn btn-secondary" onClick={() => setCategoryOpen(null)}>
            {t.allCategories}
          </button>
          <div className="symbol-grid">
            {findSymbols.map((symbol) => (
              <SymbolCard key={symbol.id} symbol={symbol} onClick={() => pick(symbol.id)} />
            ))}
          </div>
        </div>
      ) : null}

      {template.kind === "pick" ? (
        <div className="symbol-grid">
          {choices.map((symbol) => (
            <SymbolCard key={symbol.id} symbol={symbol} onClick={() => pick(symbol.id)} />
          ))}
        </div>
      ) : null}

      {template.kind === "build" ? (
        <BuildAnswer
          t={t}
          choices={choices}
          built={built}
          byId={byId}
          onAdd={(id) => setBuilt((current) => (current.length >= 6 ? current : [...current, id]))}
          onRemove={() => setBuilt((current) => current.slice(0, -1))}
          onCheck={() => finish(sameOrder(built, adapted.target))}
          disabled={Boolean(feedback)}
        />
      ) : null}

      {feedback ? (
        <div className="card space-y-3" role="status">
          <p className="text-xl font-extrabold">{feedback === "correct" ? t.correctNote : t.modelNote}</p>
          {justUnlocked ? <p>{t.unlockedNote}</p> : null}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setBuilt([]);
              setCategoryOpen(null);
              setFeedback(null);
              setShowModel(false);
              setJustUnlocked(false);
              started.current = nowMs();
              setIndex((value) => value + 1);
              setCursor((value) => value + 1);
            }}
          >
            {t.nextTry}
          </button>
        </div>
      ) : null}
      <p className="sr-only">{cursor}</p>
    </section>
  );
}

function BuildAnswer({
  t,
  choices,
  built,
  byId,
  onAdd,
  onRemove,
  onCheck,
  disabled,
}: {
  t: Copy;
  choices: BoardSymbol[];
  built: string[];
  byId: Map<string, BoardSymbol>;
  onAdd: (id: string) => void;
  onRemove: () => void;
  onCheck: () => void;
  disabled: boolean;
}) {
  return (
    <div className="space-y-3">
      <div className="strip" aria-label={t.sentenceLabel}>
        {built.length === 0 ? <p className="self-center text-sc-muted">{t.emptyStrip}</p> : null}
        {built.map((id, index) => {
          const symbol = byId.get(id);
          if (!symbol) return null;
          return (
            <div key={`${id}-${index}`} className={`strip-chip cat-${symbol.category}`}>
              <SymbolFace symbol={symbol} />
              <span className="text-sm font-bold">{symbol.label}</span>
            </div>
          );
        })}
      </div>
      <div className="flex gap-2">
        <button type="button" className="btn btn-secondary" onClick={onRemove} disabled={disabled || built.length === 0}>
          {t.remove}
        </button>
        <button type="button" className="btn btn-primary" onClick={onCheck} disabled={disabled || built.length === 0}>
          {t.checkSentence}
        </button>
      </div>
      <div className="symbol-grid">
        {choices.map((symbol) => (
          <SymbolCard key={symbol.id} symbol={symbol} onClick={() => onAdd(symbol.id)} />
        ))}
      </div>
    </div>
  );
}
