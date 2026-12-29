// V16: engine-independent Rephidim gameplay controller.
// Positions are Blender XY, with +Z up. Convert from glTF world first.
export function createRephidim(spec) {
 const list=spec.objectives;
 if(!Array.isArray(list)||!list.length) throw Error('Missing objectives');
 const map=new Map(list.map(o=>[o.id,o]));
 if(map.size!==list.length) throw Error('Duplicate objectives');
 const bounds=spec.walk_bounds;
 if(!Array.isArray(bounds)||bounds.length!==4||!bounds.every(Number.isFinite)||bounds[0]>=bounds[1]||bounds[2]>=bounds[3]) throw Error('Invalid bounds');
 for(const o of list) {
  if(!Array.isArray(o.position)||!o.position.slice(0,2).every(Number.isFinite)||o.position.length<2||!Number.isFinite(o.radius)||o.radius<=0||!o.id||(o.next!==null&&!map.has(o.next))) throw Error('Invalid objective');
 }
 const seen=new Set(); let cursor=list[0].id;
 while(cursor!==null){if(seen.has(cursor))throw Error('Objective cycle');seen.add(cursor);cursor=map.get(cursor).next;}
 if(seen.size!==list.length)throw Error('Unreachable objective');
 const inside=(x,y)=>x>=bounds[0]&&x<=bounds[1]&&y>=bounds[2]&&y<=bounds[3];
 let id=list[0].id,visited=[],done=false;
 const colliders=(spec.colliders||[]).map(c=>{
  if(!Array.isArray(c.center)||!Array.isArray(c.size)||c.center.length!==3||c.size.length!==3||!c.center.every(Number.isFinite)||!c.size.every(v=>Number.isFinite(v)&&v>0))throw Error('Invalid collider');
  return c;
 });
 function canWalk(x,y,r=.25){
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(r)||r<0||!inside(x,y))return false;
  return !colliders.some(c=>Math.abs(x-c.center[0])<c.size[0]/2+r&&Math.abs(y-c.center[1])<c.size[1]/2+r);
 }
 function update(x,y){
  if(done||!canWalk(x,y))return null;
  const o=map.get(id);
  if(Math.hypot(x-o.position[0],y-o.position[1])>o.radius)return null;
  visited.push(id); id=o.next; done=id===null;
  return {type:done?'chapter_complete':'objective_complete',objective:o.id,next:id};
 }
 function snapshot(){return {objective:id,completed:done,visited:[...visited]};}
 function reset(){id=list[0].id;visited=[];done=false;return snapshot();}
 function restore(s){
  if(!s||!Array.isArray(s.visited)||s.visited.length>seen.size)throw Error('Invalid save');
  let expected=list[0].id;
  for(const v of s.visited){if(v!==expected||expected===null)throw Error('Invalid save order');expected=map.get(expected).next;}
  if(s.objective!==expected||s.completed!==(expected===null))throw Error('Invalid save state');
  id=expected;visited=[...s.visited];done=id===null;return snapshot();
 }
 return {update,canWalk,snapshot,reset,restore,current:()=>done?null:map.get(id)};
}
export const gltfToBlender=([x,y,z])=>[x,-z,y];
export const blenderToGltf=([x,y,z])=>[x,z,-y];
