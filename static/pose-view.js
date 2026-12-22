// Lightweight projection of the same 3D joints on devices without WebGL.
import {equipment,stationView} from './equipment.js';
import {pose,standing,rearView,cycleMs} from './motions.js';

export function poseView(host,kind,group,side,style){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  host.replaceChildren(canvas);
  let angle=rearView.includes(kind)?2.23:.68;
  if(['armCircles','openArms','fly','lateral','torsoTurn'].includes(kind))angle=.25;
  if(['prone','bench','armRaise','torsoCurl','legPress'].includes(kind))angle=1.14;
  const view=stationView(kind);
  if(view)angle=view[0];
  let frame=0,last=0,elapsed=560;
  let rate=1;
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function paint(){
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    const dpr=Math.min(devicePixelRatio,2);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    const body=pose(kind,elapsed/cycleMs(kind,group),side);
    const {limbs,point}=body;
    const tall=standing.includes(kind)||['overhead','pull','pullover','cycle'].includes(kind);
    const low=['prone','bench','bridge','butterfly','gluteStretch','hamStretch'].includes(kind);
    const scale=view?Math.min((w-Math.min(54,w*.15))/(2*view[4]),h/(2*view[3])):Math.min(w*.46,h/(tall?2.16:low?1.48:1.85));
    const project=([x,y,z])=>{
      if(view)z-=view[2];
      const depth=x*Math.sin(angle)+z*Math.cos(angle);
      return [w/2-(view?Math.min(.052*w,19):0)+scale*(x*Math.cos(angle)-z*Math.sin(angle)),
        h/2-scale*(y-(view?view[1]:tall?1:low?.55:.82)-depth*.14),depth];
    };
    const pieces=[];
    function segment(a,b,r,active=false,color){
      const start=project(a),end=project(b);
      pieces.push({start,end,r,active,color,depth:(start[2]+end[2])/2});
    }
    equipment(kind,style,body,{
      bar:(a,b,r,color)=>segment(a,b,r,false,color),
      pad([x,y,z],w,h,d,color,angle=0){
        const len=Math.max(w,h,d),r=Math.max(.012,Math.min(w,h,d)*.48);
        const point=s=>[x+(w===len?s*w:0),y+s*((h===len?h:0)*Math.cos(angle)-(d===len?d:0)*Math.sin(angle)),
          z+s*((d===len?d:0)*Math.cos(angle)+(h===len?h:0)*Math.sin(angle))];
        segment(point(-.5),point(.5),r,false,color);
      }
    });
    const hot=(...areas)=>areas.includes(group);
    segment(point(0,0,0),point(0,.27,0),.115,hot('Abdos','Obliques'));
    segment(point(0,.27,0),point(0,.48,0),.15,hot('Dos','Pectoraux'));
    segment(point(0,.5,0),point(0,.68,0),.055);
    segment(point(0,.70,.025),point(0,.75,.025),.095);
    for(const {hip,knee,ankle,shoulder,elbow,wrist,side:s} of limbs){
      const working=!side||s===side;
      segment(point(0,.46,0),shoulder,.072,hot('Épaules'));
      segment(shoulder,elbow,.052,hot('Épaules','Biceps','Triceps'));
      segment(elbow,wrist,.042,hot('Avant-bras'));
      segment(point(0,.02,0),hip,.085,working&&hot('Fessiers'));
      segment(hip,knee,.075,working&&hot('Quadriceps','Ischios','Jambes','Adducteurs','Cardio'));
      segment(knee,ankle,.052,working&&hot('Mollets','Jambes','Cardio'));
      segment(ankle,[ankle[0],ankle[1]-.03,ankle[2]+.135],.04);
    }
    ctx.lineCap='round';
    for(const {start:a,end:b,r,active,color,depth} of pieces.sort((a,b)=>a.depth-b.depth)){
      ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
      ctx.strokeStyle='#15171b';ctx.lineWidth=2*r*scale+1.5;ctx.stroke();
      ctx.strokeStyle=color?'#'+color.toString(16).padStart(6,'0'):active?'#ff6859':depth<0?'#8894a8':'#d7e1ef';
      ctx.lineWidth=2*r*scale;ctx.stroke();
    }
  }
  function loop(now){
    if(!paused&&now-last>32){elapsed+=last?rate*Math.min(now-last,180):0;last=now;paint()}
    if(!paused)frame=requestAnimationFrame(loop);
  }
  const resize=new ResizeObserver(paint);resize.observe(host);
  paint();if(!paused)frame=requestAnimationFrame(loop);
  return {
    set rate(value){rate=value},
    get paused(){return paused},
    pause(){paused=!paused;last=0;cancelAnimationFrame(frame);if(!paused)frame=requestAnimationFrame(loop)},
    turn(delta=Math.PI/2){angle+=delta;paint()},
    destroy(){resize.disconnect();cancelAnimationFrame(frame);canvas.remove()}
  };
}
