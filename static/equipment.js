import {add,mix,upperGuides} from './motions.js';

// Equipment families share the same attachments in both renderers. Coordinates
// are in metres, with +z in front of the athlete and +y pointing up.
export function station(name,line){
  if(/olympic|decline bench/i.test(name))return 'rack';
  if(/adjustable bench|flat bench/i.test(name))return 'dumbbells';
  if(/lat machine|pulley$|lat pulldown$/i.test(name)&&!/iso-lateral/i.test(name))return 'cable';
  return /Hammer Strength|Pure Strength/i.test(line)?'plates':'stack';
}
const guides=[...upperGuides,'march','heels','knees','bend','wall','quadStretch','hamStretch','butterfly','gluteStretch'];
const metal=0x667488,frame=0x394659,rubber=0x171d29,foam=0x293447;
const chrome=0xb9c7d6,accent=0xffc72b,edge=0x939fae;
const sides=[-1,1];
const shift=(a,x=0,y=0,z=0)=>[a[0]+x,a[1]+y,a[2]+z];
const across=(x,y,z)=>[[-x,y,z],[x,y,z]];

export function equipment(kind,style,pose,{bar,pad}){
  const {root,limbs,point,tilt,p}=pose;
  const is=(...ids)=>ids.includes(kind);
  const loaded=style==='plates';
  const beam=(a,b,r=.034,color=metal)=>bar(a,b,r,color);
  const axle=(at,length,r,color)=>bar(shift(at,-length/2),shift(at,length/2),r,color);
  function pivot(at){
    axle(at,.078,.064,rubber);
    axle(at,.087,.045,edge);
    axle(at,.096,.026,accent);
  }
  function weight(at,s,r=.155){
    const d=x=>shift(at,x*s);
    bar(at,d(.185),.024,chrome);
    bar(d(.035),d(.107),r,rubber);
    bar(d(.106),d(.115),r*.88,metal);
    bar(d(.114),d(.119),r*.82,frame);
    bar(d(.118),d(.128),r*.31,rubber);
    bar(d(.128),d(.14),.036,accent);
  }
  function base(z1,z2,width=.43){
    for(const z of [z1,z2]){
      pad([0,.058,z],2*width,.077,.091,frame);
      for(const s of sides)pad([s*width,.04,z],.115,.08,.134,rubber);
    }
    pad([0,.065,(z1+z2)/2],.092,.075,z2-z1,metal);
  }
  function stack(x,z,h=1.44,lift=p){
    // Outer uprights, guide rods, selector pin and moving plate pack.
    const bottom=.15+lift*.245;
    pad([x,h/2,z-.068],.408,h-.12,.105,frame);
    for(const s of sides){
      beam([x+s*.21,.05,z],[x+s*.21,h-.04,z],.038);
      beam([x+s*.091,.12,z+.034],[x+s*.091,h-.08,z+.034],.011,chrome);
    }
    pad([x,.07,z],.51,.118,.24,rubber);
    pad([x,h-.04,z],.478,.132,.18,metal);
    pad([x,h-.043,z+.093],.18,.026,.008,accent);
    pad([x,h-.187,z-.124],.151,.025,.01,accent);
    for(const s of sides)pad([x+s*.133,h*.51,z-.124],.024,h-.37,.01,metal);
    for(let i=0;i<9;i++)pad([x,bottom+.041*i,z+.04],.303,.035,.119,rubber);
    pad([x,bottom+.37,z+.04],.311,.038,.127,edge);
    pad([x,bottom+.17,z+.111],.061,.026,.038,accent);
    beam([x,bottom+.37,z+.04],[x,h-.08,z+.04],.009,chrome);
    beam([x,.062,z],[0,.062,z]);
  }
  function handle(l,axis=l.handle||[1,0,0],length=.114){
    const a=l.hand||l.wrist;
    const at=d=>add(a,axis.map(x=>d*x));
    bar(at(-length),at(length),.022,rubber);
    for(const s of sides)bar(at(s*length),at(s*(length+.018)),.024,accent);
    return a;
  }
  function seat(depth=.41){
    const z=root[2];
    pad(shift(root,0,-.116,.047),.369,.086,depth,foam);
    pad(shift(root,0,-.161,.047),.334,.025,depth-.025,frame);
    beam([0,.061,z],shift(root,0,-.167),.048);
    pad([0,.243,z],.116,.062,.117,accent);
  }
  function backrest(){
    pad(point(0,.29,-.16),.31,.68,.083,foam,tilt);
    beam(point(0,-.093,-.228),point(0,.58,-.228),.033,frame);
    beam(point(0,-.093,-.228),shift(root,0,-.145),.032);
  }
  if(guides.includes(kind)){
    if(is('wall','quadStretch'))pad([0,.8,is('wall')?.725:.69],.72,1.6,.025,metal);
    if(is('gluteStretch','hamStretch','butterfly'))pad([0,-.022,-.05],.9,.04,2,foam);
    return;
  }
  if(is('freeCurl','shrug')||is('bench')&&style==='dumbbells'){
    for(const l of limbs){
      const a=handle(l),axis=l.handle||[1,0,0];
      const at=d=>add(a,axis.map(x=>d*x));
      for(const s of sides){
        bar(at(.08*s),at(.143*s),.096,rubber);
        bar(at(.143*s),at(.15*s),.079,metal);
        bar(at(.15*s),at(.157*s),.038,accent);
      }
    }
    if(!is('bench'))return;
  }
  if(is('press','overhead','pull','row','fly','reverse','lateral','dip','curl','extend','pullover','grip','neck')){
    const front=is('row','reverse','curl','extend','grip');
    const z=front?.76:-.435;
    base(front?-.22:z,front?z:.32);
    seat();
    if(is('overhead','press','fly','lateral','dip','neck','pullover'))backrest();
    if(is('row','reverse')){
      pad([0,.904,.178],.207,.397,.085,foam);
      beam([0,.065,.32],[0,.92,.235]);
    }
    if(!loaded){
      if(is('row','reverse'))stack(-.699,-.22,1.365);
      else stack(-.739,z,is('pull')?1.605:1.344);
    }
    if(is('pull'))axle([0,.68,.31],.49,.065,foam);
    if((is('pull','row')&&style==='cable')||is('pullover')){
      const high=!is('row'),top=[0,high?2.02:.68,high?.32:.93];
      beam([0,.07,z],[0,top[1],z],.052);
      beam([0,top[1],z],top);
      pivot(top);
      const [a,b]=limbs.map(l=>handle(l,[1,0,0]));
      beam(a,b,.017,chrome);beam(mix(a,b,.5),top,.009,edge);
      return;
    }
    if(is('fly','reverse')){
      const anchor=[0,.41,z];
      beam([0,.06,z],anchor);
      for(const l of limbs){
        const s=l.side,a=handle(l,[0,1,0]),low=shift(a,0,-.19);
        const hinge=[s*.215,.41,.035];
        beam(anchor,hinge);pivot(hinge);
        const bend=[a[0]+s*.085,.475,a[2]];
        beam(hinge,bend,.029);beam(bend,low,.029);
        beam(low,shift(a,0,-.11),.02,chrome);
        if(loaded)weight(bend,s,.12);
      }
      return;
    }
    if(is('curl','extend','grip')){
      pad([0,.83,.116],.535,.1,.325,foam,.72);
      beam([0,.07,.29],[0,.81,.11],.042);
      for(const l of limbs){
        const s=l.side,a=handle(l,[1,0,0]);
        const hinge=[.346*s,.845,.21],tip=[.346*s,a[1],a[2]];
        beam([.346*s,.068,z],hinge);beam(hinge,tip,.033,loaded?accent:metal);
        beam(tip,a,.017,chrome);pivot(hinge);
        if(loaded){
          const pin=shift(hinge,0,.26*Math.sin(-.92+1.23*p),.26*Math.cos(-.92+1.23*p));
          weight(pin,s,.127);beam(hinge,pin);
        }
      }
      return;
    }
    if(is('neck')){
      beam([0,.05,z],[0,1.3,z]);
      beam([0,1.3,z],point(0,.71,-.11));
      axle(point(0,.71,-.11),.24,.059,foam);return;
    }
    // Side arms pass outside the elbows. The last link always ends at the palm.
    for(const l of limbs){
      const s=l.side;
      const a=handle(l,is('row','dip')?[0,1,0]:[1,0,0]);
      const hinge=[s*(is('lateral')?.225:is('pull')?.528:.342),is('row')?.46:is('press','dip')?.54:is('lateral')?1.09:1.451,z];
      beam([hinge[0],.062,z],hinge,.043);
      if(is('pull'))beam([s*.374,.062,z],[hinge[0],.062,z]);
      if(is('lateral')){
        const contact=shift(l.elbow,s*.05,0,.074);
        const link=[contact[0],contact[1],z];
        beam(hinge,link);beam(link,contact,.025);
        bar(shift(contact,0,0,-.092),shift(contact,0,0,.075),.064,foam);
        beam(contact,[contact[0],a[1],a[2]],.022);
        beam([contact[0],a[1],a[2]],a,.02);
        if(loaded)weight(shift(link,0,0,-.055),s,.126);
      }else{
        const x=s*(is('row','dip')?.38:.565);
        const tip=[x,a[1],a[2]];
        const joint=[x,hinge[1],z];
        beam(hinge,joint,.033);
        if(is('overhead','pull')){
          beam(joint,tip,.031);
          if(loaded)weight(mix(joint,tip,.59),s);
        }else{
          // A two-link press or row arm folds about a visible intermediate pivot.
          const dy=a[1]-joint[1],dz=a[2]-z,span=Math.hypot(dy,dz);
          const length=is('press')?.674:is('row')?.37:.43;
          const k=Math.sqrt(Math.max(0,length**2-span**2/4))/span;
          const bend=shift(mix(joint,tip,.5),0,-dz*k,dy*k);
          beam(joint,bend);beam(bend,tip,.028);pivot(bend);
          if(loaded)weight(mix(joint,bend,.714),s);
        }
        beam(tip,a,.017,chrome);
      }
      pivot(hinge);
    }
    return;
  }
  if(is('legPress','sled')){
    const incline=is('sled'),angle=incline?-.785:0;
    base(-.64,1.115);
    seat();backrest();
    const foot=limbs[1].ankle;
    const plate=[0,foot[1]+(incline?.012:.059),foot[2]+.133];
    pad(plate,.663,.493,.058,frame,angle);
    for(let i=-3;i<=3;i++){
      const d=i*.063;
      pad(shift(plate,0,d*Math.cos(angle)+.035*Math.sin(angle),d*Math.sin(angle)-.035*Math.cos(angle)),.622,.015,.013,edge,angle);
    }
    if(!incline)stack(-.59,-.34,1.352);
    for(const l of limbs){
      const s=l.side,x=.358*s;
      const a=handle(l,[0,0,1]);
      beam(a,shift(root,.166*s,-.144,.112),.019);
      if(incline){
        const top=[x,1.423,1.108];
        beam([x,.07,1.108],top,.045);
        beam([x,.08,-.235],top,.04,chrome);
        const carriage=[x,foot[1]+.192,foot[2]+.31];
        beam(carriage,plate,.051);weight(carriage,s,.184);
        beam([x,.06,-.64],[x,.06,1.108],.038,frame);
      }else{
        beam([x,.24,-.255],[x,.24,.68],.031,chrome);
        for(const z of [-.255,.68])beam([x,.064,z],[x,.24,z]);
        pad([x,.24,root[2]],.106,.102,.284,frame);
        beam([x,.24,root[2]],shift(root,0,-.153),.03);
        beam([x,.07,1.115],shift(plate,x*.76),.044);
      }
    }
    return;
  }
  if(is('extension','legCurl','prone','standingCurl','kick')){
    const prone=is('prone'),stand=is('standingCurl','kick');
    base(prone?-.61:stand?-.56:-.32,prone?.85:stand?.55:.49);
    if(!loaded)stack(-.582,prone?-.55:stand?.5:-.32,prone?1.13:1.324);
    if(prone){
      pad([0,.481,.105],.406,.104,1.107,foam);
      for(const z of [-.356,.575])beam([0,.067,z],[0,.45,z],.05);
    }else if(stand){
      beam([0,.066,.55],[0,1.29,.49],.052);
      pad([0,1.085,.325],.344,.337,.095,foam);
      beam([0,1.089,.48],[0,1.089,.331]);
    }else{
      seat();backrest();
      if(is('legCurl'))axle([0,.675,.314],.472,.064,foam);
    }
    for(const l of limbs){
      const s=l.side;
      const a=handle(l,[0,0,1]);
      beam(a,stand?[0,1.29,.49]:prone?[0,.415,.635]:[s*.135,.397,.095],.018);
      if(stand&&s===-1)continue;
      const {ankle,knee}=l;
      const shin=mix(knee,ankle,.81),sign=is('extension')?1:-1;
      const contact=is('kick')?shift(ankle,0,0,-.096):
        shift(shin,0,sign*(ankle[2]-knee[2])*.222,sign*(knee[1]-ankle[1])*.222);
      const hinge=[.316*s,is('kick')?.96:knee[1],is('kick')?0:knee[2]];
      const end=[hinge[0],contact[1],contact[2]];
      if(is('kick'))pad(contact,.21,.239,.053,foam);
      else axle(contact,.194,.065,foam);
      beam([hinge[0],.07,prone?-.61:stand?.55:.49],hinge);
      beam(hinge,end,.029);beam(end,contact,.018,chrome);pivot(hinge);
      if(loaded)weight(mix(hinge,end,.59),s);
    }
    return;
  }
  if(is('adduct','abduct','seatedCalf','toe','crunch','rotate','hinge')){
    base(-.412,.482);
    seat();
    if(!loaded)stack(-.602,-.412,1.382,is('rotate')?Math.abs(Math.sin(pose.twist)):p);
    if(is('hinge','crunch','rotate')){
      const hinge=[0,.56,-.356];
      beam([0,.07,-.412],hinge);
      const back=point(0,.419,-.179);
      beam(hinge,back,.043);
      pad(back,.302,.317,.104,foam,tilt);
      for(const l of limbs){
        const s=l.side;
        if(!is('hinge')){
          const a=handle(l,[0,1,0]),rail=point(s*.264,.595,-.161);
          beam(back,rail,.028);beam(rail,a,.024);
          axle(point(s*.195,.61,0),.137,.052,foam);
        }
        if(loaded){
          const tip=[s*.366,.44+.285*p,-.478];
          beam(hinge,tip);weight(tip,s);
        }
      }
      axle([0,.162,.542],.418,.069,foam);
      beam([0,.07,.482],[0,.162,.542]);
    }else{
      backrest();
      for(const l of limbs){
        const s=l.side,contact=shift(l.knee,(is('adduct')?-.102:.103)*s,0);
        const hinge=[s*.115,.325,0],lower=[contact[0],.308,contact[2]];
        beam([0,.325,0],hinge);beam(hinge,lower);beam(lower,contact);
        pad(contact,.088,.232,.198,foam);
        beam(lower,l.ankle,.021);
        axle(shift(l.ankle,0,-.047,.063),.187,.033,rubber);
        beam(handle(l,[0,0,1]),[s*.126,.397,.045],.02);
      }
    }
    return;
  }
  if(is('bench','incline','decline')){
    const flat=is('bench','decline'),z=flat?-.748:-.593;
    base(z,.285);
    if(flat){
      const pitch=tilt+Math.PI/2;
      pad(point(0,.299,-.126),.341,.091,1.203,foam,pitch);
      for(const end of [z,.192])beam([0,.066,end],[0,.407-end*Math.tan(pitch),end],.04);
    }else{seat();backrest()}
    if(style==='dumbbells')return;
    const [a,b]=limbs.map(l=>handle(l,[1,0,0]));
    for(const s of sides){
      const tip=[.545*s,a[1],a[2]];
      if(loaded){
        const hinge=[.496*s,.315,.27];
        beam([hinge[0],.07,.27],hinge,.046);
        beam(hinge,tip);pivot(hinge);
        beam(tip,s===1?b:a,.018,chrome);
      }else{
        const top=[s*.425,flat?1.182:1.514,z];
        beam([top[0],.06,z],top,.041);
        beam(top,shift(top,0,0,.108),.026,accent);
      }
      weight(tip,s,.181);
    }
    if(!loaded)beam(...across(.689,a[1],a[2]),.019,chrome);
    return;
  }
  if(is('smithSquat','vSquat','squat','calf','bridge','lowRow','deadlift')){
    if(is('lowRow','deadlift')){
      const [a,b]=limbs.map(l=>handle(l,[1,0,0]));
      beam(a,b,.02,chrome);
      for(const s of sides)weight([s*.319,a[1],a[2]],s,.174);
      if(is('lowRow')){
        base(-.649,.598);
        beam([0,.093,-.648],mix(a,b,.5),.041);
      }
      return;
    }
    if(is('bridge')){
      base(-.46,.72);
      pad([0,.346,-.43],.54,.08,.32,foam);
      beam([0,.06,-.46],[0,.321,-.43]);
      axle(shift(root,0,.132),1.179,.031,chrome);
      for(const s of sides)weight(shift(root,s*.468,.132),s);
      return;
    }
    base(-.754,.344,.55);
    if(is('smithSquat','squat')){
      const [a,b]=limbs.map(l=>handle(l,[1,0,0]));
      const y=a[1],z=a[2];
      axle([0,y,z],1.558,.021,chrome);
      for(const s of sides){
        const x=s*.523;
        beam([x,.068,-.754],[x,1.991,-.039],.036);
        beam([x,.06,-.039],[x,1.991,-.039],.026,chrome);
        pad([x,y,-.039],.092,.157,.157,frame);
        weight([s*.583,y,z],s,.178);
      }
      axle([0,1.991,-.039],1.116,.036,metal);
    }else{
      pad(point(0,.29,-.16),.32,.68,.085,foam,tilt);
      pad([0,.014,.075],.7,.04,.48,frame);
      for(const l of limbs){
        const s=l.side,hinge=[s*.29,.44,-.754],top=point(s*.214,.478,-.18);
        pad(point(s*.195,.613,0),.14,.085,.38,foam,tilt);
        beam(top,point(s*.195,.632,0));
        beam([s*.29,.07,-.754],hinge,.048);beam(hinge,top,.046);pivot(hinge);
        if(is('vSquat'))beam(top,handle(l,[0,0,1]),.023);
        weight(mix(hinge,top,.817),s,.18);
      }
    }
    return;
  }
  if(is('parallelDip')){
    base(-.371,.341);
    for(const l of limbs){
      const a=handle(l,[0,0,1]),post=[a[0],a[1],-.371];
      beam([a[0],.07,-.371],post,.045);
      beam(post,shift(a,0,0,.203),.021);
    }
    return;
  }
  if(is('pushdown','ski','crossover')){
    const cross=is('crossover'),z=cross?-.244:.905;
    base(cross?z:-.09,cross?.314:z);
    for(const s of cross?sides:[0]){
      const x=s*.975;
      stack(x,z,2.025);
      const top=[x,cross?1.491:2.016,cross?-.051:.418];
      beam([x,top[1],z],top);pivot(top);
      for(const l of limbs){
        if(cross&&s!==l.side)continue;
        const a=handle(l,[0,1,0]);
        if(is('pushdown')){
          const knot=[0,a[1]+.261,a[2]+.057];
          beam(a,knot,.018,frame);
          if(l.side===1)beam(knot,top,.009,chrome);
        }else beam(a,top,.008,chrome);
      }
    }
    return;
  }
  if(is('nordic')){
    base(-.49,.18);
    pad([0,.021,0],.549,.05,.488,foam);
    axle([0,.18,-.399],.52,.065,foam);
    beam([0,.07,-.49],[0,.18,-.399]);return;
  }
  if(is('rower')){
    base(-.476,1.173);
    beam([0,.188,-.476],[0,.188,1.17],.047,chrome);
    pad(shift(root,0,-.116),.32,.081,.271,foam);
    axle([0,.319,1.155],.264,.262,frame);
    axle([0,.319,1.155],.281,.197,metal);
    axle([0,.319,1.155],.29,.047,accent);
    const [a,b]=limbs.map(l=>handle(l,[1,0,0]));
    beam(a,b,.016,chrome);
    beam(mix(a,b,.5),[0,.471,1.091],.008,edge);
    for(const l of limbs)pad(shift(l.ankle,0,-.044,.088),.166,.052,.319,frame,-.52);
    return;
  }
  if(is('cycle','recline','armBike','run','cross','stairs')){
    const bike=is('cycle','recline','armBike'),z=is('recline')?.917:.681;
    if(bike){
      base(-.25,z);
      if(is('recline'))backrest();
      seat(.266);
    }else if(is('run')){
      pad([0,-.047,0],.795,.137,1.643,metal);
      pad([0,.018,0],.605,.026,1.613,rubber);
    }else base(-.457,z);
    for(const l of limbs){
      const s=l.side;
      if(is('stairs','cross')){
        pad(shift(l.ankle,0,-.092,.075),.235,.053,.346,frame);
        beam(shift(l.ankle,0,-.121,.075),[.132*s,.144,z]);
      }
      if(bike){
        const hub=is('armBike')?[s*.15,1.09,.48]:[s*.14,is('cycle')?.21:.24,is('cycle')?.26:.71];
        const pedal=is('armBike')?handle(l,[1,0,0]):shift(l.ankle,0,-.08,.06);
        beam(hub,pedal,.022,chrome);pivot(hub);
        if(s===1)axle([0,hub[1],hub[2]],.232,.196,frame);
        if(!is('armBike'))pad(pedal,.142,.037,.14,rubber);
      }
      if(is('cycle','cross'))beam(handle(l),[.24*s,.272,z]);
      beam([s*.256,.066,z],[s*.256,1.137,z-.052]);
      if(is('run','stairs'))beam([s*.256,1.112,z-.052],[s*.352,1.016,.161],.029,frame);
    }
    pad([0,1.164,z-.053],.597,.243,.072,metal,-.48);
    pad([0,1.17,z-.101],.332,.162,.026,rubber,-.48);
    pad([0,1.193,z-.13],.22,.014,.013,accent,-.48);
  }
}

// Presets keep the machine centred at a fixed scale for the entire loop.
// [azimuth, target height, target depth, half-height, minimum half-width]
export function stationView(kind){
  if(guides.includes(kind))return;
  switch(kind){
    case 'parallelDip':return [1.14,1.033,-.081,1.175,.954];
    case 'press':return [.782,.764,.07,.896,.992];
    case 'overhead':return [.594,.905,-.025,1.027,.968];
    case 'pull':return [2.862,.963,-.041,1.118,1.137];
    case 'row':return [2.17,.758,.221,.92,1.026];
    case 'fly':return [.59,.76,.063,.87,1.07];
    case 'reverse':return [2.51,.76,.152,.895,1.068];
    case 'lateral':return [.48,.691,.019,.803,.904];
    case 'curl':case 'extend':return [1.01,.707,.26,.866,.895];
    case 'bench':case 'decline':return [.855,.664,-.137,.846,1.156];
    case 'incline':return [.679,.788,-.083,.959,1.024];
    case 'pushdown':case 'ski':return [1.937,1.038,.345,1.142,.992];
    case 'legPress':return [1.269,.737,.242,.909,1.193];
    case 'sled':return [1.813,.737,.242,.909,1.193];
    case 'extension':case 'legCurl':return [1.13,.731,.193,.851,1.008];
    case 'prone':return [1.181,.549,-.013,.751,1.151];
    case 'kick':case 'standingCurl':return [1.99,.936,-.05,1.061,.954];
    case 'vSquat':return [1.011,.916,-.259,1.042,1.009];
    case 'smithSquat':case 'squat':return [.87,.994,-.191,1.16,1.033];
    case 'crunch':case 'hinge':return [1.094,.73,.027,.847,.904];
    case 'rotate':return [.69,.724,0,.851,.943];
    case 'adduct':case 'abduct':return [.45,.721,.045,.882,.966];
    case 'crossover':return [.39,1.05,0,1.17,1.315];
    case 'rower':return [1.295,.581,.389,.775,1.093];
    case 'run':case 'cross':case 'stairs':return [1.159,.906,.02,1.059,1.085];
  }
}
