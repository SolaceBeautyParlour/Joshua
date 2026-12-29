// Rigid-part skeletal rig for the segmented biblical prototype meshes.
// Each original part is parented to an anatomical joint; no external DCC rig is required.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
const loader=new GLTFLoader();
const base='assets/characters/biblical-prototypes/';
const templates=new Map();
const names=['joshua','caleb','moses','rahab','priest','villager','israelite-soldier'];
let loading;
const status={ready:false,loaded:[],errors:[]};
export const prototypeStatus=()=>({...status,loaded:[...status.loaded],errors:[...status.errors]});
// The source GLBs have neutral grey placeholder materials (no texture images).
// Assign an authored palette once per template, not per actor or frame.
function paintPrototype(scene,name){
 const palettes={
  joshua:[0x995f3d,0xc49a45,0x37577c,0x30211b],
  caleb:[0x885439,0x9b713d,0x78543a,0x352820],
  moses:[0xb17c58,0xbca16b,0xd8c8a4,0xb5a99a],
  rahab:[0xa86c4c,0xb78b4d,0x923c3c,0x35231c],
  priest:[0xa56f4e,0xb89445,0xe1d3ad,0x382920],
  villager:[0x9c6648,0x9b764e,0xa98760,0x39291f],
  'israelite-soldier':[0x925a3c,0xb68a3d,0x6e4933,0x30231c]
 };
 const p=palettes[name]||palettes['israelite-soldier'],seen=new Set();
 scene.traverse(o=>{if(!o.isMesh)return;
  for(const m of (Array.isArray(o.material)?o.material:[o.material])){
   if(!m||seen.has(m))continue;seen.add(m);
   const n=(m.name||'').toLowerCase();
   if(!m.color||m.map)continue;
   const color=/skin/.test(n)?p[0]:/trim/.test(n)?p[1]:/linen|cloth|robe/.test(n)?p[2]:/hair|beard/.test(n)?p[3]:/eyes/.test(n)?0x34271f:null;
   if(color!==null){m.color.setHex(color);m.roughness=/trim/.test(n)?.55:.86;m.metalness=/trim/.test(n)?.18:0;m.needsUpdate=true;}
  }
 });
}
// Prototype assets are assembled from rigid pieces in a +Z-facing rest pose.
function rig(scene){
 const root=new THREE.Group(); root.name='prototypeRig';
 const joints={};
 function joint(name,parent,x,y,z){
  const b=new THREE.Bone();b.name=name;
  if(parent){joints[parent].add(b);b.position.set(x,y,z).sub(joints[parent].userData.rest);}
  else root.add(b),b.position.set(x,y,z);
  b.userData.rest=new THREE.Vector3(x,y,z);joints[name]=b;
 }
 joint('hips',null,0,.99,0);joint('chest','hips',0,1.22,0);
 joint('head','chest',0,1.61,0);
 for(const [s,x] of [['L',.36],['R',-.36]]){
  joint('arm'+s,'chest',x,1.48,0);
  joint('fore'+s,'arm'+s,x,1.18,0);
  joint('hand'+s,'fore'+s,x,.98,0);
  joint('leg'+s,'hips',x*.42,.89,0);
  joint('foot'+s,'leg'+s,x*.42,.13,0);
 }
 root.updateMatrixWorld(true);scene.updateMatrixWorld(true);
 // The assets consist of named rigid pieces, not a continuous skinned surface.
 const parts=[];scene.traverse(n=>{if(n.isMesh)parts.push(n)});
 for(const part of parts){
  const name=part.name.toLowerCase(), p=new THREE.Vector3();part.getWorldPosition(p);
  const side=p.x<0?'R':'L';
  let bone='chest';
  if(/head|hair|eye|nose|beard|face|neck|hood|turban/.test(name))bone='head';
  else if(/sandal|foot|shoe/.test(name))bone='foot'+side;
  else if(/leg|thigh|shin|calf/.test(name))bone='leg'+side;
  else if(/hand|finger/.test(name))bone='hand'+side;
  else if(/forearm|lower.?arm|bracer/.test(name))bone='fore'+side;
  else if(/sleeve|upper.?arm|arm/.test(name))bone='arm'+side;
  else if(/robe|skirt|belt|hip/.test(name))bone='hips';
  else if(Math.abs(p.x)>.25&&p.y>.85&&p.y<1.55)bone='arm'+side;
  joints[bone].attach(part);part.castShadow=true;part.receiveShadow=true;
 }
 return root;
}
const clipNames=['idle','walk','run','attack','block','dodge','death','recover','hurt','talk'];
// Euler rotations in radians, expressed in the joint's local rest frame.
function makeClips(){
 const clips={};
 const poses={
 idle:[{}, {chest:[.025,0,0],head:[0,.08,0]}, {}],
 walk:[{legL:[.45,0,0],legR:[-.45,0,0],armL:[-.32,0,0],armR:[.32,0,0]}, {legL:[-.45,0,0],legR:[.45,0,0],armL:[.32,0,0],armR:[-.32,0,0]}],
 run:[{legL:[.8,0,0],legR:[-.8,0,0],armL:[-.65,0,0],armR:[.65,0,0],chest:[.15,0,0]}, {legL:[-.8,0,0],legR:[.8,0,0],armL:[.65,0,0],armR:[-.65,0,0],chest:[.15,0,0]}],
 attack:[{}, {armR:[-1.9,0,-.25],foreR:[-.65,0,0],chest:[0,-.35,0]}, {armR:[-.45,0,0],chest:[.18,.25,0]}, {}],
 block:[{armL:[-1.1,0,.3],foreL:[-1,0,0],armR:[-.8,0,-.2],foreR:[-.8,0,0]}],
 dodge:[{}, {hips:[-1.4,0,0],legL:[.7,0,0],legR:[.7,0,0]}, {hips:[-3.1,0,0]}, {}],
 death:[{}, {chest:[-.4,0,0]}, {hips:[-1.4,0,0]}],
 recover:[{hips:[-1.4,0,0]}, {hips:[-.6,0,0]}, {}],
 hurt:[{}, {chest:[-.35,0,0],head:[-.2,0,0]}, {}],
 talk:[{}, {head:[.1,.2,0],armL:[-.25,0,.2]}, {}]
 };
 const duration={idle:2,walk:1,run:.7,attack:.65,block:1,dodge:.65,death:1,recover:1,hurt:.35,talk:2};
 for(const name of clipNames){
  const frames=poses[name],dur=duration[name],tracks=[];
  const keys=new Set(frames.flatMap(p=>Object.keys(p)));
  for(const key of keys){
   const values=[],times=[];
   const seq=(name==='walk'||name==='run')?[...frames,frames[0]]:frames;
   seq.forEach((p,i)=>{const a=p[key]||[0,0,0];const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(...a));times.push(dur*i/Math.max(1,seq.length-1));values.push(q.x,q.y,q.z,q.w);});
   tracks.push(new THREE.QuaternionKeyframeTrack(key+'.quaternion',times,values));
  }
  clips[name]=new THREE.AnimationClip(name,dur,tracks);
 }
 return clips;
}
const clips=makeClips();
export function loadPrototypes(){
 if(loading)return loading;
 loading=Promise.all(names.map(async name=>{
  try{const gltf=await loader.loadAsync(base+name+'.glb');paintPrototype(gltf.scene,name);templates.set(name,rig(gltf.scene));status.loaded.push(name);}
  catch(e){status.errors.push(name+': '+String(e.message||e));}
 })).then(()=>{status.ready=templates.size>0;return status.ready;});
 return loading;
}
export function createPrototype(name){
 const template=templates.get(name);if(!template)return null;
 const model=clone(template),g=new THREE.Group();g.add(model);
 const mixer=new THREE.AnimationMixer(model),actions=Object.fromEntries(Object.entries(clips).map(([n,c])=>[n,mixer.clipAction(c)]));
 const actor={g,model,mixer,actions,imported:true,prototypeActor:true,active:null};
 actor.play=(name,fade=.12)=>{
  const a=actions[name]||actions.idle;if(actor.active===name)return;
  const prev=actions[actor.active];a.reset();
  const loop=['idle','walk','run','block','talk'].includes(name);
  a.setLoop(loop?THREE.LoopRepeat:THREE.LoopOnce,loop?Infinity:1);a.clampWhenFinished=!loop;
  a.fadeIn(fade).play();if(prev&&prev!==a)prev.fadeOut(fade);actor.active=name;
 };
 actor.play('idle',0);return actor;
}
