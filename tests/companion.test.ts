import assert from "node:assert/strict";
import {reconcile,editFor} from '../src/companion';
import {focusedTurn,checkedSteps} from '../src/logFocus';
import type {Turn, Snapshot} from '../src/api';
const s={mid:'d1-q',answerId:'d1-a',q:'Where?',answer:'Look',at:10,steps:[
  {kind:'warning' as const,text:'Wait'},
  {kind:'step' as const,text:'Unlock'},
  {kind:'step' as const,text:'Enter'}]};
const second={...s,mid:'d2-q',answerId:'d2-a',at:50};
const snap:Snapshot={ok:true,tabId:'g',turns:[s,second],focus:s.mid};
const history:Turn[]=[{role:'user',text:'Where?',mid:s.mid,at:10},{role:'assistant',text:'Look',at:11,steps:s.steps,visualId:'visual',shot:'shot'}];
const first=reconcile(history,snap,0)!;
assert.equal(first.length,4);
assert.equal(first[1].shot,'shot');
assert.equal(first[1].visualId,'visual');
assert.equal(focusedTurn(first)?.index,1);
assert.equal(focusedTurn(first)?.current?.id,'1');
assert.equal(reconcile(first,snap,0),null);
assert.equal(reconcile(first,{...snap,answersOnly:true,turns:[{...s,doneSteps:[1]}]},0),null);
assert.equal(reconcile(first,{ok:true,unchanged:true},0),null);
assert.equal(editFor(first,first[1],0,true),undefined);
assert.deepEqual(editFor(first,first[1],1,true),{tabId:'g',answerId:'d1-a',mid:'d1-q',index:1,done:true,text:'Unlock'});
const next=reconcile(first,{...snap,turns:[{...s,doneSteps:[1]},second]},0)!;
assert.equal(focusedTurn(next)?.current?.id,'2');
assert.deepEqual(checkedSteps(next),['Unlock']);
assert.equal(focusedTurn(reconcile(next,snap,0)!)?.current?.id,'1');
assert.equal(focusedTurn(reconcile(next,{...snap,focus:second.mid},0)!)?.index,3);
assert.equal(focusedTurn(reconcile(next,{...snap,focus:null},0)!),null);
assert.equal(reconcile([],snap,50),null);
assert.equal(reconcile(first,{...snap,turns:[{...s,answerId:'changed',doneSteps:[1]},second]},0),null);
console.log('Deck progress, media, warning indexes, older objectives, undo, stale and erased answers passed.');
