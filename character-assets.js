import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const MODEL = 'assets/characters/quaternius/characters/man.glb';
const OUTFIT = 'assets/characters/quaternius/wear/man/peasant.glb';
const CLIP_FILES = {
  idle: 'Idle_relaxed',
  walk: 'Walk_forwards',
  run: 'Run_jog_forwards',
  attack: 'Sword_slash',
  block: 'Block_with_the_sword',
  dodge: 'Dodge_roll',
  death: 'Death_fall_backwards',
  recover: 'Move_get_up_from_the_ground',
  hurt: 'Hit_knockback',
  talk: 'Idle_talking'
};
const ANIMATED_BONES = new Set([
  'root','pelvis','spine_01','spine_02','spine_03','neck_01','Head',
  'clavicle_l','upperarm_l','lowerarm_l','hand_l',
  'clavicle_r','upperarm_r','lowerarm_r','hand_r',
  'thigh_l','calf_l','foot_l','thigh_r','calf_r','foot_r'
]);
let template = null;
let rangerTemplate = null;
let clips = {};
let loading = null;
let status = { ready:false, modelLoaded:false, outfitMeshes:0, clips:[], filteredTracks:0, recoveryPelvisTranslation:false, skinnedCullMeshes:0, error:null };
let baseCullSphere=null,rangerCullSphere=null;
function makeActorCullSphere(root){
 root.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(root);
 if(bounds.isEmpty())return null;
 const sphere=bounds.getBoundingSphere(new THREE.Sphere());
 sphere.radius=Math.max(2.4,sphere.radius*1.5+.2);
 return sphere.applyMatrix4(new THREE.Matrix4().copy(root.matrixWorld).invert());
}
function applyActorCullSphere(root,sphere){
 if(!sphere)return 0;
 root.updateMatrixWorld(true);let count=0;
 const inverse=new THREE.Matrix4();
 root.traverse(node=>{
  if(!node.isSkinnedMesh)return;
  node.updateWorldMatrix(true,false);
  inverse.copy(node.matrixWorld).invert().multiply(root.matrixWorld);
  node.boundingSphere=sphere.clone().applyMatrix4(inverse);
  node.frustumCulled=true;count++;
 });
 return count;
}

const load = url => loader.loadAsync(url);
function targetName(trackName) {
  const match = trackName.match(/(?:^|\/)([^/.]+)\.(?:quaternion|position|scale)$/);
  return match ? match[1] : '';
}
function trimClip(source, alias, root) {
  const tracks = source.tracks.filter(track => {
    const name = targetName(track.name);
    const rotation = track.name.endsWith('.quaternion');
    const recoveryPelvis = alias==='recover' && name==='pelvis' && track.name.endsWith('.position');
    return ANIMATED_BONES.has(name) && name !== 'root' && (rotation || recoveryPelvis) && !!root.getObjectByName(name);
  });
  if (!tracks.length) throw new Error('No compatible bone tracks in animation: ' + alias);
  if (alias==='recover') status.recoveryPelvisTranslation = tracks.some(track => track.name.endsWith('pelvis.position'));
  status.filteredTracks += tracks.length;
  return new THREE.AnimationClip(alias, source.duration, tracks.map(track => track.clone()));
}

export function getCombatCharacterStatus() {
  return { ...status, clips:[...status.clips] };
}

export async function loadCombatCharacters() {
  if (template) return true;
  if (loading) return loading;
  loading = (async () => {
    try {
      const [base, outfit, ...loadedClips] = await Promise.all([
        load(MODEL), load(OUTFIT),
        ...Object.values(CLIP_FILES).map(name => load('assets/final-animations/GLB/' + name + '.glb'))
      ]);
      const root = base.scene;
      root.updateMatrixWorld(true);
      outfit.scene.updateMatrixWorld(true);
      let baseMesh = null;
      root.traverse(node => { if (!baseMesh && node.isSkinnedMesh) baseMesh = node; });
      if (!baseMesh) throw new Error('Quaternius base model has no skinned mesh');
      const skeleton = baseMesh.skeleton;
      const outfitMeshes = [];
      outfit.scene.traverse(node => { if (node.isSkinnedMesh) outfitMeshes.push(node); });
      if (outfitMeshes.length < 4) throw new Error('Peasant outfit meshes are incomplete: ' + outfitMeshes.length);
      for (const mesh of outfitMeshes) {
        root.attach(mesh);
        mesh.bind(skeleton, baseMesh.bindMatrix);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
      }
      root.traverse(node => {
        if (node.isSkinnedMesh) {
          node.castShadow = true;
          node.receiveShadow = true;
          node.frustumCulled = false;
        }
      });
      baseCullSphere=makeActorCullSphere(root);
      const baseCullMeshes=applyActorCullSphere(root,baseCullSphere);
      const loaded = {};
      const names = Object.keys(CLIP_FILES);
      for (let i=0;i<names.length;i++) {
        const alias = names[i];
        const clip = loadedClips[i].animations?.[0];
        if (!clip) throw new Error('Animation clip missing: ' + alias);
        loaded[alias] = trimClip(clip, alias, root);
      }
      template = root;
      // Optional alternate outfit: failure must not block the base character.
      try {
        const [rangerBase,rangerWear] = await Promise.all([load(MODEL),load('assets/characters/quaternius/wear/man/ranger.glb')]);
        const rr=rangerBase.scene; rr.updateMatrixWorld(true); rangerWear.scene.updateMatrixWorld(true);
        let rm=null; rr.traverse(n=>{if(!rm&&n.isSkinnedMesh)rm=n;});
        const parts=[]; rangerWear.scene.traverse(n=>{if(n.isSkinnedMesh)parts.push(n);});
        if(rm&&parts.length) {
          for(const m of parts){rr.attach(m);m.bind(rm.skeleton,rm.bindMatrix);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;}
          rr.traverse(n=>{if(n.isSkinnedMesh){n.castShadow=true;n.receiveShadow=true;n.frustumCulled=false;}});
          rangerCullSphere=makeActorCullSphere(rr);
          applyActorCullSphere(rr,rangerCullSphere);
          rangerTemplate=rr;
        }
      } catch(e){console.warn('[Joshua] Ranger outfit unavailable; using base outfit.',e);}
      clips = loaded;
      status = { ready:true, modelLoaded:true, outfitMeshes:outfitMeshes.length, clips:Object.keys(clips), filteredTracks:status.filteredTracks, recoveryPelvisTranslation:status.recoveryPelvisTranslation, skinnedCullMeshes:baseCullMeshes, error:null };
      return true;
    } catch (error) {
      status = { ...status, ready:false, error:String(error?.message || error) };
      console.warn('[Joshua] Imported combat characters unavailable; using procedural fallback.', error);
      return false;
    } finally {
      loading = null;
    }
  })();
  return loading;
}

export function addWeapons(root, right='hand_r', left='hand_l') {
  const metal = new THREE.MeshStandardMaterial({ color:0xb9c4ca, metalness:.72, roughness:.34 });
  const brass = new THREE.MeshStandardMaterial({ color:0xb88a3c, metalness:.58, roughness:.4 });
  const wood = new THREE.MeshStandardMaterial({ color:0x68452b, roughness:.82 });
  const hand = root.getObjectByName(right);
  if (hand) {
    const sword = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(.055,.58,.025),metal);
    blade.position.y=.36;
    const point = new THREE.Mesh(new THREE.ConeGeometry(.028,.13,4),metal);
    point.position.y=.715;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(.22,.035,.055),brass);
    guard.position.y=.055;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.17,8),wood);
    grip.position.y=-.045;
    sword.add(blade,point,guard,grip);
    sword.position.set(0,.015,.035);
    hand.add(sword);
  }
  const off = root.getObjectByName(left);
  if (off) {
    const shield = new THREE.Group();
    const face = new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.075,12),wood);
    face.rotation.x=Math.PI/2;
    const boss = new THREE.Mesh(new THREE.SphereGeometry(.075,10,8),brass);
    boss.position.z=.045;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.25,.018,6,20),brass);
    rim.position.z=.045;
    shield.add(face,boss,rim);
    shield.position.set(0,.04,.04);
    off.add(shield);
  }
}

export function createCombatSoldier(variant='peasant') {
  if (!template) return null;
  const ranger=variant==='ranger'&&rangerTemplate;
  const model = cloneSkeleton(ranger?rangerTemplate:template);
  const group = new THREE.Group();
  group.add(model);
  group.scale.setScalar(.98);
  applyActorCullSphere(model,ranger?rangerCullSphere:baseCullSphere);
  addWeapons(model);
  const mixer = new THREE.AnimationMixer(model);
  const actions = Object.fromEntries(Object.entries(clips).map(([name,clip]) => [name,mixer.clipAction(clip)]));
  const actor = { g:group, model, mixer, actions, active:null, imported:true, fight:true };
  actor.play = (name, fade=.14) => {
    const action = actions[name] || actions.idle;
    if (!action || actor.active === name) return;
    const previous = actor.active ? actions[actor.active] : null;
    action.reset();
    const looping = name==='idle'||name==='walk'||name==='run'||name==='block'||name==='talk';
    action.setLoop(looping ? THREE.LoopRepeat : THREE.LoopOnce, looping ? Infinity : 1);
    action.clampWhenFinished = !looping;
    action.enabled = true;
    action.fadeIn(fade).play();
    if (previous && previous !== action) previous.fadeOut(fade);
    actor.active = name;
  };
  actor.play('idle',0);
  return actor;
}

export function animateCombatSoldier(actor, dt, speed=0, act=null, air=false) {
  if (!actor?.mixer) return;
  let name = 'idle';
  if (act?.name==='down') name='death';
  else if (act?.name==='hurt'||act?.name==='juggle') name='hurt';
  else if (act?.name==='recover') name='recover';
  else if (act?.name==='strike'||act?.name==='light') name='attack';
  else if (act?.name==='guard') name='block';
  else if (act?.name==='dodge'||air) name='dodge';
  else if (act?.name==='raise') name='talk';
  else if (speed>2.4) name='run';
  else if (speed>.08) name='walk';
  actor.play(name);
  actor.mixer.update(Math.min(.05,Math.max(0,dt)));
}
