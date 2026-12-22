import {buildRig} from './rig.js';
import * as T from './vendor/three.module.min.js';
import {equipment,stationView} from './equipment.js';
import {pose,cycleMs,rearView,standing} from './motions.js';

// Soft upholstered edges on bench pads, using one shared rounded box.
const box=new T.BoxGeometry(1,1,1,4,4,4);
const coords=box.attributes.position;
for(let i=0;i<coords.count;i++){
  const p=new T.Vector3().fromBufferAttribute(coords,i);
  const inner=p.clone().clampScalar(-.43,.43);
  const q=p.sub(inner).setLength(.07).add(inner);
  coords.setXYZ(i,q.x,q.y,q.z);
}
box.computeVertexNormals();
const rod=new T.CylinderGeometry(1,1,1,20);
const up=new T.Vector3(0,1,0);
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,18);
const updateAthlete=await buildRig(scene);
scene.add(new T.HemisphereLight(0xfff6eb,0xb7cbea,.85));
for(const [x,y,z,power,color] of [[3,5,3,2.29,0xfff9f2],[-4,3,-4,3.7,0xc8ddff],[-4,1,2,1.04,0xffffff]]){
  const sun=new T.DirectionalLight(color,power);
  sun.position.set(x,y,z);scene.add(sun);
}

// Two instanced draws for all the equipment, including moving parts.
function batch(geometry,metalness){
  const material=new T.MeshStandardMaterial({roughness:.43,metalness});
  const mesh=new T.InstancedMesh(geometry,material,128);
  mesh.frustumCulled=false;
  scene.add(mesh);
  return mesh;
}
const cylinders=batch(rod,.29),pads=batch(box,.14);
const object=new T.Object3D(),delta=new T.Vector3(),end=new T.Vector3(),paint=new T.Color();
function place(mesh,color){
  object.updateMatrix();
  mesh.setMatrixAt(mesh.count,object.matrix);
  mesh.setColorAt(mesh.count++,paint.setHex(color));
}
const shapes={
  bar(a,b,r,color){
    delta.fromArray(b).sub(end.fromArray(a));
    const length=delta.length();
    if(length<.0001)return;
    object.position.copy(end).addScaledVector(delta,.5);
    object.scale.set(r,length,r);
    object.quaternion.setFromUnitVectors(up,delta.normalize());
    place(cylinders,color);
  },
  pad(pos,x,y,z,color,angle=0){
    object.position.fromArray(pos);
    object.scale.set(x,y,z);
    object.rotation.set(angle,0,0);
    place(pads,color);
  }
};
function draw(kind,group,phase,side,style){
  const frame=pose(kind,phase,side);
  updateAthlete(frame,kind,group,side);
  cylinders.count=pads.count=0;
  equipment(kind,style,frame,shapes);
  for(const mesh of [pads,cylinders]){
    mesh.visible=mesh.count>0;
    if(!mesh.visible)continue;
    mesh.instanceMatrix.needsUpdate=true;
    mesh.instanceColor.needsUpdate=true;
  }
}

let renderer;
export function animate(host,kind,group,side,style='stack'){
  renderer??=new T.WebGLRenderer({antialias:true,alpha:true});
  const canvas=renderer.domElement;
  host.prepend(canvas);
  const tall=standing.includes(kind)||['pull','overhead','pullover','cycle'].includes(kind);
  const horizontal=['bench','decline','bridge','prone','hamStretch','gluteStretch'].includes(kind);
  const view=stationView(kind);
  const target=view?new T.Vector3(0,view[1],view[2]):new T.Vector3(0,horizontal?.53:tall?.96:.77,.12);
  let angle=view?view[0]:rearView.includes(kind)?2.44:.73;
  if(['cycle','cross','recline','bridge'].includes(kind))angle=1.16;
  if(kind==='recline')target.z=.29;
  if(kind==='bridge'){target.z=-.12;target.y=.55}
  if(['armCircles','openArms','torsoTurn'].includes(kind))angle=.25;
  if(['airRow','armRaise','torsoCurl','elbows'].includes(kind))angle=1.1;
  if(kind==='wall'||kind==='quadStretch')angle=side===1?1.95:-1.95;
  if(kind==='hamStretch'||kind==='gluteStretch'){angle=side===1?1.93:-1.93;target.z=-.08}
  if(kind==='butterfly')target.y=.54;
  let last=0,time=560,frame=0,visible=true;
  let rate=1;
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cycle=cycleMs(kind,group);
  function paint(){
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    const factor=Math.min(devicePixelRatio,2.5,1024/Math.max(w,h));
    if(canvas.width!==Math.floor(w*factor)||canvas.height!==Math.floor(h*factor)){
      renderer.setPixelRatio(factor);renderer.setSize(w,h,false);
    }
    const wide=['lateral','fly','reverse','crossover','armCircles','openArms'].includes(kind);
    const enlarged=host.parentElement.classList.contains('expanded');
    const horizontalLimit=horizontal?1.34:wide?1.25:1.09;
    const size=view?Math.max(view[3],view[4]*h/(w-Math.min(54,w*.15))):Math.max(horizontal?.75:tall?1.065:.855,horizontalLimit*h/w);
    // Allow a close-up in the expanded viewer. Dragging rotates the athlete.
    const magnification=view?Math.min(1.2,size/view[3]):Math.min(1.38,size/(horizontal?.68:tall?1.015:.81));
    camera.zoom=enlarged?magnification:1;
    camera.top=size;camera.bottom=-size;camera.right=size*w/h;camera.left=-camera.right;
    if(view){
      const offset=camera.right*Math.min(.105,39/w);
      camera.left+=offset;camera.right+=offset;
    }else if(wide){camera.left+=.084;camera.right+=.084}
    camera.position.copy(target).add(new T.Vector3(Math.sin(angle)*4.5,horizontal?1.24:.83,Math.cos(angle)*4.5));
    camera.lookAt(target);camera.updateProjectionMatrix();
    draw(kind,group,time/cycle,side,style);renderer.render(scene,camera);
  }
  function loop(now){
    if(!paused&&visible&&!document.hidden&&now-last>=33){
      time+=last?rate*Math.min(180,now-last):0;last=now;paint();
    }
    if(!paused&&visible)frame=requestAnimationFrame(loop);
  }
  const schedule=()=>{last=0;cancelAnimationFrame(frame);frame=requestAnimationFrame(loop)};
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()});
  observer.observe(host);
  const resize=new ResizeObserver(paint);resize.observe(host);
  paint();schedule();
  return {
    set rate(value){rate=value},
    get paused(){return paused},
    pause(){paused=!paused;schedule()},
    turn(radians=Math.PI/2){angle+=radians;paint()},
    destroy(){observer.disconnect();resize.disconnect();cancelAnimationFrame(frame);canvas.remove()}
  };
}
