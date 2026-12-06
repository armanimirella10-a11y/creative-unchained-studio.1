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
  it.each(THEMES)("preserves $id and reading choices when switching light/dark", ({ id }) => {
    const original = {
      ...selectTheme(DEFAULT_APPEARANCE, id),
      comfortMode: true,
      comfortIntensity: 75,
    };
    const dark = selectMode(original, "dark");
    expect(dark).toEqual({ ...original, mode: "dark" });
    expect(normalizeAppearance(dark)).toEqual(dark);
    expect(selectMode(dark, "light")).toEqual({ ...original, mode: "light" });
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
  it("restores the native mode without automatic overrides", () => {
    expect(activeTheme(ORIGINAL_APPEARANCE, new Date(2026, 11, 25))).toBe("original");
    expect(ORIGINAL_APPEARANCE.mode).toBe("original");
    expect(ORIGINAL_APPEARANCE.font).toBe("original");
    expect(ORIGINAL_APPEARANCE.bubbles).toBe("original");
  });
  it("keeps Original, Claro and Escuro as independent appearance modes", () => {
    const native = selectMode(DEFAULT_APPEARANCE, "original");
    const light = selectMode(native, "light");
    const dark = selectMode(native, "dark");
    expect(native.mode).toBe("original");
    expect(light.mode).toBe("light");
    expect(dark.mode).toBe("dark");
    expect(selectMode(dark, "original")).toEqual(native);
  });
  it("keeps eye comfort and midnight settings independent", () => {
    const preferences = normalizeAppearance({
      ...DEFAULT_APPEARANCE,
      comfortMode: true,
      midnightMode: true,
    });
    expect(preferences.comfortMode).toBe(true);
    expect(preferences.midnightMode).toBe(true);
    expect(normalizeAppearance({ ...preferences, midnightMode: false }).comfortMode).toBe(true);
  });
  it("migrates old saved preferences without inventing midnight mode", () => {
    const oldPreferences = normalizeAppearance({ theme: "y2k", mode: "light", comfortMode: true });
    expect(oldPreferences.mode).toBe("light");
    expect(oldPreferences.comfortMode).toBe(true);
    expect(oldPreferences.midnightMode).toBe(false);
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
