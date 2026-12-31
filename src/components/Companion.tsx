import {useState,useEffect,useRef} from 'react';
import {PanelSectionRow,DialogButton} from '@decky/ui';
import qrcode from 'qrcode-generator';
import {companionSync,guestStep,guestTurns,type GameInfo,type StepEdit,type Turn} from '../api';
import {editFor,reconcile} from '../companion';
import {mergeShared} from '../accountSync';
import {dropBefore,getChat,keepRecentShots,setChat,startedOverAt} from '../store';
import {talkDropBefore,talkFromAccount} from '../talk';
import {rememberPlace} from '../qcGuides';
import {getLocale,t} from '../i18n';

const words={
  en:['Phone companion','Synced','Saving…','Offline · retrying','Check progress','Link account','Choose one save' ],
  es:['Compañero móvil','Sincronizado','Guardando…','Sin conexión · reintentando','Revisa el progreso','Vincula tu cuenta','Elige una partida' ],
  pt:['Celular','Sincronizado','Salvando…','Offline · tentando novamente','Verifique o progresso','Vincule a conta','Escolha um jogo salvo' ],
  de:['Handy','Synchronisiert','Speichern…','Offline · neuer Versuch','Fortschritt prüfen','Konto verbinden','Spielstand wählen' ],
  fr:['Téléphone','Synchronisé','Enregistrement…','Hors ligne · nouvel essai','Vérifier la progression','Lier le compte','Choisir une partie' ],
  ru:['Телефон','Синхронизировано','Сохранение…','Нет связи · повтор','Проверьте прогресс','Привяжите аккаунт','Выберите сохранение' ],
  ja:['スマホ連携','同期済み','保存中…','オフライン・再試行中','進行を確認','アカウント連携','セーブを選択' ],
  ko:['휴대폰 연동','동기화됨','저장 중…','오프라인 · 재시도 중','진행 상황 확인','계정 연결','저장 파일 선택' ],
  zh:['手机助手','已同步','保存中…','离线 · 正在重试','检查进度','关联账号','选择存档' ]
};
type Game=GameInfo&{key:string;ask?:unknown};
export function useCompanion(game:Game|null|undefined,session:string|undefined,visible:boolean,key:string|null,busy:boolean){
  const [status,setStatus]=useState(2);
  const seq=useRef(0);
  const poll=useRef<((edit?:StepEdit)=>void)|null>(null);
  useEffect(()=>{
    if(!visible||!session||!game||game.ask||game.key!==key||busy)return;
    const name=game.name,appId=game.appId;
    let alive=true,stamp:number|undefined,timer:ReturnType<typeof setTimeout>|undefined,failures=0,idle=0;
    const run=async(edit?:StepEdit)=>{
      if(!alive||getChat().gameKey!==key||getChat().busy)return;
      clearTimeout(timer);
      const epoch=++seq.current;
      if(edit)setStatus(2);
      const valid=()=>alive&&seq.current===epoch&&getChat().gameKey===key&&!getChat().busy;
      try{
        const r=await companionSync({game:{name,appId},session,since:stamp,edit});
        if(!valid())return;
        if(!r.ok){failures++;setStatus(r.guest?5:r.ambiguous?6:3);stamp=undefined;return}
        failures=0;
        if(r.unchanged){idle=Math.min(3,idle+1);setStatus(1);return}
        idle=0;
        stamp=r.stamp;
        if(r.erasedAt){dropBefore(key,r.erasedAt);talkDropBefore(key,r.erasedAt)}
        talkFromAccount(key,r.talk);
        const result=reconcile(getChat().history,r,startedOverAt(key));
        if(result)setChat({history:keepRecentShots(result)});
        if(r.place)rememberPlace(name,r.place);
        setStatus(r.answersOnly?9:r.conflict?4:1);
      }catch{if(valid()){failures++;setStatus(3);stamp=undefined}}
      finally{if(valid())timer=setTimeout(()=>void run(),Math.min(30000,4500*2**Math.min(3,failures||idle)))}
    };
    poll.current=run;setStatus(2);void run();
    return ()=>{alive=false;clearTimeout(timer);poll.current=null};
  },[visible,session,game?.key,game?.appId,game?.name,!!game?.ask,key,busy]);
  // A guest's own questions, kept on this Deck: back in the conversation after Steam restarts. (A linked Deck gets none
  // here: main.py guest_turns.)
  useEffect(()=>{
    if(!visible||session||!game||game.ask||game.key!==key||busy)return;
    let alive=true;
    void guestTurns({game:{name:game.name,appId:game.appId}}).then(r=>{
      if(!alive||!r?.ok||getChat().gameKey!==key||getChat().busy)return;
      const after=startedOverAt(key);
      const merged=mergeShared(getChat().history,r.turns.filter(s=>s.at>after).map(s=>({...s,q:s.q||t('talk.voice')})));
      if(merged)setChat({history:keepRecentShots(merged)});
    }).catch(()=>{});
    return ()=>{alive=false};
  },[visible,session,game?.key,!!game?.ask,key,busy]);
  const change=(turn:Turn,index:number,done:boolean)=>{
    const edit=editFor(getChat().history,turn,index,done);
    if(edit&&!session)void guestStep(edit).catch(()=>{});
    if(edit&&poll.current&&status!==9)poll.current(edit);
  };
  return {change,status:!session?5:!game||game.ask||game.key!==key?8:status};
}
const waiting={en:'Select a game',es:'Elige un juego',pt:'Escolha o jogo',de:'Spiel wählen',fr:'Choisir un jeu',ru:'Выберите игру',ja:'ゲームを選択',ko:'게임 선택',zh:'选择游戏'};
const limited={en:'Answers only',es:'Solo respuestas',pt:'Só respostas',de:'Nur Antworten',fr:'Réponses seules',ru:'Только ответы',ja:'回答のみ',ko:'답변만',zh:'仅同步回答'};
let qr='';
export function CompanionStatus({status}:{status:number}){
  // Keep attention on the task. Only surface sync problems and partial progress.
  if (![3,4,6,8,9].includes(status)) return null;
  const l=words[getLocale()]||words.en;
  const detail=status===8?waiting[getLocale()]:status===9?limited[getLocale()]:l[status];
  return <PanelSectionRow><div role="status" className="qc-sync-status">{l[0]} · {detail}</div></PanelSectionRow>;
}
export function CompanionLink(){
  const [open,set]=useState(false);
  const l=words[getLocale()]||words.en;
  if(open&&!qr){const q=qrcode(0,'M');q.addData('https://quest-compendium-890629309063.us-east1.run.app/?companion=1');q.make();qr=q.createDataURL(4,16)}
  return <PanelSectionRow>
    <div style={{width:'100%',minWidth:0}}>
    <DialogButton aria-expanded={open} style={{width:'100%',minWidth:0,fontSize:12,padding:'7px 9px',lineHeight:'16px',whiteSpace:'normal'}}
      onClick={()=>set(!open)}>{l[0]} {open?'▴':'▾'}</DialogButton>
    {open&&<div style={{display:'grid',justifyItems:'center',margin:'8px 0'}}>
      <img alt={l[0]} src={qr} style={{maxWidth:'100%',height:'auto',background:'white',imageRendering:'pixelated'}}/>
    </div>}
    </div>
  </PanelSectionRow>
}
