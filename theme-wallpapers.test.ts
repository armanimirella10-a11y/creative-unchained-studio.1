import { describe, expect, it } from "vitest";
import { THEMES } from "./appearance";
import { getThemeWallpaperInfo, getThemeWallpaperUrl, THEME_WALLPAPERS } from "./theme-wallpapers";

describe("anime theme wallpapers", () => {
  it("provides a distinct curated scene for every theme", () => {
    const themeIds = THEMES.map((theme) => theme.id);
    expect(Object.keys(THEME_WALLPAPERS).sort()).toEqual([...themeIds].sort());
    expect(new Set(themeIds.map((id) => getThemeWallpaperInfo(id).scene)).size).toBe(30);
  });

  it("uses the right time-of-day image for each mode", () => {
    expect(getThemeWallpaperUrl("vaporwave", "original")).toContain("bg-176/sunset-1920.jpg");
    expect(getThemeWallpaperUrl("vaporwave", "light")).toContain("bg-176/day-1920.jpg");
    expect(getThemeWallpaperUrl("vaporwave", "dark")).toContain("bg-176/night-1920.jpg");
    expect(getThemeWallpaperUrl("vaporwave", "light", true)).toContain("bg-176/night-1920.jpg");
  });

  it("uses secure, permanent AniBG image URLs", () => {
    for (const theme of THEMES) {
      expect(getThemeWallpaperUrl(theme.id, "original")).toMatch(
        /^https:\/\/anibg\.com\/i\/s\/bg-\d+\/(day|sunset|night)-1920\.jpg$/,
      );
    }
  });
});
