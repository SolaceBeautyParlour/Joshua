import test from 'node:test';
import assert from 'node:assert/strict';
import {supportHeight, dwellStep} from '../rephidim-director.mjs';
test('support rises, eases down and recovers without discontinuity', () => {
  assert.equal(supportHeight(0), 1);
  assert.equal(supportHeight(12), 0);
  assert.equal(supportHeight(14), 0);
  assert.equal(supportHeight(18), 1);
  assert.ok(supportHeight(11) > 0 && supportHeight(11) < 1);
  for (let t=0; t<54; t+=.01) {
    const h=supportHeight(t);
    assert.ok(h>=-1e-9 && h<=1+1e-9);
    assert.ok(Math.abs(h-supportHeight(t+.01))<.02);
  }
});
test('hill coordination requires continuous presence and caps progress', () => {
  assert.equal(dwellStep(1,.5,false,2),0);
  assert.equal(dwellStep(1,.5,true,2),1.5);
  assert.equal(dwellStep(1.9,1,true,2),2);
  assert.equal(dwellStep(0,-1,true,2),0);
});
