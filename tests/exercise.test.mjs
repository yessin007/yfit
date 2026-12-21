// Run from the project root using Node 22.12+ and the local Python interpreter.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {motion,pose} from '../static/motions.js';
import {seriesFor} from '../static/progress.js';

test('all catalogued motions loop with stable arm and leg lengths',()=>{
  const data=execFileSync('python3',['-c','from training.catalog import MACHINES; import json; print(json.dumps(MACHINES))']);
  const kinds=new Set(Object.values(JSON.parse(data)).map(([name,group])=>motion(name,group)));
  assert.ok(kinds.size>=44);
  for(const kind of kinds){
    const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
    for(let i=0;i<=48;i++){
      const frame=pose(kind,i/48);
      for(const limb of frame.limbs){
        const {hip,knee,ankle,shoulder,elbow,wrist}=limb;
        for(const [a,b,size] of [[hip,knee,.45],[knee,ankle,.445],[shoulder,elbow,.319],[elbow,wrist,.308]]){
          assert.ok(Math.abs(distance(a,b)-size)<.01,kind+' at '+i);
        }
      }
    }
    const start=pose(kind,0).limbs;
    pose(kind,1).limbs.forEach((limb,index)=>{
      for(const key of ['knee','ankle','elbow','wrist']){
        assert.ok(distance(limb[key],start[index][key])<.001,kind+' '+key);
      }
    });
  }
});
test('date order, machine isolation and strength metrics',()=>{
  const data={days:{
    '2026-03-02':{entries:[{machine:'leg',kg:95,reps:10},{machine:'leg',kg:100,reps:6},{machine:'curl',kg:110,reps:3}]},
    '2026-03-01':{entries:[{machine:'leg',kg:90,reps:12}]}
  }};
  assert.deepEqual(seriesFor(data,'leg',false).map(p=>p.value),[90,100]);
  assert.deepEqual(seriesFor(data,'leg',false,true).map(p=>p.value),[1080,1550]);
  assert.deepEqual(seriesFor(data,'chest',false),[]);
});
test('cardio intervals add up in kilometres and minutes',()=>{
  const data={days:{'2026-03-01':{entries:[{machine:'runner',km:.5,seconds:180},{machine:'runner',km:1.75,seconds:600}]}}};
  assert.equal(seriesFor(data,'runner',true)[0].value,2.25);
  assert.equal(seriesFor(data,'runner',true,true)[0].value,13);
});
