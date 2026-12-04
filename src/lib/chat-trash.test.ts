import { beforeEach, expect, it, vi } from "vitest";

const { chain, from } = vi.hoisted(() => {
  const chain: Record<string, ReturnType<typeof vi.fn>> = {};
  for (const method of ["update", "delete", "eq", "is", "not", "select", "order", "range", "single"]) {
    chain[method] = vi.fn();
  }
  return { chain, from: vi.fn() };
});
vi.mock("../integrations/supabase/client", () => ({ supabase: { from } }));
import { moveChatToTrash, restoreChat, permanentlyDeleteChat, loadChatMessages } from "./chat-trash";

beforeEach(() => {
  vi.clearAllMocks();
  from.mockReturnValue(chain);
  for (const method of Object.values(chain)) method.mockReturnValue(chain);
  chain["single"]?.mockResolvedValue({ data: { id: "scene" }, error: null });
});

it("moves a conversation to trash without deleting it or touching messages", async () => {
  await moveChatToTrash("scene");
  expect(from).toHaveBeenCalledWith("chats");
  expect(from).toHaveBeenCalledTimes(1);
  expect(chain["update"]).toHaveBeenCalledWith({ deleted_at: expect.any(String) });
  expect(chain["delete"]).not.toHaveBeenCalled();
  expect(chain["eq"]).toHaveBeenCalledWith("id", "scene");
});

it("restores by clearing the trash date without changing the saved history", async () => {
  await restoreChat("scene");
  expect(chain["update"]).toHaveBeenCalledWith({ deleted_at: null });
  expect(from).toHaveBeenCalledTimes(1);
  expect(chain["delete"]).not.toHaveBeenCalled();
});

it("only permanently deletes conversations already in trash", async () => {
  await permanentlyDeleteChat("scene");
  expect(chain["delete"]).toHaveBeenCalledTimes(1);
  expect(chain["not"]).toHaveBeenCalledWith("deleted_at", "is", null);
  expect(chain["eq"]).toHaveBeenCalledWith("id", "scene");
});

it("does not truncate saved history at the 1000-row data limit", async () => {
  const page = Array.from({ length: 1000 }, (_, id) => ({ id: String(id), content: "saved" }));
  chain["range"]?.mockResolvedValueOnce({ data: page, error: null })
    .mockResolvedValueOnce({ data: [{ id: "1000", content: "last" }], error: null });
  const messages = await loadChatMessages("scene");
  expect(messages).toHaveLength(1001);
  expect(messages[1000]?.content).toBe("last");
  expect(chain["range"]).toHaveBeenLastCalledWith(1000, 1999);
});

it("reports a save failure rather than silently treating it as success", async () => {
  chain["single"]?.mockResolvedValue({ data: null, error: new Error("connection lost") });
  await expect(moveChatToTrash("scene")).rejects.toThrow("connection lost");
});