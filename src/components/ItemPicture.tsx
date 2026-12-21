import { useEffect, useState } from "react";
import { itemPicture } from "../api";
import { PickSymbol } from "./PickSymbol";

// Steam's web view can fail a direct image request. Retry that public icon once
// through the plugin's existing TLS client. Share the result between thumbnail
// and detail, never queue work for hidden rows, never cache failed requests.
const cache = new Map<string,string>();
const fetching = new Map<string,Promise<string>>();
function recover(hash:string) {
  const active = fetching.get(hash);
  if (active) return active;
  const request=itemPicture(hash).then(data=>{
    if (data && data.startsWith("data:image/")) {
      cache.set(hash,data);
      if (cache.size>12) cache.delete(cache.keys().next().value!);
      return data;
    }
    return "";
  }).catch(()=>"").finally(()=>fetching.delete(hash));
  fetching.set(hash,request);
  return request;
}

/** Also used by the compact answer and full-screen picture viewer. Only
 * existing wiki-pic IDs may use the plugin retry. Never proxy arbitrary URLs. */
export function ItemPicture({src,name,large=false,visualClass}:{src?:string;name:string;large?:boolean;visualClass?:string}) {
  const hash=src?.match(/\/api\/wiki-pic\/([a-f0-9]{24,40})$/)?.[1];
  const [retry, setRetry]=useState(false);
  const [failed, setFailed]=useState(false);
  const [backup,setBackup]=useState(()=>hash && cache.get(hash));
  useEffect(()=>{
    if (!retry || !hash || backup || failed) return;
    let live=true;
    void recover(hash).then(data=>{
      if (live) { if(data) setBackup(data); else setFailed(true); }
    });
    return ()=>{live=false};
  },[retry,hash,backup,failed]);
  if(!src || failed || (retry && !backup)) {
    if (visualClass) return <span className="qc-pic-caption">{name}</span>;
    return large ? null : <PickSymbol name={name}/>;
  }
  return <img className={visualClass ?? (large?"qc-card-pic":undefined)} src={backup || src} alt={large?name:""}
    onError={()=>{if(backup || !hash) setFailed(true);else setRetry(true)}}/>;
}
