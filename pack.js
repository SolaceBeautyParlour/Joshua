import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const names=['01_Israelite_soldier','02_Priest','03_Joshua_scout','04_Trumpet_priest','05_Elder','06_Scribe','07_Israelite_guard','08_Canaanite_soldier','09_Canaanite_commander','10_Israelite_standard_bearer','11_Horse'];
export const pack={};
const geometryCache=new Map();
export async function loadPack(){const loader=new GLTFLoader();await Promise.all(names.map(async n=>{try{pack[n.slice(0,2)]=(await loader.loadAsync(n+'.glb')).scene}catch(e){console.warn('Pack asset unavailable',n,e)}}))}
// Approximate automatic skinning to the existing procedural animation rig.
// Original meshes have no skeleton or animation clips.
export function dress(h,id){const source=pack[id];if(!source)return false;
 const {body,B,J}=h;const old=[];body.traverse(o=>{if(o.isSkinnedMesh)old.push(o)});if(!old.length)return false;
 const skeleton=old[0].skeleton;const bones=skeleton.bones;const index=new Map(bones.map((b,i)=>[b.name,i]));
 const bounds=new T.Box3().setFromObject(source);const size=bounds.getSize(new T.Vector3());if(size.y<=0)return false;
 const center=bounds.getCenter(new T.Vector3());const scale=(J.head.y+.23)/size.y;
 const segments=bones.map(b=>{let p=J[b.name],child=b.children.find(c=>c.isBone);let end=child?J[child.name]:null;return {p,end:end||p,name:b.name}});
 const group=new T.Group();source.updateMatrixWorld(true);
 source.traverse(o=>{if(!o.isMesh)return;const key=id+'|'+h.o.variant+'|'+o.uuid;
 let geo=geometryCache.get(key);
 if(!geo){geo=o.geometry.clone();geo.applyMatrix4(o.matrixWorld);const pos=geo.attributes.position;const si=[],sw=[];const v=new T.Vector3(),ab=new T.Vector3(),ap=new T.Vector3();
 for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);v.set((v.x-center.x)*scale,(v.y-bounds.min.y)*scale,(v.z-center.z)*scale);pos.setXYZ(i,v.x,v.y,v.z);
 const scores=segments.map((s,j)=>{ab.copy(s.end).sub(s.p);ap.copy(v).sub(s.p);let t=ab.lengthSq()?Math.max(0,Math.min(1,ap.dot(ab)/ab.lengthSq())):0;ap.addScaledVector(ab,-t);return [j,ap.lengthSq()]}).sort((a,b)=>a[1]-b[1]).slice(0,4);
 let sum=0;const weights=scores.map(s=>{let w=1/Math.pow(s[1]+.006,2);sum+=w;return w});for(let k=0;k<4;k++){si.push(scores[k][0]);sw.push(weights[k]/sum)}}
 pos.needsUpdate=true;geo.computeVertexNormals();geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));geometryCache.set(key,geo);}
 const material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();const mesh=new T.SkinnedMesh(geo,material);group.add(mesh);mesh.bind(skeleton,new T.Matrix4());mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
 });
 if(!group.children.length)return false;
 // Hide the generated body and accessories, retaining the combat weapon.
 for(const m of old)m.visible=false;
 const keep=new Set();if(h.weapon)h.weapon.g.traverse(o=>keep.add(o));
 body.traverse(o=>{if(o.isMesh&&!old.includes(o)&&!keep.has(o))o.visible=false});
 body.add(group);h.packId=id;return true;
}
