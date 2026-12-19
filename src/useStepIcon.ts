import {useEffect,useState} from 'react';
import { norm, type StepPick } from './questAction';

type Icon = {rid:string;pic:string;page?:{url:string;title:string;site:string}};
type Result = {key?:string;card?:Icon};
// Live, read-only lookup. Keep media out of persisted steps, and ignore a
// late resolution after switching game, language, playthrough or objective.
export function useStepIcon(active:boolean,scope:string,game:string,appId:number,pick:StepPick|undefined,
    gear: {name:string;card?:{pic?:string;picHidden?:boolean}}[]|undefined,
    load:(game:string,appId:number,item:string)=>Promise<Result>) {
  const item=pick?.name;
  const local=gear?.find(g=>item && norm(g.name)===norm(item));
  const id=active && game && item && !local?.card?.pic && !local?.card?.picHidden
    ? JSON.stringify([scope,game,appId,item]) : '';
  const [state,setState]=useState<{id:string;data:Result}>();
  useEffect(()=>{
    if(!id || !item){setState(undefined);return;}
    let alive=true;
    let timer:ReturnType<typeof setTimeout>|undefined;
    // A real area fill or verified visual can finish after the answer. One
    // delayed read while this step is visible, never background polling.
    const read=async (retry:boolean)=>{
      const data:Result=await load(game,appId,item).catch(()=>({}));
      if(!alive)return;
      if(data?.card?.pic)setState({id,data});
      else if(retry)timer=setTimeout(()=>void read(false),8000);
    };
    void read(true);
    return ()=>{alive=false;clearTimeout(timer);};
  },[id,game,appId,item,load]);
  return state?.id===id ? state.data : undefined;
}
