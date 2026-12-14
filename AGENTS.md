# Notes for AI agents working in this repository

This is the Steam Deck plugin for Quest Compendium, an AI game companion: players ask about the game they're playing
(typed, spoken, or with a screenshot) from the Deck's Quick Access menu. It is a [Decky Loader](https://decky.xyz)
plugin. The server, the Windows app and the web app are in the main repository,
[TuriusX/Quest-Compendium](https://github.com/TuriusX/Quest-Compendium) (see its AGENTS.md); this plugin is a client
of the same server and the same player accounts.

## The parts and where they live

| Part | Where | Notes |
|---|---|---|
| Backend | `main.py` | Python, run by Decky Loader. The frontend calls its `async def` methods on `Plugin`. It talks to the Quest Compendium server over HTTPS (`_http`, `_bearer`), keeps settings and sign-in tokens in `settings.json` in Decky's settings folder, takes screenshots, records the microphone, works out the running game (Steam, emulators through `/proc`, streaming apps), reads Steam's local files for achievements, and fetches pages for the Guides tab. |
| Frontend | `src/` | TypeScript + React with `@decky/ui` / `@decky/api`, built by Rollup into `dist/index.js`. `src/index.tsx` is the entry, `src/components/QuickAccessPanel.tsx` the main panel, `src/api.ts` the calls to the backend, `src/browser.ts` / `src/guideBrowser.ts` the Guides tab. |
| Languages | `src/i18n.ts`, `src/locales.generated.ts` | Nine languages; new player-facing strings need all of them. |
| Tests | `tests/` | Python tests (`test_*.py`, with fakes for Decky in `tests/fakes/`) and TypeScript tests (`*.test.ts`, with a fake server in `tests/harness.ts`). |
| Release | `.github/workflows/release.yml`, `scripts/package.py` | A `v*` tag builds and attaches `quest-compendium-decky.zip`. `CHANGELOG.md` holds the notes. |

## Checks

```
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm run build
python3 -m py_compile main.py
python3 tests/test_voice.py      # and the other tests/test_*.py files
```

CI (`.github/workflows/ci.yml`) runs the type check, the build and four of the Python tests. `tests/test_backend.py`
and `tests/test_tls.py` need Linux tools (they start local servers and use system certificates) and may fail
elsewhere; say so rather than working around it. None of the checks need keys.

## Deliberate decisions (don't "fix" these; you may question them, with evidence)

- **Comments cite owner decisions by date** ("owner, Dec 13 2026: ..."). Keep them.
- **Guests:** a new install gets a random `guest_deck_...` id so it works before signing in; linking an account is by
  QR code (`start_link` / `poll_link`). The server enforces the limits.
- **TLS verification stays on.** `_make_ssl_context` picks a CA bundle because Decky's bundled Python has no usable
  trust store; never turn verification off.
- **Idle when the menu is closed:** polling and background work stop when the Quick Access menu is closed, to save
  battery. Don't add timers that run while it's closed.
- **One question tab** (`src/oneTab.ts`): Quick and Full are one Ask tab; the server decides how to answer.
- **The Guides tab blocks ads** (`guide_adblock`) and identifies itself honestly to wikis (its own User-Agent).
- **No spoiler handling, warnings or blurring.**
- **Every feature must work for a game with no guide.**
- **Holiday code freeze, Dec 20 2026 – Jan 2 2027:** fixes only.

## Rules for agents

- Never print, log or commit tokens or other secrets; `settings.json` holds sign-in tokens and is written readable by
  the owner only.
- Don't run anything that calls the live server with a real account, spends money, or publishes a release, unless the
  owner asked for it.
- Prefer small, reviewable changes, one topic at a time, with a test where the logic allows one.
