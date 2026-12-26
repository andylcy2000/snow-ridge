// From the picture with real light values to the one on the screen: glow, rays of the sun, colours - and, when the card is too slow for every point of the
// screen, an enlargement that follows the edges instead of a blurred one.
// Glow and rays are worked out on small copies of the picture. The scene has several samples per point; they are merged once per picture and not once per layer.
import * as THREE from 'three';
const VS='varying vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',H='precision highp float;varying vec2 vU;uniform sampler2D tD;uniform vec2 uP;\n';
const LEV=7,W=[.10,.46,.30,.30,.45,.60,.62]; // glow: small copies of 1/4, 1/8 ... of the size, and how much each of them gives
// a broken (NaN) or extreme pixel would be spread over the whole picture: drop the one, cap the other
const BRIGHT=H+/*glsl*/`uniform float uT;vec3 b(vec2 u){vec3 c=textureLod(tD,u,0.).rgb;if(any(isnan(c))||any(isinf(c)))return vec3(0.);c=clamp(c,0.,14.);return c*smoothstep(uT,uT+.01,dot(c,vec3(.2126,.7152,.0722)));}
void main(){gl_FragColor=vec4((b(vU+uP)+b(vU-uP)+b(vU+vec2(uP.x,-uP.y))+b(vU+vec2(-uP.x,uP.y)))*.25,1.);}`;
const DOWN=H+/*glsl*/`vec3 s(float x,float y){return textureLod(tD,vU+vec2(x,y)*uP,0.).rgb;}void main(){gl_FragColor=vec4((s(0.,0.)*4.+s(1.,1.)+s(-1.,1.)+s(1.,-1.)+s(-1.,-1.))/8.,1.);}`;
const UP=H+/*glsl*/`uniform float uK;vec3 s(float x,float y){return textureLod(tD,vU+vec2(x,y)*uP,0.).rgb;}void main(){gl_FragColor=vec4((s(-1.,0.)+s(1.,0.)+s(0.,1.)+s(0.,-1.)+2.*(s(-.5,.5)+s(.5,.5)+s(.5,-.5)+s(-.5,-.5)))/12.*uK,1.);}`;
// rays: what is brighter than the sky in general, smeared away from the sun in 18 steps; the offset of the steps repeats every 4 x 4 points and is averaged out again
const MASK=H+/*glsl*/`vec3 b(vec2 u){vec3 t=textureLod(tD,u,0.).rgb;if(any(isnan(t))||any(isinf(t)))return vec3(0.);return min(t,vec3(6.))*smoothstep(1.05,2.3,dot(t,vec3(.33)));}
void main(){gl_FragColor=vec4((b(vU+uP)+b(vU-uP)+b(vU+vec2(uP.x,-uP.y))+b(vU+vec2(-uP.x,uP.y)))*.25,1.);}`;
const RAYS=H+/*glsl*/`uniform vec4 uSS;void main(){ivec2 c=ivec2(gl_FragCoord.xy)&3;int k=c.x^c.y;float j=(float(((k&1)<<3)|((c.y&1)<<2)|(k&2)|((c.y&2)>>1))+.5)/16.;vec2 st=(uSS.xy-vU)/18.;vec3 g=vec3(0.);float w=1.;
for(int i=0;i<18;i++){vec2 u=vU+st*(float(i)+j);if(u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.)g+=textureLod(tD,u,0.).rgb*w;w*=.94;}gl_FragColor=vec4(g/18.*uSS.z*.32*exp(-dot(vU-uSS.xy,vU-uSS.xy)*1.6),1.);}`;
const SOFT=H+/*glsl*/`void main(){gl_FragColor=vec4((textureLod(tD,vU+uP,0.).rgb+textureLod(tD,vU-uP,0.).rgb+textureLod(tD,vU+vec2(uP.x,-uP.y),0.).rgb+textureLod(tD,vU+vec2(-uP.x,uP.y),0.).rgb)*.25,1.);}`;
const GRADE=/*glsl*/`precision highp float;varying vec2 vU;uniform sampler2D tDiffuse,tBloom,tRay;uniform float uExp,uSp,uV,uSat,uT,uFade,uBl;uniform vec3 uTint;uniform vec4 uSS;uniform float uWarm;uniform vec2 uPx;
      vec3 tm(vec3 c){float w=5.2;return c*(1.+c/(w))/(1.+c);}
      vec3 px(vec2 u){vec3 t=textureLod(tDiffuse,u,0.).rgb;return any(isnan(t))||any(isinf(t))?vec3(.35):t;}
      void main(){vec2 d=vU-vec2(.5,.52);float r=dot(d,d);vec3 c=px(vU);vec3 bl=(px(vU+vec2(uPx.x,0.))+px(vU-vec2(uPx.x,0.))+px(vU+vec2(0.,uPx.y))+px(vU-vec2(0.,uPx.y)))*.25;c=max(c+clamp(c-bl,-.12,.12)*.45,0.);
      float k=uSp*smoothstep(.05,.42,r)*.055;if(k>.0004){float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);for(int i=1;i<6;i++)c+=textureLod(tDiffuse,vU-d*k*(float(i)+j),0.).rgb;c/=6.;}
      c+=textureLod(tBloom,vU,0.).rgb*uBl;if(uSS.z>.01)c+=textureLod(tRay,vU,0.).rgb;
      c*=uExp*uTint;c*=1.-uV*smoothstep(.10,.62,r);c=tm(c);float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,uSat),0.);c=min(c,1.);c=mix(c,c*c*(3.-2.*c),.52);c=mix(c,c*mix(vec3(.90,.97,1.12),vec3(1.03,1.012,.94),smoothstep(.12,.65,l)),.55+.35*uWarm);c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.9898,78.233)))*43758.5453)-.5)/255.*1.5;gl_FragColor=vec4(c*uFade,1.);}`;
// Enlargement after the EASU step of AMD FidelityFX Super Resolution 1 (MIT licence, see lib/LICENSE-FSR1): twelve points around decide which way an edge
// runs, and the filter is stretched along it
const EASU=/*glsl*/`precision highp float;uniform sampler2D tD;uniform vec4 uK;
void tap(inout vec4 a,vec2 o,vec2 d,vec2 n,float lob,float clp,vec3 c){vec2 v=vec2(dot(o,d),dot(o,vec2(-d.y,d.x)))*n;float q=min(dot(v,v),clp),b=.4*q-1.,w=lob*q-1.;w*=w*(1.5625*b*b-.5625);a+=vec4(c*w,w);}
void set(inout vec3 d,float w,float a,float b,float c,float e,float f){float x=e-b,y=f-a,lx=clamp(abs(x)/max(max(abs(e-c),abs(c-b)),1e-5),0.,1.),ly=clamp(abs(y)/max(max(abs(f-c),abs(c-a)),1e-5),0.,1.);d+=vec3(x,y,lx*lx+ly*ly)*w;}
#define F(x,y) texelFetch(tD,clamp(p+ivec2(x,y),ivec2(0),m),0).rgb
#define L(c) dot(c,vec3(.5,1.,.5))
void main(){vec2 u=gl_FragCoord.xy*uK.xy+uK.zw,f=floor(u);u-=f;ivec2 p=ivec2(f),m=textureSize(tD,0)-1;
vec3 b=F(0,-1),c=F(1,-1),e=F(-1,0),f0=F(0,0),g=F(1,0),h=F(2,0),i=F(-1,1),j=F(0,1),k=F(1,1),l=F(2,1),n=F(0,2),o=F(1,2);
float lb=L(b),lc=L(c),le=L(e),lf=L(f0),lg=L(g),lh=L(h),li=L(i),lj=L(j),lk=L(k),ll=L(l),ln=L(n),lo=L(o);vec3 d=vec3(0.);
set(d,(1.-u.x)*(1.-u.y),lb,le,lf,lg,lj);set(d,u.x*(1.-u.y),lc,lf,lg,lh,lk);set(d,(1.-u.x)*u.y,lf,li,lj,lk,ln);set(d,u.x*u.y,lg,lj,lk,ll,lo);
float r=dot(d.xy,d.xy);vec2 D=r<1./32768.?vec2(1.,0.):d.xy/sqrt(r);float q=d.z*.5;q*=q;float st=1./max(abs(D.x),abs(D.y));vec2 z=vec2(1.+(st-1.)*q,1.-.5*q);float lob=.5-.29*q,cl=1./lob;vec4 a=vec4(0.);
#define T(x,y,v) tap(a,vec2(x,y)-u,D,z,lob,cl,v);
T(0.,-1.,b)T(1.,-1.,c)T(-1.,1.,i)T(0.,1.,j)T(0.,0.,f0)T(-1.,0.,e)T(1.,1.,k)T(2.,1.,l)T(2.,0.,h)T(1.,0.,g)T(1.,2.,o)T(0.,2.,n)
gl_FragColor=vec4(clamp(a.rgb/a.w,min(min(f0,g),min(j,k)),max(max(f0,g),max(j,k))),1.);}`;
export class Post{
  constructor(r,samples){this.r=r;this.pr=1;this.w=this.h=4;this.k=1;this.sc=new THREE.Scene();this.cam=new THREE.Camera();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));this.q=new THREE.Mesh(g);this.q.frustumCulled=false;this.sc.add(this.q);
    const rt=(o={})=>new THREE.WebGLRenderTarget(4,4,{type:THREE.UnsignedInt101111Type,format:THREE.RGBFormat,depthBuffer:false,...o}),m=(f,u={},o={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:{tD:{value:null},uP:{value:new THREE.Vector2()},...u},depthTest:false,depthWrite:false,blending:THREE.NoBlending,...o});
    this.rt=rt({type:THREE.HalfFloatType,format:THREE.RGBAFormat,samples,depthBuffer:true});this.B=Array.from({length:LEV},()=>rt());this.R=[rt(),rt()];this.ldr=rt({type:THREE.UnsignedByteType,format:THREE.RGBAFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
    this.strength=.13;this.threshold=2.3;this.mB=m(BRIGHT,{uT:{value:1}});this.mD=m(DOWN);this.mU=m(UP,{uK:{value:1}},{transparent:true,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.ConstantAlphaFactor});this.mM=m(MASK);this.mR=m(RAYS,{uSS:{value:null}});this.mS=m(SOFT);this.mE=m(EASU,{uK:{value:new THREE.Vector4()}});
    this.uniforms={tDiffuse:{value:this.rt.texture},tBloom:{value:this.B[0].texture},tRay:{value:this.R[1].texture},uBl:{value:0},uExp:{value:1.25},uSp:{value:0},uV:{value:.24},uSat:{value:1.2},uT:{value:0},uTint:{value:new THREE.Vector3(1,1,1)},uFade:{value:1},uSS:{value:new THREE.Vector4()},uWarm:{value:0},uPx:{value:new THREE.Vector2()}};this.mR.uniforms.uSS=this.uniforms.uSS;this.mG=m(GRADE,this.uniforms);}
  get mats(){return [this.mB,this.mD,this.mU,this.mM,this.mR,this.mS,this.mE,this.mG];}
  get readBuffer(){return this.rt;}
  // size of the picture on the screen; `k` = part of it that is really drawn
  setPixelRatio(p){this.pr=p;this.size();}
  setSize(w,h,k=this.k){this.w=w;this.h=h;this.k=k;this.size();}
  size(){const W=Math.max(8,Math.floor(this.w*this.pr)),H=Math.max(8,Math.floor(this.h*this.pr)),k=this.k,w=k<1?Math.round(W*k):W,h=k<1?Math.round(H*k):H;if(this.oW===W&&this.oH===H&&this.iW===w&&this.iH===h)return;this.oW=W;this.oH=H;this.iW=w;this.iH=h;this.rt.setSize(w,h);this.B.forEach((t,i)=>t.setSize(Math.max(2,Math.ceil(w/4/2**i)),Math.max(2,Math.ceil(h/4/2**i))));for(const t of this.R)t.setSize(Math.ceil(w/4),Math.ceil(h/4));this.ldr.setSize(k<1?w:4,k<1?h:4);this.uniforms.uPx.value.set(1/w,1/h);this.mE.uniforms.uK.value.set(w/W,h/H,-.5,-.5);}
  pass(m,from,to,p=0){if(from){m.uniforms.tD.value=from.texture;m.uniforms.uP.value.set(p/from.width,p/from.height);}this.q.material=m;this.r.setRenderTarget(to);this.r.render(this.sc,this.cam);}
  // everything after the scene itself
  finish(){const B=this.B,u=this.uniforms;this.mB.uniforms.uT.value=this.threshold;this.pass(this.mB,this.rt,B[0],1);for(let i=1;i<LEV;i++)this.pass(this.mD,B[i-1],B[i],1);
    for(let i=LEV-1;i>0;i--){this.mU.uniforms.uK.value=i===LEV-1?W[i]:1;this.mU.blendAlpha=W[i-1];this.pass(this.mU,B[i],B[i-1],1);}u.uBl.value=this.strength;
    if(u.uSS.value.z>.01){this.pass(this.mM,this.rt,this.R[0],1);this.pass(this.mR,this.R[0],this.R[1]);this.pass(this.mS,this.R[1],this.R[0],1);u.tRay.value=this.R[0].texture;}
    const up=this.iW!==this.oW||this.iH!==this.oH;this.pass(this.mG,null,up?this.ldr:null);if(up)this.pass(this.mE,this.ldr,null);}
}
