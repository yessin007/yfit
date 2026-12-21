import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {collections,workouts,matchWorkout,stretches} from '../static/workouts.js';
import {offlineResult} from '../static/offline.js';

test('five distinct workouts per split reference actual equipment and target muscles',()=>{
  const [machines,plans]=JSON.parse(execFileSync('python3',['-c',
    'from training.catalog import MACHINES,PLANS; import json; print(json.dumps([MACHINES, PLANS]))']));
  const required={chest:['Pectoraux','Triceps'],pull:['Dos','Biceps'],shoulders:['Épaules','Abdos']};
  assert.equal(workouts.length,25);
  assert.equal(new Set(workouts.map(w=>w.ids.join())).size,25);
  for(const [key,items] of Object.entries(collections)){
    assert.ok(plans[key]);
    assert.equal(items.length,5);
  }
  for(const w of workouts){
    assert.equal(new Set(w.ids).size,w.ids.length);
    for(const id of w.ids){
      assert.ok(machines[id],id);
      assert.ok(existsSync(new URL('../static/machines/'+id+'.webp',import.meta.url)),id);
    }
    const parts=w.ids.map(id=>machines[id][1]);
    for(const part of required[w.group]||[])assert.ok(parts.includes(part),w.id);
    assert.equal(matchWorkout({plan:w.group,machines:w.ids}),w);
    assert.equal(matchWorkout({plan:w.group,machines:[...w.ids].reverse()}),undefined);
  }
});
test('five stretch routines can be recorded in offline mode',()=>{
  assert.equal(new Set(stretches).size,5);
  const date='2026-12-21';
  for(const kind of stretches){
    const data=offlineResult({days:{},today:date},{action:'routine',kind,date,seconds:60},{});
    assert.equal(data.days[date].routines[0].kind,kind);
  }
});
