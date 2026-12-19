import { focusItem } from './focusItem';

type Spot = { x:number; y:number; label:string; fromArea?:boolean };
type Source = {
  points?:Spot[]; donePoints?:number[]; drawn?:{alt:string;on:string}; drawnHidden?:boolean;
  visual?:{kind:'video';title:string;actionStarts?:Record<string,number>}|{kind:'picture';alt:string;actionItem?:string}|{kind:'link'}; visualHidden?:boolean;
};
// Reuse only media attached to the answer being followed. A match must name
// the action's subject. Proximity, the game title and future steps don't count.
export function focusMedia(action:string, source:Source, shot?:string, single=false) {
  const candidates = (source.points||[]).flatMap((p,i)=>
    p.fromArea || source.donePoints?.includes(i) || !p.label ||
    !(p.x>=0 && p.x<=1 && p.y>=0 && p.y<=1) ? [] : [{name:p.label,point:p}]);
  const match = shot && focusItem(action,candidates);
  if (match && candidates.filter(c=>c.name===match.name).length===1)
    return {kind:'spot' as const, shot:shot!, point:match.point};
  const named = (label:string) => {
    if (!label?.trim()) return false;
    if (focusItem(action,[{name:label}])) return true;
    const words = (text:string)=>text.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
    const keywords = new Set(words(action).filter(s=>s.length>=4));
    return [...new Set(words(label))].filter(s=>keywords.has(s)).length>=2;
  };
  if (!source.drawnHidden && source.drawn && ((single && source.drawn.on==='screen') || named(source.drawn.alt)))
    return {kind:'drawn' as const};
  if (!source.visualHidden && source.visual && source.visual.kind!=='link' &&
      ((source.visual.kind==='video' && !!source.visual.actionStarts) || (source.visual.kind==='picture' && !!source.visual.actionItem) || named(source.visual.kind==='picture'?source.visual.alt:source.visual.title))) return {kind:'visual' as const};
  return null;
}
