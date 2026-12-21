import assert from 'node:assert/strict';
import { checkedSteps,focusedTurn } from '../src/logFocus';
import type { Turn } from '../src/api';
import { actionContext, actionGear, actionVisual, besideVideo, asksForAction, beforeChoice } from '../src/questAction';
import { accents, choices, deckLabels, parseAccent } from '../src/playing';

assert.equal(choices.length,10);
for(const name of choices) {
  assert.equal(parseAccent(name),name);
  assert.match(accents[name],/^#[a-f0-9]{6}$/);
}
for(const invalid of [null,'unknown','constructor','__proto__']) assert.equal(parseAccent(invalid),'gold');
assert.equal(Object.keys(deckLabels).length,9);
for(const labels of Object.values(deckLabels)) {
  assert.equal(labels.length,2+choices.length);
  assert(labels.every(label=>label.trim().length>0));
}

const tasks=[
  {kind:'step',text:'Pick up the Check-in Key',pick:{name:'Check-in Key',kind:'progression' as const}},
  {kind:'warning',text:'Watch the charging enemy'},
  {kind:'step',text:'Take the Boxcutter',pick:{name:'Boxcutter',kind:'progression' as const}}
];
assert.equal(asksForAction("I'm standing by Arron and want something for a throwing build. What's the one thing to buy here and what does it do?"),true);
assert.equal(asksForAction("What does the Ring of Flinging do?"),false);
assert.equal(asksForAction("What should I buy and why is it good?"),true);
assert.equal(asksForAction("What is the story behind the tower?"),false);
assert.equal(asksForAction("I want to buy an extra spell slot at the hub. Who sells it?"),true);
assert.equal(asksForAction("Should I shoot the rope or is there a safer way?"),true);
assert.equal(asksForAction("What do I get for the gold edition?"),false);
assert.equal(asksForAction("What can I use this for?"),false);
const risky=[tasks[1],tasks[0],tasks[2]];
assert.equal(beforeChoice(risky,1),true);
assert.equal(beforeChoice(risky,2),false);
assert.equal(beforeChoice(tasks,0),false);
const context=actionContext(tasks,'General Store',['Open the Underpass gate']);
assert.deepEqual(context?.actions,['Pick up the Check-in Key','Take the Boxcutter']);
assert.deepEqual(context?.completed,['Open the Underpass gate']);
assert.equal(context?.item,'Check-in Key');
const clip={kind:'video',start:114,seconds:231,actionStarts:{0:114,1:142}};
assert.equal(actionVisual(clip,tasks,2)?.start,142);
assert.equal(actionVisual(clip,tasks,0)?.start,114);
assert.equal(actionVisual(clip,tasks,1),undefined);
assert.equal(actionVisual({...clip,actionStarts:{0:114}},tasks,2),undefined);
assert.equal(actionVisual({...clip,actionStarts:{0:114,1:999}},tasks,2),undefined);
const image={kind:'picture',actionItem:'Check-in Key'};
assert.equal(actionVisual(image,tasks,0),image);
assert.equal(actionVisual(image,tasks,2),undefined);
assert.equal(actionVisual(image,tasks,0),image); // undo
assert.equal(actionContext(tasks)?.place,undefined);
assert.equal(actionContext(tasks,'  Market ')?.place,'Market');
const earlier=[{id:'old',name:'Underpass Key'}];
assert.deepEqual(actionGear(tasks[0],earlier).map(g=>g.name),['Check-in Key']);
assert.deepEqual(actionGear(tasks[2],[]).map(g=>g.name),['Boxcutter']);
const real={id:'old',name:'Boxcutter',card:{rid:'here',pic:'local'}};
assert.deepEqual(actionGear(tasks[2],[real],{rid:'other',pic:'icon'}),[real]);
assert.deepEqual(actionGear(tasks[2],[{...real,elsewhere:true}]),[]);
assert.equal(actionGear(tasks[2],[{...real,card:{rid:'closed',picHidden:true}}],{rid:'other',pic:'icon'})[0].card?.rid,'closed');

const turn = {role:'assistant',text:'Find the key, then take the cutter.',steps:tasks,doneSteps:[0]} as Turn;
assert.deepEqual(checkedSteps([turn]),['Pick up the Check-in Key']);
assert.equal(focusedTurn([turn])?.current?.id,'2');
turn.doneSteps=[];
assert.equal(focusedTurn([turn])?.current?.id,'0');
assert.deepEqual(checkedSteps([turn]),[]);
console.log('PASS  game actions, per-step cards, watched chapters and undo');

assert.equal(besideVideo(tasks[2],[real]),true);
assert.equal(besideVideo(tasks[0],[real]),false);
assert.equal(besideVideo(tasks[2],[{...real,card:{...real.card,picHidden:true}}]),false);
assert.equal(besideVideo(tasks[2],earlier),false);

// Playing folds only an identical same-step illustration into item details.
import { sameStepIcon } from '../src/focusItem';
const iconPath='/api/wiki-pic/0123456789abcdef0123456789abcdef';
const ring={name:'Ring of Flinging',card:{pic:iconPath}};
const buy='Buy the Ring of Flinging';
assert.equal(sameStepIcon(buy,[ring],'https://example.test'+iconPath),true);
assert.equal(sameStepIcon('Buy a torch',[ring],iconPath),false);
assert.equal(sameStepIcon(buy,[{...ring,elsewhere:true}],iconPath),false);
assert.equal(sameStepIcon(buy,[ring],iconPath.slice(0,-1)+'0'),false);
assert.equal(sameStepIcon(buy,[{...ring,card:{...ring.card,picHidden:true}}],iconPath),false);
assert.equal(sameStepIcon(buy,[ring],'https://example.test/ring.webp'),false);

import {localScene,playingLabels} from '../src/playing';
assert.equal(localScene(1086940,'BG3','The Hollow'),'hollow.webp');
assert.equal(localScene(1245620,'ELDEN RING','Limgrave'),'er.webp');
assert.equal(localScene(1245620,'ELDEN RING','The Hollow'),undefined);
assert.equal(localScene(0,'Unlisted game','The Hollow'),undefined);
assert.equal(localScene(1086940,'BG3','constructor'),undefined);
assert.equal(Object.values(playingLabels).length,9);
