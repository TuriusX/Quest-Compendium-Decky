// Run: npx tsx tests/talkVoice.test.ts   (Talk on the Deck, Dec 1 2026)
import assert from "node:assert/strict";
import { mergeTalkMsgs, nextSentences, sharedHistory, speakable, spokenParts } from "../src/talkVoice";

import { parseAnswer, readerPages } from "../src/format";

let passed = 0;
function test(name: string, fn: () => void) {
  try { fn(); passed++; console.log("PASS  " + name); }
  catch (e: any) { console.log("FAIL  " + name + "   -> " + String(e.message).split("\n")[0]); process.exitCode = 1; }
}

test("finished sentences go to the voice as the reply is written, the rest when it's done", () => {
  const a = nextSentences("In the house south of the inn. Check the clo", 0, false);
  assert.deepEqual(a.sentences, ["In the house south of the inn."]);
  const b = nextSentences("In the house south of the inn. Check the clock on the wall.", a.upTo, true);
  assert.deepEqual(b.sentences, ["Check the clock on the wall."]);
  assert.deepEqual(nextSentences("Use Mt.Kolts route 1.5 times", 0, false).sentences, []);
});

test("what a voice shouldn't read is taken out", () => {
  assert.equal(speakable("**Shadow** is in the [café](https://x)."), "Shadow is in the café.");
});

test("Talk from both copies, by id, oldest first, the newest kept", () => {
  const m = mergeTalkMsgs([{ id: "dk2-q", role: "user", text: "b", at: 3 }], [{ id: "k1-q", role: "user", text: "a", at: 1 }, { id: "dk2-q", role: "user", text: "b", at: 3 }]);
  assert.deepEqual(m.map((x) => x.id), ["k1-q", "dk2-q"]);
  assert.equal(mergeTalkMsgs([], Array.from({ length: 50 }, (_, i) => ({ id: `k${i}`, role: "user" as const, text: "x", at: i }))).length, 40);
});

test("Ask answers are read a part at a time, each ending at a paragraph or sentence (as the desktop's card)", () => {
  const para = (n: number, w: string) => Array.from({ length: n }, () => w).join(" ") + ".";
  const text = `**Go north.** ${para(40, "word")}

${para(30, "more")}

- ${para(50, "step")}
- [Last](https://x) bit.`;
  const parts = spokenParts(text);
  assert.ok(parts.length >= 2, `${parts.length} parts`);
  assert.ok(parts[0].startsWith("Go north."), parts[0].slice(0, 20));
  assert.ok(!/[*\[\]]|https/.test(parts.join(" ")), "markdown left in");
  assert.ok(parts.every((p) => p.split(" ").length <= 65 * 1.6), "a part too long");
  assert.ok(parts[parts.length - 1].endsWith("Last bit."), "short tail joins the part before");
  assert.deepEqual(spokenParts("Just one line."), ["Just one line."]);
});

test("Ask and Talk are one conversation, in the order things were said (Dec 6 2026)", () => {
  const ask = [
    { role: "user", text: "old one" }, // (before Dec 1 2026: no time, the oldest)
    { role: "assistant", text: "old answer" },
    { role: "user", text: "How do I beat the squadron?", at: 100 },
    { role: "assistant", text: "Three waves; use Thunder.", at: 101 },
  ];
  const talk = [
    { role: "user", text: "Hi", at: 10 },
    { role: "assistant", text: "Hey!", at: 11 },
    { role: "user", text: "How many waves?", at: 200 },
    { role: "assistant", text: "Three.", at: 201 },
  ];
  assert.deepEqual(sharedHistory(ask, talk.slice(0, 2)).map((m) => m.text), ["old one", "old answer", "Hi", "Hey!", "How do I beat the squadron?", "Three waves; use Thunder."]);
  assert.deepEqual(sharedHistory(ask, talk, 4).map((m) => m.text), ["How do I beat the squadron?", "Three waves; use Thunder.", "How many waves?", "Three."]);
  assert.deepEqual(sharedHistory([{ role: "system", text: "x", at: 1 }, { role: "user", text: " ", at: 2 }], []), []);
});

test("Read natural landmarks, retain destination coordinates and stats", () => {
  assert.deepEqual(spokenParts("1. **Arron** (X: 205, Y: 545)\n• Buy the ring for 1.5 kg of loot."), ["Arron. Buy the ring for 1.5 kg of loot."]);
  assert.deepEqual(spokenParts("Go to (X: -12, Y: 35)."), ["Go to (X: -12, Y: 35)."]);
});

test("Controller pages preserve decimals, list order and long CJK directions", () => {
  const blocks = parseAnswer("## The Hollow\n1. Walk 1.5 metres.\n2. Find Arron.\n\n" + "北へ進む".repeat(240));
  const pages = readerPages(blocks);
  assert(pages.length > 2);
  assert.equal(pages.flat().map(b => b.text).join(""), blocks.map(b => b.text).join(""));
  assert(pages.every(page => page.length <= 4 && page.every(b => b.text.length <= 235)));
});

console.log(`\n${passed} tests passed`);
process.exit(process.exitCode || 0);
