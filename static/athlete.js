import * as T from './vendor/three.module.min.js';
import {pose,add,mix,rearView,standing} from './motions.js';

const sphere=new T.SphereGeometry(1,24,16);
const box=new T.BoxGeometry(1,1,1);
const rod=new T.CylinderGeometry(1,1,1,20);
const up=new T.Vector3(0,1,0);
const vector=a=>new T.Vector3(...a);
const materials=new Map();
const skin=0xb9c3cf,light=0xd4dae1,shade=0x94a2b1,hot=0xff4b30;
const dark=0x222836,black=0x121823,steel=0x667488,gold=0xffcb16;
function material(color){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({
    color,roughness:.56,metalness:color===steel?.5:.05,
    emissive:color===hot?0x590b00:0
  }));
  return materials.get(color);
}
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,18);
scene.add(new T.HemisphereLight(0xebf1ff,0xa7a0a3,1.45));
for(const [x,y,z,power,color] of [[3,5,4,2.2,0xfff5ec],[-4,3,-4,3,0xbad9ff],[1,1,-3,1,0xffffff]]){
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
function oval(pos,x,y,z,color=skin){return part(sphere,pos,[x,y,z],color)}
function joint(pos,r,color=skin){return oval(pos,r,r,r,color)}
function bar(a,b,r,color=steel){
  const delta=vector(b).sub(vector(a));
  const mesh=part(rod,mix(a,b,.5),[r,delta.length(),r],color);
  mesh.quaternion.setFromUnitVectors(up,delta.normalize());
}
function muscle(a,b,r,color,depth=r){
  const delta=vector(b).sub(vector(a));
  const mesh=oval(mix(a,b,.5),r,delta.length()/2+r*.35,depth,color);
  mesh.quaternion.setFromUnitVectors(up,delta.normalize());
  return mesh;
}
function pad(pos,x,y,z,color=dark,angle=0){
  part(box,pos,[x,y,z],color).rotation.x=angle;
}
function grip(hand,side,weighted=false){
  const axis=[side*.107,0,0];
  const a=add(hand,axis),b=add(hand,axis.map(v=>-v));
  bar(a,b,.016,steel);
  for(const tip of [a,b]){
    if(weighted){
      bar(tip,add(tip,[.04,0,0]),.071,dark);
      bar(tip,add(tip,[-.008,0,0]),.054,steel);
    }else joint(tip,.022,black);
  }
}
function draw(kind,group,phase,side){
  used=0;
  const {root,limbs,p,tilt,twist,point}=pose(kind,phase,side);
  const is=(...ids)=>ids.includes(kind);
  const active=(target,base=skin)=>group===target?hot:base;
  const seated=!standing.includes(kind)&&!is('bridge','nordic','cycle','prone','hamStretch','gluteStretch','butterfly');
  const legs=group==='Jambes'||group==='Corps entier'&&kind==='squat';
  const cardio=group==='Cardio';
  const chest=active('Pectoraux',is('crossover')?hot:light);
  const back=active('Dos');
  const quads=active('Quadriceps',legs||cardio&&!is('armBike','ski')?hot:light);
  const glutes=active('Fessiers',legs?hot:dark);
  const upper=(x,y,z,w,h,d,color)=>{
    const m=oval(point(x,y,z),w,h,d,color);
    m.rotation.set(tilt,twist,0,'XYZ');return m;
  };
  // Rib cage and pelvis with separate abdominal wall and chest volumes.
  upper(0,.356,0,.187,.241,.124,shade);
  upper(0,.206,0,.143,.157,.104,skin);
  upper(0,.027,0,.174,.132,.119,dark);
  upper(0,.112,0,.154,.038,.112,black);
  upper(0,.118,.111,.038,.008,.004,gold);
  upper(0,.616,0,.077,.112,.073,active('Cou'));
  const nod=is('neck')?.31*p:0;

  const face=(x,y,z,rx,ry,rz,color)=>{
    const a=point(x,.765+y*Math.cos(nod)-z*Math.sin(nod),.019+y*Math.sin(nod)+z*Math.cos(nod));
    const m=oval(a,rx,ry,rz,color);m.rotation.set(tilt+nod,twist,0);return m;
  };
  face(0,.015,0,.096,.125,.11,skin);
  face(0,-.045,.033,.08,.092,.081,skin);
  face(0,.078,-.01,.099,.075,.113,dark);
  face(0,.016,-.054,.097,.098,.073,dark);
  face(0,-.032,.111,.015,.029,.017,light);
  face(0,-.081,.102,.026,.003,.004,steel);
  for(const limb of limbs){
    const {side:s,hip,knee,ankle,shoulder,elbow,wrist}=limb;
    face(.092*s,-.013,-.003,.016,.03,.021,shade);
    face(.038*s,-.003,.101,.017,.005,.006,steel);
    face(.04*s,.012,.103,.025,.006,.007,shade);
    muscle(point(.032*s,.631,-.032),shoulder,.059,is('shrug')?hot:skin);
    upper(.093*s,.47,.08,.105,.086,.057,chest).rotateZ(-s*.14);
    upper(.095*s,.413,-.07,.108,.174,.06,back).rotateZ(-s*.23);
    upper(.06*s,.27,-.071,.058,.15,.043,is('hinge')?hot:back);
    for(let i=0;i<4;i++)upper(.044*s,.365-i*.061,.108-i*.003,.044,.034,.021,active('Abdos',light));
    upper(.117*s,.244,.056,.038,.103,.044,active('Obliques')).rotateZ(-s*.2);
    // Upper arm and forearm. Local front and back follow the moving arm.
    const axis=vector(elbow).sub(vector(shoulder)).normalize();
    const forward=vector(wrist).sub(vector(elbow));
    forward.addScaledVector(axis,-axis.dot(forward)).normalize();
    const offset=(pt,n)=>vector(pt).addScaledVector(forward,n).toArray();
    bar(shoulder,elbow,.054,shade);
    muscle(offset(mix(shoulder,elbow,.1),.027),offset(mix(shoulder,elbow,.91),.018),.056,active('Biceps',light));
    muscle(offset(mix(shoulder,elbow,.1),-.03),offset(mix(shoulder,elbow,.94),-.025),.058,active('Triceps'));
    const delt=active('Épaules',is('armBike')?hot:skin);
    joint(shoulder,.087,delt);
    muscle(add(shoulder,[s*.025,.026,0]),mix(shoulder,elbow,.44),.076,delt);
    joint(elbow,.055,shade);
    bar(elbow,wrist,.037,skin);
    muscle(elbow,mix(elbow,wrist,.86),.059,active('Avant-bras'));
    joint(wrist,.043,black);
    const hand=vector(wrist).lerp(vector(elbow),-.14).toArray();
    joint(hand,is('grip')?.063-.015*p:.054,skin);
    joint(add(hand,[-s*.03,.022,.021]),.026,skin);
    if(is('curl','lateral','shrug','bench'))grip(hand,s,true);
    if(is('press','incline','fly','reverse','overhead','dip','extend','row','cycle','recline','armBike','lowRow','crossover','cross','rower','ski','pullover')){
      grip(hand,s);
      if(is('row','rower','crossover','ski','pullover')){
        bar(hand,is('crossover')?[s*.79,1.48,-.17]:[s*.18,is('ski','pullover')?2:.62,1.04],.006,steel);
      }
    }
    upper(.086*s,-.012,-.066,.099,.115,.085,side&&s!==side?dark:glutes);
    const highlighted=(target,base)=>side&&s!==side?base:active(target,base);
    const front=new T.Vector3(0,0,1),thigh=vector(knee).sub(vector(hip)).normalize();
    if(is('prone'))front.set(0,-1,0);
    else if(thigh.z>.01)front.set(0,thigh.z,-thigh.y).normalize();
    const along=(fraction,depth)=>vector(mix(hip,knee,fraction)).addScaledVector(front,depth).toArray();
    bar(hip,knee,.064,shade);
    muscle(along(.05,.024),along(.94,.025),.089,side&&s!==side?light:quads);
    muscle(along(.04,-.042),along(.94,-.026),.074,highlighted('Ischios',shade));
    if(group==='Ischios'&&(!side||side===s))muscle(add(along(.32,-.035),[s*.046,0,0]),add(along(.91,-.028),[s*.042,0,0]),.054,hot);
    if(is('abduct'))muscle(add(hip,[s*.081,.007,0]),add(along(.54,0),[s*.072,0,0]),.05,hot);
    muscle(add(along(.19,0),[-s*.057,0,0]),add(along(.82,0),[-s*.033,0,0]),.049,active('Adducteurs'));
    if(group==='Adducteurs'){
      muscle(add(along(.33,.068),[-s*.044,0,0]),add(along(.8,.047),[-s*.036,0,0]),.043,hot);
    }
    bar(hip,along(.34,0),.115,dark);
    bar(along(.32,0),along(.35,0),.116,black);
    joint(knee,.067,skin);
    bar(knee,ankle,.043,shade);
    muscle(mix(knee,ankle,.06),mix(knee,ankle,.82),.068,highlighted('Mollets',skin));
    const foot=is('prone')?-1.57:is('toe')?-.46*p:is('calf','seatedCalf')?.42*p:
      is('extension','legCurl')?-Math.atan2(ankle[2]-knee[2],knee[1]-ankle[1]):is('legPress')?-1.22:0;
    const shoe=(height,depth,rx,ry,rz,color)=>{
      const m=oval(add(ankle,[0,height*Math.cos(foot)-depth*Math.sin(foot),height*Math.sin(foot)+depth*Math.cos(foot)]),rx,ry,rz,color);
      m.rotation.x=foot;
    };
    joint(ankle,.049,black);
    shoe(-.034,.062,.07,.049,.147,dark);
    shoe(-.07,.064,.071,.016,.148,steel);
    shoe(-.018,.102,.047,.015,.019,gold);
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
    const [a,b]=limbs.map(l=>vector(l.wrist).lerp(vector(l.elbow),-.14).toArray());
    bar(add(a,[-.09,0,0]),add(b,[.09,0,0]),.018,steel);
    if(is('deadlift','lowRow'))for(const [pos,side] of [[a,-1],[b,1]]){
      bar(add(pos,[.075*side,0,0]),add(pos,[.125*side,0,0]),.15,dark);
      bar(add(pos,[.07*side,0,0]),add(pos,[.134*side,0,0]),.056,steel);
    }
    if(is('pull'))bar(mix(a,b,.5),[0,2,.15],.008,steel);
  }
  if(seated||is('prone','cycle')){
    const depth=is('bench')?-.26:is('prone')?.22:.06;
    pad(add(root,[0,-.15,depth]),.37,.075,is('bench','prone')?1.13:.46);
    bar(add(root,[0,-.17,0]),[0,.045,root[2]],.036);
    pad([0,.034,root[2]],.36,.055,.51,steel);
  }
  if(is('press','incline','overhead','legPress','recline','fly'))pad(point(0,.29,-.18),.295,.73,.079,dark,tilt);
  if(is('legPress'))pad(add(limbs[1].ankle,[-.18,.07,.115]),.6,.41,.035,steel);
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
    const factor=Math.min(devicePixelRatio,2);
    if(canvas.width!==Math.floor(w*factor)||canvas.height!==Math.floor(h*factor)){
      renderer.setPixelRatio(factor);renderer.setSize(w,h,false);
    }
    const wide=['lateral','fly','reverse','crossover'].includes(kind);
    const size=Math.max(horizontal?.75:tall?1.105:.89,(horizontal?1.34:wide?1.24:1.12)*h/w);
    camera.top=size;camera.bottom=-size;camera.right=size*w/h;camera.left=-camera.right;
    if(wide){camera.left+=.065;camera.right+=.065}
    camera.position.copy(target).add(new T.Vector3(Math.sin(angle)*4.5,1.13,Math.cos(angle)*4.5));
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
    turn(){angle+=Math.PI/2;paint()},
    destroy(){observer.disconnect();resize.disconnect();cancelAnimationFrame(frame);canvas.remove()}
  };
}
