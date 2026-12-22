// Evaluate shading in the neutral mesh's coordinates, before skeletal animation.
// This keeps muscle boundaries and garment hems attached to the moving surface.
export function athleteSurface(material){
  const area={value:0},side={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.area=area;
    shader.uniforms.side=side;
    shader.vertexShader='attribute vec3 bindPoint; varying vec3 rest;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nrest = bindPoint;');
    shader.fragmentShader=`
      varying vec3 rest;
      uniform float area,side;
      float rise(float a,float b,float x){return smoothstep(a,b,x);}
      float band(float a,float b,float w,float x){
        return rise(a-w,a+w,x)*(1.-rise(b-w,b+w,x));
      }
      float ridge(float d,float w){return exp(-d*d/(w*w));}
      `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float x=abs(rest.x),y=rest.y,z=rest.z;
      float torso=1.-rise(.15,.202,x);
      float front=rise(.015,.083,z);
      float back=1.-rise(-.08,-.012,z);
      float arm=.67*x-.742*(y-.52)-.134;
      float neck=1.-rise(.065,.092,x);
      float chestLine=.373-.13*x+3.1*pow(max(0.,x-.089),2.);
      float pec=band(chestLine,.547-.08*x,.019,y)*front*torso*rise(.001,.016,x);
      float stomach=band(.093,.37,.025,y)*torso*front;
      float absMask=stomach*(1.-rise(.071,.087,x));
      float delt=band(-.065,.158-1.08*abs(z),.022,arm)*rise(.151,.181,x+.27*(y-.5))*rise(.405,.481,y);
      float armBulge=band(.148-.86*abs(z),.255,.03,arm)*rise(.174,.237,x);
      float legAxis=x-.116+.10*y;
      float leg=band(-.433,-.114,.033,y);
      float thigh=rise(-.012,.042,z);
      float inner=1.-rise(-.062,-.023,legAxis);
      float hot=0.;
      if(area==1.)hot=neck*band(.56,.668,.021,y);
      if(area==2.)hot=pec;
      if(area==3.)hot=absMask;
      if(area==4.)hot=stomach*rise(.063,.107,x);
      if(area==5.)hot=torso*back*band(.112,.593-.39*x,.047,y);
      if(area==6.)hot=delt;
      if(area==7.)hot=armBulge*rise(-.015,.031,z);
      if(area==8.)hot=armBulge*(1.-rise(-.038,.017,z));
      if(area==9.)hot=band(.296,.48,.04,arm)*rise(.315,.39,x)*(1.-rise(.14,.196,z));
      if(area==10.||area==15.)hot=band(-.142,.092,.032,y)*max(back,rise(.12,.18,x));
      if(area==11.)hot=leg*inner*rise(-.389,-.236,y);
      if(area==12.||area==15.)hot=max(hot,leg*thigh*(1.-inner*.7));
      if(area==13.)hot=leg*(1.-thigh);
      if(area==14.)hot=band(-.823,-.483,.055,y);
      if(side*rest.x<0.)hot=0.;

      // Warm skin against cool equipment, with the original baked occlusion.
      vec3 base=diffuseColor.rgb*vec3(1.06,.598,.391);
      // Millimetre-scale relief in bind space. Shape each muscle along its
      // own axis so light travels across the fibres when the camera turns.
      float relief=0.,seams=0.,tendon=0.,fibres=0.;
      float mid=ridge(x,.006);
      float sternum=front*torso*band(.116,.55,.026,y)*mid;
      float chestEdge=front*torso*ridge(y-chestLine,.008);
      float fan=(y-.49+.024*sin(17.*x))/(1.28-3.1*min(x,.21));
      float ribs=stomach*band(.071,.151,.014,x)*rise(.14,.28,y);
      float serratus=.5+.5*cos(132.*(y-.67*x+1.36*x*x));
      float rectus=stomach*(1.-rise(.058,.083,x));
      float row=(y-.12+.08*x+1.4*x*x+.004*sin(y*30.))*52.;
      float cuts=pow(.5+.5*cos(2.*row),5.);
      float border=stomach*ridge(x-.071-.005*sin(2.*row),.007);
      relief+=.012*pec*ridge(y-chestLine-.055,.075)*ridge(x-.094,.098);
      relief+=.006*rectus*sin(row)*sin(row)*ridge(x-.037,.034);
      relief+=.005*ribs*serratus;
      seams+=sternum+chestEdge+.74*rectus*cuts+.68*border+.54*ribs*pow(1.-serratus,3.);
      tendon+=1.46*sternum+.89*rectus*cuts+.59*border;
      float clavicle=pec*ridge(fan+.019,.009);
      relief+=.004*clavicle;
      seams+=.38*pec*ridge(fan+.034,.008);
      fibres+=pec*sin(920.*fan+sin(320.*fan));
      float collar=front*band(.532,.644,.023,y)*ridge(x-.023-.38*(y-.55),.008);
      relief+=.004*collar;
      tendon+=.6*collar;

      // Shoulder cap, upper arm and wrist extensors.
      float split=arm-.158+1.08*abs(z);
      float upper=rise(.188,.244,x)*band(.025,.267,.029,arm);
      float bicep=armBulge*rise(.002,.047,z);
      float tricep=armBulge*(1.-rise(-.05,.002,z));
      float channels=ridge(abs(z)-.032-.18*(.1-arm),.007);
      relief+=.009*ridge(arm-.034,.071)*rise(.162,.233,x)+.009*(bicep+tricep)*ridge(arm-.175,.062);
      seams+=upper*(.52*ridge(split,.012)+.75*ridge(z-.004,.009))+.69*delt*channels;
      fibres+=delt*sin(650.*z/(1.32-3.*min(.14,arm)))+armBulge*sin(767.*z+arm*29.);
      float fore=band(.298,.529,.03,arm)*rise(.318,.386,x)*(1.-rise(.163,.221,z));
      float across=.742*(x-.377)+.67*(y-.305);
      float strand=across+.025*sin(13.*(arm-.32));
      float cords=.5+.5*cos(191.*strand);
      relief+=fore*(.003*cords+.004*ridge(strand-.034,.027));
      tendon+=fore*rise(.36,.49,arm)*pow(cords,2.);
      seams+=fore*.56*pow(1.-cords,3.);
      fibres+=fore*sin(733.*strand);

      // Spinal groove, trapezius, scapula and sweeping latissimus.
      float dorsal=back*torso*band(.127,.587,.036,y);
      float trap=ridge(x-.025-.42*(y-.337),.051);
      float lat=x-.016-.68*(y-.22);
      float blade=rise(.037,.095,x)*ridge(y-.397-.53*x+.034*sin(19.*x),.015);
      relief+=dorsal*(.014*trap+.012*ridge(lat-.043,.065)+.006*ridge(x-.042,.026));
      seams+=dorsal*(ridge(x,.009)+.59*ridge(lat,.014)+.49*blade);
      fibres+=dorsal*sin(608.*(x-.43*y));

      // Taper the outer and inner vasti toward the kneecap. Separate
      // the hamstrings and the two calf heads above the Achilles tendon.
      float quad=leg*thigh;
      float sweep=legAxis-.009-.021*sin(13.*(y+.4));
      float width=.012+.019*ridge(y+.234,.139);
      float patella=ridge(y+.465,.049)*ridge(legAxis,.041)*thigh;
      float calf=band(-.84,-.51,.055,y);
      float shin=legAxis+.012+.016*sin(14.*y);
      float heads=ridge(y+.626-.46*legAxis,.095);
      relief+=quad*(.012*ridge(sweep,width)+.009*ridge(sweep+.057,.029)*ridge(y+.366,.076));
      seams+=quad*.88*ridge(abs(sweep)-width,.008);
      seams+=leg*(1.-thigh)*.87*ridge(legAxis+.023*sin(y*12.),.009);
      relief+=calf*(.011*heads*ridge(abs(shin)-.029,.025)+.005*thigh*ridge(shin,.012));
      seams+=calf*(.7*heads*ridge(shin,.009)+.56*ridge(shin-.031,.009));
      tendon+=.85*patella+calf*(.66*thigh*ridge(shin,.013)+.79*back*ridge(legAxis,.018));
      fibres+=leg*sin(692.*sweep)+calf*sin(703.*shin);
      float exposed=max(rise(.106,.13,y),1.-rise(-.168,-.138,y));
      relief=exposed*(.64*relief-.0023*seams+.001*tendon);
      float tone=1.-.32*min(seams,1.)+.35*tendon;
      tone+=.046*fibres*(1.-rise(.003,.008,max(fwidth(rest.y),fwidth(rest.x))));
      tone=mix(1.,tone,exposed);
      if(x>.29&&area!=9.)hot*=1.-rise(.15,.193,z);
      if(area==5.)hot*=rise(.1,.17,y);
      float hem=-.195+.07*x;
      if(y<.108 && y>hem && x<.29){
        base=vec3(.021,.034,.063);
        float trim=rise(.207,.237,x+.09*y);
        base=mix(base,vec3(.075,.102,.164),trim);
        if(abs(z+.018)<.006&&trim>.48)base=vec3(.88,.52,.025);
        if(y>.076)base*=.48;
        if(abs(y-.082)<.002||abs(y-hem-.007)<.004)base*=3.;
        if(y>.085&&x<.022&&z>.045)base=vec3(.85,.58,.02);
      }
      if(y>.655&&x<.114){
        float jaw=band(.644,.71,.009,y)*rise(.033,.077,z);
        base*=1.-.27*jaw;
        base*=1.-.49*front*ridge(y-.78-.13*x,.005)*band(.015,.057,.006,x);
        float hairline=.693+.131*rise(.022,.103,z)+.018*rise(.035,.081,x)-.018*ridge(z-.052,.009);
        float grain=fract(sin(dot(rest.xy,vec2(1283.5,3409.6)))*4578.8);
        base=mix(base,vec3(.012+.02*grain+.05*(1.-rise(hairline,hairline+.032,y))),rise(hairline-.008,hairline+.008,y));
      }
      if(y<-.909){
        base=y< -1.013?vec3(.66,.73,.81):vec3(.036,.054,.096);
        if(y>-.935)base=vec3(.71,.74,.78);
        if(abs(y+.981-.264*(z-.062))<.007&&z>.022&&z<.122)base=vec3(.93,.63,.015);
        if(z>.042&&z<.115&&y>-.98&&abs(x-.212)<.03)base*=2.6;
      }
      diffuseColor.rgb=mix(base,vec3(1.,.049,.021),clamp(hot,0.,1.))*tone;
      `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      // Surface gradient in view space, independent of UVs and skinning.
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
      vec3 rx=cross(dy,normal),ry=cross(normal,dx);
      float determinantXY=dot(dx,rx);
      vec3 slope=(rx*dFdx(relief)+ry*dFdy(relief))*sign(determinantXY);
      normal=normalize(normal-slope/max(abs(determinantXY),1.e-9));
      `);
  };
  return (key,limb)=>{area.value=key;side.value=limb};
}
