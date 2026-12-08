import { extractSpokenDialogue } from "./spoken-dialogue";

export const GOOGLE_VOICES = [
  "Zephyr", "Puck", "Charon", "Kore", "Fenrir", "Leda", "Orus", "Aoede",
  "Callirrhoe", "Autonoe", "Enceladus", "Iapetus", "Umbriel", "Algieba",
  "Despina", "Erinome", "Algenib", "Rasalgethi", "Laomedeia", "Achernar",
  "Alnilam", "Schedar", "Gacrux", "Pulcherrima", "Achird", "Zubenelgenubi",
  "Vindemiatrix", "Sadachbia", "Sadaltager", "Sulafat",
] as const;

export type VoiceOptions = {
  mode: "google" | "device";
  reading: "dialogue" | "full";
  voice: string;
  deviceVoice: string;
  rate: number;
  pitch: number;
  favorites: string[];
};
export const DEFAULT_VOICE_OPTIONS: VoiceOptions = {
  mode: "google", reading: "dialogue", voice: "Fenrir", deviceVoice: "default", rate: 1, pitch: 1,
  favorites: [],
};
export const VOICE_STORAGE_KEY = "lumen-voice-options";
export function isBrazilianVoice(lang: string) { return /^pt[-_]br$/i.test(lang); }
export function isGoogleVoice(value: unknown): value is string {
  return typeof value === "string" && GOOGLE_VOICES.some((v) => v === value);
}
export function normalizeVoiceOptions(value: Partial<VoiceOptions>): VoiceOptions {
  return {
    mode: value.mode === "device" ? "device" : "google",
    reading: value.reading === "full" ? "full" : "dialogue",
    voice: isGoogleVoice(value.voice) ? value.voice : "Fenrir",
    deviceVoice: typeof value.deviceVoice === "string" ? value.deviceVoice : "default",
    rate: typeof value.rate === "number" && Number.isFinite(value.rate) ? Math.max(0.5, Math.min(2, value.rate)) : 1,
    pitch: typeof value.pitch === "number" && Number.isFinite(value.pitch) ? Math.max(0.5, Math.min(2, value.pitch)) : 1,
    favorites: Array.isArray(value.favorites)
      ? [...new Set(value.favorites.filter((v) => isGoogleVoice(v)))].slice(0, 12)
      : [],
  };
}
export type VoiceGender = "feminina" | "masculina";

/** Timbres conforme a documentação das vozes pré-construídas do Gemini TTS. */
export const VOICE_TRAITS: Record<string, { gender: VoiceGender; timbre: string }> = {
  Zephyr: { gender: "feminina", timbre: "Voz fina e brilhante" },
  Kore: { gender: "feminina", timbre: "Voz média e firme" },
  Aoede: { gender: "feminina", timbre: "Voz leve e solta" },
  Leda: { gender: "feminina", timbre: "Voz jovem e aérea" },
  Callirrhoe: { gender: "feminina", timbre: "Voz calma e suave" },
  Autonoe: { gender: "feminina", timbre: "Voz brilhante e otimista" },
  Despina: { gender: "feminina", timbre: "Voz aveludada" },
  Erinome: { gender: "feminina", timbre: "Voz limpa e nítida" },
  Laomedeia: { gender: "feminina", timbre: "Voz animada e média" },
  Achernar: { gender: "feminina", timbre: "Voz suave e fina" },
  Gacrux: { gender: "feminina", timbre: "Voz madura e grave" },
  Pulcherrima: { gender: "feminina", timbre: "Voz firme e presente" },
  Sulafat: { gender: "feminina", timbre: "Voz quente e média" },
  Puck: { gender: "masculina", timbre: "Voz animada e média" },
  Charon: { gender: "masculina", timbre: "Voz informativa e grave" },
  Fenrir: { gender: "masculina", timbre: "Voz empolgada e média" },
  Orus: { gender: "masculina", timbre: "Voz firme e média" },
  Enceladus: { gender: "masculina", timbre: "Voz soproso e média" },
  Iapetus: { gender: "masculina", timbre: "Voz clara e média" },
  Umbriel: { gender: "masculina", timbre: "Voz calma e agradável" },
  Algieba: { gender: "masculina", timbre: "Voz aveludada e média" },
  Algenib: { gender: "masculina", timbre: "Voz raspada e grossa" },
  Rasalgethi: { gender: "masculina", timbre: "Voz informativa e grave" },
  Achird: { gender: "masculina", timbre: "Voz amigável e média" },
  Zubenelgenubi: { gender: "masculina", timbre: "Voz descontraída e grave" },
  Vindemiatrix: { gender: "masculina", timbre: "Voz gentil e suave" },
  Sadachbia: { gender: "masculina", timbre: "Voz vivaz e média" },
  Sadaltager: { gender: "masculina", timbre: "Voz sábia e grave" },
};

export function voiceGender(voice: string): VoiceGender {
  return VOICE_TRAITS[voice]?.gender ?? "feminina";
}

export function readingText(text: string, reading: VoiceOptions["reading"]) {
  return reading === "dialogue" ? extractSpokenDialogue(text) : text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_#`>~]/g, "").replace(/\s+/g, " ").trim();
}
/** Generate long scenes one bounded block at a time; never truncate the rest. */
export function splitSpeech(text: string, max = 350): string[] {
  const chunks: string[] = [];
  let rest = text.trim();
  while (rest.length > max) {
    const window = rest.slice(0, max + 1);
    const punctuation = [...window.matchAll(/[.!?;]\s/g)].at(-1)?.index;
    const space = window.lastIndexOf(" ");
    const cut = punctuation !== undefined && punctuation > max / 3 ? punctuation + 1 : space > 0 ? space : max;
    chunks.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

/** Sentence-level speech for the device voice: pause = cancel + resume from the pending sentence. */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?…\n])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);
}