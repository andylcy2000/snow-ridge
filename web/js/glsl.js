// Shared uniforms + GLSL: atmosphere, sun/sky lighting, shadows, terrain sampling, micro relief.
import * as THREE from 'three';
const v3=(x=0,y=0,z=0)=>({value:new THREE.Vector3(x,y,z)}), f=v=>({value:v});
export const U={
  uTime:f(0),uCam:v3(),uSunDir:v3(0,1,0),uSunCol:v3(1,1,1),uZen:v3(.2,.4,.8),uHor:v3(.7,.8,.9),uGlow:v3(1,.9,.7),uBounce:v3(.3,.3,.35),uAmb:v3(.3,.4,.6),
  uFogD:f(1e-5),uFogBase:f(300),uFogH:f(900),uOver:f(0),uNight:f(0),uLit:f(0),uMist:f(0),uMistB:f(0),uMistH:f(150),uFine:f(1),uSnowing:f(0),uStorm:f(0),uFlat:f(0),uGust:{value:new THREE.Vector3()},
  tNoise:f(null),tHeight:f(null),tSlope:f(null),tSd:f(null),tLat:f(null),tMic:f(null),tGrad:f(null),tClip:f(null),uClipLo:f(9),tM1:f(null),tM2:f(null),tTS:f(null),
  uHalf:{value:new THREE.Vector2()},uGrid:{value:new THREE.Vector2()},uCell:f(5),
  tSM0:f(null),tSM1:f(null),tSMF:f(null),uSVP0:{value:new THREE.Matrix4()},uSVP1:{value:new THREE.Matrix4()},uSMOn:f(1),uMe:v3(0,-1e4,0),uMeR:f(1),tGrm:f(null),tRub:f(null),uFine:f(0),uFoc:v3(0,0,1.5),uSkA:{value:[0,1].map(()=>new THREE.Vector4())},uSkB:{value:[0,1].map(()=>new THREE.Vector4(0,1,0,0))},uSkC:{value:[0,1].map(()=>new THREE.Vector3())},uGrm:{value:new THREE.Vector4(0,0,1,0)},
  tTrk0:f(null),tTrk1:f(null),uTrk0:{value:new THREE.Vector4(0,0,1,1)},uTrk1:{value:new THREE.Vector4(0,0,1,1)},
  uWear:f(0),uCord:f(.45),uPow:f(0),uGeo:f(0),uWood:{value:new THREE.Vector4(.3,1,0,0)},uSnowC:f(-1e4),uThaw:f(0),uGap:{value:Array.from({length:6},()=>new THREE.Vector4(1e6,1e6,1,0))},uLava:f(0),uCtr:f(0),uCliff:f(0),uMarb:{value:new THREE.Vector3(1e9,2e9,0)},
  uPk:{value:new THREE.Vector4()},uPkL:v3(),
  tFx:f(null),uFxN:f(0),uFxS:v3(1,1,4),uFx:{value:[0,1,2].map(()=>new THREE.Vector4())},uFxL:{value:[0,1,2].map(()=>new THREE.Vector4())},
  uLamp:{value:Array.from({length:8},()=>new THREE.Vector4(0,-1e4,0,0))},
};
export const COMMON=/*glsl*/`
precision highp float; precision highp sampler2D;
uniform float uThaw,uTime,uFogD,uFogBase,uFogH,uOver,uNight,uLit,uMist,uMistB,uMistH,uSnowing,uStorm,uFlat,uCell,uSMOn;uniform vec3 uGust;
// a winter without snow: what is white on trees and roofs turns to needles, bark and tiles
vec3 thaw(vec3 a,vec3 to){if(uThaw>.5)a=mix(a,to*(.55+.6*a.g),smoothstep(.10,.34,min(a.r,min(a.g,a.b))));return a;}
uniform float uMeR;uniform vec3 uMe,uCam,uSunDir,uSunCol,uZen,uHor,uGlow,uBounce,uAmb; uniform vec2 uHalf,uGrid;
uniform sampler2D tNoise,tHeight,tSlope,tSd,tLat,tMic,tM1,tM2;
vec3 skyBase(vec3 d){
  float y=max(d.y,0.); float m=pow(1.-y,4.5); vec3 c=mix(uZen,uHor,clamp(m*.86+.14*(1.-y),0.,1.));
  float s=max(dot(d,uSunDir),0.); c+=uGlow*(pow(s,3.)*.15+pow(s,14.)*.24+pow(s,70.)*.55)*(.25+.75*m)*(1.-.8*uOver); return c;
}
float od(float y0,float y1,float B,float H){float a=max(y0-B,0.)/H,b=max(y1-B,0.)/H;return abs(a-b)<.01?exp(-a):(exp(-min(a,b))-exp(-max(a,b)))/abs(a-b);}
vec3 fog(vec3 c,vec3 P){
  vec3 v=P-uCam; float d=length(v); vec3 r=v/max(d,1e-3);
  float a=max(uCam.y-uFogBase,0.)/uFogH,b=max(P.y-uFogBase,0.)/uFogH; float e=abs(a-b)<.01?exp(-a):(exp(-min(a,b))-exp(-max(a,b)))/abs(a-b);
  /* heavy snow drives by in curtains */float D=uFogD;if(uStorm>.5){vec2 q=P.xz-uGust.xz;D*=.62+.85*smoothstep(.30,.70,texture2D(tNoise,q/150.).g*.6+texture2D(tNoise,q/43.+P.y*.004).g*.4);}
  vec3 x=exp(-d*D*(e+uOver*.6)*(uFlat>.5?vec3(.84,.86,.89):vec3(.62,.86,1.22))); vec3 sk=skyBase(normalize(vec3(r.x,max(r.y,.015),r.z))); c=c*x+sk*(1.-x);
  if(uMist>0.){float n=texture2D(tNoise,P.xz/9000.+vec2(uTime*.0004,0.)).g*.6+texture2D(tNoise,P.xz/3100.-vec2(0.,uTime*.0007)).g*.4;/* seen flat from far away the patches would be lines across the picture */n=mix(n,.44,smoothstep(9000.,38000.,d));float m=(1.-exp(-min(d,16000.)*uMist*od(uCam.y,P.y,uMistB,uMistH)*(.25+2.6*smoothstep(.34,.68,n))))*smoothstep(750.,200.,uMistB-P.y);/* it lies in the valleys of the resort, not on a plain far below them */float s=max(dot(r,uSunDir),0.);c=mix(c,uHor*.62+uZen*.30+uGlow*(pow(s,4.)*.42+.05)+uSunCol*.10,m*.94);}
  return c;
}
`;
export const SURF=/*glsl*/`
vec2 guv(vec2 p){return ((p+uHalf)/uCell+.5)/uGrid;}
float hFetch(ivec2 i){return texelFetch(tHeight,clamp(i,ivec2(0),ivec2(uGrid)-1),0).r;}
float hLin(vec2 p){vec2 s=(p+uHalf)/uCell,i=floor(s),f=s-i;ivec2 k=ivec2(i);return mix(mix(hFetch(k),hFetch(k+ivec2(1,0)),f.x),mix(hFetch(k+ivec2(0,1)),hFetch(k+ivec2(1,1)),f.x),f.y);}
vec4 bs(float t){float a=1.-t;return vec4(a*a*a,3.*t*t*t-6.*t*t+4.,3.*a*a*a-6.*a*a+4.,t*t*t)/6.;}
float hCubic(vec2 p){vec2 s=(p+uHalf)/uCell,i=floor(s),f=s-i;ivec2 k=ivec2(i);vec4 wx=bs(f.x),wy=bs(f.y);float h=0.;
  for(int j=0;j<4;j++){h+=wy[j]*(wx.x*hFetch(k+ivec2(-1,j-1))+wx.y*hFetch(k+ivec2(0,j-1))+wx.z*hFetch(k+ivec2(1,j-1))+wx.w*hFetch(k+ivec2(2,j-1)));}return h;}
#ifndef VERTEX_LOD
// Reads inside a branch must say themselves how far one pixel reaches (gX, gY = change of the place from one pixel to the next). With an automatic read the
// D3D compiler moves it out in front of the branch, and every pixel pays for it whether it needs it or not
vec3 gX,gY;uniform sampler2D tGrad;
#define TG(u,s) textureGrad(tNoise,u,gX.xz/(s),gY.xz/(s))
// slope of the noise: one read of a ready-made picture instead of three
vec3 nz(vec2 p,float s,float a){vec2 g=(textureGrad(tGrad,p/s,gX.xz/s,gY.xz/s).rg-128./255.)*(.5*a);return vec3(g.x,0.,g.y);}
#endif
// irregular relief from micro.js; the same tile drives the physics
#ifdef VERTEX_LOD
#define MIC(q) textureLod(tMic,(q)/160.,0.)
#else
#define MIC(q) texture2D(tMic,(q)/160.)
#endif
float pillow(vec2 p){return MIC(p).g+.6*MIC(vec2(p.x*.53-p.y*.41+37.,p.x*.41+p.y*.53+11.)).g;}
float wild(vec2 p){return 1.15*MIC(vec2(p.x*.8+p.y*.6,p.y*.8-p.x*.6)).b+1.5*MIC(vec2(p.x*.27-p.y*.12+71.,p.x*.12+p.y*.27+23.)).g+.95*MIC(vec2(p.x*.31+p.y*.29+13.,p.y*.31-p.x*.29+57.)).b;}
float wildK(float sd,float u){return max(smoothstep(1.,12.,-sd),.30*u);}
// chopped, pushed-around snow: visual only. x = height in metres
float chop(vec2 p){vec2 w=vec2(texture2D(tNoise,p/83.+.13).g,texture2D(tNoise,p/83.+.61).g)*2.4;vec2 u=vec2(p.x*.8+p.y*.6,p.y*.8-p.x*.6);float a=texture2D(tNoise,(p+w)/47.).g-.5,b=texture2D(tNoise,(vec2(u.x,u.y*.55)+w)/17.+.27).g-.5,c=texture2D(tNoise,(vec2(u.x*.7,u.y)-w)/7.3+.71).g-.5,m=smoothstep(-.12,.14,texture2D(tNoise,p/57.+.4).g-.5);return a*.36+b*(.15+.15*m)+smoothstep(.02,.13,b)*.045*m+c*(.040+.075*m);}
// relief fades to what the rider feels right around the skis, so they neither float nor sink
float near(vec2 p,float k){float d=length(p-uMe.xz)/uMeR;return mix(k,1.,smoothstep(1.1,4.6,d));}
float moguls(vec2 p){return MIC(p).r*(.80+2.2*MIC(vec2(p.x*.19+p.y*.11,p.y*.19-p.x*.11)).g)+.40*MIC(vec2(p.x*.71+p.y*.52+19.,p.y*.71-p.x*.52+53.)).g;}
// a day of skiing on a groomed run (see micro.js); m = mogul and ungroomed share
uniform float uWear,uCord,uPow;
float heapK(float sd,vec4 m,float sl){return uWear*smoothstep(-.5,4.5,sd)*(1.-m.b)*(1.-m.a)*(.30+.70*smoothstep(.10,.42,sl))*.33;}
float heaps(vec2 p){return moguls(p*1.13+vec2(21.,-9.));}
`;
// built snow features (oly.js): height, slope in world x and z, blue dye
export const FEAT=/*glsl*/`uniform sampler2D tGrm;uniform vec4 uGrm;
// passes of the snow groomer: x = 1 fresh, -1 chewed up; y = metres from the middle of the pass
vec2 grm(vec2 p){if(uGrm.w<.5)return vec2(0.);vec2 u=(p-uGrm.xy)/uGrm.z;if(max(abs(u.x),abs(u.y))>.495)return vec2(0.);
#ifdef VERTEX_LOD
return textureLod(tGrm,u+.5,0.).rg;
#else
return textureGrad(tGrm,u+.5,gX.xz/uGrm.z,gY.xz/uGrm.z).rg;
#endif
}
uniform sampler2D tFx;uniform vec4 uFx[3],uFxL[3];uniform vec3 uFxS;uniform float uFxN;
vec4 feat(vec2 p,float lod){if(uFxN<.5)return vec4(0.);for(int i=0;i<3;i++){vec2 k=p-uFx[i].xy,u=uFx[i].zw;float s=dot(k,u),q=k.y*u.x-k.x*u.y;if(s>0.&&s<uFxL[i].x&&abs(q)<uFxL[i].y){vec4 t=textureLod(tFx,(vec2(s,q+uFxL[i].y)*uFxS.z+vec2(.5,.5+uFxL[i].z))*uFxS.xy,lod);return vec4(t.r,t.g*u.x-t.b*u.y,t.g*u.y+t.b*u.x,t.a);}}return vec4(0.);}`;
export const LIGHT=/*glsl*/`
uniform sampler2D tTS,tSMF; uniform highp sampler2DShadow tSM0,tSM1; uniform mat4 uSVP0,uSVP1; uniform vec4 uLamp[8];
// 4 x 4 points weighted to a soft 3 x 3 square; the card compares and blends 2 x 2 of them in one read, so four reads do
float smp(highp sampler2DShadow t,vec3 c){float px=1./float(textureSize(t,0).x);vec2 u=c.xy/px-.5,f=fract(u),b=(floor(u)+.5)*px,wa=2.-f,wb=1.+f,A=b+(1./wa-1.)*px,B=b+(1.+f/wb)*px;return (wa.x*wa.y*textureLod(t,vec3(A,c.z),0.)+wb.x*wa.y*textureLod(t,vec3(B.x,A.y,c.z),0.)+wa.x*wb.y*textureLod(t,vec3(A.x,B.y,c.z),0.)+wb.x*wb.y*textureLod(t,vec3(B,c.z),0.))/9.;}
// Under a closed cloud cover light falls from everywhere: no cast shadows, only the soft shade below and around things.
// The near shadow map is then drawn from above and read with a wide disc.
float skyOpen(vec3 P,vec3 N){vec3 c=(uSVP0*vec4(P+N*.05,1.)).xyz*.5+.5;vec2 q=abs(c.xy-.5);float e=max(q.x,q.y);if(uSMOn<.5||e>.48||c.z>=1.)return 1.;float s=0.,w=0.,j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,r=.04+1.15*f*f,t=float(i)*2.39996+j,k=1.-.55*f,h;h=(c.z-textureLod(tSMF,c.xy+vec2(cos(t),sin(t))*r/52.,0.).r)*190.;s+=k*(h<.03+.10*r?1.:1.-mix(.10,1.,exp(-h*h*.45)));w+=k;}return mix(s/w,1.,smoothstep(.36,.48,e));}
float sunShadow(vec3 P,vec3 N){
  if(uFlat>.5)return skyOpen(P,N);
  float s=1.; vec2 g=guv(P.xz); if(g.x>0.&&g.y>0.&&g.x<1.&&g.y<1.) s=texture2D(tTS,g).r;
  if(uSMOn<.5||s<=0.) return s;
  vec4 a=uSVP0*vec4(P+N*.04,1.); vec3 c=a.xyz*.5+.5; vec2 q=abs(c.xy-.5);
  if(max(q.x,q.y)<.48&&c.z<1.) return s*smp(tSM0,c-vec3(0,0,.00035));
  a=uSVP1*vec4(P+N*.25,1.); c=a.xyz*.5+.5; q=abs(c.xy-.5); float e=max(q.x,q.y);
  if(e<.5&&c.z<1.) return s*mix(smp(tSM1,c-vec3(0,0,.0009)),1.,smoothstep(.4,.49,e));
  return s;
}
vec3 lamps(vec3 P,vec3 N){vec3 c=vec3(0);if(uNight<.01)return c;for(int i=0;i<8;i++){vec3 l=uLamp[i].xyz-P;float d2=dot(l,l);vec3 L=l*inversesqrt(d2);c+=max(dot(N,L)*.8+.2,0.)*uLamp[i].w/(1.+d2*.004)*smoothstep(16000.,2000.,d2)*vec3(1.,.93,.8);}return c*uNight;}
// uAmb: the light of the whole sky (engine.js). It is brighter on the side of the sun, also behind clouds and in the shade of a mountain: that is what still shapes the snow there
vec3 ambient(vec3 N,float ao){return mix(uBounce,uAmb,N.y*.5+.5)*((1.+.26*dot(N.xz,uSunDir.xz))*ao);}
vec3 lit(vec3 alb,vec3 N,vec3 P,float sh,float wrap,float ao){
  // white hollows light themselves up, dark ones stay dark
  if(uFlat>.5){float o=ao*mix(.20,1.,sh);vec3 A=o/(1.-alb*.62*(1.-o));return alb*(A*(ambient(N,1.)+uSunCol*clamp((dot(N,uSunDir)+.75)/1.75,0.,1.))+lamps(P,N));}
float d=clamp((dot(N,uSunDir)+wrap)/(1.+wrap),0.,1.);/* the same for the light of a clear sky */vec3 A=ao/(1.-alb*.62*(1.-ao));return alb*(uSunCol*d*sh+A*ambient(N,1.)+lamps(P,N));}
`;
export function mat(o){return new THREE.ShaderMaterial({...o,uniforms:{...U,...(o.uniforms||{})}});}
export function makeNoise(n=512,ln=null){
  const a=new Uint8Array(n*n*4),rnd=mulberry(5);
  const lat=[];for(let o=0;o<8;o++){const m=4<<o,q=new Float32Array(m*m);for(let i=0;i<q.length;i++)q[i]=rnd();lat.push([m,q]);}
  const val=(o,x,y)=>{const [m,q]=lat[o],u=x*m/n,v=y*m/n,i=u|0,j=v|0;let f=u-i,g=v-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const i1=(i+1)%m,j1=(j+1)%m;return (q[j*m+i]*(1-f)+q[j*m+i1]*f)*(1-g)+(q[j1*m+i]*(1-f)+q[j1*m+i1]*f)*g;};
  for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){
    const L=[];for(let o=0;o<7;o++)L.push(val(o,x,y));
    a[k]=255*Math.min(1,Math.max(0,.5+1.15*((L[0]*.5+L[1]*.27+L[2]*.14+L[3]*.09)-.5)));a[k+1]=255*(L[2]*.42+L[3]*.28+L[4]*.18+L[5]*.12);a[k+2]=255*(L[5]*.5+L[6]*.5);a[k+3]=255*rnd();}
  const t=new THREE.DataTexture(a,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;
  // blue and alpha: scratches and cracks of the ice (ice.js). How much the green picture falls from one point to the next, to the right and down, twice as strong (128 = level)
  const b=new Uint8Array(n*n*4);for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){const c=a[k+1];b[k]=128+2*(c-a[(y*n+(x+1)%n)*4+1]);b[k+1]=128+2*(c-a[((y+1)%n*n+x)*4+1]);b[k+2]=ln?ln[k]:0;b[k+3]=ln?ln[k+1]:0;}
  const g=U.tGrad.value=new THREE.DataTexture(b,n,n);g.wrapS=g.wrapT=THREE.RepeatWrapping;g.magFilter=THREE.LinearFilter;g.minFilter=THREE.LinearMipmapLinearFilter;g.generateMipmaps=true;g.anisotropy=8;g.needsUpdate=true;return t;
}
export function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
