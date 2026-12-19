// Run: npx tsx tests/running.test.ts
import { stepBrief, splitCue, meetingPoint, questScene, separateTitle } from "../src/questBrief";
import { checkedSteps, focusedTurn, taskRows } from "../src/logFocus";
import { focusMedia } from "../src/focusMedia";
import type { Turn } from "../src/api";
import assert from "node:assert/strict";
import { cleanShortcutName, followGame, gameFromFileName, runningFrom, streamingService, swapConversation } from "../src/running";

let passed = 0;
function test(name: string, fn: () => void) {
  try { fn(); passed++; console.log("PASS  " + name); }
  catch (e: any) { console.log("FAIL  " + name + "   -> " + String(e.message).split("\n")[0]); process.exitCode = 1; }
}

test("Quest Log and Ask share a single action, with reversible progress and no warning checks",()=>{
  const a: Turn={role:"assistant",text:"A",place:"The Hollow",steps:[
    {kind:"step",text:"Meet Arron"},{kind:"warning",text:"Careful"},{kind:"step",text:"Buy Ring of Flinging"}]};
  const b: Turn={...a,doneSteps:[0,1]};
  assert.equal(taskRows(b).length,2);
  assert.deepEqual(checkedSteps([b]),["Meet Arron"]);
  assert.equal(focusedTurn([b])?.objective?.steps[0].i,2);
  assert.equal(focusedTurn([a])?.objective?.steps.length,1);
  assert.equal(focusedTurn([b,{...a,steps:[],place:"Grymforge"}]),null);
  assert.equal(focusedTurn([b,{...a,nowGoal:false}])?.turn,b);
  assert.equal(focusedTurn([{...a,doneSteps:[0,2]}])?.objective,undefined);
  assert.deepEqual(checkedSteps([a]),[]);
  assert.equal(focusMedia("Meet Arron",{points:[{x:0.1,y:0.1,label:"Arron"}]},"shot")?.kind,"spot");
});

test("Quest Log shows only an extra detail grounded in this step and the original answer",()=>{
  const s={kind:"step",label:"Buy a Memory Stone",text:"Buy a Memory Stone from the Twin Maiden Husks",detail:"It adds a spell slot automatically."};
  const later={kind:"step",text:"Memorize another spell"};
  const answer="Buy the **Memory Stone**. It adds a **spell slot** automatically. Memorize another spell.";
  assert.equal(stepBrief(s,answer,[s,later]).quote,s.detail);
  assert.equal(stepBrief(s,answer,[s,later]).action,s.text);
  assert.equal(stepBrief({...s,detail:"It costs 500 runes."},answer,[]).quote,undefined);
  assert.equal(stepBrief({...s,detail:"It adds a spell slot automatically. Memorize another spell."},answer,[later]).quote,undefined);
  assert.equal(stepBrief({...s,detail:s.text},s.text,[]).quote,undefined);
  assert.equal(stepBrief({...s,detail:"attack now."},"Do not attack now.",[]).quote,undefined);
  assert.equal(separateTitle("Buy a Memory Stone",s.label),"");
  assert.equal(separateTitle("Get another spell slot",s.label),"Get another spell slot");
  assert.equal(questScene(s),"trade");
  assert.equal(questScene({text:"購入する"}),"trade");
  assert.equal(questScene({...s,...stepBrief(s,answer,[],true)}),"battle");
  assert.equal(questScene({...s,choice:true}),"choice");
  assert.equal(questScene(),"camp");
  assert.deepEqual(splitCue("Twin Maiden Husks · Roundtable Hold · 3,000 runes"),{line:"Twin Maiden Husks · Roundtable Hold",price:"3,000 runes"});
  assert.equal(splitCue("Grove · X 120 Y 210").price,undefined);
  assert.equal(splitCue("Shop · 5,000 Gold").price,"5,000 Gold");
});

test("only the current named person gets a location, and only from a checked and unambiguous entry",()=>{
  const person={name:"Zorru",confirmed:true,where:"Makeshift prison path"};
  const s={text:"Speak to Zorru"};
  assert.equal(meetingPoint(s,[person]),person.where);
  assert.equal(meetingPoint({...s,sub:person.where},[person]),undefined);
  assert.equal(meetingPoint({...s,battle:true},[person]),undefined);
  assert.equal(meetingPoint({text:"Talk to Zorrus"},[person]),undefined);
  assert.equal(meetingPoint(s,[{...person,confirmed:false}]),undefined);
  assert.equal(meetingPoint(s,[person,{...person,where:"Cave"}]),undefined);
  assert.equal(meetingPoint({text:"Go to the beach",detail:"Ask Zorru another time"},[person]),undefined);
});

const steamGame = { name: "ELDEN RING", appId: 1245620, shortcut: false };
const shortcut = (name: string) => ({ name, appId: 3123456789, shortcut: true });

test("a Steam game: its name and app", () => {
  assert.deepEqual(runningFrom(steamGame, null), { name: "ELDEN RING", appId: 1245620, key: "steam:1245620" });
});

test("a Steam ROM Manager shortcut: its name without the tags, not the shortcut's id", () => {
  assert.equal(cleanShortcutName("Metroid Prime (GC)"), "Metroid Prime");
  assert.equal(cleanShortcutName("The Legend of Zelda: Breath of the Wild [Ryujinx]"), "The Legend of Zelda: Breath of the Wild");
  assert.equal(cleanShortcutName("Persona 5 Royal"), "Persona 5 Royal");
  assert.deepEqual(runningFrom(shortcut("Metroid Prime (GC)"), null), { name: "Metroid Prime", appId: 0, key: "name:metroidprime" });
});

test("an emulator's or frontend's own shortcut: its game from the backend, else nothing (not \"RetroArch\")", () => {
  assert.equal(runningFrom(shortcut("RetroArch"), null), null);
  assert.equal(runningFrom(shortcut("ES-DE"), {}), null);
  assert.equal(runningFrom(shortcut("EmulationStation-DE"), null), null);
  assert.deepEqual(runningFrom(shortcut("ES-DE"), { emulator: "Dolphin", name: "Metroid Prime", key: "kaaa" }), { name: "Metroid Prime", appId: 0, key: "name:metroidprime" });
});

test("a file with no name: \"Which game is this?\" (nothing goes to questions as its game); \"Not a game\": nothing", () => {
  const g = runningFrom(shortcut("RetroArch"), { emulator: "RetroArch", name: null, key: "kbbb", ask: true });
  assert.deepEqual(g?.ask, { key: "kbbb", emulator: "RetroArch" });
  assert.equal(runningFrom(shortcut("RetroArch"), { emulator: "RetroArch", name: null, key: "kbbb", notGame: true }), null);
});

test("a shortcut named after its file: the game's name from it, or no game when it's a tool", () => {
  assert.equal(runningFrom(shortcut("PS5Upload-12.6.11-linux-x64.appimage"), null), null);
  assert.equal(gameFromFileName("PS5Upload-12.6.11-linux-x64.appimage"), null);
  assert.equal(gameFromFileName("Heroic-2.15.2.AppImage"), null);
  assert.equal(gameFromFileName("Hades_v1.38.x86_64"), "Hades");
  assert.equal(gameFromFileName("ProtonUp-Qt-2.10.2-x86_64.AppImage"), null);
  assert.equal(gameFromFileName("Celeste-linux-x64.AppImage"), "Celeste");
  assert.equal(gameFromFileName("start.sh"), null);
  assert.equal(gameFromFileName("12.6.11.appimage"), null);
  assert.equal(gameFromFileName("Hollow Knight"), "Hollow Knight");
  assert.deepEqual(runningFrom(shortcut("Celeste-linux-x64.AppImage"), null), { name: "Celeste", appId: 0, key: "name:celeste" });
});

test("streaming apps: the game on their screen, never the app (Dec 3 2026)", () => {
  assert.equal(streamingService("NVIDIA GeForce NOW"), "GeForce NOW");
  assert.equal(streamingService("Xbox Cloud Gaming (Beta)"), "Xbox Cloud Gaming");
  assert.equal(streamingService("Moonlight"), "Moonlight");
  assert.equal(streamingService("Shadow of the Tomb Raider"), null);
  assert.equal(streamingService("Luna Abyss"), null);
  assert.deepEqual(runningFrom(shortcut("NVIDIA GeForce NOW"), null), { name: "GeForce NOW", appId: 0, key: "stream:geforcenow", stream: { service: "GeForce NOW" } }, "not seen yet");
  assert.deepEqual(runningFrom(shortcut("NVIDIA GeForce NOW"), null, "The Thing: Remastered"), { name: "The Thing: Remastered", appId: 0, key: "name:thethingremastered", stream: { service: "GeForce NOW" } });
});

test("following the game: switch to it, stay (with Switch) when switching is off and there are questions", () => {
  assert.equal(followGame("steam:1", null, { auto: true, hasHistory: true }), "switch");
  assert.equal(followGame("steam:1", "steam:1", { auto: true, hasHistory: true }), "none");
  assert.equal(followGame("steam:1", "name:x", { auto: false, hasHistory: true }), "offer");
  assert.equal(followGame("steam:1", "name:x", { auto: false, hasHistory: false }), "switch", "nothing asked yet: nothing to keep");
  assert.equal(followGame(undefined, "name:x", { auto: true, hasHistory: true }), "none", "waiting for Which game is this?");
  // Audit B4 (Dec 14 2026): a question waiting for its answer holds the switch until the answer is in.
  assert.equal(followGame("steam:1", "name:x", { auto: true, hasHistory: true, busy: true }), "wait");
  assert.equal(followGame("steam:1", "name:x", { auto: true, hasHistory: true, busy: false }), "switch", "then it switches");
  assert.equal(followGame("steam:1", "steam:1", { auto: true, hasHistory: true, busy: true }), "none", "the same game: nothing to wait for");
});

test("each game's conversation comes back when it starts again; at most 8 kept", () => {
  const saved = new Map<string, string[]>();
  assert.equal(swapConversation(saved, "steam:1", ["a", "b"], "name:x"), undefined, "a new game: a new conversation");
  assert.deepEqual(swapConversation(saved, "name:x", ["c"], "steam:1"), ["a", "b"], "back to the first: its conversation");
  assert.deepEqual(swapConversation(saved, "steam:1", ["a", "b", "d"], "name:x"), ["c"]);
  assert.equal(swapConversation(saved, "name:x", [], null), undefined, "an empty one isn't kept");
  assert.equal(saved.has("name:x"), false);
  for (let i = 0; i < 12; i++) swapConversation(saved, `g${i}`, ["q"], `g${i + 1}`);
  assert.ok(saved.size <= 8);
  assert.equal(saved.has("steam:1"), false, "the oldest went first");
});

console.log(`\n${passed} passed`);
