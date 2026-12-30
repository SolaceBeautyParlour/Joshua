import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {strikeTiming,plantFeet,poseRockStaff,poseRaisedMoses} from '../rephidim-performance.mjs';
import {createRephWater,updateRephWater} from '../rephidim-water.mjs';
import {rephCamera} from '../rephidim-cinema.mjs';

test('the staff winds up, reaches impact, and settles',()=>{
 assert.deepEqual(strikeTiming(0),{wind:0,hit:0});
 assert.ok(strikeTiming(.34).wind>.99);
 assert.ok(strikeTiming(.48).hit>.99);
 assert.deepEqual(strikeTiming(1),{wind:0,hit:0});
 for(let i=0;i<=100;i++)for(const v of Object.values(strikeTiming(i/100)))assert.ok(v>=0&&v<=1);
});
test('all eight scenes have three finite, moving camera shots',()=>{
 for(let stage=0;stage<8;stage++){
  for(let i=0;i<3;i++){
   const a=rephCamera(stage,(i+.02)/3),b=rephCamera(stage,(i+.98)/3);
   assert.equal(a.length,6);assert.ok([...a,...b].every(Number.isFinite));
   assert.ok(a.some((v,j)=>Math.abs(v-b[j])>.01));
  }
  assert.ok(rephCamera(stage,1).every(Number.isFinite));
 }
});
test('foot planting ignores characters without a rig',()=>{
 assert.doesNotThrow(()=>plantFeet({},1,null,false));
 const h={B:{},performanceFeet:true};plantFeet(h,0,null,false);assert.equal(h._plants,null);
});

test('staff stays anchored to the hand throughout the strike',()=>{
 const root=new THREE.Group(),actor=new THREE.Group(),hand=new THREE.Group(),staff=new THREE.Group();
 root.position.set(2,0,3);root.add(actor,staff);actor.add(hand);hand.position.set(4,1,-19);
 root.updateMatrixWorld(true);
 const grip=hand.getWorldPosition(new THREE.Vector3());
 for(const k of [0,.34,.48,.75,1]){
  poseRockStaff({g:actor,B:{handL:hand}},staff,root,k);root.updateMatrixWorld(true);
  assert.ok(Math.abs(staff.getWorldPosition(new THREE.Vector3()).distanceTo(grip)-.95)<1e-6);
 }
});
test('spring updates its flow and fades ripples',()=>{
 const group=new THREE.Group(),fx=createRephWater(THREE,group);
 updateRephWater(THREE,fx,2);assert.equal(fx.clock.value,2);
 assert.ok(fx.pool.material.transparent&&fx.stream.material.transparent);
 assert.ok(fx.glints.every(g=>Number.isFinite(g.position.x)));
 assert.ok(fx.ripples.every(r=>r.material.opacity>=0&&r.material.opacity<=.25));
});

test('raised hands reach above shoulder height',()=>{
 const g=new THREE.Group(),B={};
 for(const side of ['L','R']){
  const upper=new THREE.Group(),lower=new THREE.Group(),hand=new THREE.Group();
  upper.position.set(side==='L'?.2:-.2,1.4,0);lower.position.x=side==='L'?.3:-.3;hand.position.x=side==='L'?.3:-.3;
  g.add(upper);upper.add(lower);lower.add(hand);
  B['uarm'+side]=upper;B['farm'+side]=lower;B['hand'+side]=hand;
 }
 g.updateMatrixWorld(true);poseRaisedMoses({g,B},1);g.updateMatrixWorld(true);
 for(const side of ['L','R'])assert.ok(B['hand'+side].getWorldPosition(new THREE.Vector3()).y>1.8);
});
