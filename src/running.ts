// The running game and each game's conversation, without Steam or React (src/game.ts and src/store.ts use these; tested
// in tests/running.test.ts).

/** What's running, as the panel uses it. `key` is one id per game: steam:<app>, else name:<the name, loosely>. */
export interface RunningGame {
  name: string;
  appId: number;
  key: string;
  /** "Which game is this?": an emulator's file with no name yet (its hashed key, remembered once answered). */
  ask?: { key: string; emulator: string };
  /** A streaming app (GeForce NOW and the like): its service, while the game in it is looked up from the screen. */
  stream?: { service: string };
}

/**
 * Streaming apps are where a game runs, not the game (owner, Dec 3 2026: a player's questions on GeForce NOW went to a
 * "NVIDIA GeForce NOW" conversation). The game in them is named from a screenshot (main.py stream_game).
 */
const STREAMING: { name: string; re: RegExp }[] = [
  { name: "GeForce NOW", re: /^(?:nvidia\s*)?geforce\s*now(?:\s*\(beta\))?$/i },
  { name: "Xbox Cloud Gaming", re: /^(?:microsoft\s*)?xbox\s*cloud\s*gaming(?:\s*\(beta\))?$|^xcloud$|^better\s*xcloud$/i },
  { name: "Boosteroid", re: /^boosteroid(?:\s*cloud\s*gaming)?$/i },
  { name: "Amazon Luna", re: /^(?:amazon\s*)?luna$/i },
  { name: "Moonlight", re: /^moonlight(?:[\s-]*(?:qt|game\s*streaming))?$/i },
  { name: "Steam Link", re: /^steam\s*link$/i },
  { name: "Chiaki", re: /^chiaki(?:[\s-]*(?:ng|4deck))?$/i },
  { name: "PlayStation Remote Play", re: /^(?:ps|playstation)\s*remote\s*play$|^ps\s*portal$/i },
  { name: "Greenlight", re: /^greenlight$/i },
  { name: "Shadow", re: /^shadow(?:\s*pc)?$/i },
];

/** The streaming service a shortcut is, or null. */
export function streamingService(name: string): string | null {
  const n = String(name || "").replace(/[®™]/g, "").trim();
  return (n && STREAMING.find((s) => s.re.test(n))?.name) || null;
}

/** Shortcut names that are a program, not a game: with nothing loaded, nothing's being played yet. */
const NOT_A_GAME_NAME = /^(retroarch|emudeck|emulationstation|es-de|emulationstation-de|pegasus|pegasus frontend|steam rom manager|srm|launchbox|dolphin|ryujinx|yuzu|citron|eden|sudachi|suyu|pcsx2|rpcs3|cemu|duckstation|ppsspp|xemu|xenia|citra|azahar|lime3ds|melonds|mgba|flycast|vita3k|shadps4|ares|mame|scummvm|dosbox|primehack|emulators?|emulation)( ?(qt|nogui|canary|dev|nightly|appimage))?$/i;

const loose = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

/** A shortcut named after its program file ("PS5Upload-12.6.11-linux-x64.appimage"; Steam names added files that way). */
const FILE_NAME = /\.(appimage|sh|exe|x86_64|x86|bin|run|jar|py|desktop|flatpakref)$/i;
/** A version or platform tag and everything after it ("-12.6.11-linux-x64", "_v1.2", " x86_64"). */
const FILE_TAIL = /[-_. ]+(?:v?\d+(?:[._]\d+)+|linux|x86[-_]?64|x64|x86|amd64|arm64|aarch64|win(?:dows)?(?:32|64)?|steam ?deck|portable)(?![\p{L}\p{N}]).*$/iu;
/** What a tool's file is called: an uploader, a launcher, an installer. Not a game. */
const PROGRAM_WORD = /(upload|download|install|launcher|setup|updat|manager|tool|server|client|helper|patch|config|settings|editor|convert|backup|sync|overlay|flasher|uninstall)/i;
/** The Deck's usual non-game programs, and a file name that says nothing ("start.sh"). */
const PROGRAM_NAME = /^(heroic|lutris|bottles|protonup( qt)?|protonplus|decky|flatseal|warehouse|chiaki(4deck| ng)?|moonlight|greenlight|junk store|nonsteamlaunchers|boilr|minigalaxy|itch|playnite|steamtinkerlaunch|start|run|launch|play|game|main|app)$/i;

/**
 * A file-name shortcut as a game's name (owner, Nov 22 2026: "PS5Upload-12.6.11-linux-x64.appimage" was counted as a
 * game): the file's name without its extension, version and platform ("Celeste-linux-x64.AppImage" is Celeste), or null
 * when what's left is a tool's name or nothing, so QC can't tell which game it is and treats it as no game. Any other
 * name comes back as it was.
 */
export function gameFromFileName(s: string): string | null {
  const name = String(s || "").trim();
  if (!FILE_NAME.test(name)) return name;
  const left = name.replace(FILE_NAME, "").replace(FILE_TAIL, "").replace(/[-_.]+/g, " ").replace(/\s{2,}/g, " ").trim();
  if (!left || !/\p{L}/u.test(left) || PROGRAM_WORD.test(left) || PROGRAM_NAME.test(left)) return null;
  return left;
}

/** A shortcut's name as a game's: tags Steam ROM Manager or the player added ("(Switch)", "[Ryujinx]") gone. */
export function cleanShortcutName(s: string): string {
  return String(s || "")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\((?:[^()]*\b(?:usa|europe|japan|world|rev|disc|v\d)[^()]*|[A-Za-z0-9 .-]{1,14})\)\s*$/i, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * The running game from Steam's app and, for a non-Steam shortcut, the backend's emulator answer (main.py
 * emulator_game): the emulator's game first, else the shortcut's own name (Steam ROM Manager names shortcuts after their
 * games) unless it's an emulator or a frontend with nothing loaded.
 */
export function runningFrom(
  steam: { name: string; appId: number; shortcut: boolean } | null,
  emu: { emulator?: string; name?: string | null; key?: string; ask?: boolean; notGame?: boolean } | null,
  streamed: string | null = null,
): RunningGame | null {
  if (!steam) return null;
  // A streaming app: the game seen on its screen once known; until then its own conversation, marked as a stream.
  const service = streamingService(steam.name);
  if (service) {
    return streamed
      ? { name: streamed, appId: 0, key: `name:${loose(streamed)}`, stream: { service } }
      : { name: service, appId: 0, key: `stream:${loose(service)}`, stream: { service } };
  }
  if (!steam.shortcut) return steam.name ? { name: steam.name, appId: steam.appId, key: `steam:${steam.appId}` } : null;
  if (emu?.key) {
    if (emu.notGame) return null;
    if (emu.name) return { name: emu.name, appId: 0, key: `name:${loose(emu.name)}` };
    if (emu.ask) return { name: emu.emulator || steam.name, appId: 0, key: emu.key, ask: { key: emu.key, emulator: emu.emulator || steam.name } };
  }
  const name = gameFromFileName(cleanShortcutName(steam.name));
  if (!name || NOT_A_GAME_NAME.test(name)) return null;
  return { name, appId: 0, key: `name:${loose(name)}` };
}

/**
 * Following the running game (owner, Oct 30 2026; the desktop app's rule, each game's conversation as the Deck's tab):
 *   - "switch": to the running game's conversation (back if it had one, else a new one)
 *   - "offer": automatic switching off and the current conversation has questions: it stays, with Switch
 *   - "none": already on it, or the game is waiting for "Which game is this?" (key undefined)
 */
/**
 * o.busy: a question is waiting for its answer. The switch waits until it's in (audit B4, Dec 14 2026: switching then
 * put the answer, and the done steps it reported, into the other game's conversation).
 */
export function followGame(key: string | null | undefined, convKey: string | null, o: { auto: boolean; hasHistory: boolean; busy?: boolean }): "switch" | "offer" | "none" | "wait" {
  if (key === undefined || key === convKey) return "none";
  if (o.busy) return "wait";
  if (!o.auto && o.hasHistory) return "offer";
  return "switch";
}

/** Each game's conversation kept while Steam runs: the current one put away under its game, the next one's taken out. */
export function swapConversation<T>(saved: Map<string, T[]>, from: string | null, history: T[], to: string | null, max = 8): T[] | undefined {
  if (history.length) saved.set(from ?? "", history);
  else saved.delete(from ?? "");
  while (saved.size > max) saved.delete(saved.keys().next().value as string);
  const back = saved.get(to ?? "");
  saved.delete(to ?? "");
  return back;
}
