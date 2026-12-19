import React, { useState } from 'react';

// The whole frame or a 2.5x detail, centered on the target where possible.
// Image and ring share the same box even for ultrawide and 16:10 captures.
export function TargetShot({src,point,alt,Button='button'}:{
  src:string;point:{label:string;x:number;y:number};alt:string;Button?:React.ElementType;
}) {
  const [zoom,setZoom]=useState(false);
  const [broken,setBroken]=useState(false);
  if(broken) return null;
  const offset=(n:number)=>Math.min(0,Math.max(-150,50-n*250));
  return <Button type="button" className="qf-shot" onClick={()=>setZoom(z=>!z)} aria-pressed={zoom} aria-label={alt+' · '+point.label}>
    <span style={{display:'block',position:'relative',transformOrigin:'0 0',
      transform:zoom?'translate('+offset(point.x)+'%, '+offset(point.y)+'%) scale(2.5)':'none'}}>
      <img src={src} alt="" draggable={false} onError={()=>setBroken(true)} style={{width:'100%',height:'auto',display:'block'}}/>
      <span className="qf-ring" style={{left:point.x*100+'%',top:point.y*100+'%',transform:zoom?'translate(-50%,-50%) scale(.65)':'translate(-50%,-50%)'}}/>
    </span>
    <span className="qf-caption">{point.label}</span>
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" aria-hidden="true">
      <circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M6 10h8"/>{!zoom && <path d="M10 6v8"/>}
    </svg>
  </Button>;
}
