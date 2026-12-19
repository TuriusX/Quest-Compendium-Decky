// Kept identical in the two clients. A step is local to its answer, even if a
// visual finishes after the player switched games or checked another step.
export type StepPick = { name:string; kind:'gear'|'progression'; effect?:string };
type Step = {kind:string; text:string; label?:string; where?:string; pick?:StepPick};
export type ActionContext = { place?:string; actions:string[]; completed:string[]; item?:string };
export function actionContext(steps:Step[]|undefined, place?:string, completed:string[]=[]):ActionContext|undefined {
  const tasks=steps?.filter(s=>s.kind!=='warning' && s.text.trim()).slice(0,4) || [];
  if(!tasks.length) return;
  return {
    actions:tasks.map(s=>s.text.slice(0,140)),
    ...(!place?.trim()?{}:{place:place.trim().slice(0,100)}),
    completed:completed.filter(Boolean).slice(0,3).map(s=>s.slice(0,120)),
    ...(tasks[0].pick?{item:tasks[0].pick.name}:{})
  };
}

// A leading warning applies before the first decision. Keep it visible even
// when later steps are folded. Checking that step retires it until undo.
export function beforeChoice(steps:Step[]|undefined,current:number) {
  return !!steps && steps[0]?.kind==='warning' && current>=1 &&
    current===steps.findIndex(s=>s.kind!=='warning');
}

// Don't let a second clause like "what does it do?" veto a concrete request.
// Pure build, lore, value and mechanics questions leave the current goal alone.
export function asksForAction(q:string):boolean {
  const text=q.normalize('NFKC').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
  if (/\b(?:i|we) (?:want|need|am trying|are trying) to (?:buy|purchase|pick up|find|equip|obtain|collect|unlock|reach|beat|rescue)\b/i.test(text)) return true;
  if (/\b(?:should (?:i|we)|is it safe to) (?:jump|enter|open|shoot|drop|attack|kill|spare|use|choose|save|rescue|take|leave)\b/i.test(text)) return true;
  return /\b(?:what(?:'s| is) (?:the )?(?:one |best |first )?(?:thing|item|weapon|armou?r) to|(?:what|which)(?: [\p{L}'-]+){0,4} (?:should|can|do|could|would) (?:i|we)|(?:how|where) (?:can|do|should) (?:i|we)|help me) (?:go |best )?(?:buy|purchase|get(?! for\b)|grab|find|take|pick(?: up)?|equip|use(?! (?:it|this|that) for\b)|open|unlock|save|reach|beat|choose|do next|go next)\b/iu.test(text);
}

type Gear = {id:string; name:string; effect?:string; elsewhere?:boolean; card?:{pic?:string;picHidden?:boolean;rid:string;page?:{title:string;url:string;site:string}}};
export const norm=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
// Match the full item before filtering marks, so a hidden entry cannot
// reappear under a generated ID. Never put a destination item in Explore area.
export function actionGear<T extends Gear>(step:Step|undefined, gear:T[], icon?:Gear['card']) {
  const pick=step?.pick;
  if(!step || typeof pick?.name!=='string' || !pick.name.trim() || step.kind!=='step') return gear;
  const local=gear.find(g=>norm(g.name)===norm(pick.name) && !g.elsewhere);
  if(local) {
    const card=local.card?.pic || local.card?.picHidden || !icon ? local.card : icon;
    return [{...local,...(card?{card}:{}),...(!local.effect && pick.effect?{effect:pick.effect}:{})}];
  }
  if(gear.some(g=>norm(g.name)===norm(pick.name))) return [];
  return [{...pick,id:'action.'+norm(pick.name),where:step.where,how:step.text,card:icon,temporary:true}];
}

// A video explains the route. Keep the named item's picture available too,
// without adding an unrelated area row or duplicating another illustration.
export function besideVideo(step:Step|undefined,gear:Gear[]) {
  return !!step?.pick && step.kind==='step' && gear.some(g=>norm(g.name)===norm(step.pick!.name)
    && !g.elsewhere && !!g.card?.pic && !g.card.picHidden);
}

// A verified route may have separate offsets for successive tasks. Never show
// the first offset after advancing, even when titles use the same place name.
export function actionVisual<T extends {kind:string;start?:number;seconds?:number;actionStarts?:Record<string,number>;actionItem?:string}>(
    v:T|undefined, steps:Step[]|undefined, currentIndex:number):T|undefined {
  if(v?.kind==='picture' && v.actionItem) {
    const name=steps?.[currentIndex]?.pick?.name;
    return name && norm(name)===norm(v.actionItem) ? v : undefined;
  }
  if(!v?.actionStarts || v.kind!=='video')return v;
  if(!steps?.[currentIndex] || steps[currentIndex].kind==='warning')return;
  const i=steps.slice(0,currentIndex).filter(s=>s.kind!=='warning').length;
  const start=v.actionStarts[String(i)];
  return Number.isInteger(start) && start>=0 && start<(v.seconds||0) ? {...v,start} : undefined;
}
