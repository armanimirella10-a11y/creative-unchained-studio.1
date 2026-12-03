import { expect, it } from "vitest";
import { communityKey } from "./chat-fallback";
it("enables the anonymous community reserve by default", () => { expect(communityKey(null, null)).toBe("0000000000"); });
it("respects an explicit opt-out", () => { expect(communityKey("0", "custom")).toBe(""); });
it("uses the configured community key", () => { expect(communityKey("1", " custom ")).toBe("custom"); });
