// A short quote can add the result, cost or method without showing the whole answer again.
// Never search another paragraph or another answer for filler. Hidden details stay available.
import { focusItem } from './focusItem';

type Step = {kind?:string; label?:string; text:string; where?:string; detail?:string};
export type Brief = { action?:string; quote?:string; choice?:boolean; battle?:boolean };

const plain = (s='') => s.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1')
  .replace(/[*_\x60~]/g,'').replace(/\s+/g,' ').trim();
const key = (s:string) => plain(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
export function separateTitle(goal:string,task:string) {
  const title=plain(goal);
  const normalized=key(title);
  return normalized && title.length<=60 && !/[.…?!。！？]$/.test(title) &&
    !key(task).includes(normalized) && !normalized.includes(key(task)) ? title : '';
}

export function stepBrief(step:Step, answer:string, others:Step[], combat?:boolean):Brief {
  const mode:Brief = combat ? {battle:true} : step.kind==='choice' ? {choice:true} : {};
  if(step.label && step.label!==step.text) mode.action=step.text;
  if(!step.detail) return mode;
  const text=plain(step.detail);
  if(!text || text.length>142 || /https?:\/\/|<\w|…|\.{3}/.test(text)) return mode;
  // A substring could drop a condition or negation. Only promote a complete passage.
  const source=plain((answer || '').slice(0,8000));
  const i=source.indexOf(text);
  if(i<0 || (i && !/[.!?。！？]$/.test(source.slice(0,i).trimEnd()))) return mode;
  if(i+text.length<source.length && !/[.!?。！？]$/.test(text)) return mode;
  const visible=plain([step.label,step.where,step.text].filter(Boolean).join(' '));
  const compact=key(text);
  if(!compact || key(visible).includes(compact)) return mode;
  const seen=new Set(visible.toLowerCase().match(/[\p{L}\p{N}]+/gu));
  const words=text.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
  const novel=words.filter(word=>!seen.has(word));
  if(novel.length<2 && !novel.some(w=>w.length>=5 || /\d/.test(w) || /[\p{Script=Han}\p{Script=Hiragana}]/u.test(w))) return mode;
  if(others.some(s=>s!==step && [s.label,s.text,s.where].some(line=>{
    const phrase=key(line||'');
    return phrase.length>=4 && compact.includes(phrase) && !key(visible).includes(phrase);
  }))) return mode;
  return {...mode,quote:text};
}

// Decoration only. Recognise the purchase verb in the supported languages.
// An unrecognised action always gets the neutral landscape.
export function questScene(step?:Brief & {text:string}) {
  if(!step) return 'camp';
  if(step.battle) return 'battle';
  if(step.choice) return 'choice';
  return /^(?:buy|purchase|compr(?:a|e|ar)|achete[rz]|achète|kauf(?:e|en)?|купи(?:ть|те)?)(?:\s|$)|购买|买下|購入|買う|구매|구입/iu.test(step.text.trim())?'trade':'trail';
}

// Keep amounts and units together. Split only explicitly separated prices, never coordinates.
export function splitCue(sub?:string) {
  const parts=(sub||'').split(/\s+·\s+/);
  const end=parts[parts.length-1];
  const amount=/^(?:[\d.,\s]+)\s*(?:runes?|gold|souls?|g|gil|coins?|rupees?|runas?|almas|ouro|oro|or|seelen|рун[аы]?|ルーン|卢恩|룬)$/iu;
  if(parts.length>1 && amount.test(end)) return {line:parts.slice(0,-1).join(' · '),price:end};
  return {line:sub};
}

export type LocalPerson = {name:string; where?:string; confirmed?:boolean};

// Only one explicitly named person in this area, with a checked, succinct location.
// No guesses from the selected item, a first name, a later step or an area description.
export function meetingPoint(active:Brief & {text:string;sub?:string;detail?:string}, people?:LocalPerson[]) {
  if (!people?.length || active.battle || active.choice) return;
  const named=people.filter(p=>p.name && focusItem(active.text,[p]));
  if (named.length!==1 || !named[0].confirmed) return;
  const where=plain(named[0].where);
  if (!where || where.length>84 || !key(where)) return;
  if (key([active.text,active.sub,active.quote].join(' ')).includes(key(where))) return;
  return where;
}
