"use client";

import { useMemo, useState, type FormEvent } from "react";
import { CATEGORY_IDS, CATEGORY_LABELS, STARTER, type CategoryId } from "@/lib/catalog";
import { copyFor, type Copy } from "@/lib/i18n";
import { fileToIcon } from "@/lib/images";
import { averageMs, everMastered, recentScore, trialsForStage } from "@/lib/mastery";
import { hashPin, makeGate, pinsMatch, randomSalt } from "@/lib/pin";
import { downloadPdf, downloadText, reportLines } from "@/lib/report";
import { loadLocalVoices, speakText } from "@/lib/speech";
import {
  addCustom,
  deleteCustom,
  resetProgress,
  setAdminUnlocked,
  setOverride,
  setPin,
  setSettings,
  updateCustom,
  useAdminUnlocked,
  useDB,
  useStorageError,
} from "@/lib/store";
import { uid, type CustomSymbol } from "@/lib/types";

const TABS = ["learner", "symbols", "voice", "progress", "about"] as const;
type Tab = (typeof TABS)[number];

export function AdminView() {
  const unlocked = useAdminUnlocked();
  if (!unlocked) return <LockScreen />;
  return <AdminPanel />;
}

function LockScreen() {
  const db = useDB();
  const t = copyFor(db.settings.language);
  const [step, setStep] = useState<"intro" | "gate" | "pin">("intro");
  const [gate, setGate] = useState<{ left: number; right: number } | null>(null);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const [which, setWhich] = useState<"first" | "second">("first");
  const [waitUntil, setWaitUntil] = useState(0);
  const [misses, setMisses] = useState(0);

  const active = which === "first" ? first : second;
  const creating = !db.pin;

  function press(digit: string) {
    const next = (active + digit).slice(0, 4);
    if (which === "first") setFirst(next);
    else setSecond(next);
  }

  async function submitPin() {
    if (Date.now() < waitUntil) {
      setError(t.pinWait);
      return;
    }
    if (creating) {
      if (first.length !== 4) {
        setWhich("first");
        setError(t.pinFormat);
        return;
      }
      if (which === "first") {
        setWhich("second");
        setError("");
        return;
      }
      if (second.length !== 4 || !pinsMatch(first, second)) {
        setFirst("");
        setSecond("");
        setWhich("first");
        setError(t.pinMismatch);
        return;
      }
      const salt = randomSalt();
      const hash = await hashPin(first, salt);
      setPin({ salt, hash });
      setAdminUnlocked(true);
      return;
    }
    if (!db.pin || first.length !== 4) {
      setError(t.pinFormat);
      return;
    }
    const hash = await hashPin(first, db.pin.salt);
    if (!pinsMatch(hash, db.pin.hash)) {
      const nextMisses = misses + 1;
      setMisses(nextMisses);
      setFirst("");
      setError(t.pinWrong);
      if (nextMisses >= 5) setWaitUntil(Date.now() + 30000);
      return;
    }
    setAdminUnlocked(true);
  }

  return (
    <div data-screen="admin" className="mx-auto max-w-md space-y-4">
      <h1 className="text-3xl font-extrabold">{t.adminTitle}</h1>
      {step === "intro" ? (
        <section className="card space-y-3">
          <p>{t.parentIntro}</p>
          <p>{t.pinGateLead}</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setGate(makeGate());
              setStep("gate");
            }}
          >
            {t.caregiverButton}
          </button>
        </section>
      ) : null}
      {step === "gate" && gate ? (
        <form
          className="card space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (Number(answer) === gate.left + gate.right) {
              setStep("pin");
              setError("");
              return;
            }
            setAnswer("");
            setGate(makeGate());
            setError(t.gateWrong);
          }}
        >
          <label className="block text-2xl font-extrabold" htmlFor="gate-answer">
            {t.gatePrompt.replace("{a}", String(gate.left)).replace("{b}", String(gate.right))}
          </label>
          <input
            id="gate-answer"
            inputMode="numeric"
            className="w-full rounded-2xl border-2 border-sc-line bg-sc-card px-4 py-3 text-2xl"
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            aria-label={t.gateAnswer}
          />
          <button className="btn btn-primary" type="submit">
            {t.checkAnswer}
          </button>
          {error ? <p role="alert">{error}</p> : null}
        </form>
      ) : null}
      {step === "pin" ? (
        <section className="card space-y-3">
          <h2 className="text-2xl font-extrabold">{creating ? t.createPinTitle : t.enterPinTitle}</h2>
          <p>{creating ? (which === "second" ? t.pinAgain : t.createPinHelp) : t.enterPinHelp}</p>
          <p className="text-center text-3xl tracking-[0.5em]" aria-live="polite">
            {"•".repeat(active.length).padEnd(4, "–")}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
              <button key={digit} type="button" className="btn btn-secondary text-xl" onClick={() => press(digit)}>
                {digit}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setFirst("");
                setSecond("");
                setWhich("first");
              }}
            >
              {t.clearPin}
            </button>
            <button type="button" className="btn btn-secondary text-xl" onClick={() => press("0")}>
              0
            </button>
            <button type="button" className="btn btn-primary" onClick={() => void submitPin()}>
              {t.unlock}
            </button>
          </div>
          {error ? <p role="alert">{error}</p> : null}
        </section>
      ) : null}
    </div>
  );
}

function AdminPanel() {
  const db = useDB();
  const t = copyFor(db.settings.language);
  const error = useStorageError();
  const [tab, setTab] = useState<Tab>("learner");
  const titles: Record<Tab, string> = {
    learner: t.level,
    symbols: t.symbolsTitle,
    voice: t.voice,
    progress: t.reportTitle,
    about: t.aboutTitle,
  };

  return (
    <div data-screen="admin" className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-3xl font-extrabold">{t.adminTitle}</h1>
        <button type="button" className="btn btn-secondary" onClick={() => setAdminUnlocked(false)}>
          {t.lock}
        </button>
      </div>
      {error ? <p className="reward-banner" role="alert">{t.storageFull}</p> : null}
      <div className="no-print chip-row" role="tablist">
        {TABS.map((item) => (
          <button key={item} type="button" className="chip" role="tab" aria-selected={tab === item} onClick={() => setTab(item)}>
            {titles[item]}
          </button>
        ))}
      </div>
      {tab === "learner" ? <LearnerTab /> : null}
      {tab === "symbols" ? <SymbolsTab /> : null}
      {tab === "voice" ? <VoiceTab /> : null}
      {tab === "progress" ? <ProgressTab /> : null}
      {tab === "about" ? <AboutTab /> : null}
    </div>
  );
}

function LearnerTab() {
  const db = useDB();
  const t = copyFor(db.settings.language);
  return (
    <div className="card space-y-4">
      <fieldset>
        <legend className="text-xl font-extrabold">{t.level}</legend>
        <p className="mb-2 text-sc-muted">{t.levelHelp}</p>
        {(
          [
            ["beginner", t.levelBeginner],
            ["intermediate", t.levelMiddle],
            ["advanced", t.levelAdvanced],
          ] as const
        ).map(([value, label]) => (
          <label key={value} className="mb-2 flex items-center gap-2 font-bold">
            <input
              type="radio"
              name="level"
              checked={db.settings.difficulty === value}
              onChange={() => setSettings({ difficulty: value })}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <label className="block font-bold" htmlFor="size">
        {t.size}: {db.settings.symbolSize}
      </label>
      <input
        id="size"
        type="range"
        min={100}
        max={200}
        step={10}
        value={db.settings.symbolSize}
        onChange={(event) => setSettings({ symbolSize: Number(event.target.value) })}
      />
      <p className="text-sm text-sc-muted">{t.sizeHelp}</p>
      <fieldset>
        <legend className="font-bold">{t.theme}</legend>
        {(["system", "light", "dark"] as const).map((theme) => (
          <label key={theme} className="mr-4 font-bold">
            <input type="radio" name="theme" checked={db.settings.theme === theme} onChange={() => setSettings({ theme })} />{" "}
            {theme === "system" ? t.themeSystem : theme === "light" ? t.themeLight : t.themeDark}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend className="font-bold">{t.language}</legend>
        <label className="mr-4 font-bold">
          <input type="radio" name="lang" checked={db.settings.language === "en"} onChange={() => setSettings({ language: "en" })} /> English
        </label>
        <label className="font-bold">
          <input type="radio" name="lang" checked={db.settings.language === "es"} onChange={() => setSettings({ language: "es" })} /> Español
        </label>
      </fieldset>
      <label className="flex items-center gap-2 font-bold">
        <input type="checkbox" checked={db.settings.modelMode} onChange={(event) => setSettings({ modelMode: event.target.checked })} />
        {t.modelMode}
      </label>
      <p className="text-sm text-sc-muted">{t.modelHelp}</p>
      <ChangePin t={t} />
    </div>
  );
}

function ChangePin({ t }: { t: Copy }) {
  const db = useDB();
  const [current, setCurrent] = useState("");
  const [nextPin, setNextPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");

  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        void (async () => {
          if (!db.pin) return;
          if (!/^\d{4}$/.test(nextPin) || !/^\d{4}$/.test(current)) {
            setMessage(t.pinFormat);
            return;
          }
          const currentHash = await hashPin(current, db.pin.salt);
          if (!pinsMatch(currentHash, db.pin.hash)) {
            setMessage(t.pinWrong);
            return;
          }
          if (!pinsMatch(nextPin, confirm)) {
            setMessage(t.pinMismatch);
            return;
          }
          const salt = randomSalt();
          setPin({ salt, hash: await hashPin(nextPin, salt) });
          setCurrent("");
          setNextPin("");
          setConfirm("");
          setMessage(t.pinSaved);
        })();
      }}
    >
      <h2 className="text-xl font-extrabold">{t.pinTitle}</h2>
      <PinField id="current-pin" label={t.currentPin} value={current} onChange={setCurrent} />
      <PinField id="new-pin" label={t.newPin} value={nextPin} onChange={setNextPin} />
      <PinField id="confirm-pin" label={t.confirmPin} value={confirm} onChange={setConfirm} />
      <button className="btn btn-primary" type="submit">
        {t.savePin}
      </button>
      {message ? <p role="status">{message}</p> : null}
    </form>
  );
}

function PinField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block font-bold" htmlFor={id}>
      {label}
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        maxLength={4}
        className="mt-1 w-full rounded-2xl border-2 border-sc-line bg-sc-card px-3 py-2"
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 4))}
      />
    </label>
  );
}

function SymbolsTab() {
  const db = useDB();
  const t = copyFor(db.settings.language);
  const [label, setLabel] = useState("");
  const [speech, setSpeech] = useState("");
  const [category, setCategory] = useState<CategoryId>("objects");
  const [photo, setPhoto] = useState<string | undefined>();
  const [editing, setEditing] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [message, setMessage] = useState("");

  const starters = STARTER.filter((item) => {
    const text = `${item.en} ${item.es} ${item.id}`.toLowerCase();
    return text.includes(filter.trim().toLowerCase());
  });

  async function save(event: FormEvent) {
    event.preventDefault();
    const cleanLabel = label.trim().slice(0, 32);
    if (!cleanLabel) return;
    const cleanSpeech = speech.trim().slice(0, 80) || cleanLabel;
    if (editing) {
      updateCustom(editing, { label: cleanLabel, speech: cleanSpeech, category, imageDataUrl: photo });
      setMessage(t.saved);
      setEditing(null);
      setLabel("");
      setSpeech("");
      setPhoto(undefined);
      return;
    }
    const result = addCustom({
      id: uid("custom"),
      label: cleanLabel,
      speech: cleanSpeech,
      category,
      imageDataUrl: photo,
    });
    setMessage(result === "full" ? t.tooMany : result === "storage" ? t.storageFull : t.saved);
    if (result === "ok") {
      setLabel("");
      setSpeech("");
      setPhoto(undefined);
    }
  }

  return (
    <div className="space-y-4">
      <form className="card space-y-3" onSubmit={(event) => void save(event)}>
        <h2 className="text-xl font-extrabold">{editing ? t.edit : t.addSymbol}</h2>
        <label className="block font-bold" htmlFor="sym-label">
          {t.label}
          <input id="sym-label" className="mt-1 w-full rounded-2xl border-2 border-sc-line px-3 py-2" value={label} onChange={(event) => setLabel(event.target.value)} required />
        </label>
        <label className="block font-bold" htmlFor="sym-speech">
          {t.spoken}
          <input id="sym-speech" className="mt-1 w-full rounded-2xl border-2 border-sc-line px-3 py-2" value={speech} onChange={(event) => setSpeech(event.target.value)} />
        </label>
        <label className="block font-bold" htmlFor="sym-cat">
          {t.category}
          <select id="sym-cat" className="mt-1 w-full rounded-2xl border-2 border-sc-line bg-sc-card px-3 py-2" value={category} onChange={(event) => setCategory(event.target.value as CategoryId)}>
            {CATEGORY_IDS.map((id) => (
              <option key={id} value={id}>
                {CATEGORY_LABELS[id][db.settings.language]}
              </option>
            ))}
          </select>
        </label>
        <label className="block font-bold" htmlFor="sym-photo">
          {t.photo}
          <input
            id="sym-photo"
            className="mt-1 block"
            type="file"
            accept="image/*"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              void fileToIcon(file).then(setPhoto).catch(() => setMessage(t.storageFull));
            }}
          />
        </label>
        <p className="text-sm text-sc-muted">{t.photoHelp}</p>
        <div className="flex gap-2">
          <button className="btn btn-primary" type="submit">{t.save}</button>
          {editing ? (
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => {
                setEditing(null);
                setLabel("");
                setSpeech("");
                setPhoto(undefined);
              }}
            >
              {t.cancel}
            </button>
          ) : null}
        </div>
        {message ? <p role="status">{message}</p> : null}
      </form>
      <section className="card space-y-2">
        <h2 className="text-xl font-extrabold">{t.customWords}</h2>
        {db.custom.length === 0 ? <p>{t.noCustom}</p> : null}
        {db.custom.map((symbol) => (
          <div key={symbol.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-sc-line py-2">
            <span className="font-bold">{symbol.label}</span>
            <span className="flex gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => editCustom(symbol, setEditing, setLabel, setSpeech, setCategory, setPhoto)}>
                {t.edit}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => deleteCustom(symbol.id)}>
                {t.delete}
              </button>
            </span>
          </div>
        ))}
      </section>
      <section className="card space-y-3">
        <h2 className="text-xl font-extrabold">{t.starterWords}</h2>
        <label className="block font-bold" htmlFor="starter-filter">
          {t.searchLabel}
          <input id="starter-filter" className="mt-1 w-full rounded-2xl border-2 border-sc-line px-3 py-2" value={filter} onChange={(event) => setFilter(event.target.value)} />
        </label>
        <ul className="max-h-[28rem] space-y-3 overflow-auto">
          {starters.map((symbol) => {
            const override = db.overrides[symbol.id];
            const lang = db.settings.language;
            return (
              <li key={symbol.id} className="rounded-2xl border border-sc-line p-3">
                <p className="font-bold">
                  {lang === "es" ? symbol.es : symbol.en}
                  {override?.hidden ? ` · ${t.hidden}` : ""}
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <input
                    aria-label={`${t.label} ${symbol.en}`}
                    className="rounded-xl border border-sc-line px-2 py-2"
                    defaultValue={override?.[lang] ?? ""}
                    placeholder={lang === "es" ? symbol.es : symbol.en}
                    onBlur={(event) => setOverride(symbol.id, lang === "es" ? { es: event.target.value.trim() } : { en: event.target.value.trim() })}
                  />
                  <input
                    aria-label={`${t.spoken} ${symbol.en}`}
                    className="rounded-xl border border-sc-line px-2 py-2"
                    defaultValue={(lang === "es" ? override?.speechEs : override?.speechEn) ?? ""}
                    placeholder={t.spoken}
                    onBlur={(event) =>
                      setOverride(
                        symbol.id,
                        lang === "es" ? { speechEs: event.target.value.trim() } : { speechEn: event.target.value.trim() },
                      )
                    }
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-secondary mt-2"
                  onClick={() => setOverride(symbol.id, { hidden: !override?.hidden })}
                >
                  {override?.hidden ? t.show : t.hide}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function editCustom(
  symbol: CustomSymbol,
  setEditing: (id: string) => void,
  setLabel: (value: string) => void,
  setSpeech: (value: string) => void,
  setCategory: (value: CategoryId) => void,
  setPhoto: (value: string | undefined) => void,
) {
  setEditing(symbol.id);
  setLabel(symbol.label);
  setSpeech(symbol.speech);
  setCategory(symbol.category);
  setPhoto(symbol.imageDataUrl);
}

function VoiceTab() {
  const db = useDB();
  const t = copyFor(db.settings.language);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const lang = db.settings.language === "es" ? "es" : "en";
  const ranked = useMemo(
    () =>
      [...voices].sort((a, b) => {
        const aLocal = a.lang.toLowerCase().startsWith(lang) ? 0 : 1;
        const bLocal = b.lang.toLowerCase().startsWith(lang) ? 0 : 1;
        return aLocal - bLocal || a.name.localeCompare(b.name);
      }),
    [voices, lang],
  );

  return (
    <div className="card space-y-3">
      <h2 className="text-xl font-extrabold">{t.voice}</h2>
      <button type="button" className="btn btn-secondary" onClick={() => void loadLocalVoices().then(setVoices)}>
        {t.deviceVoice}
      </button>
      {voices.length === 0 ? <p>{t.noLocalVoice}</p> : null}
      <label className="block font-bold" htmlFor="voice">
        {t.deviceVoice}
        <select
          id="voice"
          className="mt-1 w-full rounded-2xl border-2 border-sc-line bg-sc-card px-3 py-2"
          value={db.settings.voiceURI}
          onChange={(event) => setSettings({ voiceURI: event.target.value })}
        >
          <option value="">{t.deviceVoice}</option>
          {ranked.map((voice) => (
            <option key={voice.voiceURI} value={voice.voiceURI}>
              {voice.name} ({voice.lang})
            </option>
          ))}
        </select>
      </label>
      <label className="block font-bold" htmlFor="rate">
        {t.speed}: {db.settings.rate.toFixed(2)}
        <input id="rate" type="range" min={0.6} max={1.3} step={0.05} value={db.settings.rate} onChange={(event) => setSettings({ rate: Number(event.target.value) })} />
      </label>
      <label className="block font-bold" htmlFor="pitch">
        {t.pitch}: {db.settings.pitch.toFixed(2)}
        <input id="pitch" type="range" min={0.7} max={1.5} step={0.05} value={db.settings.pitch} onChange={(event) => setSettings({ pitch: Number(event.target.value) })} />
      </label>
      <label className="flex items-center gap-2 font-bold">
        <input type="checkbox" checked={db.settings.speakEach} onChange={(event) => setSettings({ speakEach: event.target.checked })} />
        {t.sayEach}
      </label>
      <p className="text-sm text-sc-muted">{t.speakEachHelp}</p>
      <button
        type="button"
        className="btn btn-primary"
        onClick={() =>
          void speakText({
            text: t.previewLine,
            rate: db.settings.rate,
            pitch: db.settings.pitch,
            lang: db.settings.language === "es" ? "es-ES" : "en-US",
            voiceURI: db.settings.voiceURI,
          })
        }
      >
        {t.previewVoice}
      </button>
    </div>
  );
}

function ProgressTab() {
  const db = useDB();
  const t = copyFor(db.settings.language);
  const [confirm, setConfirm] = useState(false);
  const lines = reportLines(db);
  const names = [t.s1, t.s2, t.s3, t.s4, t.s5, t.s6];

  return (
    <div className="space-y-4">
      <section className="card">
        <h2 className="text-xl font-extrabold">{t.reportTitle}</h2>
        <ul className="mt-3 space-y-2">
          {names.map((name, index) => {
            const trials = trialsForStage(db.progress.trials, index + 1);
            const recent = recentScore(trials);
            const avg = averageMs(trials);
            return (
              <li key={name}>
                <span className="font-bold">{name}</span>
                {": "}
                {everMastered(trials) ? t.mastered : t.learning}
                {` · ${recent.correct}/${recent.total || 0} · ${t.tries} ${trials.length}`}
                {avg !== null ? ` · ${Math.round(avg / 100) / 10}${t.seconds}` : ""}
              </li>
            );
          })}
        </ul>
        <p className="mt-3">
          {t.messagesToday}: {db.progress.spoken} · {t.customCount}: {db.custom.length}
        </p>
        <div className="no-print mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              const { pin: _pin, ...safe } = db;
              void _pin;
              downloadText("symbolcomm-progress.json", JSON.stringify(safe, null, 2), "application/json");
            }}
          >
            {t.downloadJson}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => downloadPdf(lines)}>
            {t.downloadPdf}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
            {t.printReport}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => (confirm ? resetProgress() : setConfirm(true))}>
            {confirm ? t.resetConfirm : t.reset}
          </button>
        </div>
        <p className="mt-2 text-sm text-sc-muted">{t.resetHelp}</p>
      </section>
      <section className="card">
        <h2 className="text-xl font-extrabold">{t.tipsTitle}</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5">
          <li>{t.tip1}</li>
          <li>{t.tip2}</li>
          <li>{t.tip3}</li>
          <li>{t.tip4}</li>
          <li>{t.tip5}</li>
          <li>{t.tip6}</li>
          <li>{t.tip7}</li>
        </ul>
      </section>
      <section className="card">
        <h2 className="font-extrabold">{t.reportPreview}</h2>
        <pre className="mt-2 whitespace-pre-wrap text-sm">{lines.join("\n")}</pre>
      </section>
    </div>
  );
}

function AboutTab() {
  const db = useDB();
  const t = copyFor(db.settings.language);
  return (
    <section className="card space-y-3">
      <h2 className="text-xl font-extrabold">{t.aboutTitle}</h2>
      <p>{t.aboutBody}</p>
      <p className="font-bold">{t.disclaimer}</p>
      <p>{t.mulberryCredit}</p>
      <p>{t.originalCredit}</p>
      <p>{t.licenseNote}</p>
      <p>
        <a className="font-bold text-sc-primary" href="https://mulberrysymbols.org">
          mulberrysymbols.org
        </a>
        {" · "}
        <a className="font-bold text-sc-primary" href="https://creativecommons.org/licenses/by-sa/4.0/">
          CC BY-SA 4.0
        </a>
        {" · "}
        <a className="font-bold text-sc-primary" href="https://github.com/Adrianmac09/SymbolComm">
          Adrianmac09/SymbolComm
        </a>
      </p>
    </section>
  );
}
