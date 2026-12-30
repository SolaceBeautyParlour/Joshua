import * as THREE from 'three';

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function strikeTiming(k) {
  return {wind:smooth((k-.04)/.30)*(1-smooth((k-.36)/.11)),
    hit:smooth((k-.36)/.11)*(1-smooth((k-.55)/.25))};
}
function position(b){return b.getWorldPosition(new THREE.Vector3())}
function orientation(b){return b.getWorldQuaternion(new THREE.Quaternion())}
function setWorldRotation(b,q) {
  const parent=b.parent?orientation(b.parent):new THREE.Quaternion();
  b.quaternion.copy(parent.invert().multiply(q));b.updateWorldMatrix(true,true);
}
function aim(b,child,target) {
  const p=position(b),a=position(child).sub(p),d=target.clone().sub(p);
  if(a.lengthSq()<1e-8||d.lengthSq()<1e-8)return;
  const delta=new THREE.Quaternion().setFromUnitVectors(a.normalize(),d.normalize());
  setWorldRotation(b,delta.multiply(orientation(b)));
}
// Solve a two-joint chain in world space, keeping the original bend plane.
function chain(upper,lower,end,target) {
  const h=position(upper),k=position(lower),a=position(end);
  const l1=k.distanceTo(h),l2=a.distanceTo(k),v=target.clone().sub(h);
  if(Math.min(l1,l2,v.length())<1e-5)return;
  const d=v.clone().normalize(),dist=clamp(v.length(),Math.abs(l1-l2)+.001,l1+l2-.001);
  const bend=k.clone().sub(h);bend.addScaledVector(d,-bend.dot(d));
  if(bend.lengthSq()<1e-7){bend.set(0,0,-1);bend.addScaledVector(d,-bend.dot(d));}
  if(bend.lengthSq()<1e-7)bend.set(1,0,0);
  bend.normalize();
  const along=(l1*l1-l2*l2+dist*dist)/(2*dist);
  const joint=h.clone().addScaledVector(d,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)));
  const tip=h.clone().addScaledVector(d,dist);
  aim(upper,lower,joint);aim(lower,end,tip);
}
export function plantFeet(h,speed,act,air) {
  if(!h.B||(!h.performanceFeet&&h.o?.variant!=='hero'))return;
  if(speed<.08||act||air){h._plants=null;return;}
  const locks=h._plants??(h._plants={});
  for(const side of ['L','R']){
    const b=h.B,foot=b['foot'+side],p=position(foot);
    const c=Math.cos(h.walk+(side==='L'?0:Math.PI)),weight=smooth((-c-.12)/.5);
    if(weight<=0){delete locks[side];continue;}
    if(!locks[side]||locks[side].distanceTo(p)>.35)locks[side]=p.clone();
    const shift=locks[side].clone().sub(p);shift.y=0;
    if(shift.length()>.075)shift.setLength(.075);
    const q=orientation(foot),target=p.clone().addScaledVector(shift,weight);
    chain(b['thigh'+side],b['shin'+side],foot,target);setWorldRotation(foot,q);
  }
}
export function poseRockStaff(h,staff,root,k) {
  if(!h?.B||!staff)return;
  const {wind,hit}=strikeTiming(k),grip=position(h.B.handL);
  const target=root.localToWorld(new THREE.Vector3(6,1.25,-19.3));
  const forward=new THREE.Vector3(0,0,1).applyQuaternion(orientation(h.g));
  const axis=new THREE.Vector3(0,1,0).cross(forward).normalize();
  const dir=new THREE.Vector3(0,-1,0).applyAxisAngle(axis,2.65*wind);
  const to=target.clone().sub(grip),distance=to.length();
  if(distance>1e-5){
    const delta=new THREE.Quaternion().setFromUnitVectors(dir,to.normalize());
    dir.applyQuaternion(new THREE.Quaternion().slerp(delta,hit)).normalize();
  }
  const offset=.95;
  const center=grip.clone().addScaledVector(dir,offset);
  staff.position.copy(root.worldToLocal(center));
  const worldQ=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir);
  staff.quaternion.copy(orientation(root).invert().multiply(worldQ));
}
export function supportMoses(cast,weight=1) {
  if(cast.length<3||!cast[0].B||weight<=0)return;
  const m=cast[0];
  for(let i=1;i<3;i++){
    const h=cast[i];if(!h.B)continue;
    const side=i===1?'R':'L';
    const elbow=position(m.B['farm'+side]),wrist=position(m.B['hand'+side]);
    for(const s of ['L','R']){
      const target=elbow.clone().lerp(wrist,s==='L'?.22:.04);
      const hand=h.B['hand'+s],current=position(hand);
      target.lerp(current,1-clamp(weight));
      chain(h.B['uarm'+s],h.B['farm'+s],hand,target);
    }
  }
}

export function poseRaisedMoses(h,weight) {
 if(!h?.B||weight<=0)return;
 for(const side of ['L','R']){
  const b=h.B,shoulder=position(b['uarm'+side]),hand=b['hand'+side];
  const outward=shoulder.clone().sub(position(h.g));outward.y=0;
  if(outward.lengthSq()>0)outward.normalize().multiplyScalar(.12);
  const target=shoulder.clone().add(outward);target.y+=.59;
  target.lerp(position(hand),1-clamp(weight));
  chain(b['uarm'+side],b['farm'+side],hand,target);
 }
}
export function poseHeldStaff(h,staff,root) {
 if(!h?.B||!staff)return;
 const grip=position(h.B.handR),dir=new THREE.Vector3(0,1,0);
 staff.position.copy(root.worldToLocal(grip.clone().addScaledVector(dir,.35)));
 const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir);
 staff.quaternion.copy(orientation(root).invert().multiply(q));
}
