import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {collections,workouts,matchWorkout,stretches,workoutFlow} from '../static/workouts.js';
import {offlineResult} from '../static/offline.js';
import {motion} from '../static/motions.js';

test('all weekly defaults and library workouts use the photographed equipment',()=>{
  const [machines,plans,gym]=JSON.parse(execFileSync('python3',['-c',
    'from training.catalog import MACHINES,PLANS; from training.gym import GYM_PHOTOS; import json; print(json.dumps([MACHINES, PLANS, GYM_PHOTOS]))']));
  for(const id of Object.keys(gym))assert.ok(machines[id],id);
  for(const [, , ,ids] of Object.values(plans)){
    for(const id of ids)assert.ok(gym[id],id);
  }
  for(const {ids} of workouts)for(const id of ids)assert.ok(gym[id],id);
  for(const id of ['arm_extension','curl','biceps','pure_hack_squat']){
    assert.ok(machines[id]&&!gym[id],id);
  }
  for(const [id,kind] of Object.entries({
    hs_il_shoulder_press:'overhead',hammer_lateral_raise:'lateral',pure_olympic_incline_bench:'incline',
    hs_il_horizontal_bench_press:'bench',prone_leg_curl:'prone',rope_pushdown:'pushdown',
    parallel_dips:'parallelDip',hammer_v_squat:'vSquat',smith_squat:'smithSquat'
  }))assert.equal(motion(...machines[id]),kind,id);
});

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

test('next exercise wraps past completed lifts and cardio, including a machine outside the plan',()=>{
  const plan=['chest','runner','pec','shoulder'];
  const cardio=id=>id==='runner';
  const entries=['chest','runner','pec','pec','pec','shoulder','shoulder','shoulder'].map(machine=>({machine}));
  for(const current of ['runner','pec','shoulder','back']){
    const flow=workoutFlow(plan,current,entries,cardio);
    assert.equal(flow.next,'chest');
    assert.equal(flow.finished,3);
    assert.equal(flow.complete('runner'),true);
    assert.equal(flow.complete('chest'),false);
  }
  assert.equal(workoutFlow(plan,'chest',entries,cardio).next,undefined);
  entries.push({machine:'chest'},{machine:'chest'},{machine:'chest'});
  const complete=workoutFlow(plan,'chest',entries,cardio);
  assert.equal(complete.logged('chest'),4);
  assert.equal(complete.finished,4);
  assert.equal(complete.next,undefined);
});

test('a session on a rest day or after swapping stations keeps the right next action',()=>{
  const cardio=()=>false;
  assert.equal(workoutFlow([],'curl',[],cardio).next,undefined);
  const logs=[{machine:'curl'},{machine:'curl'},{machine:'curl'}];
  const flow=workoutFlow(['row','back'],'back',logs,cardio);
  assert.equal(flow.finished,0);
  assert.equal(flow.next,'row');
  assert.equal(flow.logged('curl'),3);
});
