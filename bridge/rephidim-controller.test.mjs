import assert from 'node:assert/strict';
import {createChapterController,toYUp,fromYUp} from './rephidim-controller.mjs';
const chapter={objectives:[
 {id:'arrival',position:[0,-4,0],radius:1.5,next:'water'},
 {id:'water',position:[-7,5,0],radius:2,next:'altar'},
 {id:'altar',position:[0,9,0],radius:2,next:null}
]};
const c=createChapterController(chapter);
assert.equal(c.update([0,-10,0]),null);
assert.equal(c.update([0,-4,0]).next,'water');
assert.equal(c.update([0,9,0]),null);
assert.equal(c.update([-7,5,0]).next,'altar');
assert.equal(c.update([0,9,0]).finished,true);
assert.equal(c.update([0,9,0]),null);
assert.deepEqual(c.completed,['arrival','water','altar']);
c.reset(); assert.equal(c.current.id,'arrival');
assert.throws(()=>c.update([NaN,0,0]));
assert.throws(()=>createChapterController({objectives:[{id:'a',next:'a'}]}));
assert.deepEqual(fromYUp(toYUp([1,2,3])),[1,2,3]);
console.log('Rephidim controller tests passed');
