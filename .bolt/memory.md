# Project memory

## Product intent & audience

- Chat app (Vite + React) with a TTS reading feature ("Voz e leitura") offering two audio sources: Google cloud voice (with quota limits, HTTP 429 fallback) and device voice.
- Audience appears to be Brazilian Portuguese users (pt-BR voice filtering, all UI copy in Portuguese).
- Users care about long reading sessions, including low-light usage (e.g., "quarto escuro"), so accessibility/comfort features are first-class.

## Brand personality & voice

- UI copy in friendly, plain Brazilian Portuguese (e.g., "Não foi possível retomar o áudio").
- Error toasts are conversational, not technical ("A voz do aparelho falhou nessa frase.").

## Visual design & UX direction

- Base aesthetic: classic Y2K retro (themes include Y2K/Fotos categories); themes grouped as Retrô, Afetivos, Sombrios, Sazonais.
- Appearance system driven by `src/lib/appearance.ts` (`Appearance` type: theme, mode light/dark, comfortMode, comfortIntensity, midnightMode, automatic, font, bubbles, textSize) and CSS variables in `src/styles.css` via `data-*` attributes on the document (`data-mode`, `data-comfort`, `data-midnight`, `data-bubbles`).
- Modes: Original Lumen (neutral palette + translucent violet user bubble), Claro/Escuro, Conforto Ocular (soft sepia on background/text only, not images; CSS filter, intensity slider), Madrugada (true-black `#070709`-style background, translucent dark-gray bubbles, muted light-gray text `#d1d5db`).
- Bubble styles: auto/original/rounded/pixel/minimal; pixel variant uses square corners, 2px borders, hard offset shadow, `image-rendering: pixelated`.
- Controls: quick palette button in chat header opens a drawer/popover (theme selector, light/dark, comfort, midnight, restore-original); full gallery + font-size and comfort-intensity sliders in Settings; "Restaurar original" resets to `ORIGINAL_APPEARANCE` in one tap. All toggles must be reversible and persisted.
- Deliberately avoided: heavy full-screen yellow filters (blur images, kill contrast); native `speechSynthesis.pause()` (freezes Android Chrome).

## Decisions, constraints & rationale

- Device-voice pause/resume: never use `synth.pause()` (Android bug freezes queue, `onend` never fires). Instead split text into sentences (`splitSentences` on `.!?…\n`), speak per-utterance, track `currentSentenceIndex`; pause = `synth.cancel()` + save index; resume = new utterance from saved sentence.
- Sentence playback uses a "ticket" ref to guard against stale `onend`/`onerror` callbacks after stop/switch.
- Google voice: keep single `Audio` instance; pause via `audio.pause()`, resume via `audio.play()` on same element (preserves position and listeners). On HTTP 429/quota failure, fall back to device voice resuming from current position without user re-play.
- Madrugada implemented as its own boolean key (`midnightMode`) that also forces dark mode; CSS overrides tokens (`--background`, `--card`, `--border`, `--chat-bubble-user/ai`, etc.) under `[data-midnight="true"]`.
- Removed stray pasted text (markdown artifact) that had corrupted `src/styles.css`.
- Existing test suite: 125 tests, all passing after changes; build verified.

## Open questions & assumptions

- Assumed Google audio pause/resume path was already correct and needed no changes; block-based playback promise handling may still deserve a cancellation guard if users switch controls mid-playback.
- Assumed voices are filtered to pt-BR (`isBrazilianVoice`); behavior for other languages/locales is untested.
- Whether automatic day/night rotation ("automatic: rotation by dates") should also toggle midnightMode is undecided.
- Comfort filter values (`sepia(0.22) contrast(0.95)` vs `sepia(0.25) saturate(0.9)`) — exact tuning of the intensity slider mapping may need user feedback.