import {buildRig} from './rig.js';
import * as T from './vendor/three.module.min.js';
import {pose,add,mix,rearView,standing} from './motions.js';

const sphere=new T.SphereGeometry(1,24,16);
// Soft upholstered edges on bench pads, using one shared rounded box.
const box=new T.BoxGeometry(1,1,1,8,8,8);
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
const vector=a=>new T.Vector3(...a);
const materials=new Map();

const dark=0x24262b,black=0x101115,steel=0x51545b;
function material(color){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({
    color,roughness:color===steel?.31:.62,metalness:color===steel?.5:.05
  }));
  return materials.get(color);
}
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,18);
const updateAthlete=await buildRig(scene);
scene.add(new T.HemisphereLight(0xfffcfa,0xb7bed4,.64));
for(const [x,y,z,power,color] of [[3,5,4,2.25,0xfff8ef],[-4,3,-4,2.6,0xc8d7e6],[-1,4,2,.48,0xffffff]]){
  const sun=new T.DirectionalLight(color,power);
  sun.position.set(x,y,z);scene.add(sun);
}

// Reuse the same objects, geometries and materials for all frames and machines.
const parts=[];
let used=0;
function part(geometry,position,scale,color){
  let mesh=parts[used++];
  if(!mesh){
    mesh=new T.Mesh(geometry,material(color));scene.add(mesh);parts.push(mesh);
  }
  mesh.geometry=geometry;mesh.material=material(color);mesh.visible=true;
  mesh.position.set(...position);mesh.scale.set(...scale);mesh.quaternion.identity();
  return mesh;
}
function joint(pos,r,color){return part(sphere,pos,[r,r,r],color)}
function bar(a,b,r,color=steel){
  const delta=vector(b).sub(vector(a));
  const mesh=part(rod,mix(a,b,.5),[r,delta.length(),r],color);
  mesh.quaternion.setFromUnitVectors(up,delta.normalize());
}
function pad(pos,x,y,z,color=dark,angle=0){
  part(box,pos,[x,y,z],color).rotation.x=angle;
}
function grip(hand,handle,weighted=false){
  const at=d=>vector(hand).addScaledVector(vector(handle),d).toArray();
  const length=weighted?.14:.093;
  bar(at(-length),at(length),.016,0x93959b);
  for(const s of [-1,1]){
    if(weighted){
      bar(at(s*.076),at(s*.092),.048,steel);
      bar(at(s*.092),at(s*.145),.09,dark);
      bar(at(s*.145),at(s*.149),.079,steel);
      bar(at(s*.149),at(s*.153),.071,black);
      bar(at(s*.153),at(s*.159),.023,0xb5b6b9);
    }else joint(at(s*length),.021,black);
  }
}
function draw(kind,group,phase,side){
  used=0;
  const frame=pose(kind,phase,side);
  const {root,limbs,tilt,point}=frame;
  updateAthlete(frame,kind,group,side);
  const is=(...ids)=>ids.includes(kind);
  const seated=!standing.includes(kind)&&!is('bridge','nordic','cycle','prone','hamStretch','gluteStretch','butterfly');
  for(const {side:s,knee,ankle,hand,handle} of limbs){
    if(is('curl','lateral','shrug','bench'))grip(hand,handle,true);
    if(is('press','incline','fly','reverse','overhead','dip','extend','row','cycle','recline','armBike','lowRow','crossover','cross','rower','ski','pullover')){
      grip(hand,handle);
      if(is('row','rower','crossover','ski','pullover')){
        bar(hand,is('crossover')?[s*.79,1.48,-.17]:[s*.18,is('ski','pullover')?2:.62,1.04],.006,steel);
      }
    }
    if(is('extension','legCurl','prone','standingCurl')&&!(kind==='standingCurl'&&s===-1)){
      const padPos=mix(knee,ankle,.84);
      bar(add(padPos,[-.09,0,0]),add(padPos,[.09,0,0]),.065,dark);
    }
    if(is('cycle','recline','armBike')){
      const hub=is('armBike')?[s*.15,1.09,.48]:[s*.14,is('cycle')?.21:.24,is('cycle')?.26:.71];
      bar(hub,is('armBike')?hand:add(ankle,[0,-.08,.06]),.019,steel);
      joint(hub,.05,dark);
    }
  }
  if(is('pull','lowRow','deadlift')){
    const [a,b]=limbs.map(l=>l.hand);
    bar(add(a,[-.09,0,0]),add(b,[.09,0,0]),.018,steel);
    if(is('deadlift','lowRow'))for(const [pos,side] of [[a,-1],[b,1]]){
      bar(add(pos,[.075*side,0,0]),add(pos,[.125*side,0,0]),.15,dark);
      bar(add(pos,[.07*side,0,0]),add(pos,[.134*side,0,0]),.056,steel);
    }
    if(is('pull'))bar(mix(a,b,.5),[0,2,.15],.008,steel);
  }
  if(seated||is('prone','cycle')){
    const depth=is('bench')?-.26:is('prone')?.22:.06;
    pad(add(root,[0,-.125,depth]),.37,.075,is('bench','prone')?1.13:.46);
    bar(add(root,[0,-.17,0]),[0,.045,root[2]],.036);
    pad([0,.034,root[2]],.36,.045,.51,dark);
  }
  if(is('press','incline','overhead','legPress','recline','fly'))pad(point(0,.258,-.16),.279,.66,.073,dark,tilt);
  if(is('legPress'))pad(add(limbs[1].ankle,[-.18,.07,.149]),.6,.41,.035,steel);
  if(is('wall','quadStretch'))pad([0,.8,is('wall')?.725:.69],.72,1.6,.025,steel);
  if(is('gluteStretch','hamStretch','butterfly'))pad([0,-.022,-.05],.9,.04,2,dark);
  if(is('bridge'))pad([0,.346,-.43],.54,.08,.32);
  if(is('cycle')){
    bar([0,.03,.24],[0,.32,.24],.035);
    bar([-.081,.21,.24],[.081,.21,.24],.18,dark);
    bar([0,.035,.43],[0,1.05,.64],.025);
    bar([-.23,1.05,.64],[.23,1.05,.64],.019,black);
  }
  if(is('run','cross','rower'))pad([0,-.02,.08],.62,.04,1.63,dark);
  for(let i=used;i<parts.length;i++)parts[i].visible=false;
}

let renderer;
export function animate(host,kind,group,side){
  renderer??=new T.WebGLRenderer({antialias:true,alpha:true});
  const canvas=renderer.domElement;
  host.prepend(canvas);
  const tall=standing.includes(kind)||['pull','overhead','pullover','cycle'].includes(kind);
  const horizontal=['bench','bridge','prone','hamStretch','gluteStretch'].includes(kind);
  const target=new T.Vector3(0,horizontal?.53:tall?.96:.77,kind==='bench'?-.16:kind==='rower'?.38:.12);
  let angle=rearView.includes(kind)?2.44:.73;
  if(['cycle','legPress','run','extension','cross','rower','legCurl','crunch','recline','bridge','prone','bench','kick'].includes(kind))angle=1.16;
  if(['abduct','adduct','fly','lateral'].includes(kind))angle=.34;
  if(kind==='legCurl')angle=1.87;
  if(kind==='lateral')angle=.54;
  if(kind==='curl')angle=.51;
  if(['extension','legCurl','legPress','recline'].includes(kind))target.z=.29;
  if(['prone','bridge','bench'].includes(kind)){target.z=-.12;target.y=.55}
  if(kind==='pull')target.y=1.005;
  if(kind==='fly'||kind==='reverse')angle=kind==='fly'?.58:2.55;
  if(kind==='wall'||kind==='quadStretch')angle=side===1?1.95:-1.95;
  if(kind==='hamStretch'||kind==='gluteStretch'){angle=side===1?1.93:-1.93;target.z=-.08}
  if(kind==='butterfly')target.y=.54;
  let last=0,time=600,frame=0,visible=true;
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cycle=group==='Cardio'&&kind!=='rower'?1650:3200;
  function paint(){
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    const factor=Math.min(devicePixelRatio,2.5,1024/Math.max(w,h));
    if(canvas.width!==Math.floor(w*factor)||canvas.height!==Math.floor(h*factor)){
      renderer.setPixelRatio(factor);renderer.setSize(w,h,false);
    }
    const wide=['lateral','fly','reverse','crossover'].includes(kind);
    const enlarged=host.parentElement.classList.contains('expanded');
    const horizontalLimit=horizontal?1.34:wide?1.25:1.09;
    const size=Math.max(horizontal?.75:tall?1.065:.855,horizontalLimit*h/w);
    // Allow a close-up in the expanded viewer. Dragging rotates the athlete.
    const magnification=enlarged?Math.min(1.38,size/(horizontal?.68:tall?1.015:.81)):1;
    camera.zoom=magnification;
    camera.top=size;camera.bottom=-size;camera.right=size*w/h;camera.left=-camera.right;
    if(wide){camera.left+=.084;camera.right+=.084}
    camera.position.copy(target).add(new T.Vector3(Math.sin(angle)*4.5,horizontal?1.24:.83,Math.cos(angle)*4.5));
    camera.lookAt(target);camera.updateProjectionMatrix();
    draw(kind,group,time/cycle,side);renderer.render(scene,camera);
  }
  function loop(now){
    if(!paused&&visible&&!document.hidden&&now-last>=33){
      time+=Math.min(65,now-last);last=now;paint();
    }
    if(!paused&&visible)frame=requestAnimationFrame(loop);
  }
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(loop)};
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()});
  observer.observe(host);
  const resize=new ResizeObserver(paint);resize.observe(host);
  paint();schedule();
  return {
    get paused(){return paused},
    pause(){paused=!paused;schedule()},
    turn(radians=Math.PI/2){angle+=radians;paint()},
    destroy(){observer.disconnect();resize.disconnect();cancelAnimationFrame(frame);canvas.remove()}
  };
}
