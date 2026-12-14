# Audit prompt

One read-only audit pass for an outside coding agent (for example OpenAI Codex). Run it on a fresh clone of this
repository and bring the report back for checking before anything is changed. The main repository
(TuriusX/Quest-Compendium) has its own five passes in `docs/audit/PROMPTS.md`.

```
You are auditing the Quest Compendium Steam Deck plugin. Read AGENTS.md first: it describes the parts of the plugin and
lists deliberate decisions that are not bugs. Read the code you report on; don't guess from file names.

This is a read-only audit. Do not change any files, open pull requests, publish releases, or call the live server.
You may run `pnpm install --frozen-lockfile`, `pnpm run typecheck`, `pnpm run build`, `python3 -m py_compile main.py`
and the tests in tests/.

Look for, in this order:
1. Security: what the backend (main.py) can be made to do by a web page in the Guides tab, by the server's replies,
   or by another program on the Deck. In particular fetch_page and fetch_json (are local and private addresses really
   refused, including through redirects and DNS?), every subprocess call (can any argument come from outside?), how
   sign-in tokens are stored, refreshed and sent, TLS verification, and files written outside the plugin's own folders.
2. Battery and performance: anything that keeps running while the Quick Access menu is closed, polling loops, large
   images or audio held in memory, work repeated on every render in src/components/QuickAccessPanel.tsx.
3. Bugs a player would notice: stuck "thinking" states, lost answers or conversations, the wrong game detected,
   recording that never stops, errors shown as blank panels, sync with the player's account (accountSync.ts), and what
   happens when the network drops or the server returns an error.
4. Tests: important paths with no tests (sign-in and token refresh, asking, account sync, game detection), and one or
   two specific tests for each gap.

Report format, one entry per finding, ranked most severe first, at most 15 findings:
- Title (one line)
- Severity: critical / high / medium / low
- Where: file path and line number(s)
- What goes wrong: a concrete scenario (inputs or state -> wrong result), not a general concern
- Evidence: the code that causes it, quoted briefly
- Suggested fix: the smallest change that fixes it
- Confidence: high / medium / low

Leave out anything you can't tie to a concrete failure, style preferences, and anything AGENTS.md lists as deliberate
(unless you can show it causes a real failure). "Nothing serious found" is an acceptable result. End with a short list
of what you looked at and what you didn't get to.
```
