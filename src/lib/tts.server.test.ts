import { describe, expect, it, vi } from "vitest";
import { handleTtsRequest } from "./tts.server";

function request(body: unknown = { text: "Olá, tudo bem?", keys: "test-key" }) {
  return new Request("http://localhost/api/tts", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

function audioResponse() {
  return Response.json({ candidates: [{ content: { parts: [{ inlineData: { data: "AAA=" } }] } }] });
}

describe("TTS transport recovery", () => {
  it("sends the selected voice to Google in a single successful call", async () => {
    let calls = 0;
    let sentVoice = "";
    const provider: typeof fetch = async (_url, init) => {
      calls++;
      const body = JSON.parse(String(init?.body));
      sentVoice = body.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName;
      return audioResponse();
    };
    const response = await handleTtsRequest(request({ text: "Oi!", keys: "test-key", voice: "Sulafat" }), provider);
    expect(response.status).toBe(200);
    expect(sentVoice).toBe("Sulafat");
    expect(calls).toBe(1);
  });

  it("limits unsuccessful generation to two calls even with many keys", async () => {
    let calls = 0;
    const provider: typeof fetch = async () => { calls++; return new Response("quota", { status: 429 }); };
    const response = await handleTtsRequest(request({ text: "Oi!", keys: "one two three four five" }), provider);
    expect(response.status).toBe(424);
    expect(calls).toBe(2);
  });

  it("rejects unsupported voices without using a key", async () => {
    const provider = vi.fn<typeof fetch>();
    const response = await handleTtsRequest(request({ text: "Oi!", keys: "key", voice: "made-up" }), provider);
    expect(response.status).toBe(400);
    expect(provider).not.toHaveBeenCalled();
  });

  it("shares one deadline (under the proxy cut-off) across provider attempts", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const signals: (AbortSignal | null | undefined)[] = [];
    const provider: typeof fetch = async (_url, init) => {
      signals.push(init?.signal);
      if (signals.length === 1) throw new TypeError("fetch failed");
      return audioResponse();
    };
    try {
      const response = await handleTtsRequest(request(), provider);
      expect(response.status).toBe(200);
      expect(timeout).toHaveBeenCalledExactlyOnceWith(25_000);
      expect(signals).toHaveLength(2);
      expect(signals[0]).toBeInstanceOf(AbortSignal);
      expect(signals[0]).toBe(signals[1]);
    } finally {
      timeout.mockRestore();
    }
  });

  it("recovers after the provider connection fails", async () => {
    let calls = 0;
    const provider: typeof fetch = async () => {
      if (++calls === 1) throw new TypeError("fetch failed");
      return audioResponse();
    };
    const response = await handleTtsRequest(request(), provider);
    expect(calls).toBe(2);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("audio/wav");
    const wav = await response.arrayBuffer();
    expect(new TextDecoder().decode(wav.slice(0, 4))).toBe("RIFF");
    expect(wav.byteLength).toBe(46);
  });

  it("recovers when reading a successful response body fails", async () => {
    let calls = 0;
    const provider: typeof fetch = async () => {
      if (++calls > 1) return audioResponse();
      return new Response(new ReadableStream({
        start(controller) { controller.error(new TypeError("error reading a body from connection")); },
      }));
    };
    const response = await handleTtsRequest(request(), provider);
    expect(response.status).toBe(200);
    expect(calls).toBe(2);
  });

  it("returns a recoverable response instead of throwing if all connections fail", async () => {
    const provider: typeof fetch = async () => { throw new TypeError("fetch failed"); };
    const response = await handleTtsRequest(request(), provider);
    expect(response.status).toBe(424);
    expect(response.headers.get("Content-Type")).toContain("text/plain");
  });

  it("gives up with a recoverable non-5xx status when the shared deadline expires", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(AbortSignal.abort());
    let calls = 0;
    const provider: typeof fetch = async () => { calls++; return audioResponse(); };
    try {
      const response = await handleTtsRequest(request(), provider);
      expect(response.status).toBe(408);
      expect(calls).toBe(0);
    } finally {
      timeout.mockRestore();
    }
  });

  it("rejects malformed field types before contacting the provider", async () => {
    let calls = 0;
    const provider: typeof fetch = async () => { calls++; return audioResponse(); };
    const response = await handleTtsRequest(request({ text: 42, keys: {} }), provider);
    expect(response.status).toBe(400);
    expect(calls).toBe(0);
  });

  it("still reports a missing key without contacting the provider", async () => {
    let calls = 0;
    const provider: typeof fetch = async () => { calls++; return audioResponse(); };
    const response = await handleTtsRequest(request({ text: "Olá" }), provider);
    expect(response.status).toBe(400);
    expect(calls).toBe(0);
  });
});