import type {Turn,Snapshot,StepEdit} from './api';
import {mergeShared} from './accountSync';

// A checkbox belongs to an answer and its question, never to a position in the merged history.
export function editFor(history:Turn[],turn:Turn,index:number,done:boolean):StepEdit|undefined{
  const at=history.indexOf(turn),q=history[at-1],step=turn.steps?.[index];
  if(at<1||turn.role!=='assistant'||q?.role!=='user'||!q.mid||!step||step.kind==='warning')return;
  return {mid:q.mid,index,text:step.text.slice(0,400),done,tabId:turn.sharedTab,answerId:turn.answerId};
}

export function reconcile(history:Turn[],snap:Snapshot,after:number):Turn[]|null{
  if(!snap.ok||snap.unchanged||!snap.turns)return null;
  const shared=snap.turns.filter(s=>s.at>after);
  if(snap.answersOnly)return mergeShared(history,shared);
  const byMid=new Map(shared.map(s=>[s.mid,s]));
  const merged=mergeShared(history,shared);
  let changed=!!merged;
  const result=(merged||history).map((a,i,all)=>{
    if(a.role!=='assistant')return a;
    const q=all[i-1],s=q?.role==='user'&&q.mid?byMid.get(q.mid):undefined;
    if(!s){
      if(a.selected && snap.focus!==q?.mid){changed=true;return {...a,selected:false}}
      return a;
    }
    if(a.answerId&&s.answerId!==a.answerId||a.sharedTab&&a.sharedTab!==snap.tabId)return a;
    const selected=s.mid===snap.focus;
    const compatible=(index:number)=>!!s.steps?.[index]&&s.steps[index].kind!=='warning'&&a.steps?.[index]?.text.slice(0,400)===s.steps[index].text;
    const done=(s.doneSteps||[]).filter(compatible),passed=(s.passed||[]).filter(compatible);
    if(a.sharedTab===snap.tabId&&a.answerId===s.answerId&&a.selected===selected&&
       String(a.doneSteps||[])===String(done)&&String(a.passed||[])===String(passed))return a;
    changed=true;
    return {...a,sharedTab:snap.tabId,answerId:s.answerId,selected,doneSteps:done,passed,
      looksDone:a.looksDone!==undefined&&done.includes(a.looksDone)?undefined:a.looksDone};
  });
  return changed?result:null;
}
