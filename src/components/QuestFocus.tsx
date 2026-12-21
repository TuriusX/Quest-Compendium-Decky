// Shared with the other client. Keep the primary control mounted when advancing
// so the next controller press, keyboard focus and the pointer stay in place.
import React, { useState } from 'react';
import { QuestScene } from './QuestScene';
import { questScene, separateTitle, splitCue, type Brief, type LocalPerson, meetingPoint } from '../questBrief';

const copy = {
  en: ['Current step','Checklist','Details','Complete','Explore area','Checked steps guide your next answer.','Ask about this step','How do I do this step?'],
  es: ['Paso actual','Pasos','Detalles','Completado','Explorar la zona','Los pasos marcados orientan la siguiente respuesta.','Preguntar por este paso','¿Cómo completo este paso?'],
  pt: ['Etapa atual','Etapas','Detalhes','Concluído','Explorar a área','As etapas marcadas orientam a próxima resposta.','Perguntar sobre a etapa','Como concluo esta etapa?'],
  de: ['Aktueller Schritt','Checkliste','Details','Erledigt','Gebiet erkunden','Abgehakte Schritte zählen bei der nächsten Antwort.','Zum Schritt fragen','Wie schaffe ich diesen Schritt?'],
  fr: ['Étape en cours','Étapes','Détails','Terminé','Explorer la zone','Les étapes cochées guident la prochaine réponse.','Question sur cette étape','Comment réussir cette étape ?'],
  ru: ['Текущий шаг','Все шаги','Подробнее','Готово','Изучить локацию','Отмеченные шаги учитываются в следующем ответе.','Спросить об этом шаге','Как выполнить этот шаг?'],
  ja: ['現在の手順','手順一覧','詳細','完了','エリアを調べる','チェックした手順が次の回答に反映されます。','この手順について質問','この手順はどう進めればいいですか？'],
  ko: ['현재 단계','단계 목록','자세히','완료','지역 탐색','체크한 단계가 다음 답변에 반영됩니다.','이 단계 질문하기','이 단계는 어떻게 진행하나요?'],
  zh: ['当前步骤','步骤清单','详情','已完成','探索区域','勾选的步骤会用于下次回答。','询问此步骤','如何完成这一步？'],
};

const completion = {
  en:['Mark done','Directions'],es:['Completar','Indicaciones'],pt:['Concluir','Instruções'],
  de:['Abhaken','Wegbeschreibung'],fr:['Valider','Itinéraire'],ru:['Готово','Как найти'],
  ja:['完了にする','行き方'],ko:['완료 표시','찾는 방법'],zh:['标记完成','路线'],
};
const headings = {
  en:['Objective','Decision','Battle plan'], es:['Objetivo','Decisión','Plan de combate'],
  pt:['Objetivo','Decisão','Plano de batalha'], de:['Ziel','Entscheidung','Kampfplan'],
  fr:['Objectif','Décision','Plan de bataille'], ru:['Цель','Выбор','План боя'],
  ja:['目標','選択','戦闘プラン'], ko:['목표','선택','전투 계획'], zh:['目标','选择','战斗计划'],
};
export type FocusLocale = keyof typeof copy;
export type FocusRow = Brief & {id:string; text:string; sub?:string; detail?:string; tick:boolean; done:boolean};
type Button = React.ElementType;


function Cue({value}:{value:string}) {
  const {line,price}=splitCue(value);
  return <small className="qf-cue">
    <span>{line}</span>
    {price && <span className="qf-price">
      <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <ellipse cx="8" cy="6" rx="6" ry="3"/><path d="M2 6v7c0 4 12 4 12 0V6M2 9.5c0 4 12 4 12 0M15 13q4-1 3-6-1-4-6-4"/>
      </svg>{price}
    </span>}
  </small>;
}

export function AreaButton({ locale, open, toggle, place, playing, Button = 'button' }:{
  playing?:boolean; locale:FocusLocale; open:boolean; toggle:()=>void; place?:string; Button?:Button;
}) {
  return <Button type="button" className={playing?"qf-area qf-playing":"qf-area"} aria-expanded={open} onClick={toggle}>
    <svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>
    </svg>
    <span>{copy[locale][4]}{place && <small>{place}</small>}</span>
    <Caret open={open}/>
  </Button>;
}
function Caret({open}:{open:boolean}) {
  return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{transform:open?'rotate(180deg)':''}}>
    <path d="M3 6l5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}

export function QuestFocus({locale, Button='button', playing=false, item, rows, goal, toggle, selected, select, expanded, expand, onRemove, children, ask, context, heading, complete, extra, people}:{
  playing?:boolean; item?:React.ReactNode;
  people?:LocalPerson[]; locale:FocusLocale; Button?:Button; rows:FocusRow[]; goal:string; toggle:(s:FocusRow)=>void;
  selected?:string|null; select?:(id:string)=>void; expanded:boolean; expand:(open:boolean)=>void;
  onRemove?:(s:FocusRow,e:React.MouseEvent)=>void; children?:React.ReactNode;
  ask?:(q:string)=>void; context?:boolean; heading?:string; complete?:boolean; extra?:React.ReactNode;
}) {
  const [details,setDetails] = useState('');
  const [current,list,more,finished,,hint,askLabel,question] = copy[locale];
  const active = rows.find(s=>!s.done);
  const done = !active && complete;
  if (!active && !done) return null;
  const count = rows.filter(s=>s.done).length;
  const detail = active?.detail!==active?.text && active?.detail!==active?.sub && active?.detail!==active?.quote ? active?.detail : undefined;
  const hasList = rows.length>1 || done;
  const scene=questScene(active);
  const title=active && separateTitle(goal,active.text);

  const location=active && meetingPoint(active,people);
  const [objective,decision,battle]=headings[locale];
  const eyebrow=done ? finished : heading || (active?.battle ? battle : active?.choice ? decision : title ? objective : current);
  function draft() {
    if(!active || !ask) return;
    const action=active.action || active.text;
    const context=[action,active.sub && !action.includes(active.sub)?active.sub:'',location].filter(Boolean);
    ask(question+' '+context.join(' · ').slice(0,240));
  }
  const show = !!active && details===active.id;
  const [markDone,directions]=completion[locale];
  const hasDirections=!!active?.action && ![active.text,active.sub,active.quote].includes(active.action);
  const canDetail=!!(detail || children || (playing && (title || hasDirections)));
  function row(s:FocusRow, main:boolean) {
    const contents = playing && main ? <>
      <span aria-hidden="true">✓</span>{markDone}
      <span className="qf-sr">{s.text}</span>
    </> : <>
      {s.tick && <span className="qf-box" aria-hidden="true">{s.done?'✓':''}</span>}
      <span className="qf-copy"><strong>{s.text}</strong>{!s.done && s.sub && s.sub!==s.text && (main?<Cue value={s.sub}/>:<small>{s.sub}</small>)}</span>
    </>;
    if(!s.tick) return <div key={s.id} className="qf-static">{contents}</div>;
    return <Button key={main?'active':s.id} type="button" role="checkbox" aria-checked={s.done}
      data-qc-log-now={main?'':undefined} data-qc-log-step={s.id} className={main?'qf-primary':'qf-other'}
      data-selected={!main && selected===s.id?'yes':undefined} onFocus={()=>select?.(s.id)}
      onContextMenu={onRemove&&!s.done?(e:React.MouseEvent)=>onRemove(s,e):undefined}
      onClick={()=>toggle(s)}>{contents}</Button>;
  }
  return <div className="qf-card" data-playing={playing?'yes':undefined} data-detail={show?'yes':undefined} data-complete={done?'yes':undefined}>

    {playing && active ? <>
      <div className="qf-line" aria-live="polite">
        <span className="qf-eyebrow"><span aria-hidden="true">◇</span> {heading || (active.battle ? battle : active.choice ? decision : current)}</span>
        {rows.some(s=>s.tick) && <span className="qf-score">
          {rows.length<=6 && rows.map(s=><i key={s.id} data-status={s.done?'done':s===active?'active':'later'} />)}
          {count}/{rows.length}
        </span>}
      </div>
      <div className="qf-face">
        <div className="qf-summary"><strong>{active.text}</strong>
          {active.sub && active.sub!==active.text && <Cue value={active.sub}/>}
        </div>
        {item}
      </div>
    </> : <>
    <div className="qf-banner" data-scene={scene} aria-live="polite">
      <QuestScene scene={scene}/>
      <div className="qf-kicker">{eyebrow}</div>
      {title && <div className="qf-goal" title={title}>{title}</div>}
      {rows.length>1 && rows.length<=6 && <div className="qf-track" aria-hidden="true">
        {rows.map(s=><i key={s.id} data-status={s.done?'done':s===active?'active':'later'}/>)}
      </div>}
    </div>
    {active ? row(active,true) : <div className="qf-static" role="status"><span className="qf-box">✓</span><span className="qf-copy"><strong>{goal}</strong></span></div>}


    </>}
    {location && <div className="qf-meet">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>
      </svg><span>{location}</span>
    </div>}
    {active?.quote && <div className="qf-quote">
      <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
        <path fill="currentColor" d="M8 2c1 6 2 7 7 8-5 1-6 2-7 8-1-6-2-7-7-8 5-1 6-2 7-8zm8-2 1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>
      </svg><span>{active.quote}</span>
    </div>}
    {extra}
    {playing && active && (active.tick || canDetail) && <div className="qf-actions">
      {active.tick && row(active,true)}
      {canDetail && <Button type="button" className="qf-directions" aria-expanded={show}
        onClick={()=>setDetails(show?'':active.id)}>
        {hasDirections && !active.battle && !active.choice ? directions : more}<Caret open={show}/>
      </Button>}
    </div>}
    {active && ask && <Button type="button" className="qf-help" onClick={draft}>
      <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 3h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H8l-5 3v-4a3 3 0 0 1-1-2V6a3 3 0 0 1 3-3Z"/><path d="M6 8h8M6 11h5"/>
      </svg>{askLabel}<span aria-hidden="true">↗</span>
    </Button>}
    <div className="qf-bar">
      {hasList && rows.some(s=>s.tick) && <Button type="button" className="qf-fold" data-qc-log-route="" data-qc-log-now={done?'':undefined}
        aria-expanded={expanded} onClick={()=>expand(!expanded)}>
        {list} <b>{count}/{rows.length}</b><Caret open={expanded}/>
      </Button>}
      {!playing && active && canDetail && <Button type="button" className="qf-fold" aria-expanded={show}
        onClick={()=>setDetails(show?'':active.id)}>{more}<Caret open={show}/></Button>}
    </div>
    {active && show && <div className="qf-detail">
      {playing && title && <b>{title}</b>}
      {playing && active.action && ![active.text,active.sub,detail,active.quote].includes(active.action) && <p>{active.action}</p>}
      {detail && <p>{detail}</p>}
      {children}
    </div>}
    {expanded && hasList && <div className="qf-list">
      {rows.filter(s=>s!==active).map(s=>row(s,false))}
      {context && <div className="qf-hint">{hint}</div>}
    </div>}
  </div>;
}

export const focusCss = `
.qf-card,.qf-area{box-sizing:border-box;width:100%;min-width:0;flex:none;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}

.qf-card{position:relative;color:#faf8ff;border:1px solid #60517d;border-radius:15px;background:linear-gradient(145deg,#2f2946,#211f33 87%);box-shadow:inset 0 1px #ffffff0a,0 5px 16px #08061132}
.qf-card[data-complete]{background:linear-gradient(145deg,#1a3939,#192731);border-color:#406960}
.qf-banner{position:relative;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;justify-content:center;box-sizing:border-box;min-height:84px;padding:11px min(36%,108px) 14px 14px;border-radius:14px 14px 0 0;background:radial-gradient(ellipse at 79% 67%,#dd9a82,transparent 44%),linear-gradient(#271e46,#76538e 60%,#4c4167)}
.qf-banner[data-scene=trade]{background:radial-gradient(ellipse at 79% 66%,#ffbc84,transparent 50%),linear-gradient(#30214f,#ad596c 73%,#714652)}
.qf-banner[data-scene=battle]{background:radial-gradient(ellipse at 79% 61%,#ff7845,transparent 54%),linear-gradient(#3f1b44,#931a40 73%,#51303b)}
.qf-banner[data-scene=camp]{background:radial-gradient(ellipse at 79% 70%,#eca671,transparent 45%),linear-gradient(#19243f,#487b7b 64%,#333b5b)}
.qf-scene{position:absolute;right:0;bottom:0;height:100%;width:180px;mask-image:linear-gradient(to right,transparent,#000 35%);z-index:-2;pointer-events:none}
.qf-banner:after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(100deg,#211b37 2%,#211b37ec 28%,#231c39b3 50%,transparent 75%)}
.qf-kicker{font:700 10.6px/1.3 'Segoe UI',sans-serif;letter-spacing:.13em;text-transform:uppercase;color:#ffda9f}
.qf-goal{font:600 17px/1.14 Georgia,serif;text-wrap:balance;color:#fffaed;letter-spacing:-.01em;margin-top:4px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-shadow:0 1px 4px #1c132b}
.qf-track{position:absolute;bottom:0;left:0;right:0;display:flex;gap:3px;background:#1e1d30}
.qf-track i{height:3px;flex:1;background:#4a455e}
.qf-track i[data-status=active]{background:linear-gradient(to right,#f9d08d 0 6px,#756788 6px)}
.qf-track i[data-status=done]{background:#83dac3}
.qf-card button:not(:where(.qc-spotlight *)),button.qf-area,.qf-static{box-sizing:border-box;display:flex!important;gap:10px;align-items:flex-start;text-align:left!important;white-space:normal!important;line-height:1.35!important;color:#faf9ff!important;min-width:0!important;min-height:0!important;height:auto!important;box-shadow:none!important;background:none!important;border:none!important;border-radius:9px!important;cursor:pointer;font-family:inherit}
.qf-card button:is(:hover,:focus-visible,.gpfocus),button.qf-area:is(:hover,:focus-visible,.gpfocus),.qf-card button[data-selected]{background:#bba5ff1a!important}
.qf-card button:is(:focus-visible,.gpfocus),button.qf-area:is(:focus-visible,.gpfocus){outline:2px solid #d4c5ff!important;outline-offset:-2px}
.qf-card .qf-primary,.qf-static{width:100%!important;padding:14px 13px 13px!important}
.qf-static{cursor:default}
.qf-copy{flex:1;min-width:0;display:block;overflow-wrap:anywhere}
.qf-copy strong{font-size:17px!important;line-height:1.25!important;display:block;font-weight:700!important;color:inherit!important;letter-spacing:-.012em}
.qf-copy small,.qf-area small{display:block;font-size:13px!important;line-height:1.4!important;font-weight:400!important;margin-top:5px;color:#cec8e0!important}
.qf-box{border:1.5px solid #d4c1ff;border-radius:6px;display:grid;place-items:center;background:#13122477;flex:none;width:19px;height:19px;box-sizing:border-box;margin-top:2px;font-size:14px;line-height:1;font-weight:800}
.qf-primary:hover .qf-box,.qf-primary.gpfocus .qf-box{box-shadow:0 0 0 3px #c7adff22;border-color:white}
.qf-card [aria-checked=true] .qf-box,.qf-card[data-complete] .qf-box{background:#89e0c6;color:#15302b;border-color:transparent}
.qf-card [aria-checked=true] strong{color:#b2b2c1!important;text-decoration:line-through}

.qf-cue>span{display:block;text-wrap:pretty}
.qf-cue .qf-price{display:flex;align-items:center;gap:5px;color:#f9d18f;font-weight:600;margin-top:6px;font-variant-numeric:tabular-nums}
.qf-meet{display:flex;align-items:center;gap:8px;color:#ffdfaa;font-size:13px;line-height:1.4;margin:0 14px 12px}
.qf-meet svg{flex:none}
.qf-quote{display:flex;gap:9px;margin:0 12px 12px;padding:10px;border-radius:10px;background:#181628aa;color:#e0ddee;font-size:13px;line-height:1.45;text-wrap:pretty}
.qf-quote svg{flex:none;color:#e6c48c;margin-top:2px}
.qf-card .qf-help{align-items:center;gap:8px;width:calc(100% - 22px)!important;margin:0 11px 10px;padding:9px 10px!important;color:#e8dcff!important;background:#44385f!important;font-size:13px!important;font-weight:600!important}
.qf-card .qf-help:hover,.qf-card .qf-help:focus-visible,.qf-card .qf-help.gpfocus{background:#604989!important}
.qf-help span{margin-left:auto}
.qf-help svg{flex:none}
.qf-bar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;margin:0 7px}
.qf-bar:not(:empty),.qf-detail,.qf-list{border-top:1px solid #e2d4ff24}
.qf-card .qf-fold,.qf-card .qf-ask{width:auto!important;padding:11px 7px!important;align-items:center;gap:5px;font-size:12.5px!important;font-weight:600!important;color:#e1d6fa!important}
.qf-fold b{color:#ffdda1;font-weight:600}
.qf-fold svg{flex:none;opacity:.8}
.qf-card .qf-other{width:100%!important;padding:10px 13px!important;align-items:flex-start}
.qf-other .qf-box{width:16px;height:16px;border-radius:5px}
.qf-other .qf-copy strong{font-size:14px!important;font-weight:600!important}
.qf-other .qf-copy small{font-size:12px!important;margin-top:3px}
.qf-detail,.qf-hint{padding:11px 14px;font-size:13px;line-height:1.5;color:#dad4e7}
.qf-detail p{margin:0}
.qf-card .qf-ask{color:#e2ccff!important;text-decoration:underline;text-underline-offset:3px}
.qf-hint{font-size:12px;color:#c4bfd5}
button.qf-area{border:1px solid #bfaeee30!important;background:#bda4ff0a!important;align-items:center;padding:12px!important;border-radius:12px!important;gap:11px;font-size:14px!important;font-weight:600!important;width:100%!important}
button.qf-shot{position:relative!important;overflow:hidden;display:block!important;width:100%!important;max-width:100%;min-width:0!important;height:auto!important;min-height:0!important;padding:0!important;border:1px solid #675a7d!important;border-radius:12px!important;background:#13121c!important;cursor:zoom-in;box-shadow:none!important}
button.qf-shot[aria-pressed=true]{cursor:zoom-out}
.qf-shot:focus-visible,.qf-shot.gpfocus{outline:2px solid #d7c2ff!important;outline-offset:2px}
.qf-shot svg{position:absolute;right:7px;top:7px;padding:3px;border-radius:7px;background:#08060dc9}
.qf-ring{position:absolute;width:23px;height:23px;border-radius:50%;border:2px solid #ffde79;box-shadow:0 0 0 2px #0f0b12aa,inset 0 0 0 1px #0009,0 0 10px #ffcb5277}
.qf-caption{position:absolute;bottom:6px;left:7px;background:#0d0915dd;color:#fff6db!important;border-radius:6px;padding:3px 7px;font-size:12px!important;max-width:80%;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}
.qf-area svg{flex:none;color:#bea6fd}
.qf-area>span{flex:1;min-width:0}
.qf-area small{margin-top:1px;color:#b6afc9!important}
/* Playing. Only reserve the portrait when the item passed the area's
   exact-match, hidden and collected checks. A missing image still gets its symbol. */
.qf-card[data-playing]{
 --portrait:68px; --ink:#f9f6ed; --sand:var(--qc-deck-accent,#efd097); --rule:#ffffff20;
 padding:15px 13px 0; color:var(--ink); border:1px solid rgba(var(--qc-deck-rgb,239,208,151),.34);
 border-radius:16px; background:linear-gradient(135deg,rgba(var(--qc-deck-rgb,239,208,151),.07),transparent 75%),#192024; box-shadow:none;
}
.qf-card[data-playing][data-complete]{padding:0;background:#1a302b;border-color:#537968}
.qf-card[data-playing][data-complete] .qf-banner{min-height:0;padding:12px 14px;background:none}
.qf-card[data-playing][data-complete] .qf-banner svg{display:none}
.qf-line,.qf-score,.qf-eyebrow,.qf-actions{display:flex;align-items:center;gap:8px;min-width:0}
.qf-line{justify-content:space-between;margin-bottom:14px}
.qf-eyebrow{color:var(--qc-deck-accent,#efd097);letter-spacing:.12em;text-transform:uppercase;font:700 10px/1.36 QCInter,system-ui,sans-serif}
.qf-eyebrow>span{font-size:17px;line-height:1}
.qf-score{flex:none;font:550 12px/1.2 QCInter,system-ui,sans-serif;gap:3px;color:#d5dee1}
.qf-score i{width:10px;height:4px;border-radius:2px;background:#515b5e}
.qf-score i:last-of-type{margin-right:4px}
.qf-score i[data-status=done]{background:#9fe1c3}
.qf-score i[data-status=active]{background:var(--qc-deck-accent,#efd097)}
.qf-face{position:relative;margin-bottom:12px}
.qf-summary{display:flex;justify-content:center;flex-direction:column;gap:6px;min-width:0}
.qf-summary strong{font:500 21px/1.23 QCLora,Georgia,serif;letter-spacing:-.025em;color:#fffaf0;text-wrap:pretty}
.qf-summary small{font-size:13px;line-height:1.46;color:var(--qc-deck-accent,#efd097)}
.qf-face:has(.qc-spotlight) .qf-summary{min-height:var(--portrait);padding-left:calc(var(--portrait) + 12px)}
.qf-face :is(.qc-spotlight,.qc-pick,.qc-facts,.qc-spotlight .qc-facts-txt){position:static;background:none;border:none;padding:0;margin:0;box-shadow:none;overflow:visible}
.qf-face .qc-spotlight :is(.qc-pick-main,.qc-facts-row){
  position:static!important;display:block!important;width:100%!important;min-width:0!important;
  padding:0!important;margin:0!important;height:auto!important;min-height:0!important;overflow:visible!important;
  background:none!important;box-shadow:none!important;border:0!important;white-space:normal!important;
  text-align:left!important;color:inherit!important;transform:none!important;filter:none!important;contain:none!important
}
.qf-face .qc-spotlight :is(.qc-pick-main,.qc-facts-row):focus-visible{outline:2px solid var(--qc-deck-accent,#efd097)!important;outline-offset:2px}
.qf-face .qc-spotlight :is(.qc-pick-art,.qc-good-icon){
  box-sizing:border-box;position:absolute;top:0;left:0;width:var(--portrait);height:var(--portrait);
  border-radius:13px;border:1px solid #76947780;background:radial-gradient(ellipse,#426352,#1a2926 80%);
  display:grid;place-items:center;overflow:hidden
}
.qf-face .qc-spotlight :is(.qc-pick-art,.qc-good-icon) img{width:95%;height:95%;object-fit:contain}
.qf-face .qc-spotlight :is(.qc-pick-art,.qc-good-icon):after{content:'↗';position:absolute;bottom:0;right:3px;font:12px/1.45 system-ui;color:#fffce7}
.qf-face .qc-spotlight :is(button:hover,button:focus-visible,button.gpfocus) :is(.qc-pick-art,.qc-good-icon){outline:2px solid var(--qc-deck-accent,#efd097);outline-offset:1px}
.qf-face .qc-spotlight :is(.qc-good-summary,.qc-pick-effect,.qc-pick-warning,.qc-facts-warn){
  margin:9px 0 0;line-height:1.45;white-space:normal;overflow-wrap:anywhere;font-size:13px;text-align:left
}
.qf-face .qc-spotlight :is(.qc-good-summary,.qc-pick-effect){font-weight:450;color:#edf1ed}
.qf-face .qc-spotlight :is(.qc-pick-warning,.qc-facts-warn){display:block;font-size:12px;color:#ffdc99}
.qf-face .qc-pick-main>svg,.qf-face .qc-pick-place{display:none}
.qf-sr,.qf-face .qc-pick-copy,.qf-face .qc-facts-line{position:absolute!important;width:1px!important;height:1px!important;clip-path:inset(50%);overflow:hidden;white-space:nowrap}
.qf-card[data-detail] .qf-face :is(.qc-pick-copy,.qc-facts-line){position:static!important;display:block;width:auto!important;height:auto!important;clip-path:none;white-space:normal;margin-top:10px}
.qf-card[data-playing]:not([data-detail]) .qf-face .qc-pick-actions{display:none}
.qf-card[data-playing] .qf-actions{align-items:stretch;margin:10px 0;flex-wrap:wrap;gap:8px}
.qf-card[data-playing] .qf-actions button{
 flex:1 1 84px;width:auto!important;justify-content:center;align-items:center;text-align:center!important;
 padding:9px 5px!important;min-height:40px!important;font:620 13px/1.32 QCInter,system-ui,sans-serif;
 border-radius:11px!important;gap:5px;overflow-wrap:anywhere;white-space:normal!important
}
.qf-card[data-playing] button.qf-primary{color:#211a10!important;background:var(--qc-deck-accent,#efd097)!important}
.qf-card[data-playing] button.qf-directions{border:1px solid #495256!important;background:#ffffff03!important}
.qf-card[data-playing] button.qf-help{margin:6px 0 8px!important;width:100%!important;background:transparent!important;color:#bad6de!important;font-size:13px!important}
.qf-card[data-playing] .qf-bar{margin:0}
.qf-card[data-playing] .qf-bar button.qf-fold{flex:1;align-items:center;font-size:13px!important;gap:7px;padding:12px 7px!important}
.qf-card[data-playing] .qf-fold svg{margin-left:auto}
.qf-card[data-playing] :is(.qf-detail,.qf-hint,.qf-quote,.qf-copy small){color:#cdd7db}
.qf-card[data-playing] :is(.qf-detail,.qf-list){margin:0;padding-block:8px}
.qf-card[data-playing] .qf-box{border-color:#edcf9a}
.qf-card[data-playing] .qf-meet{margin:10px 0;color:var(--sand)}
.qf-card[data-playing] .qf-actions button:hover{border-color:#f3d499!important;box-shadow:0 0 0 1px #f3d499!important}
.qf-card[data-playing] button:is(.gpfocus,:focus-visible),button.qf-area:is(.gpfocus,:focus-visible){outline:2px solid var(--qc-deck-accent,#efd097)!important;outline-offset:1px}
button.qf-area.qf-playing{color:#f2f4f0!important;background:#1a2125!important;border:1px solid #354045!important;align-items:center!important;border-radius:13px!important}
button.qf-area.qf-playing>svg{color:#b0cfda}
button.qf-area.qf-playing small{color:#bbc8cb}
`;
