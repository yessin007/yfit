import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {workouts,warmFor} from '../static/workouts.js';
import {pose,upperGuides} from '../static/motions.js';

// Load the markup helpers without mounting an exercise player.
globalThis.HTMLElement=class {};
globalThis.customElements={define(){}};
globalThis.document={documentElement:{dataset:{language:'fr'}}};
const {routineInfo,routineDemo}=await import('../static/routines.js');
const [machines,plans]=JSON.parse(execFileSync('python3',['-c',
  'from training.catalog import MACHINES,PLANS; import json; print(json.dumps([MACHINES, PLANS]))']));

test('warm-ups cover weekly plans and workout previews with no leg steps for upper body',()=>{
  const weekly=Object.entries(plans).map(([group,plan])=>({group,ids:plan[3]}));
  for(const {group,ids} of [...weekly,...workouts]){
    if(!ids.length)continue;
    const kind=warmFor(group,ids.map(m=>machines[m][1]));
    const info=routineInfo(kind);
    assert.ok(info.steps.length>=3,group);
    const targets={shoulders:'Épaules',pull:'Dos',push:'Pectoraux',chest:'Pectoraux',core:'Abdos',legs:'Jambes',cardio:'Jambes'};
    if(targets[group])assert.ok(info.muscles.includes(targets[group]),group);
    info.steps.forEach((step,i)=>{
      const move=routineDemo(kind,i).match(/data-kind="([^"]+)"/)[1];
      if(['push','shoulders','pull','chest','core'].includes(group))assert.ok(upperGuides.includes(move),move);
      if(group==='legs')assert.ok(!upperGuides.includes(move));
    });
  }
});
test('a custom selection overrides the calendar, including on rest days',()=>{
  assert.equal(warmFor('legs',['Épaules']),'shoulderWarm');
  assert.equal(warmFor('rest',['Épaules','Abdos']),'shoulderCore');
  assert.equal(warmFor('shoulders',['Ischios']),'lower');
  assert.equal(warmFor('push',['Dos','Biceps']),'pullWarm');
  assert.equal(warmFor('pull',['Pectoraux','Jambes']),'warm');
  assert.equal(warmFor('full',['Triceps','Abdos']),'pushCore');
  assert.equal(warmFor('rest',['Cardio']),'cardioWarm');
});
test('upper warm-up animations keep the feet planted and move the torso or arms',()=>{
  for(const kind of upperGuides){
    const first=pose(kind,0).limbs;
    let moves=false;
    for(let i=1;i<=24;i++)pose(kind,i/24).limbs.forEach(({ankle,wrist},j)=>{
      assert.deepEqual(ankle,first[j].ankle,kind);
      if(wrist.some((n,k)=>Math.abs(n-first[j].wrist[k])>.015))moves=true;
    });
    assert.ok(moves,kind);
  }
});
