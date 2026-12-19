import {useEffect,useState} from 'react';
import type { StepPick } from './questAction';

type Icon = {rid:string;pic:string;page?:{url:string;title:string;site:string}};
type Result = {key?:string;card?:Icon};
// Live, read-only lookup. Keep media out of persisted steps, and ignore a
// late resolution after switching game, language, playthrough or objective.
export function useStepIcon(active:boolean,scope:string,game:string,appId:number,pick:StepPick|undefined,
    gear: {name:string;card?:{pic?:string;picHidden?:boolean}}[]|undefined,
    load:(game:string,appId:number,item:string)=>Promise<Result>) {
  const item=pick?.name;
  const local=gear?.find(g=>g.name===item);
  const id=active && game && item && !local?.card?.pic && !local?.card?.picHidden
    ? JSON.stringify([scope,game,appId,item]) : '';
  const [state,setState]=useState<{id:string;data:Result}>();
  useEffect(()=>{
    if(!id || !item){setState(undefined);return;}
    let alive=true;
    void load(game,appId,item).then(data=>{if(alive)setState({id,data});}).catch(()=>{});
    return ()=>{alive=false;};
  },[id,game,appId,item,load]);
  return state?.id===id ? state.data : undefined;
}
