// Stable catalogue muscle labels, independent of the interface language.
export function motion(name,group){
  const has=re=>re.test(name);
  switch(group){
    case 'Pectoraux':return has(/fly|pectoral/i)?'fly':has(/bench/i)&&!has(/press/i)?'bench':has(/incline/i)?'incline':'press';
    case 'Dos':return has(/extension|lower back/i)?'hinge':has(/pullover/i)?'pullover':
      has(/pulldown|lat machine|traction|chin/i)?'pull':has(/t-bar|d\.y\./i)?'lowRow':'row';
    case 'Biceps':return 'curl';
    case 'Triceps':return has(/dip/i)?'dip':'extend';
    case 'Épaules':return has(/reverse|rear/i)?'reverse':has(/shrug/i)?'shrug':has(/delts|lateral/i)?'lateral':'overhead';
    case 'Avant-bras':return 'grip';
    case 'Cou':return 'neck';
    case 'Abdos':return 'crunch';
    case 'Obliques':return 'rotate';
    case 'Quadriceps':return 'extension';
    case 'Ischios':return has(/standing|kneeling/i)?'standingCurl':has(/prone/i)?'prone':has(/nordic|ghd|hyper/i)?'nordic':'legCurl';
    case 'Fessiers':return has(/abduct/i)?'abduct':has(/drive|thrust/i)?'bridge':'kick';
    case 'Mollets':return has(/tibia/i)?'toe':has(/seat/i)?'seatedCalf':'calf';
    case 'Adducteurs':return 'adduct';
    case 'Jambes':return has(/leg press/i)?'legPress':has(/deadlift/i)?'deadlift':has(/extension/i)?'extension':'squat';
    case 'Corps entier':return has(/cable|pulley|kinesis/i)?'crossover':'squat';
    case 'Cardio':return has(/bike/i)?'cycle':has(/recline/i)?'recline':has(/row/i)?'rower':has(/climb/i)?'stairs':has(/top/i)?'armBike':has(/skillup/i)?'ski':has(/synchro|vario|cross/i)?'cross':'run';
    default:return 'squat';
  }
}
export const rearView=['row','lowRow','pull','pullover','hinge','reverse','shrug','kick','prone','standingCurl','nordic','legCurl','calf','extend'];
export const standing=['march','heels','knees','roll','bend','wall','quadStretch','crossover','deadlift','squat','lateral','shrug','kick','standingCurl','calf','run','stairs','ski','cross','lowRow'];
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
  const guide=is('march','heels','knees','roll');
  const stretch=is('gluteStretch','hamStretch');
  let y=stand?.983:.55,z=0,tilt=0,twist=0;
  if(is('squat','deadlift')){y-=.37*p;z=-.32*p;tilt=p*(is('squat')?.45:.92)}
  if(is('run','cross','stairs')){y-=.09+.04*Math.cos(angle*2);tilt=.12}
  if(is('bridge')){y=.23+.31*p;tilt=-1.05-.49*p;z=.11*p}
  if(is('calf'))y+=.075*p;
  if(is('seatedCalf'))y+=.045*p;
  if(is('bench','incline'))tilt=is('bench')?-pi/2:-.62;
  if(is('lowRow'))tilt=.83;
  if(is('legPress'))tilt=-.46;
  if(is('crunch','hinge','ski'))tilt=is('crunch')?.56*p:is('ski')?.75*p:.68*(1-p);
  if(is('rotate'))twist=.85*s;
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
    const hip=point(.112*side,0,0);
    const shoulder=point(.208*side,.537+(is('shrug')?.058*p:roll),is('roll')?.049*Math.cos(angle):0);
    let ankle=v(.13*side,.09,stand?.04:.448),knee;
    if(is('squat','deadlift'))ankle=v(.19*side,.09,.04);
    if(is('kick'))ankle=v(.12*side,.095+(side===1?.175*p:0),side===1?-.49*p:0);
    if(is('extension','legCurl','adduct','abduct','standingCurl','prone','seatedCalf')){
      const open=is('adduct')?1-p:is('abduct')?p:0;
      const a=is('extension')?p*1.48:is('legCurl')?1.46-p*1.8:is('standingCurl')&&side===1?-1.42*p:0;
      knee=add(hip,is('standingCurl')?v(0,-.45,0):is('prone')?v(0,0,-.45):v(.45*Math.sin(.82*open)*side,0,.45*Math.cos(.82*open)));
      ankle=add(knee,is('prone')?v(0,.44*Math.sin(1.48*p),-.44*Math.cos(1.48*p)):v(0,-.44*Math.cos(a),.44*Math.sin(a)));
    }
    if(is('legPress','recline'))ankle=v(.18*side,.52,.49+p*.39);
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
    if(!knee)[knee,ankle]=reach(hip,ankle,[0,0,1],.45,.445);
    let target=v(.06*side,-.55,.22),pole=v(side,-1,-.6);
    if(is('press','incline','bench')){target=v(side*(.11-.13*p),-.085+.14*p,.245+.365*p);pole=v(side,-.4,-.5)}
    if(is('fly','reverse','crossover')){
      const a=(is('reverse')?p:1-p)*1.44-.23;
      target=v(side*.59*Math.sin(a),is('crossover')?-.16:-.06,.59*Math.cos(a));pole=v(side,-1,-.5);
    }
    if(is('curl')){target=v(.02*side,-.48+.515*p,.365+.12*Math.sin(pi*p)-.115*p);pole=v(0,-1,-.3)}
    if(is('extend')){target=v(.045*side,-.20-.385*p,.35-.205*p);pole=v(side,-1,-1)}
    if(is('dip'))target=v(.065*side,-.32-.28*p,.1);
    if(is('lateral'))target=v(side*.61*Math.sin(.14+1.4*p),-.61*Math.cos(.14+1.4*p),.06);
    if(is('shrug'))target=v(.085*side,-.61,0);
    if(is('pull','overhead')){
      const q=is('pull')?1-p:p;
      target=v(side*(.205-.16*q),.026+.56*q,.158);pole=v(side,-1,-.17);
    }
    if(is('row','lowRow','rower','armBike')){
      target=v(.01*side,-.11-.16*p,.59-.50*p);pole=v(side*.36,-.48,-1);
      if(is('armBike'))target=v(-.055*side,.12*f,.48+.12*c);
    }
    if(is('pullover','ski'))target=v(.02*side,.59*Math.cos(.28+2.55*p),.59*Math.sin(.28+2.55*p));
    if(is('crunch','rotate','hinge','neck','nordic'))target=v(-.28*side,-.05,.155);
    if(is('squat'))target=v(-.16*side,.02,.375);

    if(is('run','stairs','cross'))target=v(.008*side,-.20-.08*f,.21-.32*f);
    const start=point(0,0,0);
    let hand=add(shoulder,add(point(...target),scale(start,-1)));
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
    const [elbow,wrist]=reach(shoulder,hand,add(point(...pole),scale(start,-1)),.319,.308);
    return {side,hip,knee,ankle,shoulder,elbow,wrist};
  });
  return {root,tilt,twist,limbs,p,point};
}
