import {athleteSurface} from './surface.js';
import * as T from './vendor/three.module.min.js';

const zones=['','Cou','Pectoraux','Abdos','Obliques','Dos','Épaules','Biceps','Triceps',
  'Avant-bras','Fessiers','Adducteurs','Quadriceps','Ischios','Mollets','Jambes'];
const V=a=>new T.Vector3(...a);
const M=()=>new T.Matrix4();
const translation=v=>M().makeTranslation(...v);
const negate=v=>v.map(x=>-x);
const difference=(a,b)=>V(a).sub(V(b));
function rotateAt(rest,destination,rotation){
  return translation(destination).multiply(rotation).multiply(translation(negate(rest)));
}

// Orient the bind axis toward the posed bone and match its length without
// changing the thickness of the limb.
function segment(a,b,from,to){
  const axis=difference(b,a),target=difference(to,from);
  const stretch=target.length()/axis.length();
  axis.normalize();target.normalize();
  const turn=new T.Quaternion().setFromUnitVectors(axis,target);
  const rot=M().makeRotationFromQuaternion(turn);
  const scale=M();
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)
    scale.elements[i*4+j]+=(stretch-1)*axis.getComponent(i)*axis.getComponent(j);
  return rotateAt(a,from,rot.multiply(scale));
}

// Add volume before skinning. Keep the original bind coordinates for
// anatomical shading, and fade out before elbows, knees and grips.
function sculpt(geo){
  const {position,normal}=geo.attributes;
  geo.setAttribute('bindPoint',position.clone());
  const bell=(d,width)=>Math.exp(-((d/width)**2));
  for(let i=0;i<position.count;i++){
    const x=Math.abs(position.getX(i)),y=position.getY(i),z=position.getZ(i);
    const arm=.67*x-.742*(y-.52)-.134;
    const axis=x-.116+.10*y;
    let depth=0;
    if(y>.1){
      depth+=.021*bell(x-.103,.074)*bell(y-.442,.065)*bell(z-.12,.071);
      depth+=.022*bell(x-.248,.063)*bell(y-.516,.073);
      depth+=.018*bell(arm-.165,.077)*bell(x-.305,.086)*bell(Math.abs(z)-.056,.058);
      depth+=.011*bell(arm-.366,.078)*bell(x-.434,.085);
      depth+=.015*bell(x-.128,.06)*bell(y-.356,.111)*bell(z+.089,.064);
    }else{
      depth+=.016*bell(y+.272,.138)*bell(axis,.114);
      depth+=.009*bell(y+.364,.059)*bell(axis+.04,.035)*bell(z-.052,.061);
      depth+=.014*bell(y+.628,.097)*bell(axis,.076);
    }
    position.setXYZ(i,position.getX(i)+normal.getX(i)*depth,
      y+normal.getY(i)*depth,z+normal.getZ(i)*depth);
  }
  geo.computeVertexNormals();
}

export async function buildRig(scene){
  const res=await fetch('/static/athlete.bin');
  if(!res.ok)throw Error('Missing athlete');
  const bytes=await res.arrayBuffer(),view=new DataView(bytes);
  const count=view.getUint32(0,true),indices=view.getUint32(4,true);
  const joints=Array.from({length:7},(_,i)=>Array.from(new Float32Array(bytes,8+i*12,3)));
  const pos=new Float32Array(count*3),weights=new Float32Array(count*4),boneIds=new Uint8Array(count*4);
  const rgb=new Float32Array(count*3);
  let offset=92;
  for(let i=0;i<count;i++,offset+=15){
    for(let n=0;n<3;n++)pos[3*i+n]=view.getInt16(offset+n*2,true)/16000;
    rgb.fill(.52*view.getUint8(offset+14)/155,3*i,3*i+3);
    for(let n=0;n<4;n++){
      boneIds[4*i+n]=view.getUint8(offset+6+n);
      weights[4*i+n]=view.getUint8(offset+10+n)/255;
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(pos,3));
  geo.setAttribute('color',new T.BufferAttribute(rgb,3));
  geo.setAttribute('skinIndex',new T.BufferAttribute(boneIds,4));
  geo.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
  geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes,offset+offset%2,indices),1));
  geo.computeVertexNormals();
  sculpt(geo);
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.61,metalness:.015});
  const highlight=athleteSurface(mat);
  const body=new T.SkinnedMesh(geo,mat);
  const bones=Array.from({length:13},()=>{
    const bone=new T.Bone();bone.matrixAutoUpdate=false;body.add(bone);return bone;
  });
  body.bind(new T.Skeleton(bones));
  body.normalizeSkinWeights();body.frustumCulled=false;
  scene.add(body);
  const eye=new T.SphereGeometry(.012,16,10);
  const eyeMaterial=new T.MeshStandardMaterial({color:0x3a2825});
  for(const sign of [-1,1]){
    const mesh=new T.Mesh(eye,eyeMaterial);
    const [x,y,z]=joints[6];
    mesh.position.set(x*sign,y,z+.004);
    bones[2].add(mesh);
  }
  const set=(i,mat)=>{bones[i].matrix.copy(mat);bones[i].matrixWorldNeedsUpdate=true};
  return function update(frame,kind,group,side){
    const {root,limbs,p,tilt,twist}=frame;
    const muscle=kind==='crossover'?'Pectoraux':kind==='armBike'?'Épaules':
      ['Cardio','Corps entier'].includes(group)?'Jambes':group;
    highlight(zones.indexOf(muscle),side);
    const torso=translation(root).multiply(M().makeRotationX(tilt)).multiply(M().makeRotationY(twist));
    set(0,translation(root).multiply(M().makeRotationX(tilt*.46)));
    set(1,torso);
    const neck=[0,.642,.03];
    set(2,torso.clone().multiply(rotateAt(neck,neck,M().makeRotationX(kind==='neck'?.31*p:0))));
    for(const limb of limbs){
      const {side:s,hip,knee,ankle,shoulder,elbow,wrist}=limb;
      const offset=s===1?3:8;
      const [arm,bend,palm,leg,shin,heel]=joints.map(([x,y,z])=>[x*s,y,z]);
      set(offset,segment(arm,bend,shoulder,elbow));
      const forearm=segment(bend,palm,elbow,wrist);
      const handle=V([-.4*s,.49,.79]).transformDirection(forearm);
      if(['pull','lowRow','deadlift','curl','freeCurl','bench','decline','incline','press','overhead','shrug','smithSquat','squat','lateral','fly','reverse','row','parallelDip'].includes(kind)){
        const axis=difference(wrist,elbow).normalize();
        const desired=V(['shrug','parallelDip'].includes(kind)?[0,0,1]:
          ['fly','reverse','row'].includes(kind)?[0,1,0]:[-s,0,0]);
        const across=desired.projectOnPlane(axis).normalize();
        const current=handle.clone().projectOnPlane(axis).normalize();
        // Keep the grip direction fixed through the rep, even past 90 degrees.
        const rotation=new T.Quaternion().setFromUnitVectors(current,across);
        forearm.premultiply(rotateAt(wrist,wrist,M().makeRotationFromQuaternion(rotation)));
        handle.applyQuaternion(rotation);
      }
      set(offset+1,forearm);
      limb.handle=handle.normalize().toArray();
      limb.hand=V(palm).add(V([.016*s,-.056,.063])).applyMatrix4(forearm).toArray();
      set(offset+2,segment(leg,shin,hip,knee));
      set(offset+3,segment(shin,heel,knee,ankle));
      const foot=kind==='prone'?-1.57:kind==='toe'?-.46*p:['calf','seatedCalf'].includes(kind)?.42*p:
        ['extension','legCurl'].includes(kind)?-Math.atan2(ankle[2]-knee[2],knee[1]-ankle[1]):kind==='legPress'?-1.55:kind==='sled'?-2.356:0;
      set(offset+4,rotateAt(heel,ankle,M().makeRotationX(foot)));
    }
  };
}
