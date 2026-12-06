import { useEffect, useSyncExternalStore } from "react";
import {
  activeTheme,
  APPEARANCE_KEY,
  DEFAULT_APPEARANCE,
  normalizeAppearance,
  ORIGINAL_APPEARANCE,
  type Appearance,
} from "@/lib/appearance";
import { getThemeWallpaperUrl } from "@/lib/theme-wallpapers";

let snapshot = DEFAULT_APPEARANCE;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const notify = () => listeners.forEach((listener) => listener());

export function updateAppearance(patch: Partial<Appearance>) {
  snapshot = normalizeAppearance({ ...snapshot, ...patch });

  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify(snapshot));
  } catch {
    // Keep the current in-memory preference when browser storage is unavailable.
  }

  applyAppearance();
  notify();
}

export function restoreAppearance() {
  updateAppearance(ORIGINAL_APPEARANCE);
}

function applyAppearance() {
  const root = document.documentElement;
  const theme = activeTheme(snapshot, new Date());

  root.dataset["appearance"] = theme;
  root.dataset["mode"] = snapshot.mode;
  root.dataset["comfort"] = snapshot.comfortMode ? "true" : "false";
  root.dataset["midnight"] = snapshot.midnightMode ? "true" : "false";
  root.dataset["readingFont"] = snapshot.font;
  root.dataset["bubbles"] = snapshot.bubbles;
  root.style.setProperty("--reading-size", `${snapshot.textSize}px`);
  root.style.setProperty("--comfort-opacity", `${(snapshot.comfortIntensity ?? 40) / 100}`);
  root.style.setProperty(
    "--theme-wallpaper",
    `url("${getThemeWallpaperUrl(theme, snapshot.mode, snapshot.midnightMode)}")`,
  );
}

export function useAppearance() {
  return useSyncExternalStore(subscribe, () => snapshot, () => DEFAULT_APPEARANCE);
}

export function AppearanceSync() {
  useEffect(() => {
    function load() {
      try {
        const stored = localStorage.getItem(APPEARANCE_KEY);
        snapshot = stored ? normalizeAppearance(JSON.parse(stored)) : DEFAULT_APPEARANCE;
      } catch {
        snapshot = DEFAULT_APPEARANCE;
      }

      applyAppearance();
      notify();
    }

    load();

    const onStorage = (event: StorageEvent) => {
      if (event.key === APPEARANCE_KEY || event.key === null) load();
    };

    const timer = window.setInterval(applyAppearance, 60_000);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", applyAppearance);

    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", applyAppearance);
    };
  }, []);

  return null;
}
