import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as T from '../static/vendor/three.module.min.js';
import {motion,pose,upperGuides} from '../static/motions.js';
import {buildRig} from '../static/rig.js';

test('compiled athlete stays attached and moves continuously throughout every demo',async t=>{
  const scene=new T.Scene();
  const bytes=readFileSync(new URL('../static/athlete.bin',import.meta.url));
  t.mock.method(globalThis,'fetch',async()=>new Response(bytes));
  const animate=await buildRig(scene),body=scene.children[0];
  const attrs=body.geometry.attributes;
  assert.ok(attrs.position.count>13000);
  for(let i=0;i<attrs.position.count;i++){
    const weights=new T.Vector4().fromBufferAttribute(attrs.skinWeight,i);
    assert.ok(Math.abs(weights.manhattanLength()-1)<.00001);
  }
  const db=JSON.parse(execFileSync('python3',['-c','from training.catalog import MACHINES; import json; print(json.dumps(MACHINES))']));
  const kinds=new Set(Object.values(db).map(([m,g])=>motion(m,g)));
  for(const kind of [...kinds,'march','heels','knees',...upperGuides,'bend','wall','quadStretch','butterfly','gluteStretch','hamStretch']){
    let previous;
    for(let i=0;i<=100;i++){
      const frame=pose(kind,i/100,1);
      animate(frame,kind,'Jambes',1);
      body.updateMatrixWorld(true);
      const current=body.skeleton.bones.map(b=>b.matrixWorld.clone());
      for(const [j,m] of current.entries()){
        assert.ok(m.elements.every(Number.isFinite),kind);
        if(!previous)continue;
        // Test the three transformed axes, accounting for bone-length scaling.
        for(let axis=0;axis<3;axis++){
          const a=new T.Vector3().setFromMatrixColumn(m,axis);
          const b=new T.Vector3().setFromMatrixColumn(previous[j],axis);
          assert.ok(a.angleTo(b)<.5,kind+' joint '+j+' frame '+i);
        }
      }
      previous=current;
    }
  }
});
