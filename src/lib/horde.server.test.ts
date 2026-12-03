import { expect, it, vi } from "vitest";
import { hordeFetch } from "./horde.server";
it("discovers a real community model and caps output to its advertised limit", async () => {
  let sent: { model: string; max_tokens: number } | null = null;
  const transport: typeof fetch = async (_input, init) => {
    if (!init?.body) return Response.json({ data: [{ id: "koboldcpp/online", context_length: 4096, top_provider: { max_completion_tokens: 512 }, x_horde: { workers: 1, queued: 2 } }] });
    sent = JSON.parse(String(init.body));
    return new Response("ok");
  };
  const response = await hordeFetch("https://oai.aihorde.net/v1/chat/completions", { method: "POST", body: JSON.stringify({ model: "koboldcpp", max_tokens: 8192, messages: [{ role: "user", content: "Olá" }] }) }, transport);
  expect(response.status).toBe(200);
  expect(sent).toMatchObject({ model: "koboldcpp/online", max_tokens: 512 });
});
it("reports unavailable workers without submitting a generation", async () => {
  const transport = vi.fn<typeof fetch>(async () => Response.json({ data: [] }));
  await expect(hordeFetch("https://oai.aihorde.net/v1/chat/completions", { body: "{}" }, transport)).rejects.toThrow("Nenhum modelo");
  expect(transport).toHaveBeenCalledTimes(1);
});
