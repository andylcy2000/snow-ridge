// Lodges, hotels and huts: walls whose cladding, windows and rooms are worked out in the shader, under rounded snow-laden roofs.
import * as THREE from 'three';
import {COMMON,SURF,LIGHT,mat} from './glsl.js';
import {MB,lightVP,slim} from './mb.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),fr=x=>x-Math.floor(x),hs=(a,b=0)=>fr(Math.sin(a*12.9898+b*78.233)*43758.5453);
// what a window pane mirrors: sky with clouds, a ridge line, forest and the snow in front
export const ENV=/*glsl*/`// a pane may get as bright as sunlit snow, never brighter: more than that blooms over the whole picture
vec3 calm(vec3 c,float m){return c*min(1.,m/max(max(c.r,max(c.g,c.b)),1e-4));}
vec3 envMap(vec3 r){vec2 e=normalize(r.xz+vec2(1e-4))*.37;float a=texture2D(tNoise,e+.5).g,b=texture2D(tNoise,e*5.3+.2).g;
  float ridge=.05+.55*max(a-.36,0.),tree=ridge*.45+.10*(b-.35);vec3 k=skyBase(vec3(r.x,abs(r.y),r.z));
  float cl=smoothstep(.50,.72,texture2D(tNoise,r.xz/(abs(r.y)+.22)*.10+uTime*.0006).g);k=mix(k,uSunCol*.42+uHor*.62,cl*.55*smoothstep(.02,.25,r.y));
  vec3 li=uSunCol*.42+uZen*.5+uHor*.3,m=mix(vec3(.62,.66,.72),vec3(.20,.22,.23),smoothstep(.35,.6,b))*li,t=mix(vec3(.055,.065,.055),vec3(.42,.45,.48),smoothstep(.45,.7,texture2D(tNoise,vec2(e.x+e.y,r.y)*9.).g))*li,s=vec3(.80,.84,.90)*li;
  k=mix(m*.75+uHor*.18,k,smoothstep(-.006,.010,r.y-ridge));k=mix(t,k,smoothstep(-.008,.010,r.y-tree));return mix(s,k,smoothstep(-.03,-.005,r.y));}
`;
const VERT=/*glsl*/`${COMMON}attribute vec4 aF,aS;attribute vec2 aE;varying vec3 vP,vN,vC;varying vec2 vQ;flat varying vec4 vF,vS;flat varying vec2 vE;uniform float uLight;uniform mat4 uLVP;void main(){vP=position;vN=normal;vC=color;vF=aF;vQ=aF.xy;vS=aS;vE=aE;gl_Position=(uLight>.5?uLVP:projectionMatrix*viewMatrix)*vec4(position,1.);}`;
/* aS.x kind: 0 wall 1 gable 2 snow 3 painted trim / timber 4 ice 5 balcony rail 6 brick 7 sheet-metal roof
   aS.y cladding: 0 lap siding 1 render 2 board and batten 3 tiles 4 corrugated steel 5 concrete;  aS.z seed;  aS.w 1 = side with the entrance, 2 = no windows
   aF: u along the wall, v above the threshold, wall width, wall height (metres) */
const FRAG=/*glsl*/`${COMMON}${SURF}${LIGHT}${ENV}varying vec3 vP,vN,vC;varying vec2 vQ;flat varying vec4 vF,vS;flat varying vec2 vE;
float h1(float x){return fract(sin(x*127.1)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float box2(vec2 q,vec2 h){vec2 d=abs(q)-h;return max(d.x,d.y);}
void main(){
  float kind=floor(vS.x+.5),st=floor(vS.y+.5),sd=vS.z,d=length(uCam-vP);vec3 N=normalize(vN),V=normalize(uCam-vP);vec3 a=vC;float ao=1.,gl=.04,wrap=.1;
  float det=smoothstep(70.,16.,d),mid=smoothstep(260.,70.,d);float n0=texture2D(tNoise,vP.xz*.17+vP.y*.11).g;
  if(kind>1.5){
    if(dot(N,V)<0.)N=-N;
    if(kind<2.5){ // snow on roofs and sills
      float a1=texture2D(tNoise,vP.xz*.31).g,a2=texture2D(tNoise,vP.xz*1.4+vP.y).g;vec2 g=vec2(texture2D(tNoise,vP.xz*.31+vec2(.004,0.)).g-a1,texture2D(tNoise,vP.xz*.31+vec2(0.,.004)).g-a1)*2.2+vec2(texture2D(tNoise,vP.xz*1.4+vP.y+vec2(.006,0.)).g-a2,texture2D(tNoise,vP.xz*1.4+vP.y+vec2(0.,.006)).g-a2)*.45*det;
      N=normalize(N-vec3(g.x,0.,g.y)*mid);a=vec3(.86,.89,.94)*(.93+.12*a2);wrap=.22;ao=mix(.72,1.,smoothstep(-.4,.35,N.y));
    }else if(kind<3.5){float g=texture2D(tNoise,vec2(vP.x+vP.z,vP.y)*vec2(1.1,1.7)).g;a*=.80+.40*g;a=mix(a,vec3(.86,.89,.94),smoothstep(.55,.9,vN.y)*step(.5,vS.w));}
    else if(kind<4.5){vec3 R=reflect(-V,N);float F=.10+.9*pow(1.-clamp(dot(N,V),0.,1.),4.);vec3 c=mix(lit(vec3(.55,.66,.74),N,vP,1.,.6,1.)*.8,envMap(R),F)+uSunCol*pow(max(dot(R,uSunDir),0.),60.)*.5;gl_FragColor=vec4(fog(calm(c,1.2),vP),1.);return;}
    else if(kind<5.5){vec2 q=vQ;float w=fwidth(q.x)*.7,b=abs(fract(q.x/.14)-.5)*.14,H=vF.w;float solid=max(smoothstep(.022+w,.022-w,b),max(step(H-.07,q.y),step(q.y,.06)));if(d<55.&&solid<.5)discard;if(d>=55.)a*=.75;a=mix(a,vec3(.88,.91,.95),step(H-.035,q.y)*step(.5,n0+.1));}
    else if(kind<6.5){vec2 q=vec2(abs(N.x)>abs(N.z)?vP.z:vP.x,vP.y)/vec2(.22,.075);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q),e=smoothstep(vec2(0.),vec2(.08,.18),min(f,1.-f));a=mix(vec3(.42,.40,.37),a*(.65+.7*h2(floor(q))),mix(.85,e.x*e.y,det));}
    else{vec2 q=vQ;float w=fwidth(q.x),r=abs(fract(q.x/.42)-.5)*.42;float s=smoothstep(.20-w,.205,r)*mid;a*=(.82+.3*n0)*(1.-.25*s);gl=.22;}
    float sh=sunShadow(vP,N);vec3 c=lit(a,N,vP,sh,wrap,ao);if(gl>.1){vec3 R=reflect(-V,N);c+=envMap(R)*(.04+.5*pow(1.-clamp(dot(N,V),0.,1.),5.))*gl*3.;}gl_FragColor=vec4(fog(c,vP),1.);return;}
  // ---- walls -----------------------------------------------------------------------------------------------
  vec3 T=vec3(N.z,0.,-N.x);vec2 p=vQ;float W=vF.z,H=vF.w,hg=p.y-mix(vE.x,vE.y,clamp(p.x/W,0.,1.));vec2 fw=max(fwidth(p),vec2(1e-4));float px=max(fw.x,fw.y);vec2 g=vec2(0.);
  bool hotel=st>2.5;float grain=texture2D(tNoise,vec2(p.x*.09+sd,p.y*.9)).g;
  if(st<.5){float bh=.20,y=p.y/bh,f=fract(y),r=floor(y),jx=p.x/3.6+h1(r+sd),j=abs(fract(jx)-.5)*3.6;float k=det*smoothstep(.10,.03,fw.y);
    a*=mix(1.,(.80+.34*h2(vec2(r,floor(jx))))*(.72+.55*texture2D(tNoise,vec2(p.x*.22+h1(r)*9.,p.y*4.6)).g),mid);a*=1.-.55*k*smoothstep(.80,.98,f);a*=1.-.5*k*smoothstep(1.792-fw.x,1.797,j);g.y=-.16*k*(1.-smoothstep(.80,.9,f));}
  else if(st<1.5){float m1=texture2D(tNoise,p*.9+sd).b,m2=texture2D(tNoise,p*.13+sd).g;a*=.84+.22*m2+.10*(m1-.5)*det*2.;vec2 e=vec2(.012,0.);g=vec2(texture2D(tNoise,p*.9+sd+e.xy).b-m1,texture2D(tNoise,p*.9+sd+e.yx).b-m1)*.55*det;}
  else if(st<2.5){float bw=.24,x=p.x/bw,f=fract(x),r=floor(x);float k=det*smoothstep(.12,.03,fw.x),b=smoothstep(.36,.40,abs(f-.5)+.0);a*=mix(1.,(.76+.42*h1(r+sd))*(.70+.6*texture2D(tNoise,vec2(p.x*4.2,p.y*.20+h1(r)*7.)).g),mid);a*=1.-.35*k*smoothstep(.30,.37,abs(f-.5))*(1.-b);a*=1.+.18*k*b;g.x=k*.6*(smoothstep(.36,.40,f-.5+.02)-smoothstep(.36,.40,.5-f+.02))*.5;}
  else if(st<3.5){vec2 q=p/vec2(.235,.075);vec2 f=fract(q),e=smoothstep(vec2(0.),vec2(.05,.13),min(f,1.-f));float k=smoothstep(.05,.012,px);a*=mix(1.,.86+.26*h2(floor(q)),mix(.35,1.,k)*mid);a=mix(a,a*.62+.05,(1.-e.x*e.y)*k);gl=.10;}
  else if(st<4.5){float f=p.x/.19,k=smoothstep(.10,.03,fw.x)*mid;g.x=.62*k*sin(f*6.283);a*=1.-.28*k*(.5+.5*cos(f*6.283));a*=.88+.24*grain;gl=.12;}
  else{vec2 q=p/vec2(1.8,.9),f=abs(fract(q)-.5)*vec2(1.8,.9);float k=smoothstep(.06,.02,px);float j=max(smoothstep(.888-.0,.897,f.x),smoothstep(.438,.447,f.y));vec2 t=(abs(fract(q*2.)-.5))*vec2(.9,.45);a*=(.80+.36*texture2D(tNoise,p*.21+sd).g)*(1.-.35*j*k)*(1.-.45*k*smoothstep(.024,.018,length(t)));}
  // rain and melt-water streaks, splashed foot, shade under the eaves
  float streak=texture2D(tNoise,vec2(p.x*.55+sd,p.y*.035)).g;a*=mix(1.,.70+.55*streak,.75*mid);float foot=smoothstep(1.0,-.2,hg+(n0-.5)*1.2);a*=1.-.30*foot;ao*=mix(.58,1.,smoothstep(-.05,1.15,H-p.y+(kind>.5?1.2:0.)));
  // stone plinth on the timber and rendered houses
  float pl=st<2.5&&h1(sd+3.)>.35?.75:st>2.5&&st<3.5?.45:.0;if(p.y<pl){vec2 q=p/vec2(.52,.26);q.x+=.5*mod(floor(q.y),2.)+.18*h1(floor(q.y)+sd);vec2 f=fract(q),e=smoothstep(vec2(0.),vec2(.07,.13),min(f,1.-f));float m=mix(.85,e.x*e.y,det);vec3 s0=mix(vec3(.30,.29,.28),vec3(.33,.27,.21),step(.6,h1(sd+31.)));if(hotel)s0*=.8;a=mix(vec3(.17,.165,.16),mix(s0,s0*1.4,h2(floor(q)+sd))*(.65+.7*texture2D(tNoise,p*.8).g),m);g=vec2(0.);gl=.03;}
  a=mix(a,vec3(.84,.88,.93),smoothstep(.55,.75,smoothstep(.55,-.15,hg)*.85+(texture2D(tNoise,p*vec2(.5,.8)+sd).g-.42)*1.3)*.9);
  // the wind blows from the north-west and leaves snow on the walls it meets: much while it snows, some rime afterwards
  float wv=max(dot(N,vec3(-.80,0.,-.60)),0.)*(.34+.66*uSnowing);if(wv>.05)a=mix(a,vec3(.84,.88,.93),smoothstep(.0,.30,wv*.66+(n0-.5)*.55+(streak-.5)*.65+(grain-.5)*.35-.34)*.88);
  if(N.y>.35)a=thaw(a,vec3(.15,.105,.085));
  N=normalize(N-T*g.x-vec3(0.,1.,0.)*g.y);
  float sh=sunShadow(vP,N);
  // ---- openings --------------------------------------------------------------------------------------------
  float fh=3.05,cwT=hotel?(h1(sd+5.)>.5?3.6:3.0):2.7,nx=max(1.,floor(W/cwT+.35)),cw=W/nx,on;vec3 lampc;vec2 c=vec2(floor(p.x/cw),floor(p.y/fh));vec2 q=vec2((p.x/cw-c.x-.5)*cw,p.y-c.y*fh),ce=vec2(0.,1.62),hf;float hid=h2(c+sd*17.),big=step(.55,h1(sd+7.));
  hf=hotel?vec2(cw*mix(.30,.40,big),mix(.68,.92,big)):vec2(min(cw*.36,mix(.62,.95,h2(vec2(c.x,sd)))),mix(.52,.68,big));if(hotel&&big>.5)ce.y=1.38;
  bool al=sd>400.;if(al)hf.x=min(hf.x,cw*.23);
  bool door=vS.w>.5&&vS.w<1.5&&c.y<.5&&abs(c.x-floor(nx*.5))<.5,has=vS.w<1.5&&(p.y>0.||c.y*fh+ce.y-hf.y-max(mix(vE.x,vE.y,(c.x+.1)/nx),mix(vE.x,vE.y,(c.x+.9)/nx))>.55)&&cw>1.3&&c.y*fh+ce.y+hf.y<H-.28;if(!hotel&&hid<.14)has=false;if(door){hf=vec2(min(cw*.42,hotel?1.35:.78),1.12);ce.y=1.12;has=p.y>0.;}
  if(kind>.5){ce=vec2(0.,0.);q=vec2(p.x-W*.5,p.y-H-.55);hf=vec2(.55,.42);has=vS.w<1.5&&W>6.;door=false;c=vec2(77.,9.);hid=h1(sd);}
  bool deep=has&&box2(q-ce,hf)<-px;/* wholly inside a window: nothing of the wall shows */vec3 col=vec3(0.);if(!deep)col=lit(a,N,vP,sh,wrap,ao);if(gl>.05&&!deep){vec3 R=reflect(-V,N);col+=envMap(R)*(.04+.4*pow(1.-clamp(dot(N,V),0.,1.),5.))*gl*2.;}
  on=step(hotel?.62:.45,h1(hid*31.+sd));/* every room has a lamp of its own */lampc=mix(vec3(1.,.56,.24),vec3(1.,.78,.54),h1(hid*5.3))*(.70+.55*h1(hid*9.1));
  if(uLit>.02&&vS.w>.5&&vS.w<1.5){/* lamp above the door */vec2 l=vec2(p.x-(floor(nx*.5)+.5)*cw,p.y-2.45);col+=a*vec3(1.,.66,.36)*uLit*ao*1.5/(1.+dot(l,l)*1.3);}
  if(has){vec2 o=q-ce;float s=box2(o,hf),tr=.085,inT=smoothstep(px,-px,s-tr);vec3 frm=hotel?mix(vec3(.10,.105,.11),vec3(.50,.51,.52),step(.5,h1(sd+11.))):mix(vec3(.72,.70,.66),vec3(.13,.085,.06),step(.45,h1(sd+11.)));
    // surround, sill with a ridge of snow, and the shadow it throws
    float sill=box2(o-vec2(0.,-hf.y-.075),vec2(hf.x+.13,.045));float shd=smoothstep(.0,-.22,o.y+hf.y+.12)*step(abs(o.x),hf.x+.12)*smoothstep(-.5,-.12,o.y+hf.y);col*=1.-.35*shd*(1.-step(.5,float(door)));
    vec3 fN=normalize(vN),fc=vec3(0.);if(inT>0.&&!deep)fc=lit(frm,fN,vP,sh,.1,ao);if(uLit>.02&&s>-px)col+=a*lampc*(uLit*on*.24*exp(-max(s,0.)*2.4)*smoothstep(0.,.55,cw*.5-abs(q.x))*(kind>.5?1.:smoothstep(-.15,.5,min(q.y,fh-q.y))));
    if(al&&!door&&kind<.5&&!deep){float sw=min(hf.x*.5,cw*.25-hf.x*.5-.10);float ss=box2(vec2(abs(o.x)-hf.x-.11-sw,o.y),vec2(sw,hf.y+.04));if(sw>.12&&ss<px+.10){vec3 pc=h1(sd+41.)<.36?vec3(.30,.040,.032):h1(sd+41.)<.70?vec3(.045,.115,.070):vec3(.17,.10,.06);float lv=fract(o.y/.075);col*=1.-.40*smoothstep(.10,.0,ss)*step(0.,ss);col=mix(col,lit(pc*(.78+.44*n0)*mix(.86,.62+.5*lv,det*step(ss,-.045)),normalize(vN+vec3(0.,.35*det*(lv-.4),0.)),vP,sh,.1,ao),smoothstep(px,-px,ss));}}
    col=mix(col,fc*(.86+.14*smoothstep(tr,.02,s)),inT);
    if(!door&&kind<.5&&!deep){float sn=smoothstep(px,-px,box2(o-vec2(0.,-hf.y+.02),vec2(hf.x+.11,.05+.035*texture2D(tNoise,vec2(p.x*.6,sd)).g)));float sm=smoothstep(px,-px,sill);if(sm>0.)col=mix(col,lit(frm*1.1,normalize(fN+vec3(0.,.5,0.)),vP,sh,.1,1.),sm);sn*=step(-hf.y-.04,o.y);if(hid<.78&&sn>0.)col=mix(col,lit(vec3(.86,.89,.94),normalize(fN+vec3(0.,.9,0.)),vP,sh,.2,1.),sn);}
    if(s<px){ // look through the opening: jambs, frame, glass, room
      vec3 vt=vec3(dot(V,T),V.y,max(dot(V,fN),.04));vec2 sl=vt.xy/vt.z;float rc=.13*smoothstep(120.,40.,d);vec2 r=o-sl*rc;float sr=box2(r,hf);
      if(sr>0.){vec2 t1=(abs(o)-hf)/min(abs(sl),vec2(1e3));vec3 jn=abs(r.x)-hf.x>abs(r.y)-hf.y?T*-sign(r.x):vec3(0.,-sign(r.y),0.);col=lit(jn.y>.5?vec3(.80,.84,.90):frm,jn,vP,sh*.35,.1,.62);}
      else{float fwM=.055,mu=hotel&&big<.5?hf.x*2./3.:hf.x;vec2 pn=vec2(floor((r.x+hf.x)/mu),0.);float mx=abs(fract((r.x+hf.x)/mu)-.5)*mu-mu*.5+.028;float trn=door?abs(r.y-hf.y+.38)-.03:1.;float fm=max(max(sr+fwM,mx),-trn);if(!hotel&&!door&&h1(sd+13.)>.55)fm=max(fm,.022-abs(r.y-.10));
        float k=smoothstep(-px,px,fm);float hp=h2(c*3.1+pn+sd);
        // room behind: walls, floor, ceiling, a back wall with furniture, curtains
        vec3 ro=vec3(r.x,r.y+ce.y,0.),rd=vec3(-sl,1.);vec3 hb=vec3(cw*.5-.05,fh,3.2+1.6*hid);vec2 tx=vec2((sign(rd.x)*hb.x-ro.x)/(abs(rd.x)<1e-4?1e-4:rd.x),((rd.y>0.?hb.y-.35:0.)-ro.y)/(abs(rd.y)<1e-4?1e-4:rd.y));float tz=hb.z,tm=clamp(min(tx.x,tx.y),.02,tz);vec3 hpnt=ro+rd*tm;
        vec3 wc=mix(vec3(.62,.55,.44),vec3(.58,.60,.60),h1(hid*7.));vec3 rm=tm==tx.y?(rd.y>0.?vec3(.66):vec3(.30,.19,.11)*(.8+.4*step(.5,fract(hpnt.x*3.)))):wc;if(tm==tz){vec2 b=hpnt.xy;float f1=box2(b-vec2(cw*.12*(hid-.5)*4.,.55),vec2(.75,.55)),f2=box2(b-vec2(-.35,1.65),vec2(.32,.24));rm=mix(rm,vec3(.20,.13,.09),step(f1,0.));rm=mix(rm,mix(vec3(.35,.12,.08),vec3(.10,.22,.30),h1(hid*3.)),step(f2,0.));}
        float fall=exp(-hpnt.z*.42);vec3 day=(uHor*.55+uZen*.3+uSunCol*.16)*(.10+.42*fall);
        float lum=max(uLit,.10*(1.-uNight))*on;vec3 room=rm*(day+lampc*lum*(1.9-.22*hpnt.z)+lampc*uNight*.03*step(.01,uLit));room+=lampc*lum*1.8*smoothstep(.34,.0,length(hpnt-vec3(0.,fh-.5,hb.z*.55)))*step(.01,uLit);
        float cu=.12+.55*hid*hid,cx=abs(ro.x-sl.x*.06),bl=step(.80,h1(hid*13.));if(!door){float fo=.78+.22*sin((ro.x-sl.x*.06)*46.+3.*sin(ro.y*1.2));vec3 cc=mix(vec3(.74,.71,.64),mix(vec3(.55,.42,.30),vec3(.42,.48,.52),h1(sd*3.)),.45*h1(sd+21.))*fo;vec3 cl=cc*(day*1.5+uSunCol*.10*sh+lampc*lum*.75);room=mix(room,cl,max(smoothstep(hf.x*(1.-cu)-px,hf.x*(1.-cu)+px,cx),bl*smoothstep(-.1-px,-.1+px,ro.y-ce.y+hf.y*(hid*1.6-.6))));}
        // the pane: each one sits at a slightly different angle, so reflections break from window to window
        float w1=texture2D(tNoise,r*.10+hp).r-.5,w2=texture2D(tNoise,r*.10+hp+.37).r-.5;vec3 gn=normalize(fN+T*((hp-.5)*.045+w1*.05)+vec3(0.,(h1(hp*9.)-.5)*.035+w2*.045,0.));vec3 R=reflect(-V,gn);if(dot(R,fN)<0.)R=reflect(R,fN);float cs=max(dot(gn,V),0.),F=.19+.81*pow(clamp(1.-cs,0.,1.),3.6);
        vec3 gla=mix(room*vec3(.82,.90,.88),envMap(R),F);float sp=max(dot(R,uSunDir),0.);gla+=uSunCol*sh*(pow(sp,700.)*.9+pow(sp,90.)*.22);gla=calm(gla,1.15);float fr=smoothstep(.16,.0,-sr-fwM)*smoothstep(-.1,-.9,r.y/hf.y)*.35*(1.-uNight*.5);gla=mix(gla,lit(vec3(.80,.85,.90),fN,vP,sh,.2,1.),fr*smoothstep(.35,.7,texture2D(tNoise,p*1.3).g));
        // contact shadow from the reveal, then the frame bars
        gla*=mix(.62,1.,smoothstep(0.,.20,hf.y-r.y));vec3 bar=lit(frm,fN,vP,sh*.8,.1,.82);if(door&&!hotel){float pnl=box2(r-vec2(0.,-.42),vec2(hf.x-.14,.52));if(r.y<.18){gla=lit(mix(vec3(.26,.14,.08),vec3(.10,.16,.15),h1(sd+17.))*(.75+.4*texture2D(tNoise,vec2(p.x*3.,p.y*.3)).g)*(1.-.35*smoothstep(.02,.0,abs(pnl))),fN,vP,sh*.8,.1,.85);if(mx>-.05)gla*=.8;}}
        col=mix(gla,bar,k);}
      col=mix(col,fc,smoothstep(-px,px,s)*.999);}
  }
  gl_FragColor=vec4(fog(col,vP),1.);}`;
export const houseMat=()=>mat({vertexShader:VERT,fragmentShader:FRAG,uniforms:{uLight:{value:0},uLVP:lightVP},vertexColors:true,side:THREE.DoubleSide});
export const houseShadow=()=>mat({vertexShader:VERT,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',uniforms:{uLight:{value:1},uLVP:lightVP},vertexColors:true,side:THREE.DoubleSide,colorWrite:false});
const WOODS=[[.40,.25,.15],[.27,.165,.11],[.47,.34,.22],[.20,.125,.09],[.34,.24,.17],[.17,.20,.19]],RENDER=[[.66,.62,.53],[.68,.67,.64],[.60,.50,.36],[.56,.42,.33],[.50,.54,.56],[.62,.60,.48]],STEEL=[[.20,.27,.34],[.38,.13,.10],[.17,.28,.23],[.46,.47,.47],[.30,.25,.21]],TILE=[[.56,.49,.40],[.42,.27,.20],[.62,.61,.58],[.36,.33,.31],[.58,.52,.46]],CONC=[[.48,.475,.455],[.54,.53,.50]],ROOF=[[.10,.11,.125],[.26,.075,.055],[.075,.14,.20],[.13,.10,.08],[.08,.17,.13]];
const SNOW=[.88,.91,.95],ALPS=new Set(['wengen','zermatt','verbier','chamonix','courchevel','avoriaz','alpedhuez','stanton','cortina']); // painted shutters, wood and render
export class HouseBuilder extends MB{
  constructor(){super();this.f=[];this.s=[];this.e=[];this.k=[3,0,0,0];this.g2=[0,0];}
  fill(f=[0,0,0,0]){while(this.s.length/4<this.p.length/3){this.f.push(...f);this.s.push(...this.k);this.e.push(0,0);}}
  as(kind,st=0,seed=0,flag=0){this.fill();this.k=[kind,st,seed,flag];return this;}
  // quad with explicit wall coordinates and optional smooth normals
  face(P,F,col,N){const k=this.p.length/3;let n=N;if(!n){const m=P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).normalize();n=P.map(()=>m);}this.fill();P.forEach((q,i)=>{this.p.push(q.x,q.y,q.z);this.n.push(n[i].x,n[i].y,n[i].z);this.c.push(...col);this.u.push(0,0);this.f.push(...F[i]);this.s.push(...this.k);this.e.push(...this.g2);});for(let i=2;i<P.length;i++)this.i.push(k,k+i-1,k+i);}
  geo(){this.fill();const g=super.geo();g.setAttribute('aF',new THREE.BufferAttribute(new Float32Array(this.f),4));g.setAttribute('aS',new THREE.BufferAttribute(new Float32Array(this.s),4));g.setAttribute('aE',new THREE.BufferAttribute(new Float32Array(this.e),2));return slim(g);}
  // bw x bd plan, walls H high standing on y=0 (lowest ground), dy = height of the highest ground, near = full detail, yOf(u,v) = ground at a point
  house({M,bw,bd,H,dy,seed,near,key,gnd}){
    const P=(x,y,z)=>V(x,y,z).applyMatrix4(M),big=bw*bd>420,hot=big||H-dy>10.5,r=k=>hs(seed,k),sd0=fr(seed*.6180339)*40,tw=key==='yangming'||key==='hehuan'||key==='jiangjun',alp=!hot&&ALPS.has(key);
    let st=hot?(r(1)<.5?3:r(1)<.75?1:5):key==='fuji'?(r(1)<.6?2:0):tw?(r(1)<.40?3:r(1)<.65?5:r(1)<.85?1:4):alp?(r(1)<.46?0:r(1)<.68?2:1):(r(1)<.38?0:r(1)<.62?2:r(1)<.85?1:4);const pal=[WOODS,RENDER,WOODS,TILE,STEEL,CONC][st],wc=pal[Math.floor(r(2)*pal.length)].map(v=>v*(.9+.2*r(3))),rc=ROOF[Math.floor(r(4)*ROOF.length)],sd=sd0+(alp?500:0),trim=r(5)<.5?[.14,.095,.07]:[.62,.60,.56],h=H-dy;
    // the entrance goes on the long side whose foot is nearest the snow surface
    const lx=bw>=bd,sides=[[0,1,bw,bd/2],[1,0,bd,bw/2],[0,-1,bw,bd/2],[-1,0,bd,bw/2]].map(([nx,nz,W,o])=>({nx,nz,W,o,g:gnd?gnd(nx*o*1.12,nz*o*1.12):0}));const front=sides.map((s,i)=>[Math.abs(s.g-dy)+(s.W>=Math.max(bw,bd)-.1?0:.6),i]).sort((a,b)=>a[0]-b[0])[0],door=near&&front[0]<1.4?front[1]:-1;
    sides.forEach((s,i)=>{const {nx,nz,W,o}=s,tx=nz,tz=-nx,q=(u,y)=>P(nx*o+tx*(u-W/2),y,nz*o+tz*(u-W/2)),y0=-1.5,n=V(nx,0,nz).transformDirection(M),N=[n,n,n,n];this.as(0,st,sd+i*3.7,i===door?1:0);const G=u=>gnd?gnd(nx*(o+.1)+tx*(u-W/2),nz*(o+.1)+tz*(u-W/2))-dy:0;this.g2=[G(0),G(W)];this.face([q(0,y0),q(W,y0),q(W,H),q(0,H)],[[0,y0-dy,W,h],[W,y0-dy,W,h],[W,h,W,h],[0,h,W,h]],wc,N);this.g2=[-99,-99];});
    if(near){this.as(3);const t=.14;for(const a of[-1,1])for(const c of[-1,1])this.box(a*bw/2,H/2-.6,c*bd/2,t,H+1,t,trim,0,0,M);} // corner boards
    if(big||(tw&&!hot&&r(6)<.45)||H-dy>14)this.flat({M,P,bw,bd,H,near,r,rc,wc,st,sd,h});else this.pitched({M,P,bw,bd,H,near,r,rc,wc,st,sd,h,dy,lx,trim,key});
    if(near){
      // entrance: canopy on posts, snow on top, two steps
      if(door>=0){const s=sides[door],cwT=st>2.5?(fr(Math.sin((sd+door*3.7+5)*127.1)*43758.5453)>.5?3.6:3):2.7,nx=Math.max(1,Math.floor(s.W/cwT+.35)),u=(Math.floor(nx*.5)+.5)*s.W/nx-s.W/2,A=(a,y,o)=>[s.nx*(s.o+o)+s.nz*(u+a),y,s.nz*(s.o+o)-s.nx*(u+a)],w=st>2.5?2.1:1.35,D=st>2.5?2.6:1.5,y=dy+2.62,Bx=(a,yy,o,W,Hh,Dd,c)=>{const p=A(a,yy,o);this.box(p[0],p[1],p[2],s.nx?Dd:W,Hh,s.nx?W:Dd,c,0,0,M);};
        (this.porch||=[]).push(P(...A(0,y-.2,D+.9)));this.as(3);Bx(0,y,D/2,w*2,.14,D,rc);Bx(0,y-.14,D-.08,w*2,.18,.10,trim);for(const a of[-1,1]){Bx(a*(w-.12),dy+1.2,D-.14,.14,2.75,.14,trim);Bx(a*(w-.12),y-.16,D/2,.10,.14,D,trim);}Bx(0,dy-.10,.55,w*1.7,.30,1.1,[.36,.35,.34]);
        this.as(2);const c=(a,yy,o)=>P(...A(a,yy,o)),n0=V(0,1,0),e=V(s.nx,.35,s.nz).transformDirection(M).normalize(),F=[0,0,0,0],G=[F,F,F,F],t=.34;this.face([c(-w-.03,y+t,.02),c(w+.03,y+t,.02),c(w+.02,y+t*.92,D-.12),c(-w-.02,y+t*.92,D-.12)],G,SNOW,[n0,n0,n0,n0]);this.face([c(-w-.02,y+t*.92,D-.12),c(w+.02,y+t*.92,D-.12),c(w+.05,y+.06,D+.07),c(-w-.05,y+.06,D+.07)],G,SNOW,[n0,n0,e,e]);for(const a of[-1,1])this.face([c(a*(w+.02),y+.05,.02),c(a*(w+.05),y+.05,D+.06),c(a*(w+.02),y+t*.92,D-.12),c(a*(w+.03),y+t,.02)],G,SNOW);}
      // balconies along the sunny long side of hotels
      if((hot&&r(7)<.6||alp&&r(7)<.55)&&h>5.2){/* on a chalet they run under the gable */const s=sides[(lx?0:1)^(hot?0:1)],fl=Math.min(9,Math.floor((h-1.2)/3.05));for(let f=1;f<fl;f++){const y=dy+f*3.05+.02,D=1.25,W=s.W-1.2,q=(u,yy,o)=>P(s.nx*(s.o+o)+s.nz*u,yy,s.nz*(s.o+o)-s.nx*u);this.as(3,0,0,1);const p=[s.nx*(s.o+D/2),y,s.nz*(s.o+D/2)];this.box(p[0],p[1],p[2],s.nx?D:W,.16,s.nx?W:D,st===5?[.46,.455,.44]:alp?trim:[.55,.53,.50],0,0,M);this.as(5);const R=(a,b)=>{const L=a[1]===b[1]?Math.abs(a[0]-b[0]):Math.abs(a[1]-b[1]);this.face([q(a[0],y+.08,a[1]),q(b[0],y+.08,b[1]),q(b[0],y+1.1,b[1]),q(a[0],y+1.1,a[1])],[[0,0,L,1.02],[L,0,L,1.02],[L,1.02,L,1.02],[0,1.02,L,1.02]],trim);};R([-W/2,D],[W/2,D]);R([-W/2,0],[-W/2,D]);R([W/2,0],[W/2,D]);}}
      // down-pipes and a flue
      this.as(3);for(const a of[-1,1])this.cyl(P(a*(bw/2-.35),-1,bd/2+.09),P(a*(bw/2-.35),H-.15,bd/2+.09),.05,.05,trim,6);
    }
  }
  flat({M,P,bw,bd,H,near,r,rc,wc,st,sd,h}){const X=bw/2+.18,Z=bd/2+.18,p=.55;this.as(3);for(const s of[-1,1]){this.box(0,H+p/2-.12,s*(Z-.14),X*2,p+.24,.28,rc,0,0,M);this.box(s*(X-.14),H+p/2-.12,0,.28,p+.24,Z*2-.56,rc,0,0,M);}
    this.as(2);const F=[0,0,0,0],G=[F,F,F,F],U=V(0,1,0),up=[U,U,U,U],y=H+p*.75,k=.9;this.face([P(-X+.28,y,-Z+.28),P(X-.28,y,-Z+.28),P(X-.28,y,Z-.28),P(-X+.28,y,Z-.28)],G,SNOW,up);
    for(const [a,b] of[[[-X,-Z],[X,-Z]],[[X,-Z],[X,Z]],[[X,Z],[-X,Z]],[[-X,Z],[-X,-Z]]]){const ins=(q,m)=>[q[0]-Math.sign(q[0])*m,q[1]-Math.sign(q[1])*m],o=V((a[0]+b[0])/2/X,0,(a[1]+b[1])/2/Z).normalize().transformDirection(M),L=[[-.03,p-.02,V().copy(o)],[-.02,p+.13,V().copy(o).multiplyScalar(.8).add(V(0,.6,0)).normalize()],[.10,p+.20,U],[.30,p+.06,U]];for(let i=0;i<3;i++){const A=L[i],B=L[i+1],q=(e,l)=>{const t=ins(e,l[0]);return P(t[0],H+l[1],t[1]);};this.face([q(a,A),q(b,A),q(b,B),q(a,B)],G,SNOW,[A[2],A[2],B[2],B[2]]);}}
    if(!near&&bw*bd<900)return;const n=1+Math.floor(r(20)*3);for(let i=0;i<n;i++){const w=2+3*r(21+i),d=2+2.5*r(31+i),hh=1.3+1.5*r(41+i),x=(r(51+i)-.5)*(bw-w-3),z=(r(61+i)-.5)*(bd-d-3);if(Math.abs(x)+w/2>bw/2-1||Math.abs(z)+d/2>bd/2-1)continue;this.as(3);this.box(x,H+hh/2,z,w,hh,d,i%2?[.50,.51,.52]:wc,0,0,M);this.as(2);this.box(x,H+hh+.16,z,w+.12,.34,d+.12,SNOW,0,1,M);}}
  pitched({M,P,bw,bd,H,near,r,rc,wc,st,sd,h,dy,lx,trim,key}){
    const L=(lx?bw:bd)/2+.75,S=(lx?bd:bw)/2+.85,sl=.46+.30*r(8),rh=Math.min(S*sl,7),y0=H-.32,Q=(l,y,s)=>lx?P(l,y,s):P(s,y,l),dir=(l,y,s)=>(lx?V(l,y,s):V(s,y,l)).transformDirection(M).normalize(),F=[0,0,0,0],G=[F,F,F,F],line=s=>y0+rh*(1-Math.abs(s)/S);
    // gable walls
    const wL=L-.75,wS=S-.85,W=wS*2,top=line(0)-.05,yw=line(wS)-.05;for(const l of[-1,1]){this.as(1,st,sd+l*2.3,rh>2.1&&near?0:2);const n=dir(l,0,0),u=s=>lx?(l>0?wS-s:s+wS):(l>0?s+wS:wS-s);this.face([Q(l*wL,H-.6,-wS),Q(l*wL,H-.6,wS),Q(l*wL,yw,wS),Q(l*wL,top,0),Q(l*wL,yw,-wS)],[[u(-wS),h-.6,W,h],[u(wS),h-.6,W,h],[u(wS),h+yw-H,W,h],[u(0),h+top-H,W,h],[u(-wS),h+yw-H,W,h]],wc,[n,n,n,n,n]);}
    // sheet-metal deck, its soffit, fascia and barge boards
    const len=Math.hypot(S,rh);for(const s of[-1,1]){this.as(7);this.face([Q(-L,y0+.14,s*S),Q(L,y0+.14,s*S),Q(L,y0+rh+.14,0),Q(-L,y0+rh+.14,0)],[[0,0,L*2,len],[L*2,0,L*2,len],[L*2,len,L*2,len],[0,len,L*2,len]],rc);this.as(3);this.face([Q(-L,y0,s*S),Q(L,y0,s*S),Q(L,y0+rh,0),Q(-L,y0+rh,0)],G,trim.map(v=>v*.8));this.face([Q(-L,y0-.03,s*S),Q(L,y0-.03,s*S),Q(L,y0+.16,s*S),Q(-L,y0+.16,s*S)],G,rc.map(v=>v*1.3+.02));for(const l of[-1,1])this.face([Q(l*L,y0-.10,s*S),Q(l*L,y0+.18,s*S),Q(l*L,y0+rh+.18,0),Q(l*L,y0+rh-.10,0)],G,trim);
      if(near&&st!==4)for(let i=0,n=Math.max(2,Math.round(L*2/1.1));i<=n;i++){const l=-L+.12+(L*2-.24)*i/n,a=Q(l,line(S-.02)-.07,s*(S-.02)),b=Q(l,line(S*.80)-.07,s*S*.80);this.cyl(a,b,.055,.055,trim,4,0,0,false);}}
    // the snow blanket: rounded lip at the eaves, soft ridge, thickness wandering along the house
    const th=(key==='yangming'?.24:key==='fuji'?.28:.42)+.34*r(9),ns=near?Math.max(5,Math.round(L*2/1.6)):1,prof=[[1.005,.10],[1.022,.10+th*.45],[1.0,.12+th*.86],[.955,.12+th*1.04],[.62,.13+th*1.10],[.22,.12+th*1.06],[.07,.10+th*.93]],C=[...prof.map(([a,b])=>[a*S,b]),[0,.08+th*.86],...prof.slice().reverse().map(([a,b])=>[-a*S,b])],rows=[];this.as(2);
    for(let i=0;i<=ns;i++){const e=(i===0?-1:i===ns?1:0),l=-L-.05+(L*2+.1)*i/ns,wob=near?.84+.32*hs(i+sd,3):1,ey=e&&near?.80:1,sag=near?.10*(hs(i+sd,7)-.4):0;rows.push(C.map(([s,b],j)=>{const lip=j<3||j>C.length-4;return [l,line(Math.min(Math.abs(s),S))+(j===0||j===C.length-1?b:.10+(b-.10)*wob*ey),s+(lip?Math.sign(s)*sag:0)];}));}
    const m=C.length,vN=(i,j)=>{const R=rows[i],a=R[Math.max(0,j-1)],b=R[Math.min(m-1,j+1)],q0=rows[Math.max(0,i-1)][j],q1=rows[Math.min(ns,i+1)][j];const ty=b[1]-a[1],tz=b[2]-a[2],dl=(q1[1]-q0[1])/((q1[0]-q0[0])||1);const n=V(0,-tz,ty);if(n.y<0&&j>1&&j<m-2)n.multiplyScalar(-1);if((j<=1||j>=m-2)&&Math.sign(n.z)!==Math.sign(R[j][2]))n.multiplyScalar(-1);n.normalize();return dir(-dl*n.y,n.y,n.z);};
    for(let i=0;i<ns;i++)for(let j=0;j<m-1;j++){const a=rows[i][j],b=rows[i+1][j],c=rows[i+1][j+1],e=rows[i][j+1];this.face([Q(...a),Q(...b),Q(...c),Q(...e)],G,SNOW,[vN(i,j),vN(i+1,j),vN(i+1,j+1),vN(i,j+1)]);}
    for(const i of[0,ns]){const R=rows[i],l=R[0][0],n=dir(Math.sign(l),.12,0);for(let j=0;j<m-1;j++){const a=R[j],b=R[j+1];this.face([Q(l,line(Math.min(S,Math.abs(a[2])))+.08,a[2]),Q(...a),Q(...b),Q(l,line(Math.min(S,Math.abs(b[2])))+.08,b[2])],G,SNOW,[n,n,n,n]);}}
    if(!near)return;
    // icicles in clusters along the eaves
    if(key!=='yangming'){this.as(4);for(const s of[-1,1])for(let x=-L+.2,i=0;x<L-.2;x+=.16+.30*hs(i+sd,s+21),i++){const c=hs(Math.floor(x/1.3)+sd,s+5);if(c<.45)continue;const q=.10+.75*Math.pow(hs(i+sd,s+31),2.2)*(c*1.3);this.cyl(Q(x,y0+.08,s*(S+.01)),Q(x,y0-q,s*(S+.01)),.028,.003,[.7,.8,.88],5,0,0,false);}}
    // chimney or flue
    const l=(r(10)-.5)*L*1.1,s=(r(11)<.5?-1:1)*S*.32,yb=line(s);if(r(12)<.55&&(st===0||st===1||st===2)){this.as(6);const T=yb+1.5+.6*r(13),c=(lx?V(l,0,s):V(s,0,l));this.box(c.x,(yb+T)/2-.3,c.z,.75,T-yb+.6,.75,[.42,.20,.14],0,0,M);this.as(3);this.box(c.x,T+.05,c.z,.92,.12,.92,[.40,.39,.37],0,0,M);this.as(2);this.box(c.x,T+.24,c.z,.86,.28,.86,SNOW,0,1,M);}else{this.as(3);this.cyl(Q(l,yb-.2,s),Q(l,yb+1.55,s),.11,.11,[.42,.43,.45],10);this.cyl(Q(l,yb+1.62,s),Q(l,yb+1.75,s),.22,.05,[.42,.43,.45],10);}
  }
}
