// The account's questions on the Deck (owner, Dec 1 2026: "The web app, decky app and Desktop app still are not syncing
// playthroughs with each other"). The Deck saves each answer to the game's space on the account (main.py save_turn) and
// reads the game's latest back (account_turns); this puts the ones it doesn't have into the conversation, in the order
// they were asked. Pure (no Decky imports), so it can be tested.
import type { SharedTurn, Turn } from "./api";

/** The account id of a question asked on this Deck (the answer's visualId): the server saves it as `d${id}-q`. */
export const deckMid = (id: string) => `d${id}-q`;

/** The account's turn as the Deck's question and answer. */
export function turnsFromShared(s: SharedTurn): [Turn, Turn] {
  const answer: Turn = { role: "assistant", text: s.answer, at: s.at + 1, fromAccount: true };
  if (s.model) answer.model = s.model;
  if (s.title) answer.title = s.title;
  if (s.steps?.length) answer.steps = s.steps;
  if (s.doneSteps?.length) answer.doneSteps = s.doneSteps;
  if (s.combat) answer.combat = true;
  if (s.place) answer.place = s.place;
  if (s.sources?.length) answer.sourceLinks = s.sources;
  return [{ role: "user", text: s.q, at: s.at, mid: s.mid }, answer];
}

/**
 * The conversation with the account's questions it doesn't have yet, oldest first, or null when nothing is new.
 * A question and its answer move together; a turn with no time (older ones, notes) keeps its place after the one before.
 */
export function mergeShared(history: Turn[], shared: SharedTurn[]): Turn[] | null {
  const have = new Set(history.filter((t) => t.role === "user" && t.mid).map((t) => t.mid as string));
  const fresh = shared.filter((s) => !have.has(s.mid));
  if (!fresh.length) return null;
  type Unit = { turns: Turn[]; at: number; i: number };
  const units: Unit[] = [];
  let last = 0;
  for (const t of history) {
    const prev = units[units.length - 1];
    if (t.role === "assistant" && prev && prev.turns.length === 1 && prev.turns[0].role === "user") prev.turns.push(t);
    else units.push({ turns: [t], at: 0, i: units.length });
  }
  for (const u of units) {
    const at = u.turns.find((t) => typeof t.at === "number")?.at;
    u.at = typeof at === "number" ? at : last;
    last = u.at;
  }
  for (const s of fresh) units.push({ turns: turnsFromShared(s), at: s.at, i: units.length });
  units.sort((a, b) => a.at - b.at || a.i - b.i);
  return units.flatMap((u) => u.turns);
}
