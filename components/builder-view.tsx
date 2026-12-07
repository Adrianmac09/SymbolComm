"use client";

import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { nowMs } from "@/lib/clock";
import { CATEGORY_IDS, CATEGORY_LABELS, QUICK_IDS, type CategoryId } from "@/lib/catalog";
import { copyFor } from "@/lib/i18n";
import { loadLocalVoices, speakText, stopSpeech } from "@/lib/speech";
import {
  addToDraft,
  addTyped,
  boardSymbols,
  clearDraft,
  logSpoken,
  moveDraft,
  removeDraft,
  resolveDraft,
  setSettings,
  useDB,
} from "@/lib/store";
import { stripLimit, type BoardSymbol } from "@/lib/types";
import { SymbolCard, SymbolFace } from "@/components/symbol-card";

const SCENARIOS = ["snackPrompt", "drinkPrompt", "playPrompt", "feelPrompt", "seePrompt"] as const;

export function BuilderView() {
  const db = useDB();
  const t = copyFor(db.settings.language);
  const symbols = useMemo(() => boardSymbols(db), [db]);
  const chips = useMemo(() => resolveDraft(db, symbols), [db, symbols]);
  const [group, setGroup] = useState<"core" | CategoryId>("core");
  const [expanded, setExpanded] = useState(db.settings.difficulty === "advanced");
  const [selected, setSelected] = useState<number | null>(null);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [reward, setReward] = useState(false);
  const [dragLabel, setDragLabel] = useState<string | null>(null);
  const [word, setWord] = useState("");
  const suppressClick = useRef(false);
  const token = useRef(0);
  const max = stripLimit(db.settings.difficulty);

  const quick = db.settings.difficulty === "advanced" ? null : QUICK_IDS[db.settings.difficulty];
  const visible = symbols.filter((symbol) => {
    if (!expanded && quick) return (quick as readonly string[]).includes(symbol.id);
    if (group === "core") return symbol.core;
    return symbol.category === group;
  });

  function place(symbol: BoardSymbol, index?: number) {
    const result = addToDraft(symbol.id, index);
    if (result === "full") {
      setNotice(t.limitNote.replace("{n}", String(max)));
      return;
    }
    setNotice("");
    if (db.settings.speakEach) {
      void speakText({
        text: symbol.speech,
        rate: db.settings.rate,
        pitch: db.settings.pitch,
        lang: db.settings.language === "es" ? "es-ES" : "en-US",
        voiceURI: db.settings.voiceURI,
      });
    }
  }

  function startDrag(event: ReactPointerEvent<HTMLButtonElement>, symbol: BoardSymbol) {
    if (event.button !== 0) return;
    const startX = event.clientX;
    const startY = event.clientY;
    const pointerId = event.pointerId;
    const pointerType = event.pointerType;
    const started = nowMs();
    let dragging = false;
    let cancelled = false;

    const cleanup = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDragLabel(null);
    };

    const move = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== pointerId || cancelled) return;
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (!dragging) {
        if (pointerType !== "mouse" && dist > 18 && nowMs() - started < 220) {
          cancelled = true;
          cleanup();
          return;
        }
        const ready = pointerType === "mouse" ? dist > 16 : nowMs() - started > 240 && dist > 10;
        if (!ready) return;
        dragging = true;
        suppressClick.current = true;
      }
      ev.preventDefault();
      setDragLabel(symbol.label);
    };

    const up = (ev: globalThis.PointerEvent) => {
      const didDrag = dragging;
      cleanup();
      if (!didDrag || cancelled) return;
      const element = document.elementFromPoint(ev.clientX, ev.clientY);
      const zone = element?.closest<HTMLElement>("[data-dropzone='strip']");
      if (!zone) {
        suppressClick.current = false;
        return;
      }
      const chipNodes = [...zone.querySelectorAll<HTMLElement>("[data-chip]")];
      let index = chipNodes.length;
      for (let chipIndex = 0; chipIndex < chipNodes.length; chipIndex += 1) {
        const rect = chipNodes[chipIndex].getBoundingClientRect();
        if (ev.clientX < rect.left + rect.width / 2) {
          index = chipIndex;
          break;
        }
      }
      place(symbol, index);
    };

    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
  }

  async function speakAll() {
    if (chips.length === 0 || speaking) return;
    const text = chips.map((chip) => chip.speech).join(" ");
    const my = ++token.current;
    setSpeaking(true);
    setNotice(text);
    await loadLocalVoices();
    const result = await speakText({
      text,
      rate: db.settings.rate,
      pitch: db.settings.pitch,
      lang: db.settings.language === "es" ? "es-ES" : "en-US",
      voiceURI: db.settings.voiceURI,
    });
    if (my !== token.current) return;
    setSpeaking(false);
    if (result === "cancelled") return;
    logSpoken(chips.map((chip) => chip.symbolId).filter(Boolean));
    setReward(true);
    window.setTimeout(() => setReward(false), 1500);
    if (result !== "spoken") setNotice(`${text}. ${t.voiceMissing}`);
    else setNotice(t.reward);
  }

  return (
    <div data-screen="builder" className="space-y-4">
      <header>
        <h1 className="text-3xl font-extrabold">{t.builderTitle}</h1>
        <p className="text-sc-muted">{t.builderHelp}</p>
      </header>
      <div className="chip-row" aria-label={t.scenarioLabel}>
        {SCENARIOS.map((key) => (
          <button key={key} type="button" className="chip" aria-pressed={prompt === t[key]} onClick={() => setPrompt(t[key])}>
            {t[key]}
          </button>
        ))}
      </div>
      {prompt ? <p className="text-xl font-bold">{prompt}</p> : null}
      <section className="sticky top-16 z-20 space-y-3 rounded-3xl bg-sc-bg py-2">
        <h2 className="text-lg font-extrabold">{t.sentenceLabel}</h2>
        <div className={`strip ${dragLabel ? "hot" : ""}`} data-dropzone="strip" aria-label={t.sentenceLabel}>
          {chips.length === 0 ? <p className="self-center px-2 text-sc-muted">{t.emptyStrip}</p> : null}
          {chips.map((chip, index) => (
            <button
              key={chip.uid}
              type="button"
              data-chip
              className={`strip-chip cat-${chip.category}`}
              aria-pressed={selected === index}
              onClick={() => setSelected(index)}
            >
              <SymbolFace symbol={chip} />
              <span className="text-sm font-bold">{chip.label}</span>
            </button>
          ))}
        </div>
        {selected !== null && chips[selected] ? (
          <div className="flex flex-wrap gap-2" aria-label={t.arrange}>
            <button type="button" className="btn btn-secondary" disabled={selected === 0} onClick={() => moveDraft(selected, selected - 1)}>
              {t.earlier}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={selected >= chips.length - 1}
              onClick={() => moveDraft(selected, selected + 2)}
            >
              {t.later}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                removeDraft(selected);
                setSelected(null);
              }}
            >
              {t.remove}
            </button>
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-primary"
            data-speaking={speaking}
            disabled={chips.length === 0}
            onClick={() => {
              if (speaking) {
                token.current += 1;
                stopSpeech();
                setSpeaking(false);
                return;
              }
              void speakAll();
            }}
          >
            {speaking ? t.stopSpeech : t.speak}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => { clearDraft(); setSelected(null); setNotice(""); }}>
            {t.clear}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            aria-pressed={db.settings.speakEach}
            onClick={() => setSettings({ speakEach: !db.settings.speakEach })}
          >
            {t.sayEach}
          </button>
        </div>
        <p className="text-sm text-sc-muted">{t.speakEachHelp}</p>
        {reward ? <StarBurst /> : null}
        {notice ? (
          <p className="reward-banner" role="status" data-reward={reward} data-transcript={chips.map((chip) => chip.speech).join(" ")}>
            {notice}
          </p>
        ) : null}
        <p className="text-sm text-sc-muted">{t.limitNote.replace("{n}", String(max))}</p>
      </section>

      {db.settings.difficulty === "advanced" ? (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const result = addTyped(word);
            if (result === "ok") setWord("");
            if (result === "full") setNotice(t.limitNote.replace("{n}", String(max)));
          }}
        >
          <label className="sr-only" htmlFor="typed-word">
            {t.addWord}
          </label>
          <input
            id="typed-word"
            className="min-h-12 flex-1 rounded-2xl border-2 border-sc-line bg-sc-card px-4"
            value={word}
            placeholder={t.addWordPh}
            onChange={(event) => setWord(event.target.value)}
          />
          <button className="btn btn-secondary" type="submit">
            {t.add}
          </button>
        </form>
      ) : (
        <p className="text-sm text-sc-muted">{t.typedHint}</p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-secondary" onClick={() => setExpanded((value) => !value)}>
          {expanded || !quick ? t.showLess : t.showMore}
        </button>
        <p className="text-sm text-sc-muted">{t.dragHint}</p>
      </div>
      {(expanded || !quick) && (
        <div className="chip-row">
          <button type="button" className="chip" aria-pressed={group === "core"} onClick={() => setGroup("core")}>
            {t.coreChip}
          </button>
          {CATEGORY_IDS.map((id) => (
            <button key={id} type="button" className={`chip cat-${id}`} aria-pressed={group === id} onClick={() => setGroup(id)}>
              {CATEGORY_LABELS[id][db.settings.language]}
            </button>
          ))}
        </div>
      )}
      <div className="symbol-grid">
        {visible.map((symbol) => (
          <SymbolCard
            key={symbol.id}
            symbol={symbol}
            onPointerDown={(event) => startDrag(event, symbol)}
            onClick={() => {
              if (suppressClick.current) {
                suppressClick.current = false;
                return;
              }
              place(symbol);
            }}
          />
        ))}
      </div>
      {dragLabel ? (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-sc-primary px-4 py-2 font-bold text-sc-on-primary">
          {dragLabel}
        </div>
      ) : null}
    </div>
  );
}

function StarBurst() {
  return (
    <div className="stars" aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} className="star-rise" style={{ left: `${12 + index * 16}%`, animationDelay: `${index * 80}ms` }} />
      ))}
    </div>
  );
}
