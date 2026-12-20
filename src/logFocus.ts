import { stepBrief } from "./questBrief";
import type { Turn } from "./api";

// One selector for both the panel and Ask. Original indexes include any interleaved warnings.
export function taskRows(turn:Turn) {
  return (turn.steps || []).flatMap((s,i) => !s.text || s.kind==="warning" || turn.passed?.includes(i) ? [] : [{
    id:String(i), text:s.label || s.text, sub:s.where,
    ...stepBrief(s,turn.text,turn.steps || [],turn.combat),
    detail:s.label && s.label!==s.text ? s.text : s.detail,
    tick:true, done:!!turn.doneSteps?.includes(i)
  }]);
}
export function focusedTurn(history:Turn[]) {
  let selected=-1;
  for(let i=history.length-1;i>=0;i--)if(history[i].role==="assistant"&&history[i].selected&&!history[i].collapsed){selected=i;break;}
  let place = "";
  let newer = false;
  for(let index=history.length-1;index>=0;index--){
    const turn=history[index];
    if(turn.role!=="assistant" || turn.collapsed) continue;
    if(turn.selected===false || (selected>=0 && index!==selected)) continue;
    const at=turn.place?.trim().toLowerCase();
    if(at && place && at!==place) return null;
    if(at) place=at;
    if(turn.combat && newer) return null;
    const rows=taskRows(turn);
    if(rows.length && (turn.selected || turn.nowGoal!==false || turn.combat)){
      const current=rows.find(r=>!r.done);
      const objective=current ? { title:turn.title || "", steps:[{i:Number(current.id),text:turn.steps![Number(current.id)].text.slice(0,140)}] } : undefined;
      return {turn,index,current,objective};
    }
    newer=true;
  }
  return null;
}

// Recompute from the conversation. Undo is immediate and cannot leave a second copy in a cache.
export function checkedSteps(history:Turn[]):string[] {
  const done = new Set<string>();
  for(const turn of history.slice(-12).reverse()){
    if(turn.role!=="assistant" || turn.collapsed || turn.combat) continue;
    for(const i of turn.doneSteps || []){
      const s=turn.steps?.[i];
      if(s && s.kind!=="warning" && s.text.trim()) done.add(s.text.trim().slice(0,120));
      if(done.size===6) return [...done];
    }
  }
  return [...done];
}
