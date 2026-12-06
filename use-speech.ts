import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { isBrazilianVoice, readingText, splitSpeech, type VoiceOptions } from "@/lib/voice-options";
import { speechAction, VoiceCache, VoiceKeyRotation, VoiceSession } from "@/lib/voice-session";

export type SpeechState = {
  id: string | null;
  phase: "idle" | "loading" | "playing" | "paused";
  chunk: number;
  total: number;
  source: "google" | "device";
};

const IDLE: SpeechState = { id: null, phase: "idle", chunk: 0, total: 0, source: "google" };

function findDeviceVoice(preferredVoice: string): SpeechSynthesisVoice | null {
  const voices =
    window.speechSynthesis?.getVoices().filter((voice) => isBrazilianVoice(voice.lang)) ?? [];
  if (preferredVoice !== "default") {
    const preferred = voices.find((voice) => voice.voiceURI === preferredVoice);
    if (preferred) return preferred;
  }
  return voices[0] ?? null;
}

function waitForDeviceVoice(
  preferredVoice: string,
  signal: AbortSignal,
  timeoutMs = 1800,
): Promise<SpeechSynthesisVoice | null> {
  const synth = window.speechSynthesis;
  if (!synth || signal.aborted) return Promise.resolve(null);
  const current = findDeviceVoice(preferredVoice);
  if (current) return Promise.resolve(current);

  return new Promise((resolve) => {
    let settled = false;
    let timer = 0;
    const finish = (voice: SpeechSynthesisVoice | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      synth.removeEventListener("voiceschanged", checkVoices);
      signal.removeEventListener("abort", onAbort);
      resolve(voice);
    };
    const checkVoices = () => {
      const voice = findDeviceVoice(preferredVoice);
      if (voice) finish(voice);
    };
    const onAbort = () => finish(null);
    synth.addEventListener("voiceschanged", checkVoices);
    signal.addEventListener("abort", onAbort, { once: true });
    timer = window.setTimeout(() => finish(findDeviceVoice(preferredVoice)), timeoutMs);
    checkVoices();
  });
}

export function useSpeech(keys: string, options: VoiceOptions) {
  const [state, setState] = useState<SpeechState>(IDLE);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeDeviceUtterance = useRef<SpeechSynthesisUtterance | null>(null);
  const recoverDevicePlayback = useRef<((kind: "restart" | "cancel") => void) | null>(null);
  const activeSessionCheck = useRef<(() => boolean) | null>(null);
  const deviceResumeTimer = useRef<number | null>(null);
  const session = useRef(new VoiceSession());
  const cache = useRef(new VoiceCache());
  const keyRotation = useRef(new VoiceKeyRotation());
  const release = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    session.current.cancel();
    activeSessionCheck.current = null;
    if (deviceResumeTimer.current !== null) {
      window.clearTimeout(deviceResumeTimer.current);
      deviceResumeTimer.current = null;
    }
    recoverDevicePlayback.current?.("cancel");
    recoverDevicePlayback.current = null;
    release.current?.();
    release.current = null;
    audioRef.current?.pause();
    audioRef.current = null;
    activeDeviceUtterance.current = null;
    window.speechSynthesis?.cancel();
    setState(IDLE);
  }, []);

  useEffect(() => {
    stop();
    return stop;
  }, [options, stop]);

  useEffect(() => {
    keyRotation.current.reset();
    stop();
  }, [keys, stop]);

  async function speak(id: string, raw: string, override?: VoiceOptions["reading"]) {
    stop();
    const text = readingText(raw, override ?? options.reading);
    if (!text) {
      toast.message("Esta mensagem não tem falas entre aspas para ouvir.");
      return;
    }

    const ticket = session.current.start();
    activeSessionCheck.current = ticket.current;

    async function device(remainingText: string): Promise<boolean> {
      const synth = window.speechSynthesis;
      if (!synth || typeof SpeechSynthesisUtterance === "undefined") return false;
      const voice = await waitForDeviceVoice(options.deviceVoice, ticket.signal);
      if (!voice || !ticket.current()) return false;
      const chunks = splitSpeech(remainingText, 260);
      synth.cancel();

      for (let index = 0; index < chunks.length; index++) {
        const chunk = chunks[index];
        if (!chunk || !ticket.current()) return false;
        let remaining = chunk;
        let recoveryAttempts = 0;

        while (remaining && ticket.current()) {
          const result = await new Promise<"done" | "error" | "cancel" | { restartAt: number }>(
            (resolve) => {
              const utterance = new SpeechSynthesisUtterance(remaining);
              let lastBoundary = 0;
              let settled = false;
              activeDeviceUtterance.current = utterance;
              utterance.lang = "pt-BR";
              utterance.voice = voice;
              utterance.rate = options.rate;
              utterance.pitch = options.pitch;

              const finish = (
                value: "done" | "error" | "cancel" | { restartAt: number },
              ) => {
                if (settled) return;
                settled = true;
                utterance.onend = null;
                utterance.onerror = null;
                utterance.onboundary = null;
                utterance.onpause = null;
                utterance.onresume = null;
                if (activeDeviceUtterance.current === utterance) {
                  activeDeviceUtterance.current = null;
                }
                if (recoverDevicePlayback.current) recoverDevicePlayback.current = null;
                resolve(value);
              };

              recoverDevicePlayback.current = (kind) => {
                finish(kind === "cancel" ? "cancel" : { restartAt: lastBoundary });
              };
              utterance.onboundary = (event) => {
                if (typeof event.charIndex === "number") {
                  const length = typeof event.charLength === "number" ? event.charLength : 0;
                  lastBoundary = Math.min(
                    remaining.length,
                    Math.max(lastBoundary, event.charIndex + length),
                  );
                }
              };
              utterance.onend = () => finish("done");
              utterance.onerror = (event) => {
                if (
                  ticket.current() &&
                  (event.error === "interrupted" || event.error === "canceled")
                ) {
                  finish({ restartAt: lastBoundary });
                } else {
                  finish(ticket.current() ? "error" : "cancel");
                }
              };
              utterance.onpause = () => {
                if (ticket.current()) {
                  setState({
                    id,
                    phase: "paused",
                    chunk: index + 1,
                    total: chunks.length,
                    source: "device",
                  });
                }
              };
              utterance.onresume = () => {
                if (ticket.current()) {
                  setState({
                    id,
                    phase: "playing",
                    chunk: index + 1,
                    total: chunks.length,
                    source: "device",
                  });
                }
              };

              setState({
                id,
                phase: "playing",
                chunk: index + 1,
                total: chunks.length,
                source: "device",
              });
              try {
                synth.speak(utterance);
              } catch {
                finish("error");
              }
            },
          );

          if (!ticket.current() || result === "cancel") return false;
          if (result === "error") return false;
          if (result === "done") break;
          recoveryAttempts += 1;
          if (recoveryAttempts > 2) return false;
          const nextOffset = Math.max(0, Math.min(remaining.length, result.restartAt));
          if (nextOffset === 0 && recoveryAttempts > 1) return false;
          if (nextOffset > 0) recoveryAttempts = 0;
          remaining = remaining.slice(nextOffset).trimStart();
        }
      }

      if (ticket.current()) setState(IDLE);
      return true;
    }

    if (options.mode === "device" || !keys.trim()) {
      setState({ id, phase: "loading", chunk: 1, total: 1, source: "device" });
      let played = false;
      try {
        played = await device(text);
      } catch {
        played = false;
      }
      if (!played && ticket.current()) {
        setState(IDLE);
        toast.error(
          "Não encontrei uma voz em português do Brasil no navegador. Ative uma voz pt-BR no aparelho ou escolha Google em Voz e leitura.",
        );
      }
      return;
    }

    const chunks = splitSpeech(text);

    async function loadChunk(chunk: string): Promise<Blob> {
      const cacheKey = JSON.stringify([options.voice, chunk]);
      const cached = cache.current.get(cacheKey);
      if (cached) return cached;

      const count = new Set(keys.split(/[\s,;]+/).filter(Boolean)).size;
      const keyPositions = keyRotation.current.select(count);
      if (!keyPositions.length) throw new Error("As chaves estão temporariamente sem cota.");

      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: chunk, keys, voice: options.voice, keyPositions }),
        signal: AbortSignal.any([ticket.signal, AbortSignal.timeout(28_000)]),
      });

      if (!ticket.current()) {
        await response.body?.cancel();
        throw new Error("Cancelado");
      }

      const failures = (response.headers.get("X-TTS-Failed-Indices") ?? "")
        .split(",")
        .filter(Boolean)
        .map(Number);
      keyRotation.current.failed(failures);

      if (!response.ok) {
        const status = response.status;
        await response.body?.cancel();
        throw new Error(`Google TTS respondeu com HTTP ${status}.`);
      }

      const blob = await response.blob();
      if (!ticket.current()) throw new Error("Cancelado");
      const selected = response.headers.get("X-TTS-Key-Index");
      if (selected !== null) keyRotation.current.succeeded(Number(selected));
      cache.current.put(cacheKey, blob);
      return blob;
    }

    let prepared: Promise<Blob | null> | null = null;

    for (let index = 0; index < chunks.length; index++) {
      const chunk = chunks[index];
      if (!chunk || !ticket.current()) return;
      setState({ id, phase: "loading", chunk: index + 1, total: chunks.length, source: "google" });

      try {
        const blob = prepared ? await prepared : await loadChunk(chunk);
        prepared = null;
        if (!blob || !ticket.current()) return;

        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.preload = "auto";
        audio.playbackRate = options.rate;
        audioRef.current = audio;

        const finished = new Promise<boolean>((resolve, reject) => {
          let released = false;
          const cleanup = () => {
            if (released) return;
            released = true;
            audio.onended = null;
            audio.onerror = null;
            audio.onpause = null;
            audio.onplay = null;
            URL.revokeObjectURL(url);
          };

          release.current = () => {
            cleanup();
            resolve(false);
          };
          audio.onended = () => {
            cleanup();
            resolve(true);
          };
          audio.onerror = () => {
            cleanup();
            reject(new Error("O navegador não conseguiu decodificar ou tocar o áudio recebido."));
          };
          audio.onpause = () => {
            if (ticket.current() && !audio.ended) {
              setState({ id, phase: "paused", chunk: index + 1, total: chunks.length, source: "google" });
            }
          };
          audio.onplay = () => {
            if (ticket.current()) {
              setState({ id, phase: "playing", chunk: index + 1, total: chunks.length, source: "google" });
            }
          };
        });

        const completion = finished.catch((error: unknown) => {
          throw error instanceof Error ? error : new Error("Falha ao reproduzir áudio.");
        });
        await audio.play();
        if (!ticket.current()) return;
        setState({ id, phase: "playing", chunk: index + 1, total: chunks.length, source: "google" });

        const next = chunks[index + 1];
        if (next && ticket.current()) prepared = loadChunk(next).catch(() => null);

        const completed = await completion;
        if (!completed) {
          if (ticket.current()) {
            stop();
            toast.error("A reprodução foi interrompida. Toque em ouvir para começar novamente.");
          }
          return;
        }

        release.current = null;
        audioRef.current = null;
      } catch (error) {
        if (!ticket.current()) return;
        release.current?.();
        release.current = null;
        audioRef.current?.pause();
        audioRef.current = null;

        let playedOnDevice = false;
        try {
          playedOnDevice = await device(chunks.slice(index).join(" "));
        } catch {
          playedOnDevice = false;
        }
        if (playedOnDevice) {
          toast.message("O Google TTS falhou; continuando com a voz pt-BR do aparelho.");
        } else if (ticket.current()) {
          setState(IDLE);
          const reason = error instanceof Error ? error.message : "Falha desconhecida.";
          toast.error(
            `${reason} A voz do aparelho também não está disponível. Confira a chave/cota gratuita do Gemini e as vozes pt-BR do navegador.`,
          );
        }
        return;
      }
    }

    if (ticket.current()) setState(IDLE);
  }

  function ticketIsCurrent() {
    return activeSessionCheck.current?.() ?? false;
  }

  function togglePause() {
    if (state.phase === "loading") {
      stop();
      return;
    }

    if (state.phase === "paused") {
      if (state.source === "device") {
        const synth = window.speechSynthesis;
        if (!synth) return;
        synth.resume();
        setState((current) => ({ ...current, phase: "playing" }));
        if (deviceResumeTimer.current !== null) window.clearTimeout(deviceResumeTimer.current);
        deviceResumeTimer.current = window.setTimeout(() => {
          deviceResumeTimer.current = null;
          if (activeDeviceUtterance.current && (!synth.speaking || synth.paused) && ticketIsCurrent()) {
            recoverDevicePlayback.current?.("restart");
            synth.cancel();
            synth.resume();
          }
        }, 650);
        return;
      }

      const audio = audioRef.current;
      if (!audio) {
        toast.error("O áudio não está pronto para continuar. Tente ouvir a mensagem novamente.");
        return;
      }
      void audio.play().then(
        () => setState((current) => ({ ...current, phase: "playing" })),
        () => {
          stop();
          toast.error("O navegador não conseguiu retomar o áudio. Tente reproduzir novamente.");
        },
      );
      return;
    }

    if (state.phase === "playing") {
      if (state.source === "device") {
        window.speechSynthesis?.pause();
      } else {
        audioRef.current?.pause();
      }
      setState((current) => ({ ...current, phase: "paused" }));
    }
  }

  function activate(id: string, raw: string) {
    const action = speechAction(state.id === id, state.phase);
    if (action === "start") void speak(id, raw);
    else if (action === "cancel") stop();
    else togglePause();
  }

  return { state, audioRef, speak, stop, togglePause, activate };
}
