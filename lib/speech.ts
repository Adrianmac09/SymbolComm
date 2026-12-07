export type SpeakResult = "spoken" | "unavailable" | "cancelled";

export type SpeakOptions = {
  text: string;
  rate: number;
  pitch: number;
  lang: string;
  voiceURI: string;
};

function synthesis(): SpeechSynthesis | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  return window.speechSynthesis;
}

export function localVoices(): SpeechSynthesisVoice[] {
  const synth = synthesis();
  if (!synth) return [];
  return synth.getVoices().filter((voice) => voice.localService);
}

export function loadLocalVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = synthesis();
  if (!synth) return Promise.resolve([]);
  const ready = localVoices();
  if (ready.length > 0) return Promise.resolve(ready);
  return new Promise((resolve) => {
    const finish = () => {
      synth.onvoiceschanged = null;
      window.clearTimeout(timer);
      resolve(localVoices());
    };
    const timer = window.setTimeout(finish, 700);
    synth.onvoiceschanged = finish;
  });
}

function pickVoice(voices: SpeechSynthesisVoice[], lang: string, voiceURI: string) {
  const chosen = voices.find((voice) => voice.voiceURI === voiceURI);
  if (chosen) return chosen;
  const prefix = lang.slice(0, 2).toLowerCase();
  return (
    voices.find((voice) => voice.lang.toLowerCase().startsWith(prefix)) ??
    voices[0]
  );
}

/**
 * Speaks only with an on-device voice. If none is available, the text is not
 * sent to a network voice.
 */
export function speakText(options: SpeakOptions): Promise<SpeakResult> {
  const synth = synthesis();
  if (!synth) return Promise.resolve("unavailable");
  const voices = localVoices();
  if (voices.length === 0) return Promise.resolve("unavailable");
  const voice = pickVoice(voices, options.lang, options.voiceURI);
  if (!voice || !voice.localService) return Promise.resolve("unavailable");

  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(options.text);
  utterance.rate = options.rate;
  utterance.pitch = options.pitch;
  utterance.lang = voice.lang || options.lang;
  utterance.voice = voice;

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: SpeakResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };
    utterance.onend = () => finish("spoken");
    utterance.onerror = (event) => {
      const reason = event.error;
      if (reason === "canceled" || reason === "interrupted") finish("cancelled");
      else finish("unavailable");
    };
    const timer = window.setTimeout(
      () => finish("spoken"),
      Math.min(12000, 1800 + options.text.length * 160),
    );
    try {
      synth.resume();
      synth.speak(utterance);
    } catch {
      finish("unavailable");
    }
  });
}

export function stopSpeech(): void {
  synthesis()?.cancel();
}
