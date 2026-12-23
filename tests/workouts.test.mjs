import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {collections,workouts,matchWorkout,stretches,workoutFlow} from '../static/workouts.js';
import {offlineResult} from '../static/offline.js';
import {motion} from '../static/motions.js';
import {suggestedWeek,planForCycle,postponedPlan,postponedSource} from '../static/progress.js';

test('all weekly defaults and library workouts use the photographed equipment',()=>{
  const [machines,plans,gym]=JSON.parse(execFileSync('python3',['-c',
    'from training.catalog import MACHINES,PLANS; from training.gym import GYM_PHOTOS; import json; print(json.dumps([MACHINES, PLANS, GYM_PHOTOS]))']));
  for(const id of Object.keys(gym))assert.ok(machines[id],id);
  for(const [, , ,ids] of Object.values(plans)){
    for(const id of ids)assert.ok(gym[id],id);
  }
  for(const [key,[,,,ids]] of Object.entries(plans)){
    assert.equal(ids.length,['rest','run','stretch'].includes(key)?0:5,key);
    assert.equal(new Set(ids).size,ids.length,key);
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
test('musculation keeps every split when training days change',()=>{
  const week=['push','pull','legs','shoulders','rest','run','rest'];
  const actual=JSON.parse(execFileSync('python3',['-c',
    'from training.catalog import WEEK; import json; print(json.dumps(WEEK))']));
  assert.deepEqual(actual,week);
  const off=['rest','rest','rest','stretch','rest','run','rest'];
  assert.deepEqual(suggestedWeek('muscle',[0,2,4,6],off),
    ['push','rest','pull','stretch','legs','run','shoulders']);
  assert.deepEqual(suggestedWeek('muscle',[0,1,3,4],off),
    ['push','pull','rest','legs','shoulders','run','rest']);
  assert.deepEqual(suggestedWeek('muscle',[0,2,4],off,0),
    ['push','rest','pull','stretch','legs','run','rest']);
  assert.deepEqual(suggestedWeek('muscle',[0,2,4],off,1),
    ['shoulders','rest','push','stretch','pull','run','rest']);
  const cycle={start:'2026-12-21',monday:'2026-12-21',goal:'muscle',days:[0,2,4],off};
  assert.equal(planForCycle(cycle,'2026-12-25'),'legs');
  assert.equal(planForCycle(cycle,'2026-12-28'),'shoulders');
  assert.equal(planForCycle(cycle,'2026-12-20'),null);
});

test('skipping today moves its workout through later weeks',()=>{
  const order=['push','pull','legs','shoulders','rest','run','rest'];
  const base=date=>order[(new Date(date+'T12:00:00Z').getUTCDay()+6)%7];
  assert.equal(postponedPlan('2026-12-24',base,['2026-12-23']),'legs');
  assert.equal(postponedSource('2026-12-24',base,['2026-12-23']),'2026-12-23');
  assert.equal(postponedPlan('2026-12-28',base,['2026-12-23']),'shoulders');
  assert.equal(postponedPlan('2026-12-29',base,['2026-12-23']),'push');
  const cycle={start:'2026-12-21',monday:'2026-12-21',goal:'muscle',days:[0,2,4,6],off:Array(7).fill('rest')};
  const rotating=date=>planForCycle(cycle,date);
  assert.equal(postponedPlan('2026-12-25',rotating,['2026-12-23']),'pull');
  assert.equal(postponedPlan('2026-12-28',rotating,['2026-12-23']),'shoulders');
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
    assert.equal(w.ids.length,5,w.id);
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
test('paired strength sessions use three main exercises and two accessory exercises',()=>{
  const [machines,plans]=JSON.parse(execFileSync('python3',['-c',
    'from training.catalog import MACHINES,PLANS; import json; print(json.dumps([MACHINES, PLANS]))']));
  const groups={
    chest:[['Pectoraux'],['Triceps']],
    pull:[['Dos'],['Biceps']],
    shoulders:[['Épaules'],['Abdos','Obliques']],
    legs:[['Jambes','Quadriceps','Adducteurs'],['Fessiers','Ischios']],
    push:[['Pectoraux'],['Épaules']],
    core:[['Pectoraux'],['Abdos','Obliques']],
    cardio:[['Cardio'],['Abdos','Obliques']]
  };
  const sessions=[...Object.entries(plans).map(([group,[,,,ids]])=>({group,ids})),...workouts];
  for(const {group,ids} of sessions){
    if(!groups[group])continue;
    const [main,accessory]=groups[group];
    assert.deepEqual(ids.slice(0,3).map(id=>main.includes(machines[id][1])),[true,true,true],group);
    assert.deepEqual(ids.slice(3).map(id=>accessory.includes(machines[id][1])),[true,true],group);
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
