import assert from "node:assert/strict";
import { starterCopy, starterGame, starterQuestions } from "../src/firstAsk";

const games = [
  [1245620, "Elden Ring", "elden"], [1086940, "Baldur’s Gate 3", "baldur"],
  [1091500, "Cyberpunk 2077", "cyberpunk"], [367520, "Hollow Knight", "hollow"],
] as const;
const locales = Object.keys(starterCopy) as (keyof typeof starterCopy)[];
assert.equal(locales.length, 9);
for (const [appId, name, expected] of games) {
  assert.equal(starterGame(appId, "Localized name"), expected);
  assert.equal(starterGame(0, name), expected);
  for (const locale of locales) {
    const pair = starterQuestions(locale, { appId, name });
    assert.equal(new Set(pair).size, 2);
    assert.ok(pair.every(q => q.trim() && !q.includes("{game}")));
  }
}
for (const locale of locales) {
  const name = "日本語 $&";
  for (const appId of [0, 1173820]) {
    assert.ok(starterQuestions(locale, { appId, name }).every(q => q.includes(name)));
  }
  const { erDemo, bgDemo, free, changed, demo, hint, back } = starterCopy[locale];
  assert.ok([...erDemo, ...bgDemo, free, changed, demo, hint, back].every(s => s.trim()));
}
assert.equal(starterGame(0, "BG3"), "baldur");
assert.equal(starterGame(0, "ELDEN RING NIGHTREIGN"), "other");
assert.equal(starterGame(12345, "Hollow Knight"), "other");
console.log("PASS  editable starters, localized game lookup and both offline examples in all nine languages");
