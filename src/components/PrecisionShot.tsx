import React,{useState} from 'react';
export type Mark={x:number;y:number;label:string};
export type Frame={image:string;targets:Mark[];still?:boolean};
export function validTargets(input:unknown):input is Mark[]{
  return Array.isArray(input)&&input.length>0&&input.length<=3&&input.every(p=>p&&[p.x,p.y].every(n=>Number.isFinite(n)&&n>0&&n<1)&&typeof p.label==='string'&&p.label.trim()&&p.label.length<=44&&!/[<>\x00-\x1f]/.test(p.label));
}
// Session only. Neither the original screenshot nor the annotation goes into account sync.
const shots=new Map<string,Frame>();
const misses=new Map<string,string>();
export function noteMiss(key:string, message:string){
  misses.set(key,message);
  if(misses.size>3)misses.delete(misses.keys().next().value!);
}
export const shotMiss=(id:string)=>misses.get(id);
export function rememberShot(key:string,image:string,targets:unknown,still=false){
  if(!validTargets(targets)||!image.startsWith('data:image/'))return;
  shots.set(key,{image,targets,still});
  if(shots.size>3)shots.delete(shots.keys().next().value!);
}
export const clearShots=()=>{shots.clear();misses.clear();};
export const getShot=(id:string)=>shots.get(id);
export function Shot({id,frame,Button='button',title}:{id?:string,frame?:Frame,Button?:React.ElementType,title:string}){
  const source=frame||(id&&shots.get(id));
  const [index,pick]=useState(-1),[broken,fail]=useState(false);
  if(!source&&id&&misses.has(id))return <div role="status" style={{margin:'8px 0',padding:'8px 12px',borderLeft:'2px solid var(--accent)',fontSize:13}}>{misses.get(id)}</div>;
  if(!source||broken||!validTargets(source.targets))return null;
  const {image,targets}=source;
  const p=targets[index];
  const multi=targets.length>1;
  const caption=targets.map((m,i)=>(multi?(i+1)+'. ':'')+m.label).join('  ·  ');
  // Zoom the original pixels, leaving the rings and text at reading size.
  // Allow a small gutter for HUD targets right against the edge.
  const scale=p?3:1;
  const shift=(v:number)=>Math.min(13,Math.max(-213,50-300*v));
  const dx=p?shift(p.x):0,dy=p?shift(p.y):0;
  const base:React.CSSProperties={minWidth:0,boxSizing:'border-box',border:'1px solid #806945',background:'#181822',color:'#ffe1a0',borderRadius:9,whiteSpace:'normal',overflow:'hidden',textTransform:'none',height:'auto',padding:0};
  return <div style={{width:'100%',margin:'8px 0',color:'#ffe1a0'}}>
    <Button type="button" aria-label={title+' · '+(p?p.label:caption)} aria-pressed={!!p}
      style={{...base,display:'block',width:'100%',cursor:p?'zoom-out':'zoom-in'}}
      onClick={()=>pick(i=>i+1>=targets.length?-1:i+1)}>
      <span style={{display:'block',position:'relative',overflow:'hidden',background:'#101019'}}>
        <img alt="" draggable={false} src={image} onError={()=>fail(true)} style={{width:'100%',height:'auto',margin:0,display:'block',maxHeight:'none',transformOrigin:'top left',transform:p?'translate('+dx+'%, '+dy+'%) scale(3)':'none'}}/>
        {targets.map((m,i)=>p&&i!==index?null:<span key={i} data-spot={i+1} style={{position:'absolute',left:(m.x*100*scale+dx)+'%',top:(m.y*100*scale+dy)+'%',width:p?36:22,height:p?36:22,borderRadius:'50%',border:'2px solid #ffdb7b',boxShadow:'0 0 0 1.5px #261c10, inset 0 0 0 1px #261c10,0 0 12px #ffc65d80',transform:'translate(-50%,-50%)'}}>
          {multi&&!p&&<span style={{position:'absolute',left:m.x>.8?-9:15,top:m.y<.2?13:-9,background:'#ffdb7b',borderRadius:10,width:16,color:'#211a12',textAlign:'center',font:'bold 12px/16px system-ui'}}>{i+1}</span>}
        </span>)}
      </span>
      <span style={{display:'flex',gap:8,justifyContent:'space-between',alignItems:'center',textAlign:'left',padding:'8px 10px',font:'600 13px/1.4 system-ui',overflowWrap:'anywhere'}}>
        {p&&<span aria-hidden="true" style={{flex:'none',position:'relative',width:35,height:20,background:'#0b0c14',border:'1px solid #858296',borderRadius:3}}>
          <span style={{position:'absolute',width:6,height:6,borderRadius:'50%',left:p.x*100+'%',top:p.y*100+'%',transform:'translate(-50%,-50%)',background:'#ffdb7b'}}/>
        </span>}
        <span aria-live="polite" style={{flex:1}}>{p?(multi?(index+1)+' / '+targets.length+' · ':'')+p.label:multi?'1 → '+targets.length:caption}</span>
        <span aria-hidden="true" style={{fontSize:16}}>{!p?'⊕ 3×':index+1<targets.length?'→':'⊖'}</span>
      </span>
    </Button>
    {multi&&<div style={{display:'grid',gap:3,marginTop:4}}>
      {targets.map((m,i)=><Button key={i} type="button" aria-pressed={index===i} onClick={()=>pick(i===index?-1:i)}
        style={{...base,borderColor:index===i?'#ffd783':'#484759',background:index===i?'#3e3329':'#20202d',width:'100%',textAlign:'left',cursor:'pointer',font:'600 13px/1.35 system-ui',padding:'8px 10px',overflowWrap:'anywhere'}}>
        <span style={{color:'#ffd783',marginRight:9}}>{i+1}</span>{m.label}
      </Button>)}
    </div>}
  </div>;
}
