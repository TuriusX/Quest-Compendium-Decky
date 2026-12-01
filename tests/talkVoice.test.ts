// Run: npx tsx tests/talkVoice.test.ts   (Talk on the Deck, Dec 1 2026)
import assert from "node:assert/strict";
import { mergeTalkMsgs, nextSentences, speakable } from "../src/talkVoice";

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

console.log(`\n${passed} tests passed`);
process.exit(process.exitCode || 0);
