<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep TTS provider calls and audio decoding in `src/lib/tts.server.ts` with one recovery boundary per attempt, so transport/body failures return recoverable responses and can be regression-tested without the router.
- `/api/tts` must answer within `TTS_DEADLINE_MS` (25 s) and use non-5xx statuses (408/424) for provider failures; the chat then falls back to the device's pt-BR voice. Why: the preview/publish proxies return 504 for silent requests near 30 s.
- Route both voice paths through browser-safe reading selection, using `src/lib/spoken-dialogue.ts` for dialogue mode and cleaned full text only when explicitly selected; this preserves the user's reading choice.
- Keep playback cancellation and bounded session-only audio caching in the shared speech hook/session helpers, and persist voice preferences locally; this prevents late requests from overlapping and avoids unnecessary key usage without schema changes.
- Generate long speech sequentially in bounded chunks with one-block lookahead during playback and cap recovery at two calls per chunk; this reduces gaps without proxy timeouts or large key cascades.
- Use the supported TTS preview model with browser-session key-position rotation, reserving the next pair before requests and retaining successful positions; this reaches later keys without caching credentials or expanding retries.
- Size the fixed chat shell from visualViewport with a dynamic-height fallback and scroll only the message feed; this keeps controls and the composer accessible when mobile browser chrome or keyboards resize the viewport.
- Keep the generated `.env` (publishable backend URL/key only) tracked in git and out of `.gitignore`; the published build is made from the repository and the browser client breaks with "Missing Supabase environment variable(s)" without it.

- Track failed TTS key positions for a short session cooldown, never credentials; this skips known quota failures while keeping two calls per chunk.
- Use the shared community fallback selector in every chat generation path and respect explicit opt-out; new sessions get the anonymous reserve consistently.
- Discover live community models and cap fallback output/context to advertised capacity; generic model IDs fail and community workers have smaller limits.
- Use nullable chat deletion dates for recoverable trash, render trashed chats read-only, and guard permanent deletion by trash membership; this preserves history until explicit confirmation.
- Paginate chat and message reads with deterministic ordering; this avoids hiding saved history beyond the data API row limit.
- Keep appearance in a guarded browser-local external store and semantic CSS attributes, with only controls subscribing; theme changes must not rerender chat history or touch generation, persistence, or speech. Keep calendar selection pure and tested so automatic themes remain reversible.
- Give every appearance theme explicit light and dark semantic palettes and categorized metadata; inverse color mixing destroys contrast and theme identity.
- Message speech controls pause/resume the existing media object without canceling its session or lookahead; reserve cancellation for explicit stop or replacement.
