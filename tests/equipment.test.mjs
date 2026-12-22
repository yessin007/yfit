import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {cycleMs,motion,pose,upperGuides} from '../static/motions.js';
import {equipment,station} from '../static/equipment.js';
import {buildRig} from '../static/rig.js';
import * as T from '../static/vendor/three.module.min.js';

const machines=JSON.parse(execFileSync('python3',['-c',
  'from training.catalog import MACHINES; import json; print(json.dumps(MACHINES))']));
function parts(kind,style,frame){
  const bars=[],pads=[];
  equipment(kind,style,frame,{
    bar:(...args)=>bars.push(args),pad:(...args)=>pads.push(args)
  });
  return {bars,pads};
}

test('every equipment family stays within the WebGL batches and also draws without a skinned model',()=>{
  const seen=new Set();
  for(const [name,group,line] of Object.values(machines)){
    const kind=motion(name,group),style=station(name,line);
    if(seen.has(kind+style))continue;
    seen.add(kind+style);
    for(let i=0;i<24;i++){
      const {bars,pads}=parts(kind,style,pose(kind,i/24));
      assert.ok(bars.length+pads.length>0,name);
      for(const batch of [bars,pads]){
        assert.ok(batch.length<=128,name);
        assert.ok(batch.flat(2).every(Number.isFinite),name);
      }
    }
  }
  for(const kind of upperGuides)assert.deepEqual(parts(kind,'stack',pose(kind,0)),{bars:[],pads:[]});
});

test('press, pull, fly, raise and curl grips follow both animated palms',async t=>{
  const bytes=readFileSync(new URL('../static/athlete.bin',import.meta.url));
  t.mock.method(globalThis,'fetch',async()=>new Response(bytes));
  const animate=await buildRig(new T.Scene());
  for(const id of ['shoulder','chest','back','low_row','pec','reverse_fly','hammer_lateral_raise','pure_biceps']){
    const [name,group,line]=machines[id],kind=motion(name,group);
    for(let i=0;i<=24;i++){
      const frame=pose(kind,i/24);
      animate(frame,kind,group,0);
      const {bars}=parts(kind,station(name,line),frame);
      for(const {hand} of frame.limbs){
        assert.ok(bars.some(([a,b,r])=>r===.022&&hand.every((v,k)=>Math.abs((a[k]+b[k])/2-v)<1e-6)),id);
      }
    }
  }
});

test('horizontal leg press moves the seat, inclined press moves the sled and knees stay apart',()=>{
  for(const kind of ['legPress','sled']){
    const start=pose(kind,0);
    for(let i=0;i<=32;i++){
      const frame=pose(kind,i/32);
      for(const l of frame.limbs)assert.ok(l.side*l.knee[0]>.1);
      if(kind==='legPress')assert.ok(frame.limbs[1].ankle.every((v,k)=>Math.abs(v-start.limbs[1].ankle[k])<1e-8));
      else assert.deepEqual(frame.root,start.root);
    }
    const end=pose(kind,.5);
    assert.ok(kind==='legPress'?end.root[2]<start.root[2]:end.limbs[1].ankle[1]>start.limbs[1].ankle[1]);
  }
});

test('animation speed increases by 25 percent and preserves the slower rowing cycle',()=>{
  assert.equal(cycleMs('overhead','Épaules'),3200/1.25);
  assert.equal(cycleMs('rower','Cardio'),3200/1.25);
  assert.equal(cycleMs('cycle','Cardio'),1650/1.25);
});
