// CDLOD terrain (instanced quadtree tiles, geomorphing) with the snow material.
import * as THREE from 'three';
import {U,COMMON,SURF,LIGHT,FEAT,mat} from './glsl.js';
import {RELIEF,FAR} from './snowmap.js';
import {RUBBLE} from './rubble.js';
import {DET} from './farland.js';
import {ICE} from './ice.js';
// the snow makes room for the skis: a groove under each of them, with the pushed-out snow banked up beside it.
// A = middle of the running surface and half length, B = direction, rise along it, half width, C = rise across, depth, 0..1 pressed in
const SKIS=/*glsl*/`
#ifdef VERTEX_LOD
#define NOI(p,s) textureLod(tNoise,(p)/(s),0.)
#else
#define NOI(p,s) TG((p)/(s),s)
#endif
uniform vec4 uSkA[2],uSkB[2];uniform vec3 uSkC[2];
vec2 groove(int i,vec2 p,out vec2 sq){vec2 k=p-uSkA[i].xz,b=uSkB[i].xy;sq=vec2(dot(k,b),k.y*b.x-k.x*b.y);float n=NOI(p,1.9).g-.5,d=length(vec2(max(0.,abs(sq.x)-uSkA[i].w),max(0.,abs(sq.y)-uSkB[i].w)))+n*.05;return vec2(1.-smoothstep(.0,.12,d),smoothstep(.08,.18,d)*smoothstep(.50,.20,d)*(.32+n*.9))*uSkC[i].z;}
float skiH(vec2 p,float h){if(uSkC[0].z+uSkC[1].z<.01||max(abs(p.x-uSkA[0].x),abs(p.y-uSkA[0].z))>3.)return h;float m=0.,b=0.;for(int i=0;i<2;i++){vec2 q,g=groove(i,p,q);h=mix(h,min(h,uSkA[i].y+uSkB[i].z*q.x+uSkC[i].x*q.y-.014),g.x);m=max(m,g.x);b=max(b,g.y*uSkC[i].y);}return h+b*(1.-m);}
float skiD(vec2 p){float m=0.,b=0.,k=0.;for(int i=0;i<2;i++){vec2 q,g=groove(i,p,q);k=max(k,g.x*(uSkC[i].y+.010));m=max(m,g.x);b=max(b,g.y*uSkC[i].y);}return b*(1.-m)-k;}`;
const VERT=/*glsl*/`
#define VERTEX_LOD
${COMMON}${SURF}${FEAT}${SKIS}
uniform float uGeo;uniform sampler2D tTrk0;uniform vec4 uTrk0;
uniform sampler2D tDet;
attribute vec4 aNode; uniform float uSeg,uMin,uK,uFine;uniform vec3 uFoc; uniform float uAgl,uForestV; uniform vec2 uHoleV; uniform vec4 uPk; uniform vec3 uPkL; varying vec3 vP; varying float vD;
void main(){
  vec2 g=position.xz; float st=aNode.z/uSeg; vec2 p=aNode.xy+g*st; float d=length(vec3(p.x-uCam.x,uAgl,p.y-uCam.z));
  float end=uK*2.*aNode.z,k=clamp((d-end*.78)/(end*.2),0.,1.);if(uFine>.5&&aNode.z<21.){end=uFoc.z*2.*aNode.z;k=clamp((length(p-uFoc.xy)-end*.78)/(end*.2),0.,1.);} g-=fract(g*.5)*2.*k; p=aNode.xy+g*st; p=clamp(p,-uHalf,uHalf);
  float h; if(d<700.)h=hCubic(p); else h=hLin(p);
  #ifdef CORE
  if(d<260.){vec2 q=guv(p);vec4 m=texture2D(tM1,q);float sd=texture2D(tSd,q).r;float lk=smoothstep(.1,.6,texture2D(tM2,q).g);float gm=grm(p).x,gr=clamp(gm,0.,1.),gu=clamp(-gm,0.,1.);m.b*=1.-gr;float un=max(m.a,clamp(-sd/6.,0.,1.))*(1.-lk)*(1.-gr);float wk=(1.-gr)*wildK(sd,m.a)*(1.-max(texture2D(tM2,q).g,texture2D(tM2,q).b));h+=((m.b*moguls(p)+un*pillow(p))*near(p,.20)+wk*wild(p)*near(p,.85))*smoothstep(260.,170.,d);if(uWear>.02){float hk=heapK(sd,m,length(textureLod(tSlope,q,0.).rg))*(1.-gr)*(1.-uGeo*smoothstep(.10,.34,texture2D(tM2,q).a));if(hk>.002)h+=hk*heaps(p)*near(p,.38)*smoothstep(260.,170.,d);} if(d<110.)h+=(1.-lk)*(1.-gr)*(1.+.8*gu)*chop(p)*mix(.55*mix(.42,1.,max(uPow*.4,smoothstep(0.,.45,uCord))),1.,un)*smoothstep(-3.,1.,sd+3.)*smoothstep(110.,60.,d)*near(p,0.)*(1.-m.r);}
  if(d<700.)h+=feat(p,0.).r;
  if(uFine>.5&&d<14.&&length(p-uFoc.xy)<14.){vec2 u=(p-uTrk0.xy)/uTrk0.z;if(max(abs(u.x),abs(u.y))<.48){/* averaged over the spacing of the mesh: a steep wall crossing the grid at an angle would show teeth */float t=0.,e=max(st*.9,.045+.012*d)/uTrk0.z;u+=.5;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)t+=textureLod(tTrk0,u+vec2(i,j)*e,0.).r*(i==0?2.:1.)*(j==0?2.:1.);h+=t/16.*smoothstep(14.,8.,d)*(1.-uGeo*smoothstep(.10,.34,texture2D(tM2,guv(p)).a));}h=skiH(p,h);}
  // under the terrain park this mesh drops away; the park draws its own surface
  if(uPkL.z>.5){vec2 k=p-uPk.xy;float s=dot(k,uPk.zw),t=abs(k.y*uPk.z-k.x*uPk.w),in_=st*1.5+.6;if(s>in_&&s<uPkL.x-in_&&t<uPkL.y-in_)h-=9.;}
  #endif
  #ifndef CORE
  /* ribs and gullies stand out against the sky */vec2 hq=guv(p);float A=smoothstep(.0,900.,max(abs(p.x)-uHoleV.x,abs(p.y)-uHoleV.y))*mix(.45,1.,smoothstep(uForestV-300.,uForestV+350.,h));h+=A*(textureLod(tDet,hq,max(0.,log2(d*CRAG/3600.))).a-.5)*2.*RISE;
  #endif
  vP=vec3(p.x,h,p.y); vD=d; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`;
// terrain park surface: vertices carry the finished height and slope
export const VERT_PARK=/*glsl*/`
#define VERTEX_LOD
${COMMON}${SURF}
attribute vec2 aSl;attribute float aPt;varying vec3 vP;varying float vD,vPt;varying vec2 vSl;
void main(){vec2 p=position.xz;float h=position.y,d=length(position-uCam);if(d<110.)h+=chop(p)*.55*smoothstep(110.,60.,d)*near(p,0.);vP=vec3(p.x,h,p.y);vD=d;vSl=aSl;vPt=aPt;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
export const FRAG=/*glsl*/`
${COMMON}${SURF}${LIGHT}${FEAT}${ICE}
#if defined(GEO)||defined(MARB)
${RUBBLE}
#endif
#ifdef CORE
${SKIS}${RELIEF}
#endif
#ifdef PARK
varying vec2 vSl;varying float vPt;
#endif
varying vec3 vP; varying float vD; uniform sampler2D tCover,tTrk0,tTrk1,tDet; uniform vec4 uHole,uTrk0,uTrk1; uniform float uForestEl,uSnowEl,uGeo,uSnowC,uCliff,uLava,uCtr;uniform vec4 uGap[6];uniform vec3 uMarb;uniform vec4 uWood;
float rg(float g){return 1.-min(1.,abs(g-.5)*4.6);}
// ribs and gullies: noise stretched down the fall line on each vertical face
float ribs(float u,float y,float o,vec2 a,vec2 b){vec2 q=vec2(u,y*.30);a.y*=.30;b.y*=.30;return rg(textureGrad(tNoise,q/1900.+o,a/1900.,b/1900.).g)*.44+rg(textureGrad(tNoise,q/640.+o*2.,a/640.,b/640.).g)*.33+rg(textureGrad(tNoise,q/210.-o,a/210.,b/210.).g)*.23;}
float ribF(vec2 p,float y,float w,float k){float a=0.,b=0.;if(w<1.)a=ribs(p.x,y,.13,gX.xy/k,gY.xy/k);if(w>0.)b=ribs(p.y,y,.57,gX.zy/k,gY.zy/k);return mix(a,b,w);}
// marble and gneiss of 太魯閣: folded bands of white and grey, dark seams between them, streaks of water down the wall. r gets the relief of the joints
vec3 marble(float y,vec2 p,float a,float b,float d,out vec3 r){vec2 u=vec2(p.x+p.y,y);float s=y+dot(p,vec2(.31,-.22))+(texture2D(tNoise,vec2(u.x,y*1.3)/610.).r-.5)*150.+(texture2D(tNoise,vec2(u.x,y)/170.).g-.5)*24.+(b-.5)*1.6,B=texture2D(tNoise,vec2(s/260.,.31+p.x/7000.)).g,C=texture2D(tNoise,vec2(s/41.,.77+p.y/5000.)).g,g=texture2D(tNoise,p/1300.).r;
 vec3 c=mix(vec3(.145,.15,.155),vec3(.43,.43,.415),smoothstep(.36,.56,B));c=mix(c,vec3(.66,.65,.62),smoothstep(.55,.68,B)*.85);c=mix(c,vec3(.185,.21,.19),smoothstep(.56,.66,g)*.6);c*=.62+.76*C;
 float w=smoothstep(.56,.74,texture2D(tNoise,vec2(u.x,y*.07)/57.).g),o=texture2D(tNoise,vec2(u.x*.8+31.,y*.16)/143.).g;c*=1.-.52*w;c=mix(c,c*vec3(1.30,1.0,.68),smoothstep(.55,.70,o)*.7);
 r=vec3(0.);float k=smoothstep(700.,120.,d);if(k>.01){vec2 q=vec2(u.x,y*.8)/38.;float h=texture2D(tNoise,q).g,x=texture2D(tNoise,q+vec2(.012,0.)).g-h,v=texture2D(tNoise,q+vec2(0.,.012)).g-h;r=vec3(x,v,0.)*7.*k;c*=1.-.45*smoothstep(.45,.33,h)*k;c*=mix(1.,.72+.56*h,k);
  float n=smoothstep(110.,15.,d)*0.;if(n>.01){q=vec2(u.x,y)/8.3;h=texture2D(tNoise,q).g;x=texture2D(tNoise,q+vec2(.02,0.)).g-h;v=texture2D(tNoise,q+vec2(0.,.02)).g-h;r.xy+=vec2(x,v)*3.2*n;c*=mix(1.,.66+.68*h,n);float t=texture2D(tNoise,vec2(s/9.,.13+u.x/900.)).g;c*=mix(1.,.62+.76*t,n);r.y+=(t-.5)*.5*n;}}
 return c;}
float trk(sampler2D t,vec4 w,vec2 p){return textureLod(t,(p-w.xy)/w.z+.5,0.).r;}
void main(){
  vec2 p=vP.xz;gX=dFdx(vP);gY=dFdy(vP);
  #ifndef CORE
  if(abs(p.x-uHole.x)<uHole.z&&abs(p.y-uHole.y)<uHole.w) discard;
  #endif
  vec2 q=guv(p); vec4 s4=texture2D(tSlope,q); vec2 sl=s4.rg;
  #ifdef PARK
  sl=vSl;
  #endif
  vec3 N=normalize(vec3(-sl.x,1.,-sl.y)); float steep=length(sl);
  float d=length(vP-uCam); vec3 V=(uCam-vP)/d;
  #if defined(CORE)&&!defined(PARK)
  vec4 fx=d<1500.?feat(p,log2(max(1.,d*.009))):vec4(0.);sl+=fx.yz;N=normalize(vec3(-sl.x,1.,-sl.y));
  #else
  vec4 fx=vec4(0.);
  #endif
  vec4 nA=texture2D(tNoise,p/610.),nB=texture2D(tNoise,p/83.+.37);
  vec3 snow=vec3(.86,.885,.92); vec3 alb=snow; float ao=1.,spark=1.,tree=0.,rough=1.;
  #ifdef CORE
  vec4 m1=texture2D(tM1,q),m2=texture2D(tM2,q); float sd=s4.b;vec2 gm=grm(p);float gr=clamp(gm.x,0.,1.),gu=clamp(-gm.x,0.,1.);m1.b*=1.-gr;
  // ice, with a shore that is not drawn with a ruler; on it nothing of the snow below needs to be worked out
  float wat=smoothstep(.45,.62,m2.g+(nB.g-.5)*.5*smoothstep(.02,.4,m2.g))*smoothstep(.02,.0,steep-.12);bool snw=wat<.99;
  float on=smoothstep(-1.5,1.5,sd), un=max(m1.a,clamp(-sd/6.,0.,1.))*(1.-smoothstep(.1,.6,m2.g))*(1.-gr),gro=(1.-wat)*on*(1.-m1.a)*(1.-m1.b*.8)*(1.-smoothstep(.04,.16,length(fx.yz)));ao*=1.-.30*smoothstep(.02,-.26,fx.x);
  // relief: drifts, bumps, heaps, chatter and wind crust, painted beforehand by snowmap.js. Less of it right at the skis and on fresh corduroy
  float vm=max(max(abs(p.x-uCam.x),abs(p.y-uCam.z)),abs(vP.y-uCam.y));vec4 rl=vec4(0.,0.,1.,1.);if(snw)rl=relief(p,vm);
  float rk0=near(p,.75)*(1.-.88*gr)*(1.+.6*gu);
  #ifdef PARK
  rk0*=1.-.85*smoothstep(.7,1.8,steep);
  #endif
  N+=vec3(rl.x,0.,rl.y)*rk0;ao*=mix(rl.z,1.,.8*gr);alb*=rl.w;
  // groomer passes and corduroy follow the run edge
  gro=mix(gro*(1.-gu),1.,gr);float la=textureLod(tLat,q,0.).r;if(gr>.3)la=gm.y;float px=max(fwidth(la),1e-4),crisp=1.-smoothstep(0.,.45,uCord);gro*=1.-uPow*(1.-gr);
  if(gro>.004){vec2 lg=gr>.3?vec2(grm(p+vec2(.3,0.)).y-la,grm(p+vec2(0.,.3)).y-la)/.3:vec2(textureLod(tLat,guv(p+vec2(2.,0.)),0.).r-la,textureLod(tLat,guv(p+vec2(0.,2.)),0.).r-la)*.5;float lk=length(lg); vec3 T=vec3(lg.x,0.,lg.y)/max(lk,.2); float okd=smoothstep(.6,.85,lk)*smoothstep(1.6,1.2,lk); gro*=okd;
  if(px<1.6){float c1=gro*smoothstep(.030,.009,px)*(1.-.5*uSnowing);/* falling snow fills it up */ float ph=la*70.; /* how much of the corduroy is left */ float skied=max(gr,smoothstep(.50,.66,TG(p/37.+nA.rg*.3,37.).g*.6+nA.g*.45-(uCord-.45)*.62)); N+=T*sin(ph)*(.075+max(.085*gr,.075*crisp))*c1*skied; ao*=1.-.20*uFlat*c1*skied*(.5-.5*cos(ph));
  float pass=abs(fract(la/4.6)-.5)*2.; float seam=smoothstep(1.-.05-px*.35,1.,pass)*gro*smoothstep(1.6,.2,px)*skied; alb*=1.-.02*seam; N+=T*seam*.03;}}
  // loose crumbs thrown up by edges
  if(d<38.&&snw){float cl=smoothstep(.50,.72,TG(p/9.+.2,9.).g)*smoothstep(38.,8.,d);if(cl>.01){float g=TG(p/2.3,2.3).b,g1=TG((p+vec2(.012,0.))/2.3,2.3).b,g2=TG((p+vec2(0.,.012))/2.3,2.3).b;N+=vec3(smoothstep(.55,.8,g)-smoothstep(.55,.8,g1),0.,smoothstep(.55,.8,g)-smoothstep(.55,.8,g2))*cl*.18;ao*=1.-.11*uFlat*cl*(smoothstep(.46,.60,g)-smoothstep(.60,.74,g));alb*=1.+.05*uFlat*cl*smoothstep(.62,.76,g);}}
  float nfz=smoothstep(170.,15.,d)*(1.-.65*max(gr,crisp*gro)); vec2 wp=vec2(p.x*.42+p.y*.91,(-p.x*.91+p.y*.42)*.30);
  if(d<170.&&snw){N+=(nz(p,3.1,.42)*(.35+.65*un)+nz(wp,9.,.75)*(.20+.80*un))*nfz; if(d<45.)N+=nz(p,.93,.20)*smoothstep(45.,5.,d);}
  alb=mix(alb,alb*vec3(.90,.95,1.02),smoothstep(.55,.75,nB.g)*on*(.6-.5*uFlat));
  if(un>.02){float fw=smoothstep(${(FAR*.75).toFixed(1)},${FAR.toFixed(1)},vm);if(fw>0.)N+=nz(p,31.,1.1)*(un*(1.-m1.r)*fw);}
  // grey weather: no shadows; what the eye finds is soft and wide: shallow swells and drifts, a little cooler where they are low, and hardly any grain right at the skis
  if(uFlat>.5&&d<260.&&snw){float w=smoothstep(260.,25.,d)*(1.-.35*max(gr,crisp*gro)),g1=TG(p/5.3+.2,5.3).g-.5,g2=TG(vec2(p.x*.8+p.y*.6,(p.y*.8-p.x*.6)*.42)/19.,19.).g-.5,g3=d<14.?(TG(p/1.9,1.9).b-.5)*smoothstep(14.,2.,d):0.,h=(g1*.50+g2*1.10+g3*.16)*w;alb*=1.+vec3(.21,.18,.135)*h;}
  // player tracks
  vec2 w0=abs(p-uTrk0.xy)/uTrk0.z,w1=abs(p-uTrk1.xy)/uTrk1.z; float tk=0.;
  float dye=0.;
  // four diagonal taps give height and slope together: no stair-stepping along slanted tracks
  {float k0=1.-smoothstep(.42,.49,max(w0.x,w0.y)),k1=(1.-smoothstep(.40,.49,max(w1.x,w1.y)))*(1.-k0);
  if(k0>0.){float e=uTrk0.z/2048.*.9;float a=trk(tTrk0,uTrk0,p+vec2(e,e)),b=trk(tTrk0,uTrk0,p+vec2(e,-e)),c=trk(tTrk0,uTrk0,p+vec2(-e,e)),q=trk(tTrk0,uTrk0,p-vec2(e,e));tk+=(a+b+c+q)*.25*k0;N-=vec3(a+b-c-q,0.,a+c-b-q)/(4.*e)*.85*k0;dye=textureLod(tTrk0,(p-uTrk0.xy)/uTrk0.z+.5,0.).g*k0;}
  if(k1>0.){float e=uTrk1.z/2048.*.9;float a=trk(tTrk1,uTrk1,p+vec2(e,e)),b=trk(tTrk1,uTrk1,p+vec2(e,-e)),c=trk(tTrk1,uTrk1,p+vec2(-e,e)),q=trk(tTrk1,uTrk1,p-vec2(e,e));tk+=(a+b+c+q)*.25*k1;N-=vec3(a+b-c-q,0.,a+c-b-q)/(4.*e)*.85*k1;dye+=textureLod(tTrk1,(p-uTrk1.xy)/uTrk1.z+.5,0.).g*k1;}}
  #if defined(CORE)&&!defined(PARK)
  if(uSkC[0].z+uSkC[1].z>.01&&max(abs(p.x-uSkA[0].x),abs(p.y-uSkA[0].z))<3.){float e=.022,a=skiD(p);N-=vec3(skiD(p+vec2(e,0.))-a,0.,skiD(p+vec2(0.,e))-a)/e*.80;tk=min(tk,0.)+a;}
  #endif
  float cut=smoothstep(.001,.012,abs(tk));ao*=1.-clamp(-tk*(3.2+2.6*uFlat),0.,.45-.07*uFlat)*(1.-wat);
  tree=m1.r; ao*=1.-.42*tree*smoothstep(.1,.7,tree);
  float road=smoothstep(.35,.7,m2.r); alb=mix(alb,vec3(.50,.52,.55)*(.85+.3*nB.g),road*.8); spark*=1.-road;
  Ice ic;ic.gl=ic.sc=ic.sn=0.;ic.N=vec3(0.,1.,0.);ic.alb=alb;if(wat>.004){ic=ice(p,m2.g,d,nA,nB);/* skis leave fine white lines */if(cut>0.){cut*=.25+.9*smoothstep(.42,.66,TG(p/.83,.83).b);ic.sc=max(ic.sc,cut*.7);ic.alb=mix(ic.alb,vec3(.66,.75,.80),cut*.34*(1.-ic.sn));}alb=mix(alb,ic.alb,wat);N=mix(normalize(N),ic.N,wat);ao=mix(ao,1.,wat);spark*=1.-wat*(1.-.6*ic.sn);}
  float bare=0.;
  #if defined(CORE)&&!defined(GEO)
  // below the snow line the valley is brown grass
  if(uSnowC>0.){float gn=TG(p/47.,47.).g*.6+TG(p/11.,11.).g*.4,ns=1.-smoothstep(uSnowC-130.,uSnowC+130.,vP.y+nA.r*200.-100.);
  // a winter without snow: only what was made for the runs is left, and it has holes
  if(uThaw>.5){float k=smoothstep(10.4,11.4,sd+(TG(p/13.,13.).g-.5)*2.6+(nB.g-.5)*.8);for(int i=0;i<6;i++){vec2 q=p-uGap[i].xy;k*=max(smoothstep(.90,1.06,abs(dot(q,uGap[i].zw))+(nB.r-.5)*.22),step(1600.,dot(q,q)));}ns*=1.-k;}
  alb=mix(alb,mix(vec3(.13,.115,.07),vec3(.07,.10,.045),smoothstep(.35,.62,gn))*(.7+.6*nB.g),ns*(1.-road*.7)*(1.-wat));spark*=1.-ns;}
  #endif
  #ifdef GEO
  {float gn=texture2D(tNoise,p/47.).g*.6+texture2D(tNoise,p/11.).g*.4;
   // silvergrass stubble through the snow, and green hills below the snow line
   alb=mix(alb,vec3(.40,.31,.19),m1.g*smoothstep(.535-.13*m1.g,.58-.13*m1.g,gn)*min(.10+d*.006,.86)*(1.-on)*(1.-wat)); spark*=1.-m1.g*.4*(1.-on);
   float ns=1.-smoothstep(uSnowC-120.,uSnowC+130.,vP.y+nA.r*200.-100.); alb=mix(alb,mix(vec3(.15,.14,.07),vec3(.075,.115,.045),smoothstep(.35,.62,gn)),ns*(1.-road*.7)*(1.-wat)); spark*=1.-ns;
   // hot ground: no snow, pale clay and ochre rock, sulphur yellow around the vents
   if(m2.a>.03&&d<2600.){vec3 G0=normalize(vec3(-sl.x,1.,-sl.y)),W=rubW(G0);float t0=0.,t1=0.,t2=0.,k0=smoothstep(60.,12.,d),k1=smoothstep(520.,130.,d),k2=smoothstep(90.,380.,d);vec4 r1=rub(vP,W,19.,t1),r0=k0>.0?rub(vP,W,5.3,t0):vec4(0.),r2=k2>.0?rub(vP,W,96.,t2):vec4(0.);
    float hot=smoothstep(.55,.95,m2.a);bare=smoothstep(.12,.34,m2.a+(gn-.5)*.34+(r1.w-.6)*.18)*(1.-on*.85);
    if(bare>.01){float n=nB.r*.50+TG(p/29.+.6,29.).g*.50;
     // rain has cut the slope into rills: fine washed soil in some places, bare heaps of stone in others
     vec2 fl=sl/max(steep,.05);float ac=dot(p,vec2(-fl.y,fl.x)),rl=TG(vec2(ac/34.,vP.y/170.),34.).g*.6+TG(vec2(ac/11.+.3,vP.y/75.),11.).g*.4,rs=smoothstep(.25,.7,steep)*smoothstep(900.,200.,d);
     float soil=smoothstep(.47,.62,TG(p/53.+.17,53.).g*.62+rl*.38*rs+(1.-rs)*.19)*.80;
     vec3 S1=r1.xyz*(1.-.70*soil),S0=r0.xyz*(1.-.45*soil);float occ=mix(1.,smoothstep(.15,.95,r1.w),k1*(1.-.6*soil))*mix(1.,.35+.65*smoothstep(.2,.95,r0.w),k0*(1.-.4*soil))*mix(1.,.55+.45*r2.w,k2);
     vec3 rc=hotRock(mix(.5,mix(t1,t0,k0*.5),.35+.65*k1),n,hot),so=mix(mix(vec3(.40,.355,.28),vec3(.50,.40,.265),smoothstep(.44,.62,n)),vec3(.60,.57,.49),hot*.5);
     rc=mix(rc,so,soil*(1.-.55*k0*smoothstep(.5,.9,r0.w)));rc*=mix(1.,.72+.56*rl,rs);
     // sulphur: crusts in tight patches where the steam comes out
     float su=smoothstep(.70,.97,m2.a)*smoothstep(.55,.65,TG(p/27.+.3,27.).g*.7+TG(p/6.1,6.1).g*.3);rc=mix(rc,mix(vec3(.66,.56,.13),vec3(.80,.75,.38),TG(p/2.7,2.7).g),su*.78);
     float fine=smoothstep(24.,4.,d);rc*=1.+((TG(p/.83,.83).b-.5)*.34+(TG(p/3.1,3.1).b-.5)*.22)*fine;
     alb=mix(alb,rc*(.55+.45*occ),bare);vec3 NR=G0+S1*4.*.50*k1+S0*4.*.42*k0+r2.xyz*4.*.42*k2+nz(p,31.,1.4)+nz(p,1.1,.30)*fine;N=mix(N,normalize(NR)*length(N),bare*.94);ao=mix(ao,.40+.60*occ,bare);spark*=1.-bare;}}}
  #endif
  if(abs(dye)>.02){float da=min(1.,abs(dye));alb=mix(alb,dye<0.?vec3(.74,.08,.07):vec3(.045,.20,.74),da*(.70+.26*smoothstep(.3,.7,TG(p/1.7,1.7).g)));spark*=1.-.7*da;}
  if(fx.w>.05){float pt=smoothstep(.25,.6,fx.w)*smoothstep(.10,.35,TG(p/2.1,2.1).g+.12);alb=mix(alb,vec3(.10,.30,.78),pt*.8);spark*=1.-pt;}
  float sh;if(!snw){sh=sunShadow(vP,N);}else{
  float bu=m2.b; alb*=1.-.10*bu*smoothstep(.45,.7,nB.g);
  vec3 fc=mix(mix(vec3(.30,.27,.25),vec3(.40,.375,.35),uWood.w),mix(vec3(.075,.105,.085),vec3(.235,.175,.12),uWood.z),smoothstep(.25,.7,clamp(m1.g,uWood.x,uWood.y))); fc=mix(fc,vec3(.72,.76,.82),.16+.55*smoothstep(uForestEl-250.,uForestEl+150.,vP.y));
  if(uGeo>.5)fc=mix(vec3(.050,.082,.040),vec3(.60,.65,.68),.20+.24*smoothstep(350.,1000.,vP.y));
  // evergreen canopy seen from afar: individual crowns with dark gaps and snow on their tops
  #ifdef GEO
  if(tree>.05&&d>900.){float w0=smoothstep(900.,2200.,d);float cr=TG(p/71.,71.).a*.5+TG(p/26.+.4,26.).g*.5;fc*=mix(1.,.38+1.3*smoothstep(.30,.66,cr),w0);fc=mix(fc,vec3(.66,.70,.73),smoothstep(.50,.70,cr)*.42*smoothstep(250.,700.,vP.y)*w0);N+=(nz(p,64.,3.2)+nz(p,27.,1.6))*tree*w0;}
  #endif
  if(d>1700.){float ff=smoothstep(1700.,3000.,d),cn=TG(p/47.,47.).g*.6+TG(p/17.,17.).g*.4,den=smoothstep(.92-tree*.95,1.12-tree*.95,cn+.22);
  alb=mix(alb,fc*(.55+.9*cn),den*ff); N=mix(N,normalize(N+nz(p,60.,3.)),den*ff);} spark*=1.-tree*.5;
  sh=sunShadow(vP,normalize(N));}
  #else
  vec3 cv=vec3(1.,0.,0.);vec4 dt=texture2D(tDet,q);vec2 ds=(dt.rg-128./255.)*DET;tree=dt.b;
  #ifdef COVER
  cv=texture2D(tCover,q).rgb;
  #else
  cv.g=smoothstep(3.,-1.,vP.y+dot(p,p)/14.8e6);
  #endif
  #ifdef LAKE
  cv.g=max(cv.g,smoothstep(5.,2.,abs(vP.y+dot(p,p)/14.8e6-LAKE))*smoothstep(.03,.008,steep)); tree*=1.-cv.g; // one big lake with a level of its own, also beyond the land cover map
  #endif
  float cn=texture2D(tNoise,p/230.).g*.45+texture2D(tNoise,p/71.).g*.35+texture2D(tNoise,p/160.+.4).b*.2;
  vec3 fc=mix(mix(vec3(.21,.185,.175),vec3(.29,.265,.25),uWood.w),mix(vec3(.06,.085,.075),vec3(.165,.125,.09),uWood.z),smoothstep(.35,.65,nA.r+(uWood.x+uWood.y-1.3)*.45)); fc=mix(fc,vec3(.72,.76,.82),.07+.36*smoothstep(uForestEl-500.,uForestEl+100.,vP.y));
  // below the snow line: bare forest and brown-green hills
  if(uGeo>.5)fc=mix(vec3(.043,.072,.036),vec3(.60,.65,.68),.03+.30*smoothstep(300.,1000.,vP.y));
  // crowns of the evergreen forest: dark gaps and lightly snowed tops
  #ifdef GEO
  if(d<16000.){float cr=TG(p/83.,83.).a*.55+TG(p/31.+.4,31.).g*.45;fc*=mix(1.,.45+1.15*smoothstep(.30,.68,cr),smoothstep(16000.,5000.,d));fc=mix(fc,vec3(.62,.67,.70),smoothstep(.52,.74,cr)*.30*smoothstep(180.,520.,vP.y)*smoothstep(16000.,5000.,d));}
  #endif
  float ns=1.-smoothstep(uSnowEl-220.,uSnowEl+220.,vP.y+nA.r*260.-130.); alb=mix(alb,mix(vec3(.13,.115,.07),vec3(.07,.10,.045),smoothstep(.35,.65,nA.g))*(.6+.8*cn),ns); fc=mix(fc,vec3(.045,.075,.040),ns*.85);
  /* open land without snow is smooth: rough light would make it look like waves */N=normalize(vec3(-sl.x-ds.x*mix(1.,.6,ns),1.,-sl.y-ds.y*mix(1.,.6,ns)));ao*=.50+.75*dt.a; alb=mix(alb,fc*(.30+1.35*cn),tree*smoothstep(.26,.52,cn+tree*.12)*.96);
  alb=mix(alb,mix(vec3(.52,.53,.56),vec3(.235,.235,.23),uGeo*ns)*(.6+.8*cn),cv.b*mix(.5,.88,uGeo*ns)); float wat=smoothstep(.4,.8,cv.g);
  #ifdef GEO
  alb=mix(alb,vec3(.045,.085,.13),wat); N=mix(N,vec3(0,1,0),wat);
  #else
  Ice ic;ic.gl=ic.sc=ic.sn=0.;ic.N=vec3(0.,1.,0.);ic.alb=alb;if(wat>.004){ic=ice(p,cv.g,d,nA,nB);/* no ice below the snow line */ic.alb=mix(ic.alb,vec3(.030,.062,.088),ns);ic.gl=mix(ic.gl,1.,ns);ic.sc*=1.-ns;alb=mix(alb,ic.alb,wat);N=mix(normalize(N),ic.N,wat);ao=mix(ao,1.,wat);}
  #endif
  spark=0.;
  float sh=1.;
  #ifdef COVER
  sh=texture2D(tTS,q).r;
  #endif
  #endif
  #ifdef PARK
  {float pt=smoothstep(.35,.6,vPt)*smoothstep(.10,.35,texture2D(tNoise,p/2.1).g+.12);alb=mix(alb,vec3(.10,.30,.78),pt*.8);spark*=1.-pt;}
  #endif
  // wind-scoured rock on really steep faces
  float el=smoothstep(uForestEl-350.,uForestEl+250.,vP.y); float cA=smoothstep(.45,1.05,steep)*mix(.25,1.,el);
  #ifdef CORE
  cA=smoothstep(mix(.72,.58,uCliff),mix(1.25,.98,uCliff),steep)*mix(mix(.35,.75,uCliff),1.,el)*smoothstep(1.,mix(-9.,-4.,uCliff),sd); if(uMarb.z>.5)cA=smoothstep(.78,1.25,steep+(nB.g-.5)*.5)*max(smoothstep(2.,-3.,sd),smoothstep(1.2,1.6,steep)); float k3=.45;
  #else
  #ifndef COVER
  cA=smoothstep(.26,.70,steep)*mix(.2,1.,el);
  #endif
  cA*=1.-wat; float k3=CRAG;
  #endif
  #ifdef CORE
  // Etna: black lava comes through wherever the wind has taken the snow
  if(uLava>.5)cA=max(cA,.85*smoothstep(.55,.66,TG(p/83.+.4,83.).g*.55+TG(p/19.,19.).g*.45+.10*smoothstep(.2,.6,steep))*smoothstep(-3.,-9.,sd));
  #endif
  #ifdef PARK
  cA=0.;
  #endif
  float rk=0.; if(cA>.01){N=normalize(N);vec2 T2=normalize(vec2(-sl.y,sl.x)+1e-5);float w=sl.x*sl.x/(sl.x*sl.x+sl.y*sl.y+1e-6);w=smoothstep(.25,.75,w);
    #ifdef CORE
    float e=max(3.,d*.0014),r0=ribF(p/k3,vP.y/k3,w,k3),r1=ribF((p+T2*e)/k3,vP.y/k3,w,k3),dr=(r1-r0)/e;
    #else
    // far off the ready-made picture holds all the eye can see; the finer ribs only near by
    float r0=dt.a,dr=0.,nr=smoothstep(6500.,3500.,d);if(nr>0.){float e=max(3.,d*.0014),a=ribF(p/k3,vP.y/k3,w,k3),b=ribF((p+T2*e)/k3,vP.y/k3,w,k3);dr=(b-a)/e*nr;r0=mix(r0,a*.6+r0*.4,nr);}
    #endif
    
    
    #ifdef CORE
    float fine=textureGrad(tNoise,vec2(p.x+p.y,vP.y*2.6)/150./k3,vec2(gX.x+gX.z,gX.y*2.6)/150./k3,vec2(gY.x+gY.z,gY.y*2.6)/150./k3).g,fine2=textureGrad(tNoise,vec2(p.x-p.y,vP.y*1.4)/38./k3,vec2(gX.x-gX.z,gX.y*1.4)/38./k3,vec2(gY.x-gY.z,gY.y*1.4)/38./k3).g;
    #else
    /* measured along the slope: a direction that happens to cross it would give level lines from afar */
    vec3 gu=w>.5?vec3(p.y,gX.z,gY.z):vec3(p.x,gX.x,gY.x);
    float fine=textureGrad(tNoise,vec2(gu.x,vP.y*.30)/150./k3,vec2(gu.y,gX.y*.30)/150./k3,vec2(gu.z,gY.y*.30)/150./k3).g,fine2=textureGrad(tNoise,vec2(gu.x,vP.y*.17)/38./k3+.3,vec2(gu.y,gX.y*.17)/38./k3,vec2(gu.z,gY.y*.17)/38./k3).g;
    #endif
    N=normalize(N-vec3(T2.x,0.,T2.y)*clamp(dr*46.*k3,-1.4,1.4)*cA+nz(p,31.*k3,1.6)*cA*smoothstep(20000.,1500.,d)*.45);
    rk=smoothstep(.30,.72,r0*.75+(fine-.5)*.9+(fine2-.5)*.45+(.80-N.y)*1.15)*smoothstep(.10,.75,cA)*(1.-tree*.75);
    #ifndef CORE
    /* seen from afar rock and snow part sharply: rock on the ribs and wherever it is too steep for snow, snow in the gullies */
    if(nr<1.)rk=mix(smoothstep(-.02,.16,min((length(sl+ds*.7)-ROCK)*.62,.30)+(dt.a-.45)*1.05+(fine-.5)*.62+(fine2-.5)*.55)*smoothstep(.02,.30,cA)*(1.-tree*.85),rk,nr);
    #endif
    vec3 rc=mix(vec3(.075,.068,.066),vec3(.23,.20,.18),smoothstep(.3,.7,fine))*(.6+.8*fine2);
    #ifndef CORE
    rc*=.45+1.1*dt.a;
    #endif
    if(uLava>.5)rc*=vec3(.42,.38,.38); if(uMarb.z>.5){float mb=smoothstep(uMarb.x,uMarb.y,p.x);if(mb>.01){vec3 br;rc=mix(rc,marble(vP.y,p,fine,fine2,d,br),mb);vec2 A=normalize(vec2(1.,sign(sl.x*sl.y)*-1.));N=normalize(N-(vec3(A.x,0.,A.y)*br.x+vec3(0.,1.,0.)*br.y)*mb*cA);
#ifdef MARB
float fk=smoothstep(520.,180.,d)*mb;if(fk>.01){vec3 W=rubW(N),P=vP;P.y+=dot(p,vec2(.21,-.13));float t1,t2;vec4 f1=rub(P,W,21.,t1);f1.w=mix(1.,f1.w,.85);rc*=mix(1.,f1.w*(.58+1.1*t1),fk);vec3 fn=f1.xyz*3.2;float f2k=smoothstep(60.,18.,d);if(f2k>.01){vec4 f2=rub(P+3.7,W,4.3,t2);rc*=mix(1.,mix(1.,f2.w,.7)*(.55+.9*t2),f2k);fn+=f2.xyz*2.2*f2k;}N=normalize(N+fn*fk*cA);}
#endif
rk=max(rk,smoothstep(1.25,1.9,steep)*(.86-.5*tree)*mb);}} alb=mix(alb,rc,rk*.94); ao*=mix(1.,.50+.50*smoothstep(.15,.75,r0),cA*.8); spark*=1.-rk;}
  #ifdef CORE
  // small dents hardly tilt the light of a grey sky
  if(uFlat>.5)N=mix(normalize(N),normalize(vec3(-sl.x,1.,-sl.y)),.12*clamp(spark,0.,1.));
  #endif
  N=normalize(N); float ndl=dot(N,uSunDir);
  vec3 c=lit(alb,N,vP,sh,.10,ao);
  #ifndef CORE
  // rivers and the sea mirror the sky at grazing angles
  #ifdef GEO
  if(wat>.01){vec3 wn=normalize(vec3(0.,1.,0.)+(nz(p,900.,.25)+nz(p,210.,.18))*smoothstep(45000.,6000.,d)),rr=reflect(-V,wn);rr.y=abs(rr.y);float F=.04+.96*pow(1.-clamp(dot(vec3(0.,1.,0.),V),0.,1.),4.);c=mix(c,skyBase(normalize(rr))*.95,F*wat)+uSunCol*wat*pow(max(dot(normalize(rr),uSunDir),0.),60.)*.7;}
  #endif
  #endif
  #if defined(CORE)||!defined(GEO)
  if(wat>.004)c=gloss(c,ic,V,sh,wat);
  #endif
  // forward scatter + ice glints
  vec3 H=normalize(V+uSunDir); float fr=pow(1.-clamp(dot(N,V),0.,1.),4.); c+=uSunCol*sh*alb*(.10*fr*max(dot(-V,uSunDir)*.5+.5,0.)+.05*pow(max(dot(N,H),0.),24.))*max(ndl+.1,0.)*spark;
  if(d<70.&&spark>.1&&uFlat<.5){vec2 gp=p*38.;vec4 g=textureLod(tNoise,floor(gp)/512.,0.);vec3 gn=normalize(N+(vec3(g.a,.5,textureLod(tNoise,floor(gp)/512.+.31,0.).a)-.5)*1.5);float s=pow(max(dot(gn,H),0.),420.);vec2 fz=fract(gp)-.5;c+=uSunCol*sh*s*9.*spark*smoothstep(.45,.1,length(fz))*smoothstep(70.,6.,d);}
  if(uNight>.0){float bl=0.;
  #ifdef CORE
  bl=m2.b*step(.78,textureLod(tNoise,floor(p/9.)/64.,0.).a)*smoothstep(300.,2500.,d);
  #else
  bl=cv.b*step(.70,textureLod(tNoise,floor(p/26.)/64.,0.).a)*2.;
  #endif
  c+=vec3(1.,.66,.32)*bl*uNight*.55;}
  #ifdef CORE
  // contour lines every 3 m while their key is held; every fifth is heavier. Widths are in pixels
  if(uCtr>.001&&d<460.){
  #if defined(PARK)||defined(GEO)||defined(MARB)
  float e3=vP.y/3.; // the ground of the warm mountains (GEO) leaves no texture unit for the height map (16 at most)
  #else
  float e3=hCubic(p)/3.;
  #endif
  float w=max(length(vec2(dot(sl,gX.xz),dot(sl,gY.xz)))/3.,1e-5),a=abs(fract(e3+.5)-.5)/w,big=step(abs(mod(floor(e3+.5)+2.5,5.)-2.5),.4),ln=1.-smoothstep(mix(.55,1.35,big),mix(1.5,2.5,big),a);
  ln*=smoothstep(mix(.42,1.3,big),mix(.16,.6,big),w)*smoothstep(460.,240.,d);c=mix(c,mix(vec3(.62,.13,.02),vec3(.95,.42,.10),uNight),ln*uCtr*mix(.80,.95,big));}
  #endif
  gl_FragColor=vec4(fog(c,vP),1.);
}`;
export class Terrain{
  constructor({crag=1,lake=0,size,cx=0,cz=0,min,seg=64,k=2.4,core=false,marb=false,cover=null,det=null,hole=null,data,forestEl=1000,max=900,geo=false}){
    this.min=this.base=min;this.size=size;this.k=k;this.seg=seg;this.data=data;this.max=max;let L=0;while(min*(1<<L)<size)L++;this.levels=L;this.root=min*(1<<L);
    const n=seg+1,pos=new Float32Array(n*n*3),idx=[];for(let j=0,i=0;j<n;j++)for(let k=0;k<n;k++){pos[i++]=k;pos[i++]=0;pos[i++]=j;}
    for(let j=0;j<seg;j++)for(let k=0;k<seg;k++){const a=j*n+k,b=a+1,c=a+n,d=c+1;(j+k)&1?idx.push(a,c,b,b,c,d):idx.push(a,c,d,a,d,b);}
    const g=this.geo=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(idx);
    this.attr=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(THREE.DynamicDrawUsage);g.setAttribute('aNode',this.attr);g.instanceCount=0;
    const un={uForestV:{value:forestEl},uHoleV:{value:new THREE.Vector2(hole?hole[2]+45:0,hole?hole[3]+45:0)},uSeg:{value:seg},uMin:{value:min},uK:{value:k},uAgl:{value:0},uForestEl:{value:forestEl},uSnowEl:{value:-1e4},uHole:{value:new THREE.Vector4(...(hole||[0,0,0,0]))},tCover:{value:cover},tDet:{value:det}};
    if(core){un.tTrk0=U.tTrk0;un.tTrk1=U.tTrk1;un.uTrk0=U.uTrk0;un.uTrk1=U.uTrk1;}
    else Object.assign(un,{tHeight:{value:data.height},tSlope:{value:data.slope},uHalf:{value:new THREE.Vector2(size/2,size/2)},uGrid:{value:new THREE.Vector2(data.n,data.n)},uCell:{value:data.cell},uSMOn:{value:0},tTS:{value:null}});
    this.m=mat({vertexShader:VERT,fragmentShader:FRAG,uniforms:un,defines:{CRAG:crag.toFixed(1),DET:DET.toFixed(1),RISE:cover?'24.':'75.',ROCK:cover?'.76':'.58',...(core?{CORE:1}:{}),...(cover?{COVER:1}:{}),...(geo?{GEO:1}:{}),...(lake&&!core?{LAKE:lake.toFixed(1)}:{}),...(marb?{MARB:1}:{})}});
    this.mesh=new THREE.Mesh(g,this.m);this.mesh.frustumCulled=false;this.box=new THREE.Box3();this.lo=data.lo??-450;this.hi=data.hi??5200;this.hAt=data.hAt;if(data.h)this.range({...data,...(core?{}:cover?{rise:30,sink:30}:{rise:80,sink:80})});
  }
  // lowest and highest point of every tile, so that tiles above or below the picture are left out
  range({h,n,nx=n,nz=n,cell,rise=9,sink=9}){const m=Math.round(this.root/this.min),o=this.root/2,HX=(nx-1)*cell/2,HZ=(nz-1)*cell/2;let lo=new Float32Array(m*m).fill(1e9),hi=new Float32Array(m*m).fill(-1e9);
    for(let j=0;j<nz;j++){const z=(j*cell-HZ+o)/this.min,b1=Math.min(m-1,Math.floor(z)),b0=Math.max(0,Math.ceil(z-1-cell/this.min));for(let i=0,q=j*nx;i<nx;i++,q++){const v=h[q],x=(i*cell-HX+o)/this.min,a1=Math.min(m-1,Math.floor(x)),a0=Math.max(0,Math.ceil(x-1-cell/this.min));for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){const k=b*m+a;if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v;}}}
    this.R=[[m,lo,hi]];for(let c=m;c>1;){const d=c>>1,l=new Float32Array(d*d),t=new Float32Array(d*d);for(let b=0;b<d;b++)for(let a=0;a<d;a++){const k=b*2*c+a*2;l[b*d+a]=Math.min(lo[k],lo[k+1],lo[k+c],lo[k+c+1]);t[b*d+a]=Math.max(hi[k],hi[k+1],hi[k+c],hi[k+c+1]);}lo=l;hi=t;c=d;this.R.push([c,lo,hi]);}this.rise=rise;this.sink=sink;}
  update(cam,frustum,agl){
    this.m.uniforms.uAgl.value=agl;const a=this.attr.array,x0=cam.x,z0=cam.z,b=this.box,H=this.size/2,me=this;let n=0;
    const hx=this.data.hx??H,hz=this.data.hz??H;
    const rec=(x,z,s)=>{
      if(x>hx||z>hz||x+s<-hx||z+s<-hz||n>=me.max)return;
      b.min.set(x,me.lo,z);b.max.set(x+s,me.hi,z+s);if(me.R&&s>=me.base){const L=Math.round(Math.log2(s/me.base)),[c,l,t]=me.R[L],k=Math.min(c-1,Math.round((z+me.root/2)/s))*c+Math.min(c-1,Math.round((x+me.root/2)/s));if(l[k]>t[k])return;b.min.y=l[k]-me.sink;b.max.y=t[k]+me.rise;}else if(s<=me.root/8&&me.hAt){const h=me.hAt(Math.min(hx,Math.max(-hx,x+s/2)),Math.min(hz,Math.max(-hz,z+s/2)));const q=s<21?3+s*.35:15;b.min.y=Math.max(me.lo,h-s*1.1-q);b.max.y=Math.min(me.hi,h+s*1.1+q);/* a small tile on a cliff can hold far more height than its middle tells */if(me.R&&s<me.base){const [c,l,t]=me.R[0],k=Math.min(c-1,Math.floor((z+s/2+me.root/2)/me.base))*c+Math.min(c-1,Math.floor((x+s/2+me.root/2)/me.base));if(t[k]-l[k]>me.base){b.min.y=l[k]-me.sink;b.max.y=t[k]+me.rise;}}}
      if(!frustum.intersectsBox(b))return;
      const dx=Math.max(x-x0,0,x0-x-s),dz=Math.max(z-z0,0,z0-z-s),d=Math.hypot(dx,dz,agl);
      /* tiles below 40 m gather round the skis (foc = [x, z, k]) and not round the camera */
      const o=me.foc,near=o&&s<41?Math.hypot(Math.max(x-o[0],0,o[0]-x-s),Math.max(z-o[1],0,o[1]-z-s))<o[2]*s:d<me.k*s;if(s>me.min&&near){/* nearest quarter first: what lies behind it is then never worked out */const q=s/2,e=x0<x+q?0:q,f=z0<z+q?0:q;rec(x+e,z+f,q);rec(x+q-e,z+f,q);rec(x+e,z+q-f,q);rec(x+q-e,z+q-f,q);}
      else{a[n*4]=x;a[n*4+1]=z;a[n*4+2]=s;a[n*4+3]=0;n++;}
    };
    rec(-this.root/2,-this.root/2,this.root);this.geo.instanceCount=n;this.attr.clearUpdateRanges?.();this.attr.addUpdateRange?.(0,n*4);this.attr.needsUpdate=true;this.n=n;
  }
  dispose(){this.geo.dispose();this.m.dispose();}
}
// Ray-marched terrain self-shadowing (long mountain shadows), re-rendered when the sun moves.
export class TerrainShadow{
  constructor(){
    this.scene=new THREE.Scene();this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    this.m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tA:{value:null},tB:{value:null},uA:{value:new THREE.Vector4()},uB:{value:new THREE.Vector4()},uOut:{value:new THREE.Vector4()},uS:{value:new THREE.Vector3()}},
      vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:/*glsl*/`precision highp float;precision highp sampler2D;varying vec2 vU;uniform sampler2D tA,tB;uniform vec4 uA,uB,uOut;uniform vec3 uS;
      float S(sampler2D t,vec2 p,vec4 i){ivec2 n=textureSize(t,0);vec2 s=(p+i.xy)/i.z,k=floor(s),f=s-k;ivec2 c=ivec2(k);ivec2 m=n-1;
        float a=texelFetch(t,clamp(c,ivec2(0),m),0).r,b=texelFetch(t,clamp(c+ivec2(1,0),ivec2(0),m),0).r,d=texelFetch(t,clamp(c+ivec2(0,1),ivec2(0),m),0).r,e=texelFetch(t,clamp(c+1,ivec2(0),m),0).r;return mix(mix(a,b,f.x),mix(d,e,f.x),f.y);}
      float H(vec2 p){return (abs(p.x)<uA.x&&abs(p.y)<uA.y)?S(tA,p,uA):S(tB,p,uB);}
      void main(){vec2 p=vU*2.*uOut.xy-uOut.xy;float h=H(p)+uOut.z*.35;vec2 d=normalize(uS.xz);float t=uS.y/max(length(uS.xz),1e-4);float s=1.,x=uOut.z*1.2;
        for(int i=0;i<90;i++){float y=h+t*x-H(p+d*x);s=min(s,.5+y/(x*.014+.6)*.5);if(s<=0.||h+t*x>5200.)break;x*=1.075;x+=uOut.z*.5;}
        gl_FragColor=vec4(smoothstep(0.,1.,s),0.,0.,1.);}`});
    const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.m);q.frustumCulled=false;this.scene.add(q);
    const o={type:THREE.UnsignedByteType,format:THREE.RedFormat,depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};this.core=new THREE.WebGLRenderTarget(2048,2048,o);this.mid=new THREE.WebGLRenderTarget(1400,1400,o);
  }
  render(r,w,sun){
    const u=this.m.uniforms;u.tA.value=w.tex.height;u.tB.value=w.mid.height;u.uA.value.set(w.hx,w.hz,w.cell,0);u.uB.value.set(w.mid.size/2,w.mid.size/2,w.mid.cell,0);u.uS.value.copy(sun);
    u.uOut.value.set(w.hx,w.hz,w.cell,0);r.setRenderTarget(this.core);r.render(this.scene,this.cam);u.uOut.value.set(w.mid.size/2,w.mid.size/2,w.mid.cell,0);r.setRenderTarget(this.mid);r.render(this.scene,this.cam);r.setRenderTarget(null);
  }
}
export function makeSky(){
  const m=mat({side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:/*glsl*/`${COMMON}varying vec3 vD;
  float fb(vec2 p){vec2 w=vec2(texture2D(tNoise,p*.7).g,texture2D(tNoise,p*.7+.41).g)*.028;p+=w;return texture2D(tNoise,p*.8).r*.40+texture2D(tNoise,p*1.7+.3).g*.28+texture2D(tNoise,p*4.3+.1).g*.20+texture2D(tNoise,p*11.).g*.12;}
  void main(){vec3 d=normalize(vD);if(uStorm>.5){gl_FragColor=vec4(skyBase(normalize(vec3(d.x,max(d.y,.015),d.z))),1.);return;}vec3 c=skyBase(d);float s=dot(d,uSunDir);
    float y=max(d.y,0.);if(d.y>.01){vec2 p=d.xz/(d.y+.12);float w=uTime*.0006;
      float ci=fb(p*vec2(.035,.09)+vec2(w,0.)+texture2D(tNoise,p*.05).r*.06);ci=smoothstep(.55,.86,ci)*.42*smoothstep(.02,.25,d.y);
      float cu=fb(p*.034+vec2(-w*1.6,w));float cov=mix(.47,.12,uOver);float a=smoothstep(cov,cov+.20,cu)*smoothstep(.03,.20,d.y)*mix(.92,1.,uOver);
      float th=fb(p*.034+uSunDir.xz*.012+vec2(-w*1.6,w));float fw=pow(max(s,0.),3.);float edge=1.-smoothstep(cov+.05,cov+.34,cu);vec3 lc=mix(uHor*.50+uZen*.42,uSunCol*(.30+.42*fw)+uHor*.42,clamp(.42+(cu-th)*7.+edge*.38,0.,1.));lc=mix(lc,(uHor*.8+uZen*.35),uOver);
      c=mix(c,uSunCol*.22+uHor*.72,ci*(1.-uOver));c=mix(c,lc,clamp(a,0.,1.)*mix(.9,.96,uOver));c+=uGlow*pow(max(s,0.),18.)*a*.3*(1.-uOver);}
    c+=uSunCol*(smoothstep(.99990,.99996,s)*22.+pow(max(s,0.),900.)*1.1)*(1.-uOver);
    if(uNight>.5){vec2 g=vec2(atan(d.z,d.x)*160.,asin(clamp(d.y,-1.,1.))*160.);vec4 n=texture2D(tNoise,(floor(g)+.5)/512.);float r=length(fract(g)-.5+(n.ba-.5)*.5);c+=vec3(.8,.88,1.)*step(.985,n.a)*smoothstep(.16,.02,r)*(.25+n.b)*smoothstep(.02,.3,d.y)*(1.-uOver)*.55;}
    gl_FragColor=vec4(c,1.);}`});
  const s=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),m);s.scale.setScalar(1);s.frustumCulled=false;s.renderOrder=10;return s;
}
