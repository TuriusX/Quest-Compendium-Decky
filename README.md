# Quest Compendium for Steam Deck

Stuck in a game on your Deck? Open Quest Compendium in the Quick Access menu.
Ask by voice or text and share a screenshot of where you are. Read the answer or listen while you play.
You can use it with any game, including games you stream.

This is the Steam Deck companion to [Quest Compendium](https://github.com/TuriusX/Quest-Compendium) for Windows and the
[web app](https://questcompendium.com). It is a [Decky Loader](https://decky.xyz) plugin. One account works on all three.

<p>
  <img src="docs/panel.jpg" width="360" alt="The Quick Access panel: what's worth getting in the area, with an item's card open">
  <img src="docs/answer.jpg" width="360" alt="An answer with its sources: the wiki pages it came from">
</p>

## Features

- **Ask.** Press A and speak, or type your question. Add a screenshot for help with what you see.
  The answer adapts to your question and can include steps, pictures, video and sources.
- **Quest Log.** Select the gold Q beside the game name to open the log. Select it again to return to Ask or Guides. Press A on a step to check it off. Press A again to undo it.
  Completed steps stay in place while you work through the list.
- **Worth getting here.** For the area you're in, the gear, spells, quests and people worth your time, best first, with
  an item card for each: a picture, where and how to get it, and its wiki page.
- **Achievement help.** The Steam achievements you still need, easiest first. Press one for how to get it and where,
  then ask about it or watch how it's done. Read from Steam's own files on your Deck, no public profile needed.
- **Pictures and videos.** Videos start at the right moment and play full screen in the plugin's own player. No game
  needs to be running.
- **Guides tab.** A guide browser in the menu: search or type any guide's address, keep up to 3 pages open, save your
  own guides for each game, with ads blocked. Jump back into the game and pick up where you left off.
- **Streaming games.** On GeForce NOW, Xbox Cloud Gaming, Moonlight, Chiaki and other streaming apps it works out which
  game you're actually playing.
- **Light on your Deck.** With the Quick Access menu closed, the plugin does next to nothing. Settings has a
  Performance check (measured on the Deck, nothing sent).
- **Works right away.** Try it as a guest. Link your account by scanning a QR code with your phone to keep your
  playthrough on all your devices.
- **Nine languages:** English, Spanish, Portuguese, German, French, Russian, Japanese, Korean and Chinese.

## Free and Premium

| | A day |
|---|---|
| Guest (no sign-in) | 3 questions |
| Free (linked account) | 5 questions |
| Premium, $4.99 a month or $39.99 a year | 25 questions, unused questions carry over |

Your Premium plan is shared with the Windows app and the web app.

## Requirements

- Steam Deck (or another SteamOS device) in Gaming Mode
- [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader)
- An internet connection
- Screenshots use `gamescopectl`. Use **Options, then Test screenshot** to check it works on your device.

## Install

This plugin is **not in the Decky Plugin Store**. Install it from [DeckyHub](https://deckyhub.com) (an unofficial
plugin store that installs straight from this repository's releases), or manually. Decky recommends caution with
plugins from outside its store; the full source is in this repository.

### From DeckyHub

With DeckyHub installed, search for **Quest Compendium** and install it. DeckyHub keeps it up to date.

### Manually

1. In Gaming Mode, open the Quick Access menu, then Decky (plug icon), then the settings cog.
2. Turn on **Developer Mode**. A **Developer** tab appears.
3. Open **Developer**, choose **Install Plugin from URL**, and enter:
   ```
   https://github.com/TuriusX/Quest-Compendium-Decky/releases/latest/download/quest-compendium-decky.zip
   ```
4. Confirm. **Quest Compendium** (gold Q) appears in the Decky list.

Alternatively, download `quest-compendium-decky.zip` from the [Releases](../../releases) page and use
**Install Plugin from ZIP**.

**Updating:** manually installed plugins don't update automatically. Repeat the install with the same URL to get the newest release.

## Using it

1. Start a game, open the Quick Access menu, and open Quest Compendium.
2. In **Ask**, press A and speak, or type a question. Include a screenshot to show where you are.
   Use the D-pad to move through the answer and its sources.
   On a new conversation, choose a starter question to edit before sending. **See how screenshots work** opens a built-in example without capturing your screen or using a question.
3. Ask a follow-up about any step. To track progress, check steps in the answer or in the Quest Log.
   Each game keeps its own conversation.
4. Once an answer knows where you are, **Worth getting here** fills in. The first time anyone asks about an area it
   says "Finding what's worth getting here…" for a moment.

### Linking your account

In **Account**, tap **Link account**. Scan the QR code with your phone, sign in with Google, and confirm the code shown on
your Deck. The panel then shows your account, and your Premium status if you have it. Without linking you're a guest with
a small daily allowance.

## Privacy: what gets sent

No screenshot, recording or question leaves your Deck until you ask or talk.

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
- **Not in the plugin:** no analytics or tracking.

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
- **Nothing hidden:** no encoded or packed code; the release ZIP is built from this repository by GitHub Actions.

## Troubleshooting

- **"Couldn't verify the server's security certificate":** update to 0.1.1 or newer, then check the log (below).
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
commit, then tag and push, for example `git tag v0.1.3 && git push origin main v0.1.3`. The Release workflow checks the
tag matches `package.json`, typechecks, builds the zip and publishes the release with that changelog section as its
notes. That's the only step: don't create the release by hand (if one exists, the workflow replaces its zip and notes).
To check a tag without publishing, run the Release workflow from the Actions tab (a dry run).

### Architecture

A thin client. The React frontend (Quick Access panel and answer page) calls a Python backend (`main.py`) that captures the
screenshot, talks to the Quest Compendium server over HTTPS, and stores sign-in state. All AI calls, quotas, and Premium checks
happen on the server.

## AI disclosure

Most of this plugin's code was written with the help of an AI assistant (Claude, by Anthropic), directed and tested by the
maintainer on a real Steam Deck. The Quest Compendium server and app were built with Google AI Studio (Gemini). The
plugin's function is to answer game questions with a Gemini model.

## License

BSD-3-Clause. Built from the [Decky plugin template](https://github.com/SteamDeckHomebrew/decky-plugin-template);
the original template license is retained in [LICENSE](LICENSE). Not affiliated with Valve or the Decky team.
