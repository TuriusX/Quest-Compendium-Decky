// Run: npx tsx tests/accountSync.test.ts   (the account's questions on the Deck, owner Dec 1 2026)
import assert from "node:assert/strict";
import { deckMid, mergeShared } from "../src/accountSync";
import type { SharedTurn, Turn } from "../src/api";

let passed = 0;
function test(name: string, fn: () => void) {
  try { fn(); passed++; console.log("PASS  " + name); }
  catch (e: any) { console.log("FAIL  " + name + "   -> " + String(e.message).split("\n")[0]); process.exitCode = 1; }
}

const deckQ: Turn = { role: "user", text: "Vargas?", at: 300, mid: deckMid("v1") };
const deckA: Turn = { role: "assistant", text: "Use Blitz.", at: 301, visualId: "v1" };
const desktop: SharedTurn = { mid: "m1", q: "Where after the stables?", answer: "Meet Shadow.", at: 100, place: "South Figaro", title: "South Figaro" };
const web: SharedTurn = { mid: "w9-q", q: "Anything to miss?", answer: "Shadow's scene.", at: 500 };

test("another device's questions go in by when they were asked, the Deck's own aren't added twice", () => {
  const r = mergeShared([deckQ, deckA], [desktop, { mid: deckMid("v1"), q: "Vargas?", answer: "Use Blitz.", at: 300 }, web])!;
  assert.deepEqual(r.map((t) => t.text), ["Where after the stables?", "Meet Shadow.", "Vargas?", "Use Blitz.", "Anything to miss?", "Shadow's scene."]);
  assert.equal(r[1].fromAccount, true);
  assert.equal(r[1].place, "South Figaro");
  assert.equal(r[5].fromAccount, true);
});

test("nothing new: null, so the conversation isn't redrawn", () => {
  const once = mergeShared([deckQ, deckA], [desktop])!;
  assert.equal(mergeShared(once, [desktop]), null);
  assert.equal(mergeShared([], []), null);
});

test("turns from before times were kept stay together after the one before them", () => {
  const old: Turn[] = [{ role: "user", text: "old q" }, { role: "assistant", text: "old a" }, { role: "assistant", text: "a note" }];
  const r = mergeShared(old, [web])!;
  assert.deepEqual(r.map((t) => t.text), ["old q", "old a", "a note", "Anything to miss?", "Shadow's scene."]);
});

test("a guest's own questions come back after a restart with their ticked steps", () => {
  const kept: SharedTurn = { mid: deckMid("v1"), q: "Vargas?", answer: "Use Blitz.", at: 300, steps: [{ kind: "step", text: "Use Blitz" }], doneSteps: [0] };
  const r = mergeShared([], [kept])!;
  assert.equal(r[0].mid, "dv1-q");
  assert.deepEqual(r[1].doneSteps, [0]);
  assert.equal(mergeShared(r, [kept]), null);
});

console.log(`\n${passed} tests passed`);
process.exit(process.exitCode || 0);
