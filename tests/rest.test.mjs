import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultRest,restTimer} from '../static/rest.js';

test('alert once at actual expiry, including after an extension',()=>{
  let alerts=0;
  const tick=restTimer(()=>alerts++);
  assert.equal(defaultRest,45);
  tick(45000,0);
  tick(60000,43000);
  tick(60000,45000);
  assert.equal(alerts,0);
  tick(60000,60000);
  tick(60000,60500);
  assert.equal(alerts,1);
});
test('ignore old, skipped, zero and cancelled rests',()=>{
  const tick=restTimer(()=>assert.fail('unexpected alert'));
  tick(5000,9000);
  tick(12000,10000);
  tick(null,11000);
  tick(null,12000);
  tick(16000,13000);
  tick(14000,14000);
  tick(14000,18000);
});
