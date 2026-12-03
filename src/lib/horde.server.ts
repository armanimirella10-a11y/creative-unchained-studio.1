/** Discover an actual online community model instead of requesting the nonexistent generic ID. */
export async function hordeFetch(input: RequestInfo | URL, init?: RequestInit, transport: typeof fetch = fetch): Promise<Response> {
  if (!init || typeof init.body !== "string") return transport(input, init);
  const modelsResponse = await transport("https://oai.aihorde.net/v1/models", { ...(init.signal ? { signal: init.signal } : {}) });
  if (!modelsResponse.ok) { await modelsResponse.body?.cancel(); throw new Error("A rede comunitária não conseguiu listar modelos."); }
  const listing = await modelsResponse.json() as { data?: { id?: string; context_length?: number; top_provider?: { max_completion_tokens?: number }; x_horde?: { workers?: number; queued?: number } }[] };
  const models = (listing.data ?? []).filter((m) => m.id && (m.x_horde?.workers ?? 0) > 0 && (m.context_length ?? 0) >= 4096);
  models.sort((a, b) => (a.x_horde?.queued ?? 0) / (a.x_horde?.workers ?? 1) - (b.x_horde?.queued ?? 0) / (b.x_horde?.workers ?? 1));
  const selected = models[0];
  if (!selected?.id) throw new Error("Nenhum modelo da rede comunitária disponível agora.");
  const body = JSON.parse(init.body) as { model: string; max_tokens?: number; max_completion_tokens?: number; messages?: { role: string; content: unknown }[]; stream_options?: unknown };
  body.model = selected.id;
  body.max_tokens = Math.min(body.max_tokens ?? body.max_completion_tokens ?? 512, selected.top_provider?.max_completion_tokens ?? 512, 1024);
  delete body.max_completion_tokens;
  delete body.stream_options;
  // Bound the fallback context, never the saved conversation.
  let budget = Math.max(2000, ((selected.context_length ?? 4096) - body.max_tokens) * 2);
  const system = body.messages?.find((m) => m.role === "system");
  const bounded: { role: string; content: unknown }[] = [];
  if (system && typeof system.content === "string") { const content = system.content.slice(0, Math.floor(budget / 2)); bounded.push({ role: "system", content }); budget -= content.length; }
  const recent: { role: string; content: unknown }[] = [];
  for (const message of [...(body.messages ?? [])].reverse()) {
    if (message.role === "system" || typeof message.content !== "string") continue;
    if (message.content.length > budget && recent.length) break;
    const content = message.content.slice(-budget); recent.unshift({ role: message.role, content }); budget -= content.length;
    if (budget <= 0) break;
  }
  body.messages = [...bounded, ...recent];
  return transport(input, { ...init, body: JSON.stringify(body) });
}
