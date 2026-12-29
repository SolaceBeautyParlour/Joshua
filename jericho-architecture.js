// Imported Jericho architecture. Keep the playable footprint and collision unchanged.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const loader=new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const files=['desert-adobe-house.glb','traditional-arabic-house.glb','desert-adobe-house.glb'];
const status={loaded:0,failed:0,placed:0,errors:[]};
export const getArchitectureStatus=()=>({...status,errors:[...status.errors]});
const cache=new Map();
function load(file){
 if(!cache.has(file)) cache.set(file,loader.loadAsync('./assets/architecture/mint/'+file).then(g=>{
  const model=g.scene;model.updateMatrixWorld(true);
  const b=new THREE.Box3().setFromObject(model),size=b.getSize(new THREE.Vector3());
  if(b.isEmpty()||!Number.isFinite(size.x)||size.x<.01||size.z<.01)throw Error('Invalid bounds: '+file);
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  status.loaded++;return {model,b,size};
 }).catch(e=>{status.failed++;status.errors.push(file+': '+e.message);return null;}));
 return cache.get(file);
}
export async function dressJerichoHouses(houses){
 // Each entry contains the original group, which remains visible if loading fails.
 await Promise.all(houses.map(async ({group,scale},i)=>{
  const asset=await load(files[i%files.length]);if(!asset)return;
  const {model,b,size}=asset;
  const instance=model.clone(true);
  // Fit the source to the existing house envelope; uniform scale preserves proportions.
  const factor=Math.min(4.5*scale/size.x,3.6*scale/size.z,3.7*scale/size.y);
  const center=b.getCenter(new THREE.Vector3());
  instance.scale.multiplyScalar(factor);
  instance.position.set(-center.x*factor,-b.min.y*factor,-center.z*factor);
  group.add(instance);
  for(const child of group.children)if(child!==instance)child.visible=false;
  status.placed++;
 }));
}
