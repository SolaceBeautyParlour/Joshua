// Chapter 1: optional Blender-authored sandstone outcrop. The existing
// flat gameplay floor is retained until height-aware movement is implemented.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
let cached;
export function addRephidimOutcrop(root, onReady) {
  const slot=new THREE.Group();
  slot.name='Chapter 1 Blender outcrop';
  root.add(slot);
  if(!cached) cached=new GLTFLoader().loadAsync('./assets/terrain/chapter1_terrain_prototype.glb')
    .catch(err=>{cached=null;throw err;});
  cached.then(gltf=>{
    if(slot.parent!==root)return; // chapter changed during loading
    const model=gltf.scene.clone(true);
    // Only the rock outcrop is used: the prototype ground has height variation
    // that the current flat-floor character controller cannot follow.
    const terrain=[];
    model.traverse(o=>{if(o.isMesh&&o.name.startsWith('Terrain_'))terrain.push(o);});
    terrain.forEach(o=>o.visible=false);
    model.position.set(23,0,-23);
    model.traverse(o=>{
      if(!o.isMesh||!o.visible)return;
      o.userData.terrainBarrier=true; // nav.js blocks the full rock footprint
      o.castShadow=true;o.receiveShadow=true;
    });
    slot.add(model);
    slot.updateMatrixWorld(true);
    onReady?.();
  }).catch(err=>console.warn('Chapter 1 outcrop unavailable; using existing scenery.',err));
  return slot;
}
