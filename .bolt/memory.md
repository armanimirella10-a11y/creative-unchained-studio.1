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
- Modes: Original Lumen (neutral palette + translucent violet user bubble), Claro/Escuro, Conforto Ocular (soft sepia on background/text only; CSS filter, intensity slider), Madrugada / "Ultra-escuro" (true-black `#070709`-style background, translucent dark-gray bubbles, muted light-gray text `#d1d5db`, no decorative glows) — works on top of any theme.
- Themes have personality via per-theme typography (Scrapbook = handwritten, Editorial = typographic, Terminal/Cyberpunk = monospace, Vaporwave = futuristic, classic serif themes) plus distinct bubble styles and glows. All required Google Fonts must be loaded.
- CSS specificity: mode overrides (Madrugada, comfort) must out-rank theme blocks — theme rules previously won and suppressed Madrugada.
- Bubble styles: auto/original/rounded/pixel/minimal; pixel variant uses square corners, 2px borders, hard offset shadow, `image-rendering: pixelated`.
- Controls: quick palette button in chat header opens a drawer/popover (theme selector, light/dark, comfort, midnight, restore-original); full gallery + sliders in Settings; "Restaurar original" resets in one tap. All toggles reversible and persisted.
- Avoid: heavy full-screen yellow filters (kill contrast); wallpaper/background images are not applied over mode overrides.

## Decisions, constraints & rationale

- Device-voice pause/resume: never `synth.pause()` (Android bug freezes queue, `onend` never fires). Split text into sentences (`splitSentences` on `.!?…\n`), speak per-utterance, track `currentSentenceIndex`; pause = `synth.cancel()` + save index; resume = new utterance from saved sentence. Resume path must not reference functions out of scope at call time — it re-derives the resume continuation explicitly (fixed bug where retomar called a function no longer in scope, killing playback).
- Sentence playback uses a "ticket" ref to guard against stale `onend`/`onerror` callbacks after stop/switch.
- Google voice: single `Audio` instance; pause/resume via `audio.pause()`/`audio.play()` on same element. On HTTP 429/quota failure, fall back to device voice from current position.
- Prefetch/queue pattern: while one chunk plays, the next is generated in background. If background prefetch fails (e.g., quota), the player now retries generation immediately (trying other available keys) before falling back to device voice — previously it gave up with "O próximo trecho não foi gerado" after the first chunk.
- Madrugada as its own boolean key (`midnightMode`) that also forces dark mode; CSS token overrides under `[data-midnight="true"]` with specificity above theme blocks.
- Test suite: 125 tests, all passing; build verified after TTS resume/prefetch and theme/mode fixes.

## Open questions & assumptions

- Block-based playback promise handling may still deserve a cancellation guard if users switch controls mid-playback.
- Voices are assumed filtered to pt-BR (`isBrazilianVoice`); other locales untested.
- Whether automatic day/night rotation should also toggle midnightMode is undecided.
- Comfort filter intensity slider mapping (exact sepia/contrast values) may need user tuning feedback.
- Whether the immediate-retry on prefetch failure handles repeated quota exhaustion gracefully (rapid fallback loops to device voice) is untested in long sessions.