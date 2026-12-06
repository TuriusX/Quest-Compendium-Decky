// Tiny module-level store so the Quick Access panel and the full-screen answer page share one conversation.
// (The panel unmounts whenever the menu closes; this state lives as long as the Steam UI does.)
import { useEffect, useState } from "react";
import type { Quota, Turn } from "./api";
import { swapConversation } from "./running";

export interface ChatState {
  history: Turn[];
  busy: boolean;
  error: string | null;
  notice: string | null;
  screenshotNote: string | null;
  limitReached: boolean;
  /** A guest's last question today: the sign-in card (link with your phone) shows under the answer. */
  signInNudge: boolean;
  quota: Quota | null;
  /** The game this conversation is about (src/game.ts RunningGame.key), or null for none. */
  gameKey: string | null;
  /** The question currently being answered, shown while waiting (kept after an error so it can be retried). */
  pending: string | null;
  /** An answer just arrived and the panel hasn't moved focus to it yet. */
  freshAnswer: boolean;
}

const initial: ChatState = {
  history: [],
  busy: false,
  error: null,
  notice: null,
  screenshotNote: null,
  limitReached: false,
  signInNudge: false,
  quota: null,
  gameKey: null,
  pending: null,
  freshAnswer: false,
};

let state: ChatState = initial;
const listeners = new Set<() => void>();

export const getChat = (): ChatState => state;

export function setChat(patch: Partial<ChatState>): void {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

/** When each game's conversation was started over (New conversation): the account's older questions don't come back. */
const startedOver = new Map<string, number>();
export const startedOverAt = (gameKey: string | null): number => startedOver.get(gameKey ?? "") ?? 0;

export function resetConversation(gameKey: string | null): void {
  startedOver.set(gameKey ?? "", Date.now());
  setChat({ history: [], error: null, notice: null, screenshotNote: null, limitReached: false, signInNudge: false, gameKey, pending: null, freshAnswer: false });
}

/**
 * Each game's conversation while Steam runs (owner, Oct 30 2026; the Deck's "tabs"): switching to a game keeps the
 * current conversation for its game and brings back the new game's, if it had one (src/running.ts swapConversation:
 * at most 8 games, their latest screenshots only). Returns whether one came back.
 */
const saved = new Map<string, Turn[]>();
export function switchConversation(gameKey: string | null): boolean {
  // A conversation put away keeps only its latest screenshot (each is a large image held in memory).
  const back = swapConversation(saved, state.gameKey, keepRecentShots(state.history, 1), gameKey);
  setChat({ history: back ?? [], error: null, notice: null, screenshotNote: null, limitReached: false, signInNudge: false, gameKey, pending: null, freshAnswer: false });
  return !!back?.length;
}

/**
 * Delete this playthrough (owner, Dec 6 2026): the game's conversation off this Deck; the account's copy from before
 * now never comes back (it's being deleted there too).
 */
export function forgetConversation(gameKey: string | null): void {
  const k = gameKey ?? "";
  saved.delete(k);
  startedOver.set(k, Date.now());
  if (state.gameKey === gameKey) setChat({ history: [], error: null, notice: null, screenshotNote: null, limitReached: false, signInNudge: false, pending: null, freshAnswer: false });
}

/** Deleted on another device (the account's erasedAt): what this Deck still has from before then goes (by question). */
export function dropBefore(gameKey: string | null, at: number): void {
  if (!at) return;
  const k = gameKey ?? "";
  if ((startedOver.get(k) ?? 0) < at) startedOver.set(k, at);
  const keep = (h: Turn[]) => {
    let on = true;
    return h.filter((x) => {
      if (x.role === "user") on = (x.at ?? 0) > at;
      return on;
    });
  };
  const put = saved.get(k);
  if (put) saved.set(k, keep(put));
  if (state.gameKey === gameKey) {
    const next = keep(state.history);
    if (next.length !== state.history.length) setChat({ history: next });
  }
}

/** Whether this game has a conversation kept from earlier. */
export const hasConversation = (gameKey: string | null): boolean => !!saved.get(gameKey ?? "")?.length;

/** Tick a marked point off (or back on) in one answer; the ticks stay with the conversation. */
export function togglePoint(turnIndex: number, point: number): void {
  const turn = state.history[turnIndex];
  if (!turn || turn.role !== "assistant") return;
  const done = new Set(turn.donePoints ?? []);
  if (done.has(point)) done.delete(point);
  else done.add(point);
  const history = [...state.history];
  history[turnIndex] = { ...turn, donePoints: [...done].sort((a, b) => a - b) };
  setChat({ history });
}

/** "Looks done" (Nov 20 2026): Move on (the step is removed) or Not yet (the offer goes). */
export function answerLooksDone(turnIndex: number, moveOn: boolean): void {
  const turn = state.history[turnIndex];
  if (!turn || turn.role !== "assistant" || turn.looksDone === undefined) return;
  const done = new Set(turn.doneSteps ?? []);
  if (moveOn) done.add(turn.looksDone);
  const history = [...state.history];
  history[turnIndex] = { ...turn, doneSteps: [...done].sort((a, b) => a - b), looksDone: undefined };
  setChat({ history });
}

/** Tick a quest-log step off (or back on) in one answer; the ticks stay with the conversation. */
export function toggleStep(turnIndex: number, step: number): void {
  const turn = state.history[turnIndex];
  if (!turn || turn.role !== "assistant") return;
  const done = new Set(turn.doneSteps ?? []);
  if (done.has(step)) done.delete(step);
  else done.add(step);
  const history = [...state.history];
  history[turnIndex] = { ...turn, doneSteps: [...done].sort((a, b) => a - b) };
  setChat({ history });
}

/** An answer was reported: remembered on it, and an offensive or harmful one is folded away. */
export function markReported(turnIndex: number, reason: NonNullable<Turn["reported"]>): void {
  const turn = state.history[turnIndex];
  if (!turn || turn.role !== "assistant") return;
  const history = [...state.history];
  history[turnIndex] = { ...turn, reported: reason, ...(reason === "harmful" ? { collapsed: true } : {}) };
  setChat({ history });
}

/** The player's 👍 / 👎 on an answer (undefined: taken back), and a 👎's reason. */
export function markVote(turnIndex: number, vote: Turn["vote"], reason?: string): void {
  const turn = state.history[turnIndex];
  if (!turn || turn.role !== "assistant") return;
  const history = [...state.history];
  history[turnIndex] = { ...turn, vote, voteReason: vote === "down" ? reason : undefined };
  setChat({ history });
}

/** Visual answers: the video or picture found for an answer (by its visualId, since more turns may have come since). */
export function setTurnVisual(visualId: string, visual: Turn["visual"], ref?: string | null): void {
  const i = state.history.findIndex((x) => x.visualId === visualId);
  if (i < 0) return;
  const history = [...state.history];
  history[i] = { ...history[i], visual, ...(ref ? { visualRef: ref } : {}) };
  setChat({ history });
}

/** Drawn answers: the drawing for an answer (by its visualId, since more turns may have come since). */
export function setTurnDrawn(visualId: string, d: Turn["drawn"]): void {
  const i = state.history.findIndex((x) => x.visualId === visualId);
  if (i < 0) return;
  const history = [...state.history];
  history[i] = { ...history[i], drawn: d };
  setChat({ history });
}


/** "Not right" on an answer's drawing: it isn't shown again. */
export function hideDrawn(turnIndex: number): void {
  const turn = state.history[turnIndex];
  if (!turn?.drawn) return;
  const history = [...state.history];
  history[turnIndex] = { ...turn, drawnHidden: true };
  setChat({ history });
}

/** "Not right" on an answer's visual: it isn't shown again. */
export function hideVisual(turnIndex: number): void {
  const turn = state.history[turnIndex];
  if (!turn?.visual) return;
  const history = [...state.history];
  history[turnIndex] = { ...turn, visualHidden: true };
  setChat({ history });
}

/** "Show anyway" on an answer hidden after a report. */
export function showReported(turnIndex: number): void {
  const turn = state.history[turnIndex];
  if (!turn || !turn.collapsed) return;
  const history = [...state.history];
  history[turnIndex] = { ...turn, collapsed: false };
  setChat({ history });
}

export function useChat(): ChatState {
  const [snapshot, setSnapshot] = useState<ChatState>(state);
  useEffect(() => {
    const listener = () => setSnapshot(state);
    listeners.add(listener);
    listener(); // catch anything that changed between first render and this effect
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return snapshot;
}

export function lastAnswer(chat: ChatState): string | null {
  return lastAnswerTurn(chat)?.turn.text ?? null;
}

/** The latest answer and its index in the history. */
export function lastAnswerTurn(chat: ChatState): { turn: Turn; index: number } | null {
  for (let i = chat.history.length - 1; i >= 0; i--) {
    if (chat.history[i].role === "assistant") return { turn: chat.history[i], index: i };
  }
  return null;
}

export function lastQuestion(chat: ChatState): string | null {
  for (let i = chat.history.length - 1; i >= 0; i--) {
    if (chat.history[i].role === "user") return chat.history[i].text;
  }
  return null;
}

/** Answers from the chat endpoint may not include the daily allowances or the reset; keep the last status check's. */
export function mergeQuota(prev: Quota | null, next: Quota): Quota {
  return {
    ...next,
    daily: next.daily ?? prev?.daily ?? null,
    ...(next.dailyPro ?? prev?.dailyPro) !== undefined ? { dailyPro: next.dailyPro ?? prev?.dailyPro } : {},
    ...(next.dailyFast ?? prev?.dailyFast) !== undefined ? { dailyFast: next.dailyFast ?? prev?.dailyFast } : {},
    ...(next.resetAt ?? prev?.resetAt) !== undefined ? { resetAt: next.resetAt ?? prev?.resetAt } : {},
    // A free trial's end comes with status checks only: kept while the player is still Premium.
    ...(next.isPremium && (next.trialEnd ?? prev?.trialEnd)) ? { trialEnd: next.trialEnd ?? prev?.trialEnd } : {},
  };
}

/** Screenshots are big: keep them only on the latest few answers (older answers keep their text and markers list). */
export function keepRecentShots(history: Turn[], keep = 3): Turn[] {
  let seen = 0;
  const out = [...history];
  for (let i = out.length - 1; i >= 0; i--) {
    if (out[i].shot) {
      seen++;
      if (seen > keep) out[i] = { ...out[i], shot: undefined };
    }
    // Drawings are pictures too (a few hundred KB): only the most recent ones are kept.
    if (out[i].drawn && i < out.length - keep * 2) out[i] = { ...out[i], drawn: undefined };
  }
  return out;
}

/** The latest answer's marked screenshot, if it has one. */
export function lastMarkedAnswer(chat: ChatState): Turn | null {
  for (let i = chat.history.length - 1; i >= 0; i--) {
    const turn = chat.history[i];
    if (turn.role === "assistant") return turn.points?.length ? turn : null;
  }
  return null;
}
