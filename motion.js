// Optional authored motion library. Clips must be retargeted to this game's rig.
// Local-space quaternions, relative to the rig's rest pose, in xyzw order.
import * as T from 'three';
const clips=new Map();
export async function loadMotion(){
 try{const r=await fetch('./motion/manifest.json');if(!r.ok)return;const m=await r.json();
 for(const [name,path] of Object.entries(m.clips||{})){
  try{const q=await fetch('./motion/'+path);if(!q.ok)continue;const c=await q.json();
   if(!(c.duration>0)||!Array.isArray(c.frames)||c.frames.length<2)continue;
   const frames=c.frames.filter(f=>Number.isFinite(f.t)&&f.bones).sort((a,b)=>a.t-b.t);
   if(frames.length>=2)clips.set(name,{duration:c.duration,frames,loop:!!c.loop});
  }catch(e){console.warn('Motion clip skipped',name,e)}
 }
 }catch(e){console.warn('Optional motion library unavailable',e)}
}
const a=new T.Quaternion(),b=new T.Quaternion();
export function applyMotion(h,dt,speed,act,air){
 const key=act?(act.name==='light'?'light'+act.idx:act.name):air?'air':speed>.8?'run':speed>.05?'walk':'idle';
 const c=clips.get(key);if(!c){h.motionKey=null;return false}
 if(h.motionKey!==key){h.motionKey=key;h.motionTime=0;h.motionBlend=0}
 h.motionTime+=dt;h.motionBlend=Math.min(1,h.motionBlend+dt*12);
 let t=act?Math.max(0,Math.min(1,act.t||0))*c.duration:h.motionTime;
 t=c.loop?t%c.duration:Math.min(t,c.duration);
 const fs=c.frames;let i=0;while(i<fs.length-2&&fs[i+1].t<t)i++;
 const f=fs[i],g=fs[i+1],k=Math.max(0,Math.min(1,(t-f.t)/(g.t-f.t||1)));
 for(const [name,v] of Object.entries(f.bones)){
  const bone=h.B[name],w=g.bones[name];if(!bone||!Array.isArray(v)||v.length!==4)continue;
  a.fromArray(v).normalize();b.fromArray(Array.isArray(w)&&w.length===4?w:v).normalize();a.slerp(b,k);bone.quaternion.slerp(a,h.motionBlend);
 }
 return true;
}
