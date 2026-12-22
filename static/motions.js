// Stable catalogue muscle labels, independent of the interface language.
export function motion(name,group){
  const has=re=>re.test(name);
  switch(group){
    case 'Pectoraux':return has(/fly|pectoral/i)?'fly':has(/decline bench/i)?'decline':has(/incline/i)?'incline':has(/bench/i)?'bench':'press';
    case 'Dos':return has(/extension|lower back/i)?'hinge':has(/pullover/i)?'pullover':
      has(/pulldown|lat machine|traction|chin/i)?'pull':has(/t-bar|d\.y\./i)?'lowRow':'row';
    case 'Biceps':return has(/dumbbell/i)?'freeCurl':'curl';
    case 'Triceps':return has(/pushdown/i)?'pushdown':has(/parallel bar/i)?'parallelDip':has(/dip/i)?'dip':'extend';
    case 'Épaules':return has(/reverse|rear/i)?'reverse':has(/shrug/i)?'shrug':has(/delts|lateral raise/i)?'lateral':'overhead';
    case 'Avant-bras':return 'grip';
    case 'Cou':return 'neck';
    case 'Abdos':return 'crunch';
    case 'Obliques':return 'rotate';
    case 'Quadriceps':return 'extension';
    case 'Ischios':return has(/standing|kneeling/i)?'standingCurl':has(/prone/i)?'prone':has(/nordic|ghd|hyper/i)?'nordic':'legCurl';
    case 'Fessiers':return has(/abduct/i)?'abduct':has(/drive|thrust/i)?'bridge':'kick';
    case 'Mollets':return has(/tibia/i)?'toe':has(/seat/i)?'seatedCalf':'calf';
    case 'Adducteurs':return 'adduct';
    case 'Jambes':return has(/^V-Squat$/i)?'vSquat':has(/smith/i)?'smithSquat':
      has(/linear leg press/i)?'sled':has(/leg press/i)?'legPress':has(/deadlift/i)?'deadlift':has(/extension/i)?'extension':'squat';
    case 'Corps entier':return has(/cable|pulley|kinesis/i)?'crossover':'squat';
    case 'Cardio':return has(/bike/i)?'cycle':has(/recline/i)?'recline':has(/row/i)?'rower':has(/climb/i)?'stairs':has(/top/i)?'armBike':has(/skillup/i)?'ski':has(/synchro|vario|cross/i)?'cross':'run';
    default:return 'squat';
  }
}
// A shared clock also keeps the low-power projection in sync with WebGL.
export const cycleMs=(kind,group)=>group==='Cardio'&&kind!=='rower'?1320:2560;
export const rearView=['row','lowRow','pull','pullover','hinge','reverse','shrug','kick','prone','standingCurl','nordic','legCurl','calf','extend','pushdown'];
export const upperGuides=['roll','armCircles','armRaise','openArms','airRow','airPress','elbows','torsoTurn','torsoCurl'];
export const standing=[...upperGuides,'smithSquat','vSquat','parallelDip','pushdown','march','heels','knees','bend','wall','quadStretch','crossover','deadlift','squat','freeCurl','shrug','kick','standingCurl','calf','run','stairs','ski','cross','lowRow'];
const pi=Math.PI;
const v=(x,y,z)=>[x,y,z];
export const add=(a,b)=>a.map((x,i)=>x+b[i]);
export const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const scale=(a,k)=>a.map(c=>c*k);
const unit=a=>scale(a,1/(Math.hypot(...a)||1));
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);

// Two-link inverse kinematics with a pole vector to orient knees and elbows.
function reach(base,target,pole,l1,l2){
  const delta=add(target,scale(base,-1)),axis=unit(delta);
  const d=Math.min(l1+l2-.001,Math.max(Math.abs(l1-l2)+.001,Math.hypot(...delta)));
  const bend=unit(add(pole,scale(axis,-dot(axis,pole))));
  const u=(l1*l1-l2*l2+d*d)/(2*d);
  const joint=add(base,add(scale(axis,u),scale(bend,Math.sqrt(Math.max(0,l1*l1-u*u)))));
  return [joint,add(base,scale(axis,d))];
}
export function pose(kind,phase,workingSide=1){
  const is=(...types)=>types.includes(kind),angle=phase*2*pi;
  const p=.5-.5*Math.cos(angle),s=Math.sin(angle);
  const stand=standing.includes(kind);
  const guide=is('march','heels','knees');
  const stretch=is('gluteStretch','hamStretch');
  let y=stand?.983:.55,z=0,tilt=0,twist=0;
  if(is('squat','deadlift')){y-=.37*p;z=-.32*p;tilt=p*(is('squat')?.45:.92)}
  if(is('smithSquat')){y-=.36*p;tilt=.35*p;z=-.537*Math.sin(tilt)}
  if(is('vSquat')){y-=.34*p;tilt=-.19+.23*p;z=-.18-.13*p}
  if(is('run','cross','stairs')){y-=.09+.04*Math.cos(angle*2);tilt=.12}
  if(is('bridge')){y=.23+.31*p;tilt=-1.05-.49*p;z=.11*p}
  if(is('parallelDip')){y=1.19-.24*p;tilt=.08+.15*p}
  if(is('calf'))y+=.075*p;
  if(is('seatedCalf'))y+=.045*p;
  if(is('bench','incline','decline'))tilt=is('bench')?-pi/2:is('decline')?-1.814:-.62;
  if(is('lowRow'))tilt=.83;
  if(is('legPress','sled'))tilt=is('sled')?-.82:-.46;
  if(is('legPress'))z=.39*(1-p);
  if(is('crunch','hinge','ski'))tilt=is('crunch')?.56*p:is('ski')?.75*p:.68*(1-p);
  if(is('rotate'))twist=.85*s;
  if(is('torsoTurn'))twist=.47*s;
  if(is('torsoCurl'))tilt=.28*p;
  if(is('cycle')){y=.87;tilt=.34}
  if(is('rower')){y=.36;z=.34*(1-p);tilt=.5-.83*p}
  if(is('nordic')){y=.51-.12*p;tilt=.65*p;z=.27*p}
  if(is('prone')){tilt=pi/2;y=.61}
  if(is('bend')){y-=.14*p;z=-.1*p;tilt=.2*p}
  if(guide)y-=.02;
  if(is('wall')){y=.868;tilt=.25+.08*p;z=.065*p}
  if(is('butterfly'))y=.143;
  if(stretch){y=.154;tilt=-pi/2}
  const root=v(0,y,z);
  const point=(x,h,d)=>{
    const forward=d*Math.cos(twist)-x*Math.sin(twist);
    return add(root,v(x*Math.cos(twist)+d*Math.sin(twist),h*Math.cos(tilt)-forward*Math.sin(tilt),h*Math.sin(tilt)+forward*Math.cos(tilt)));
  };
  const limbs=[-1,1].map(side=>{
    const f=s*side,c=Math.cos(angle)*side;
    const working=workingSide===side;
    const lift=Math.max(0,f);
    const roll=is('roll')?.039*s:0;
    const hip=is('torsoTurn','rotate')?v(.112*side,y,z):point(.112*side,0,0);
    const shoulder=point(.208*side,.537+(is('shrug')?.058*p:roll),is('roll')?.049*Math.cos(angle):0);
    let ankle=v(.13*side,.09,stand?.04:.448),knee;
    if(is('squat','deadlift','vSquat','smithSquat'))ankle=v(.19*side,.09,.04);
    if(is('parallelDip'))ankle=point(.12*side,-.66,-.32);
    if(is('kick'))ankle=v(.12*side,.095+(side===1?.175*p:0),side===1?-.49*p:0);
    if(is('extension','legCurl','adduct','abduct','standingCurl','prone','seatedCalf')){
      const open=is('adduct')?1-p:is('abduct')?p:0;
      const a=is('extension')?p*1.48:is('legCurl')?1.46-p*1.8:is('standingCurl')&&side===1?-1.42*p:0;
      knee=add(hip,is('standingCurl')?v(0,-.45,0):is('prone')?v(0,0,-.45):v(.45*Math.sin(.82*open)*side,0,.45*Math.cos(.82*open)));
      ankle=add(knee,is('prone')?v(0,.44*Math.sin(1.48*p),-.44*Math.cos(1.48*p)):v(0,-.44*Math.cos(a),.44*Math.sin(a)));
    }
    if(is('legPress'))ankle=v(.18*side,.52,.88);
    if(is('sled'))ankle=v(.18*side,.835+.274*p,.40+.274*p);
    if(is('calf'))ankle[1]+=.075*p;
    if(is('bridge'))ankle=v(.14*side,.09,.71);
    if(is('nordic'))ankle=v(.12*side,.1,-.44);
    if(is('cycle','recline'))ankle=v(.14*side,(is('cycle')?.29:.31)+.17*f,(is('cycle')?.2:.65)+.17*c);
    if(is('rower'))ankle=v(.13*side,.135,.845);
    if(is('run','cross','stairs'))ankle=v(.13*side,.095+(is('run')?.26*Math.max(0,-c):.125*(1-c)),(is('stairs')?.11:.315)*f);
    if(guide)ankle=v(.14*side,.091+(is('heels')?0:is('knees')?.37:.095)*lift,(is('heels')?.25:is('knees')?.33:.055)*lift);
    if(is('quadStretch')&&working){
      knee=add(hip,v(0,-.45,0));
      ankle=add(knee,v(0,.44*Math.sin(.51+.42*p),-.44*Math.cos(.51+.42*p)));
    }
    if(is('wall'))ankle=v(side*.15,.09,working?-.315:.315);
    if(is('butterfly')){
      ankle=v(.058*side,.08,.42);
      [knee,ankle]=reach(hip,ankle,v(side,.3-.27*p,0),.45,.445);
    }
    if(stretch){
      ankle=v(.12*side,.09,.63);
      if(is('hamStretch')&&working){
        const q=1.13+.28*p;
        knee=add(hip,v(0,.45*Math.sin(q),.45*Math.cos(q)));
        ankle=add(knee,v(0,.445*Math.sin(q),.445*Math.cos(q)));
      }
      if(is('gluteStretch')){
        ankle=v(.12*side,.59+.09*p,.48-.075*p);
        if(working){
          ankle=v(-.12*side,.62+.08*p,.155-.065*p);
          [knee,ankle]=reach(hip,ankle,v(side,0,.45),.45,.445);
        }
      }
    }
    if(!knee)[knee,ankle]=reach(hip,ankle,is('sled','legPress')?[side*.12,1,0]:[0,0,1],.45,.445);
    let target=v(.06*side,-.55,.22),pole=v(side,-1,-.6);
    if(is('press','incline','bench','decline')){target=v(side*(is('bench','incline','decline')?.115:.11-.13*p),-.085+.14*p,.245+.365*p);pole=v(side,-.4,-.5)}
    if(is('fly','reverse','crossover')){
      const a=(is('reverse')?p:1-p)*1.35-.112;
      target=v(side*.59*Math.sin(a),is('crossover')?-.16:-.06,.59*Math.cos(a));pole=v(side,-1,-.5);
    }
    if(is('roll')){target=v(.05*side,-.60,.07);pole=v(side,-1,-1)}
    if(is('armCircles'))target=v(side*.58,.125*s,.11+.125*Math.cos(angle));
    if(is('armRaise')){
      const a=.15+2.55*p;
      target=v(.06*side,-.60*Math.cos(a),.60*Math.sin(a));pole=v(side,-1,-.3);
    }
    if(is('openArms')){
      const a=1.55*p-.18;
      target=v(side*.58*Math.sin(a),-.065,.58*Math.cos(a));pole=v(side,-1,-.5);
    }
    if(is('airRow','airPress')){
      const q=is('airRow')?p:1-p;
      target=v(.035*side,-.08-.14*q,.60-.47*q);pole=v(side*.36,-.48,-1);
    }
    if(is('elbows')){
      const a=.18+2.2*p;
      target=v(.015*side,-.319-.30*Math.cos(a),.30*Math.sin(a));pole=v(0,-1,-.3);
    }
    if(is('freeCurl')){target=v(.02*side,-.48+.515*p,.365+.12*Math.sin(pi*p)-.115*p);pole=v(0,-1,-.3)}
    if(is('extend')){target=v(.045*side,-.20-.385*p,.35-.205*p);pole=v(side,-1,-1)}
    if(is('pushdown')){
      const a=1.78-1.6*p;
      target=v(side*(-.108+.12*p),-.315-.3*Math.cos(a),.04+.3*Math.sin(a));
      pole=v(.1*side,-1,-1);
    }
    if(is('dip'))target=v(.065*side,-.32-.28*p,.1);
    if(is('lateral')){
      const a=.12+1.36*p;
      target=v(side*.319*Math.sin(a),-.319*Math.cos(a),.308);
      pole=v(side*Math.sin(a),-Math.cos(a),-1);
    }
    if(is('shrug'))target=v(.085*side,-.61,0);
    if(is('pull','overhead')){
      const q=is('pull')?1-p:p;
      target=v(side*(.205-.16*q),.026+.56*q,.158+.059*Math.sin(pi*q));pole=v(side,-1,-.17);
    }
    if(is('row','lowRow','rower','armBike')){
      target=v(.01*side,-.11-.16*p,.59-.50*p);pole=v(side*.36,-.48,-1);
      if(is('armBike'))target=v(-.055*side,.12*f,.48+.12*c);
    }
    if(is('pullover','ski'))target=v(.02*side,.59*Math.cos(.28+2.55*p),.59*Math.sin(.28+2.55*p));
    if(is('crunch','rotate','hinge','neck','nordic','torsoTurn','torsoCurl'))target=v(-.28*side,-.05,.155);
    if(is('crunch','rotate'))target=v(.026*side,is('crunch')?.085:-.04,.245);
    if(is('legPress','sled','extension','legCurl','adduct','abduct','seatedCalf','toe'))target=v(.065*side,-.545,.112);
    if(is('kick','standingCurl'))target=v(.036*side,-.215,.495);
    if(is('smithSquat','squat')){target=v(.17*side,.055,-.095);pole=v(side,-1,-1)}
    if(is('vSquat'))target=v(.055*side,.045,.235);

    if(is('run','stairs','cross'))target=v(.008*side,-.20-.08*f,.21-.32*f);
    const start=point(0,0,0);
    let hand=add(shoulder,add(point(...target),scale(start,-1)));
    if(is('legPress','sled'))hand=add(root,v(.253*side,-.032,.121));
    if(is('parallelDip')){hand=v(.29*side,1.12,.07);pole=v(.12*side,0,-1)}
    if(is('deadlift'))hand=add(shoulder,[.055*side,-.59,.183-.12*p]);
    if(is('lowRow'))hand=add(shoulder,[.05*side,-.61+.28*p,-.29*p]);
    if(is('cycle'))hand=v(.21*side,1.065,.61);
    if(is('grip'))hand=add(shoulder,[.025*side,-.34,.32]);
    if(is('prone'))hand=point(.21*side,.835,.2);
    if(guide)hand=add(shoulder,v(.03*side,-.41+.09*lift,.155-.27*f));
    if(is('bend'))hand=add(shoulder,v(0,-.04,.61));
    if(is('wall'))hand=add(shoulder,v(0,-.08,.56-.1*p));
    if(is('quadStretch'))hand=working?ankle:add(shoulder,v(0,-.055,.61));
    if(is('butterfly'))hand=ankle;
    if(stretch)hand=v((is('gluteStretch')?-1:1)*workingSide*.12+.09*side,.52+.07*p,.04-.08*p);
    let elbow,wrist;
    if(is('curl')){
      // Upper arms rest on the preacher pad. Forearms rotate about fixed elbows.
      const a=-.54+2.55*p;
      elbow=add(shoulder,[.02*side,-Math.sqrt(.319**2-.207**2-.02**2),.207]);
      wrist=add(elbow,[0,.308*Math.sin(a),.308*Math.cos(a)]);
    }else [elbow,wrist]=reach(shoulder,hand,add(point(...pole),scale(start,-1)),.319,.308);
    return {side,hip,knee,ankle,shoulder,elbow,wrist};
  });
  return {root,tilt,twist,limbs,p,point};
}
