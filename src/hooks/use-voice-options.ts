import { useEffect, useState } from "react";
import { DEFAULT_VOICE_OPTIONS, normalizeVoiceOptions, VOICE_STORAGE_KEY, type VoiceOptions } from "@/lib/voice-options";

export function useVoiceOptions() {
  const [options, setOptions] = useState(DEFAULT_VOICE_OPTIONS);
  useEffect(() => {
    function load() {
      try { setOptions(normalizeVoiceOptions(JSON.parse(localStorage.getItem(VOICE_STORAGE_KEY) ?? "{}"))); } catch { /* keep defaults */ }
    }
    load();
    window.addEventListener("lumen-voice-options", load);
    window.addEventListener("storage", load);
    return () => { window.removeEventListener("lumen-voice-options", load); window.removeEventListener("storage", load); };
  }, []);
  function update(patch: Partial<VoiceOptions>) {
    const next = normalizeVoiceOptions({ ...options, ...patch });
    setOptions(next);
    try { localStorage.setItem(VOICE_STORAGE_KEY, JSON.stringify(next)); } catch { /* session choice still works */ }
    window.dispatchEvent(new Event("lumen-voice-options"));
  }
  return { options, update };
}