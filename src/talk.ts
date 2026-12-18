// Talk on the Deck (owner, Dec 1 2026: "redesign the decky app around talk first"; the desktop's Talk tab): short
// spoken or typed back-and-forth with its own daily count. The reply streams in (main.py talk -> "qc_talk" events) and
// the game's narrator reads it sentence by sentence (main.py speak), and keeps reading with the menu closed: the
// conversation and the voice live here, not in the panel (which unmounts whenever the menu closes).
import { addEventListener, removeEventListener } from "@decky/api";
import { useEffect, useState } from "react";
import { gameQuiet, saveTalk, speak, startRecording, stopRecording, talk as talkCall, voiceState, type GameInfo, type TalkMessage } from "./api";
import { mergeTalkMsgs, nextSentences, sharedHistory, speakable, spokenParts, type TalkMsg } from "./talkVoice";
import { getChat } from "./store";

export type TalkPhase = "idle" | "listening" | "thinking" | "speaking";
export interface TalkState {
  /** The game this conversation is about (src/game.ts RunningGame.key), or null. */
  gameKey: string | null;
  msgs: TalkMsg[];
  phase: TalkPhase;
  /** The reply being written: its words so far, and what the player said (a voice question's words, once known). */
  live: { id: string; q: string; text: string } | null;
  error: string | null;
  /** Talk replies left today (from the last reply), or null before one. */
  left: number | null;
}

/** What a Talk message needs to know about where it's asked. */
export interface TalkCtx {
  gameKey: string | null;
  game: GameInfo | null;
  place?: string | null;
  language: string;
  timeZone?: string;
  /** A game is running and screenshots are on: Talk sends one, read when the words are about it (Dec 1 2026). */
  screen?: boolean;
  /** Go deeper (the button, X, or saying "tell me more"): the question asked again as a full answer, in Ask. */
  onDeeper?: (q: string) => void;
}

let state: TalkState = { gameKey: null, msgs: [], phase: "idle", live: null, error: null, left: null };
const listeners = new Set<() => void>();
// Ask answers read aloud (readAnswer, at the end).
let ask: { id: string; reading: boolean; more: boolean; parts: string[]; at: number; game: string } = { id: "", reading: false, more: false, parts: [], at: 0, game: "" };
const set = (patch: Partial<TalkState>) => {
  const was = state.phase;
  state = { ...state, ...patch };
  if (state.phase !== was) quietFor(state.phase);
  listeners.forEach((l) => l());
};

// The game quieter only while the player or the voice is talking (owner, Dec 4 2026: "it should only lower the sound when
// you or the ai is talking"; main.py game_quiet): full sound while the answer is found, so players can ask and go
// straight back to playing. Back to normal 0.7 s after. Off with Talk's "Quieter game" switch.
let quietOn = false;
let quietTimer: ReturnType<typeof setTimeout> | null = null;
// Ask's Speak listening (askVoice.ts) quiets the game the same way.
let askListening = false;
export function setAskListening(on: boolean): void {
  if (on === askListening) return;
  askListening = on;
  quietFor(state.phase);
}
function quietFor(phase: TalkPhase) {
  const want = (phase === "listening" || phase === "speaking" || askListening || ask.reading) && talkPrefs().quiet;
  if (quietTimer) { clearTimeout(quietTimer); quietTimer = null; }
  if (want && !quietOn) {
    quietOn = true;
    void gameQuiet(true).catch(() => {});
  } else if (!want && quietOn) {
    quietTimer = setTimeout(() => {
      quietTimer = null;
      quietOn = false;
      void gameQuiet(false).catch(() => {});
    }, 700);
  }
}
export const getTalk = (): TalkState => state;

export function useTalk(): TalkState {
  const [, tick] = useState(0);
  useEffect(() => {
    const l = () => tick((n) => n + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return state;
}

// ---- the player's choices (this Deck only) ----

const pref = (key: string, dflt: boolean): boolean => {
  try {
    const v = localStorage.getItem(key);
    return v === null ? dflt : v === "1";
  } catch {
    return dflt;
  }
};
const PREFS = { immersive: "qc-talk-immersive", read: "qc-talk-read", relisten: "qc-talk-relisten", quiet: "qc-talk-quiet" } as const;
export type TalkPrefs = { immersive: boolean; read: boolean; relisten: boolean; quiet: boolean };
/** Immersive (the game's narrator), Read aloud and Quieter game are on unless switched off; listening again after a reply is off. */
export const talkPrefs = (): TalkPrefs => ({ immersive: pref(PREFS.immersive, true), read: pref(PREFS.read, true), relisten: pref(PREFS.relisten, false), quiet: pref(PREFS.quiet, true) });
export function setTalkPref(key: keyof TalkPrefs, on: boolean): void {
  try {
    localStorage.setItem(PREFS[key], on ? "1" : "0");
  } catch {
    /* ignore */
  }
  if (key === "read" && !on) stopVoice();
  if (key === "quiet") quietFor(state.phase);
  listeners.forEach((l) => l());
}

// ---- each game's conversation ----

const saved = new Map<string, TalkMsg[]>();
/** Switching games keeps this conversation for its game and brings back the new game's (at most 12 games). */
export function switchTalk(gameKey: string | null): void {
  if (gameKey === state.gameKey) return;
  if (state.msgs.length) saved.set(state.gameKey ?? "", state.msgs);
  while (saved.size > 12) saved.delete(saved.keys().next().value as string);
  set({ gameKey, msgs: saved.get(gameKey ?? "") ?? [], live: null, error: null });
}

/** The account's Talk for this game (any device's), merged in by id. */
export function talkFromAccount(gameKey: string, talk: TalkMessage[] | undefined): void {
  if (!talk?.length || state.gameKey !== gameKey) return;
  const merged = mergeTalkMsgs(state.msgs, talk.filter((m) => m && m.id && m.text).map((m) => ({ id: m.id, role: m.role, text: m.text, at: Number(m.at) || 0 })));
  if (merged.length !== state.msgs.length || merged.some((m, i) => m.id !== state.msgs[i]?.id)) set({ msgs: merged });
}

/** Delete this playthrough (owner, Dec 6 2026): the game's Talk off this Deck. */
export function forgetTalk(gameKey: string | null): void {
  saved.delete(gameKey ?? "");
  if (state.gameKey === gameKey) clearTalk();
}

/** Deleted on another device (the account's erasedAt): Talk from before then goes. */
export function talkDropBefore(gameKey: string | null, at: number): void {
  if (!at) return;
  const k = gameKey ?? "";
  const put = saved.get(k);
  if (put) saved.set(k, put.filter((m) => (m.at || 0) > at));
  if (state.gameKey === gameKey && state.msgs.some((m) => (m.at || 0) <= at)) set({ msgs: state.msgs.filter((m) => (m.at || 0) > at) });
}

/** Clear: this Deck's conversation for the game starts over (the account keeps its copy). */
export function clearTalk(): void {
  stopVoice();
  set({ msgs: [], live: null, error: null });
}

// ---- the voice ----

let audio: HTMLAudioElement | null = null;
let speaker: Speaker | null = null;

/** Sentences fetched side by side, always played in order; stop() ends it all. */
class Speaker {
  private upTo = 0;
  private chain: Promise<void> = Promise.resolve();
  stopped = false;
  private pending = 0;
  private finished = false;
  constructor(private game: string, private immersive: boolean, private onEnd: () => void) {}
  feed(text: string, final = false): void {
    if (this.stopped) return;
    const { sentences, upTo } = nextSentences(text, this.upTo, final);
    this.upTo = upTo;
    for (const s of sentences) {
      const words = speakable(s);
      if (!words) continue;
      this.pending++;
      const clip = speak({ text: words, game: this.game, immersive: this.immersive }).catch(() => ({ ok: false }) as { ok: boolean; audio?: string });
      this.chain = this.chain.then(async () => {
        const c = await clip;
        if (!this.stopped && c.ok && c.audio) await play(c.audio);
        this.pending--;
        this.maybeEnd();
      });
    }
    if (final) {
      this.finished = true;
      this.chain = this.chain.then(() => this.maybeEnd());
    }
  }
  private maybeEnd() {
    if (this.finished && this.pending <= 0 && !this.stopped) {
      this.stopped = true;
      this.onEnd();
    }
  }
  stop() {
    this.stopped = true;
  }
}

function play(url: string): Promise<void> {
  return new Promise((resolve) => {
    try {
      audio?.pause();
      const a = new Audio(url);
      audio = a;
      a.onended = a.onerror = () => resolve();
      void a.play().catch(() => resolve());
    } catch {
      resolve();
    }
  });
}

/** Stop reading (the Stop button, a new question, Read aloud switched off). */
export function stopVoice(): void {
  speaker?.stop();
  speaker = null;
  if (ask.reading) setAsk({ reading: false });
  try {
    audio?.pause();
  } catch {
    /* ignore */
  }
  audio = null;
  if (state.phase === "speaking") set({ phase: "idle" });
}

/** Say the last reply again. */
export function sayAgain(ctx: TalkCtx): void {
  const last = [...state.msgs].reverse().find((m) => m.role === "assistant");
  if (!last) return;
  stopVoice();
  const p = talkPrefs();
  const sp = new Speaker(ctx.game?.name || "", p.immersive, () => afterVoice(ctx, sp));
  speaker = sp;
  set({ phase: "speaking" });
  sp.feed(last.text, true);
}

function afterVoice(ctx: TalkCtx, sp: Speaker) {
  if (speaker !== sp) return;
  speaker = null;
  set({ phase: "idle" });
  // Listening again (off unless switched on): one more turn, hands-free.
  if (talkPrefs().relisten) void listen(ctx);
}

// ---- listening ----

let listening = false;
let sendNowFlag = false;

/** Listen until the player stops talking (main.py's recorder decides), then send it. Pressed again: send now. */
export async function listen(ctx: TalkCtx): Promise<void> {
  if (listening) {
    sendNowFlag = true;
    return;
  }
  if (state.phase === "thinking") return;
  stopVoice();
  const r = await startRecording(true).catch((e) => ({ ok: false, error: String(e?.message || e) }));
  if (!r.ok) return void set({ error: r.error || "Couldn't use the microphone." });
  listening = true;
  sendNowFlag = false;
  set({ phase: "listening", error: null });
  while (listening) {
    await new Promise((res) => setTimeout(res, 200));
    if (!listening) return;
    if (sendNowFlag) break;
    const v = await voiceState().catch(() => null);
    if (!v || v.state === "listen" || v.state === "manual") continue;
    if (v.state === "end") break;
    listening = false;
    await stopRecording().catch(() => null);
    return void set({ phase: "idle", error: v.state === "nothing" ? "Didn't hear anything. Press A and try again." : null });
  }
  listening = false;
  const rec = await stopRecording().catch((e) => ({ ok: false, error: String(e?.message || e) }) as { ok: boolean; audio?: string; error?: string });
  if (!rec.ok || !rec.audio) return void set({ phase: "idle", error: rec.error || "Couldn't use the microphone." });
  await send({ audio: rec.audio }, ctx);
}

/** Stop listening without sending (B). */
export async function cancelListening(): Promise<void> {
  if (!listening) return;
  listening = false;
  await stopRecording().catch(() => null);
  set({ phase: "idle" });
}

// ---- one exchange ----

/** Send what was said or typed; the reply streams in and is read aloud (unless Read aloud is off). */
export async function send(input: { text?: string; audio?: string }, ctx: TalkCtx): Promise<boolean> {
  if (state.phase === "thinking") return false;
  stopVoice();
  const p = talkPrefs();
  const id = `dk${Date.now()}`;
  const typed = (input.text || "").trim();
  const sp: Speaker | null = p.read ? new Speaker(ctx.game?.name || "", p.immersive, () => afterVoice(ctx, sp!)) : null;
  speaker = sp;
  set({ phase: "thinking", live: { id, q: typed, text: "" }, error: null });
  const onLine = (e: { id?: string; t?: string; text?: string }) => {
    if (!e || e.id !== id || !state.live || state.live.id !== id) return;
    if (e.t === "heard" && e.text) set({ live: { ...state.live, q: e.text } });
    if (e.t === "text" && typeof e.text === "string") {
      set({ live: { ...state.live, text: e.text } });
      if (e.text) sp?.feed(e.text);
    }
  };
  const l = addEventListener("qc_talk", onLine as any);
  let r;
  try {
    r = await talkCall({
      id,
      ...(typed ? { text: typed } : {}),
      ...(input.audio ? { audio: input.audio } : {}),
      // Ask's questions and answers too, in the order things were said (owner, Dec 6 2026: Talk didn't know what Ask had
      // just answered).
      history: sharedHistory(getChat().gameKey === state.gameKey ? getChat().history : [], state.msgs),
      game: ctx.game,
      place: ctx.place ? { name: ctx.place } : null,
      language: ctx.language,
      immersive: p.immersive,
      timeZone: ctx.timeZone,
      ...(ctx.screen ? { screen: true } : {}),
    });
  } catch {
    r = { ok: false, error: "The Quest Compendium plugin isn't responding. Try again in a moment." };
  } finally {
    removeEventListener("qc_talk", l as any);
  }
  // "Go deeper" / "tell me more" said or typed (owner, Dec 4 2026): the server hands back the question for the full
  // answer, asked as the Go deeper button asks it; the conversation notes it.
  if (r.ok && r.deeper) {
    sp?.stop();
    if (speaker === sp) speaker = null;
    const at = Date.now();
    const said = (r.heard || typed || state.live?.q || "").trim() || "Voice message";
    set({ msgs: [...state.msgs, { id: `${id}-q`, role: "user" as const, text: said, at: at - 1 }, { id: `${id}-a`, role: "assistant" as const, text: DEEPER_NOTE, at }].slice(-40), live: null, phase: "idle", ...(typeof r.talkLeft === "number" ? { left: r.talkLeft } : {}) });
    ctx.onDeeper?.(r.deeper);
    return true;
  }
  if (!r.ok || !r.text) {
    sp?.stop();
    if (speaker === sp) speaker = null;
    set({ phase: "idle", live: null, error: r.error || "No reply this time. Try again.", ...(r.limit ? { left: 0 } : {}) });
    return false;
  }
  const now = Date.now();
  const q = (r.heard || typed || state.live?.q || "").trim() || "Voice message";
  const pair: TalkMsg[] = [
    { id: `${id}-q`, role: "user", text: q, at: now - 1 },
    { id: `${id}-a`, role: "assistant", text: r.text, at: now },
  ];
  set({ msgs: [...state.msgs, ...pair].slice(-40), live: null, phase: sp && !sp.stopped ? "speaking" : "idle", ...(typeof r.talkLeft === "number" ? { left: r.talkLeft } : {}) });
  sp?.feed(r.text, true);
  // On the account, so the desktop app and the web app have it too (linked accounts; a guest's stays here).
  if (ctx.game) void saveTalk({ game: ctx.game, messages: pair.map((m) => ({ id: m.id, role: m.role, text: m.text, timestamp: m.at })) }).catch(() => {});
  return true;
}

/** The note left in the conversation when a reply went deeper (no Go deeper button under it). */
export const DEEPER_NOTE = "↳ Go deeper";

/** The last exchange (for Go deeper): what was said and the reply. */
export function lastExchange(): { q: string; a: string } | null {
  const m = state.msgs;
  for (let i = m.length - 1; i > 0; i--) {
    if (m[i].role === "assistant" && m[i - 1].role === "user" && m[i].text !== DEEPER_NOTE) return { q: m[i - 1].text, a: m[i].text };
  }
  return null;
}

// ---- Ask answers read aloud (owner, Dec 4 2026: "The ask also doesn't talk either like it does in the desktop version";
// "Decky app does a great job in talking in talk mode") ----
// Each new Ask answer: its first part (about 25 seconds, ending at a paragraph or sentence: talkVoice.ts spokenParts, as
// the desktop's pop-up card) in Talk's voice (the game's narrator when Immersive is on), with the menu open or closed.
// Keep reading reads the next part. Off with Talk's Read aloud switch.
export interface AskReading {
  /** The answer being read (its visualId), or "". */
  id: string;
  reading: boolean;
  /** Parts not read yet. */
  more: boolean;
}
const setAsk = (patch: Partial<typeof ask>) => {
  ask = { ...ask, ...patch };
  ask.more = ask.at < ask.parts.length;
  quietFor(state.phase);
  listeners.forEach((l) => l());
};
export const askReading = (): AskReading => ({ id: ask.id, reading: ask.reading, more: ask.more && ask.at > 0 });

/** A new Ask answer: read its first part (unless Read aloud is off). force: the Read aloud button, read anyway. */
export function readAnswer(id: string, text: string, game: string, force = false, immersive = false): void {
  if (!force && (state.phase === "listening" || state.phase === "thinking")) return;
  stopVoice();
  setAsk({ id, parts: spokenParts(text), at: 0, game, reading: false });
  if (force || talkPrefs().read) readMore(immersive);
}

/**
 * "Previously on…" read aloud (owner, Dec 5 2026: "I want previously on to read it out loud too unless player has that
 * muted"): in the game's narrator voice (the story is written in it), unless Read aloud is off. force: the Read it
 * button, heard anyway. onEnd: done or stopped.
 */
export function readRecapAloud(game: string, recap: string, force = false, onEnd?: () => void): boolean {
  if (!recap.trim() || (!force && !talkPrefs().read)) return false;
  if (!force && (state.phase === "listening" || state.phase === "thinking")) return false;
  stopVoice();
  const sp = new Speaker(game, true, () => {
    if (speaker === sp) speaker = null;
    setAsk({ reading: false });
    onEnd?.();
  });
  speaker = sp;
  setAsk({ id: "prev", parts: [], at: 0, game, reading: true });
  sp.feed(`Previously on ${game}… ${recap.trim()}`, true);
  return true;
}

/** The next part of the answer (Keep reading), even with Read aloud off. */
export function readMore(immersive = false): void {
  if (ask.at >= ask.parts.length) return;
  stopVoice();
  const part = ask.parts[ask.at];
  const sp = new Speaker(ask.game, immersive, () => {
    if (speaker !== sp) return;
    speaker = null;
    setAsk({ at: ask.at + 1, reading: false });
  });
  speaker = sp;
  setAsk({ reading: true });
  sp.feed(part, true);
}
