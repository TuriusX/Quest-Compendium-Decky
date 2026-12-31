<p align="center">
  <a href="https://questcompendium.com/steam-deck/"><img src="docs/icon.svg" width="84" alt="Quest Compendium Steam Deck setup"></a>
</p>

<h1 align="center">Quest Compendium for Steam Deck</h1>

<p align="center">
  Ask about your game, share a screenshot and follow your next steps in Quick Access.
</p>

<p align="center">
  <strong><a href="https://questcompendium.com/steam-deck/">Setup&nbsp;guide</a></strong> ·
  <a href="#install">Copy&nbsp;install&nbsp;URL</a> ·
  <a href="#install-with-deckyhub">DeckyHub</a> ·
  <a href="https://github.com/TuriusX/Quest-Compendium-Decky/releases/latest/download/quest-compendium-decky.zip">Download&nbsp;ZIP</a> ·
  <a href="https://github.com/TuriusX/Quest-Compendium">Windows</a> ·
  <a href="https://quest-compendium-890629309063.us-east1.run.app/">Open&nbsp;web&nbsp;app</a>
</p>

<p align="center">
  <img src="docs/panel.jpg" width="49%" align="top" alt="Ask on Steam Deck with two editable Elden Ring questions and a free screenshot example">
  <img src="docs/answer.jpg" width="49%" align="top" alt="Quest Log showing one step complete and two remaining for the Whetstone Knife">
</p>

*Finding the Whetstone Knife in [Limgrave](https://questcompendium.com/guides/elden-ring/limgrave/). The gold Q opens your checklist without losing your place in Ask.*

[View the Ask panel](docs/ask.png) · [View the Quest Log](docs/quest-log.png)

## Install

Both methods install the same plugin. You’ll need [Decky Loader](https://decky.xyz/), Gaming Mode and an internet connection. Choose either option below.

### Copy and paste the install URL

1. In Gaming Mode, open Quick Access, then Decky and its settings cog.
2. Enable **Developer Mode**. Open **Developer** and select **Install Plugin from URL**.
3. Paste the following address and confirm.

```text
https://github.com/TuriusX/Quest-Compendium-Decky/releases/latest/download/quest-compendium-decky.zip
```

You can also [download the ZIP](https://github.com/TuriusX/Quest-Compendium-Decky/releases/latest/download/quest-compendium-decky.zip) and choose **Install Plugin from ZIP**.

### Install with DeckyHub

DeckyHub is an independent catalog. It installs the plugin from this repository’s [GitHub releases](https://github.com/TuriusX/Quest-Compendium-Decky/releases).

1. In **DeckyHub → Discover**, search for [Quest Compendium](https://deckyhub.com/plugins/quest-compendium-decky.html).
2. Choose the listing by **TuriusX** and select **Install**.

Start a game. Press **…** to open Quick Access, select the Decky plug icon and open **Quest Compendium**. For updates, use **Settings → Check for updates** in the plugin, repeat the URL install or use DeckyHub.

## Your first question in [1.0](https://github.com/TuriusX/Quest-Compendium-Decky/releases/latest)

- **Ask.** Choose a suggested question and edit it before sending, type your own or select **Speak**. Turn on **Include screenshot** for help with a map, menu or puzzle.
- **Try the example.** Select **See how screenshots work** in a new conversation. The illustration is built in. It costs no questions and never captures your screen.
- **Track the answer.** Select the gold **Q** below the game title to open the Quest Log. Press **A** to check or uncheck a step. Select the **Q** again to return to Ask or Guides.
- **Explore the area.** Once the app knows where you are, **Worth getting here** shows nearby items, spells and quests. Open a card for directions.

## More in Quick Access

Use the D-pad to review an answer and its sources. When a video is available, select **Watch** to play it full screen. **Guides** keeps up to three pages open and lets you save a favorite guide for each game.

Select an unfinished Steam achievement to ask how to unlock it. The plugin reads achievement data locally, so you can keep your Steam profile private. It can also identify games streamed through Moonlight, Chiaki, GeForce NOW and Xbox Cloud Gaming.

The plugin pauses background checks when Quick Access closes. Open **Settings → Performance check** to see how Steam is running on your device. The interface supports English, Spanish, Portuguese, German, French, Russian, Japanese, Korean and Chinese.

### Linking your account

You can start as a guest. To sync, open **Account → Link account**, scan the QR code with your phone, sign in with Google and confirm the code shown on your Deck.

## Free and Premium

| Plan | Questions per day |
| --- | --- |
| Guest, no sign-in | 3 |
| Free account | 5 |
| Premium · $4.99/month or $39.99/year | 25, with unused questions carrying over up to 100 |

One account works on Windows, Steam Deck and the web. Sign in to sync your playthrough and Quest Log across devices.
The monthly plan includes a seven-day free trial. [Compare plans](https://questcompendium.com/#pricing)

## Privacy

The illustrated example runs on your Deck. It never sends a question, screenshot or recording.

- **When you ask:** your question, the name of the running game, up to your last 10 conversation turns, and (if
  "Include screenshot" is on) one screenshot are sent to the Quest Compendium server, which forwards them to
  Google's Gemini API to produce the answer. The answer's picture or video is then looked up from the question and
  answer text (with the game's name: the running game, else the conversation's or the last one you played, which is
  remembered on your Deck).
- **When you press Watch:** the video plays from YouTube's privacy-enhanced player (youtube-nocookie.com).
- **When you open a source or wiki page:** the plugin downloads that page (only that page) to show it in its reader.
- **When you talk:** your recording, the name of the running game, your recent conversation and one screenshot of the
  game, which is only read when your words are about the screen.
- **When you open the panel:** a request checks your remaining daily answers (your guest ID or linked account only).
  If an answer has found where you are, the game's name and that place's name are sent to look up
  what's worth getting there (no screenshot, no question).
- **Stored on your Deck:** your settings, a random guest ID, and (if linked) sign-in tokens, in Decky's settings folder for
  this plugin, readable only by your user. Unlink from the Account section to remove the tokens.
- **As a guest:** your last 20 questions and answers about a game (up to 30 days, no screenshots) are kept there too, so
  they're still in the conversation after a restart. When you link an account they're saved to it and removed from that
  folder. Delete this playthrough removes a game's.
- **Usage counts.** A random installation ID lets the server count the first panel open, sign-in, game detected, question and return on a later day. These events include the plugin version, first-use date and whether the installation predates counting. They contain no questions, game titles, screenshots or audio. A linked account's sign-in token lets the server exclude owner and test installs.

The server's own data handling is described in the [Quest Compendium privacy policy](https://quest-compendium-890629309063.us-east1.run.app/privacy).

## Security and permissions

- **No root.** The plugin runs as your user (`plugin.json` asks for no flags).
- **HTTPS is always checked.** Every connection verifies the server's certificate, using the system's certificate
  bundle (or Python's own when that's missing). Certificate checking is never turned off.
- **System tools it runs:** `gamescopectl` (the screenshot), `ffmpeg` (shrinking the screenshot) and `pw-record` or
  `arecord` (hold to talk), only when you ask, talk or press Test screenshot. They run with the dynamic-loader
  variables (`LD_*`) removed, because Decky's own bundled libraries would otherwise be loaded into them; nothing is
  added to your system, startup files or services.
- **What it reads on your Deck:** the game layer's screenshot when you ask; for emulators, the running emulator's
  process name and the game file it opened (`/proc`), so it knows which game it is (only the name is sent). It never
  reads Steam login data, SSH keys or other secrets.
- **Release builds.** GitHub Actions builds the [release ZIP](https://github.com/TuriusX/Quest-Compendium-Decky/releases/latest) from [the tagged source](https://github.com/TuriusX/Quest-Compendium-Decky/tags).

## Troubleshooting

- **"Couldn't verify the server's security certificate":** update to the [latest release](https://github.com/TuriusX/Quest-Compendium-Decky/releases/latest), then check the log (below).
- **Test screenshot fails:** include the exact message when opening an issue. It means gamescope's screenshot tool isn't available or didn't respond.
- **Logs:** look under `~/homebrew/logs`. Tokens and question text are never logged:
  ```
  grep -rh "Network error\|CA bundle" ~/homebrew/logs | tail
  ```
- **Backend not responding:** in Konsole, run `sudo systemctl restart plugin_loader`.

## Development

Requires Node 22+, pnpm, and Python 3.

```bash
pnpm install
pnpm run typecheck
pnpm run build       # builds dist/index.js
pnpm run package     # also builds out/quest-compendium-decky.zip
```

Deploy to a Deck by copying the built folder into `~/homebrew/plugins/` and restarting `plugin_loader`. The included
`.vscode` tasks (from the Decky plugin template) automate build and SSH deploy.

**Tests** (`tests/`) run the real Python backend against a live local server with simulated Firebase/Google,
a fake `gamescopectl`, and a local HTTPS server. They need Python 3, `aiohttp`, `ffmpeg`, `openssl`, and Node:

```bash
cd tests && npm install && npm test
```

**Releasing:** bump `version` in `package.json` and add a `## <version>` section to `CHANGELOG.md` (the release notes),
commit, then tag and push, for example `git tag vX.Y.Z && git push origin main vX.Y.Z`. The Release workflow checks the
tag matches `package.json`, typechecks, builds the zip and publishes the release with that changelog section as its
notes. That's the only step: don't create the release by hand (if one exists, the workflow replaces its zip and notes).
To check a tag without publishing, run the Release workflow from the Actions tab (a dry run).

### Architecture

A thin client. The React frontend (Quick Access panel and answer page) calls a Python backend (`main.py`) that captures the
screenshot, talks to the Quest Compendium server over HTTPS, and stores sign-in state. All AI calls, quotas, and Premium checks
happen on the server.

## AI disclosure

The maintainer develops and tests this plugin on Steam Deck with help from Claude and OpenAI Codex. The Quest Compendium server and app were built with Google AI Studio (Gemini). The
plugin's function is to answer game questions with a Gemini model.

## License

BSD-3-Clause. Built from the [Decky plugin template](https://github.com/SteamDeckHomebrew/decky-plugin-template);
the original template license is retained in [LICENSE](LICENSE). Not affiliated with Valve or the Decky team.
