import { describe, expect, it } from "vitest";
import {
  activeTheme,
  carnivalDate,
  DEFAULT_APPEARANCE,
  normalizeAppearance,
  ORIGINAL_APPEARANCE,
  seasonalTheme,
  selectTheme,
  selectMode,
  THEMES,
} from "./appearance";
describe("appearance preferences", () => {
  it.each(THEMES)("preserves $id and reading choices across all three appearance modes", ({ id }) => {
    const original = {
      ...selectTheme(DEFAULT_APPEARANCE, id),
      comfortMode: true,
      comfortIntensity: 75,
    };
    const dark = selectMode(original, "dark");
    expect(dark).toEqual({ ...original, mode: "dark" });
    expect(normalizeAppearance(dark)).toEqual(dark);
    expect(selectMode(dark, "light")).toEqual({ ...original, mode: "light" });
    expect(selectMode(dark, "original")).toEqual({ ...original, mode: "original" });
  });
  it("prefers Y2K outside commemorative periods", () => {
    expect(activeTheme(DEFAULT_APPEARANCE, new Date(2026, 7, 4))).toBe("y2k");
  });
  it("keeps Bloody Mary available all year and respects manual choice", () => {
    expect(THEMES.some((theme) => theme.id === "bloody")).toBe(true);
    expect(activeTheme(selectTheme(DEFAULT_APPEARANCE, "bloody"), new Date(2026, 11, 25))).toBe(
      "bloody",
    );
  });
  it("restores Original without automatic overrides", () => {
    expect(activeTheme(ORIGINAL_APPEARANCE, new Date(2026, 11, 25))).toBe("original");
    expect(ORIGINAL_APPEARANCE.mode).toBe("original");
    expect(ORIGINAL_APPEARANCE.font).toBe("original");
    expect(ORIGINAL_APPEARANCE.bubbles).toBe("original");
  });
  it("keeps Conforto ocular and Madrugada independent", () => {
    const both = normalizeAppearance({ ...DEFAULT_APPEARANCE, comfortMode: true, midnightMode: true });
    expect(both.comfortMode).toBe(true);
    expect(both.midnightMode).toBe(true);
    expect(normalizeAppearance({ ...both, midnightMode: false }).comfortMode).toBe(true);
  });
  it("migrates older preferences with Madrugada disabled", () => {
    const old = normalizeAppearance({ theme: "y2k", mode: "dark", comfortMode: true });
    expect(old.mode).toBe("dark");
    expect(old.comfortMode).toBe(true);
    expect(old.midnightMode).toBe(false);
  });
  it("recovers invalid stored preferences", () => {
    expect(normalizeAppearance(null)).toEqual(DEFAULT_APPEARANCE);
    expect(normalizeAppearance({ theme: "missing", font: "missing", textSize: Infinity })).toEqual(
      DEFAULT_APPEARANCE,
    );
  });
  it("activates Christmas during December", () => {
    expect(seasonalTheme(new Date(2026, 11, 1))).toBe("christmas");
    expect(seasonalTheme(new Date(2026, 11, 31))).toBe("christmas");
    expect(seasonalTheme(new Date(2027, 0, 1))).toBe(null);
  });
  it("activates Halloween from October 24 through 31", () => {
    expect(seasonalTheme(new Date(2026, 9, 23))).toBe(null);
    expect(seasonalTheme(new Date(2026, 9, 24))).toBe("bloody");
    expect(seasonalTheme(new Date(2026, 9, 31))).toBe("bloody");
    expect(seasonalTheme(new Date(2026, 10, 1))).toBe(null);
  });
  it("activates Festa Junina during June", () => {
    expect(seasonalTheme(new Date(2026, 5, 1))).toBe("june");
    expect(seasonalTheme(new Date(2026, 5, 30))).toBe("june");
    expect(seasonalTheme(new Date(2026, 6, 1))).toBe(null);
  });
  it("calculates moving Carnival dates and the Saturday–Wednesday window", () => {
    expect(carnivalDate(2026).getDate()).toBe(17);
    expect(carnivalDate(2026).getMonth()).toBe(1);
    expect(carnivalDate(2027).getDate()).toBe(9);
    expect(seasonalTheme(new Date(2026, 1, 13))).toBe(null);
    expect(seasonalTheme(new Date(2026, 1, 14))).toBe("carnival");
    expect(seasonalTheme(new Date(2026, 1, 18))).toBe("carnival");
    expect(seasonalTheme(new Date(2026, 1, 19))).toBe(null);
  });
});
