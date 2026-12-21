// Evaluate shading in the neutral mesh's coordinates, before skeletal animation.
// This keeps muscle boundaries and garment hems attached to the moving surface.
export function athleteSurface(material){
  const area={value:0},side={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.area=area;
    shader.uniforms.side=side;
    shader.vertexShader='varying vec3 rest;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nrest = position;');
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
      float delt=band(-.065,.128-.45*abs(z),.026,arm)*rise(.145,.195,x)*rise(.405,.481,y);
      float armBulge=band(.097,.255,.03,arm)*rise(.174,.237,x);
      float legAxis=x-.116+.10*y;
      float leg=band(-.433,-.13,.033,y);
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

      vec3 base=diffuseColor.rgb;
      float abRow=(y-.12+.07*x+1.6*x*x+.004*sin(y*30.))*52.;
      float abCuts=pow(.5+.5*cos(abRow*2.),5.);
      float cleavage=ridge(x,.006);
      float grooves=stomach*(absMask*.37*abCuts+.27*ridge(x-.074-.009*sin(y*55.),.008));
      grooves+=front*torso*(.42*ridge(y-chestLine,.007)+.42*cleavage*band(.12,.54,.04,y));
      grooves+=back*torso*band(.16,.555,.025,y)*.56*ridge(x,.008);
      grooves+=leg*thigh*.32*ridge(legAxis-.027+.023*sin(y*13.),.006);
      grooves+=armBulge*.45*ridge(z-.002,.008);
      float tone=(1.-min(.76,grooves))*(1.+absMask*.105*sin(2.*abRow));
      tone*=1.-.24*delt*ridge(arm-.109,.012);
      tone*=1.-.1*pec*ridge(y-.5+.21*x,.008);
      tone*=1.-.16*armBulge*ridge(z-.054+.087*arm,.005);
      tone*=1.-.17*leg*ridge(legAxis+.026+.031*sin(y*10.),.007);
      tone*=1.-.14*ridge(x-.16,.008)*band(-.745,-.535,.06,y);
      float fibers=sin(850.*(y+.11*x+.022*sin(20.*x)))*sin(523.*(x+.5*z));
      tone*=1.+.045*fibers*max(hot,stomach);
      tone*=1.-.15*stomach*rise(.071,.109,x)*pow(.5+.5*cos((y-x*.72)*119.),4.);
      tone*=1.-.22*back*torso*band(.24,.50,.044,y)*ridge(x-.087-.038*sin(y*14.),.01);
      if(x>.29&&area!=9.)hot*=1.-rise(.15,.193,z);
      if(area==5.)hot*=rise(.1,.17,y);
      if(y<.108 && y>-.192+.061*x && x<.29){
        base=vec3(.017,.019,.025);
        if(y>.076)base*=.48;
        if(abs(y-.082)<.002||abs(y+.18-.061*x)<.003)base*=3.;
        if(y>.085&&x<.022&&z>.045)base=vec3(.85,.58,.02);
      }
      if(y>.655&&x<.114){
        float hairline=.693+.131*rise(.022,.103,z)+.018*rise(.035,.081,x)-.018*ridge(z-.052,.009);
        float grain=fract(sin(dot(rest.xy,vec2(1283.5,3409.6)))*4578.8);
        base=mix(base,vec3(.012+.02*grain+.05*(1.-rise(hairline,hairline+.032,y))),rise(hairline-.008,hairline+.008,y));
      }
      if(y<-.909){
        base=y< -1.022?vec3(.16,.18,.2):vec3(.027,.032,.039);
        if(z>.042&&z<.115&&y>-.98&&abs(x-.212)<.03)base*=2.6;
      }
      diffuseColor.rgb=mix(base,vec3(.91,.077,.034),clamp(hot,0.,1.))*tone;
      `);
  };
  return (key,limb)=>{area.value=key;side.value=limb};
}
