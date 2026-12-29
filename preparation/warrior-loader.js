// Standalone preparation module; not connected to gameplay.
// Source: optimized derivative of the supplied Egyptian warrior.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
export const WARRIOR_URL = 'https://d2ol7oe51mr4n9.cloudfront.net/user_37FP3rXdW89LaoTFepmYZq02Ucw/b195705e-345e-4012-9668-c5b05ed2a446.glb';
export const WARRIOR_ACTIONS = Object.freeze(['idle','attack','block','hurt','dodge','death','recover','talk','walk','run']);
let pending;
export function loadWarrior() {
  if (!pending) pending = new GLTFLoader().loadAsync(WARRIOR_URL).then(g => {
    const names = new Set(g.animations.map(a=>a.name));
    for (const name of WARRIOR_ACTIONS) if (!names.has(name)) throw Error('Missing warrior action: '+name);
    let skins=0; g.scene.traverse(n=>{if(n.isSkinnedMesh) skins++;});
    if (!skins) throw Error('Warrior has no skinned mesh');
    return g;
  }).catch(e=>{pending=null; throw e;});
  return pending;
}
export async function createWarrior() {
  const g=await loadWarrior(), model=clone(g.scene), mixer=new THREE.AnimationMixer(model);
  const actions=Object.fromEntries(g.animations.map(c=>[c.name,mixer.clipAction(c)]));
  let current=null;
  function play(name,fade=.15) {
    const next=actions[name]; if(!next || current===name) return false;
    const prev=current?actions[current]:null;
    const loop=['idle','walk','run','block','talk'].includes(name);
    next.reset().setLoop(loop?THREE.LoopRepeat:THREE.LoopOnce,loop?Infinity:1);
    next.clampWhenFinished=!loop; next.enabled=true; next.fadeIn(fade).play();
    if(prev) prev.fadeOut(fade); current=name; return true;
  }
  play('idle',0);
  return {model,mixer,actions,play,update(dt){mixer.update(Math.max(0,Math.min(.05,dt)));},
    dispose(){mixer.stopAllAction();mixer.uncacheRoot(model);}};
}
