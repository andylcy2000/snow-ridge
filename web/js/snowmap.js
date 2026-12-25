// The lie of the snow in small: drifts, bumps, heaps and chopped-up patches never change while one skis over them. So they are not worked out again for every
// pixel of every picture, but painted once into seven square maps round the camera, each twice as wide as the one before and with the same number of points.
// When the camera moves on, only the strips that come into sight are painted (the maps wrap round like a scroll).
import * as THREE from 'three';
import {U,COMMON,SURF,FEAT,mat} from './glsl.js';
export const LV=7,N=1024,T0=1/32,SNAP=8,RIM=40; // maps, points per side, metres per point in the finest one, step of the centre and unused rim in points
const reach=i=>(N/2-RIM)*T0*2**i;
// xy = push on the normal, z = light that reaches the hollows, w = tone. The functions are the ones that lift the mesh (glsl.js)
const FS=/*glsl*/`${COMMON}${SURF}${FEAT}
varying vec2 vW;uniform float uGeo,uD,uTx;
void main(){gX=vec3(uTx,0.,0.);gY=vec3(0.,0.,uTx);vec2 p=vW,q=guv(p);float d=uD;vec4 S=texture2D(tSlope,q);vec2 sl=S.rg;float sd=S.b,steep=length(sl);vec4 fx=feat(p,log2(max(1.,uTx*4.))),m1=texture2D(tM1,q),m2=texture2D(tM2,q),nA=texture2D(tNoise,p/610.);
 float on=smoothstep(-1.5,1.5,sd),un=max(m1.a,clamp(-sd/6.,0.,1.))*(1.-uGeo*smoothstep(.1,.6,m2.g)),road0=smoothstep(.35,.7,m2.r),ft=length(fx.yz),ao=1.;vec2 G=vec2(0.);
 float nf=smoothstep(1400.,60.,d),e=max(.25+d*.0012,uTx*.75);vec2 ex=vec2(e,0.),ez=vec2(0.,e);
 {float a0=0.,ax=0.,az=0.;if(m1.b>.02){a0=m1.b*moguls(p);ax=m1.b*moguls(p+ex);az=m1.b*moguls(p+ez);}
  if(un>.02){a0+=un*pillow(p);ax+=un*pillow(p+ex);az+=un*pillow(p+ez);float wk=wildK(sd,m1.a)*(1.-max(m2.g,m2.b));if(wk>.01){float w0=wk*wild(p);a0+=w0;ax+=wk*wild(p+ex);az+=wk*wild(p+ez);ao*=1.-.22*nf*smoothstep(.06,-.30,w0);}}
  G+=vec2(a0-ax,a0-az)/e*nf;ao*=1.-m1.b*.30*nf*smoothstep(.05,-.25,a0);
  if(uWear>.02){float hk=heapK(sd,m1,steep)*(1.-smoothstep(.02,.08,ft));if(hk>.002){float b0=heaps(p);G+=vec2(b0-heaps(p+ex),b0-heaps(p+ez))*hk/e*nf;ao*=1.-(.55-.20*uFlat)*min(1.,hk*4.)*nf*smoothstep(.10,-.45,b0);}}}
 // chatter, wind crust and scraped patches
 float la=textureLod(tLat,q,0.).r,lk=length(vec2(textureLod(tLat,guv(p+vec2(2.,0.)),0.).r-la,textureLod(tLat,guv(p+vec2(0.,2.)),0.).r-la)*.5),gro=on*(1.-m1.a)*(1.-m1.b*.8)*(1.-smoothstep(.04,.16,ft))*smoothstep(.6,.85,lk)*smoothstep(1.6,1.2,lk)*(1.-uPow),crisp=1.-smoothstep(0.,.45,uCord);
 float skied=smoothstep(.50,.66,texture2D(tNoise,p/37.+nA.rg*.3).g*.6+nA.g*.45-(uCord-.45)*.62);
 float cf=smoothstep(420.,60.,d)*mix(mix(.65,1.,skied),1.15,un)*(1.-.6*road0)*(1.-.62*crisp*gro)*(1.+on*(.85*max(0.,uCord-.45)-.75*uPow*(1.-uCord))),tone=1.;
 if(cf>.001){float c=max(.10+d*.0016,uTx*.75),a=chop(p);G+=vec2(a-chop(p+vec2(c,0.)),a-chop(p+vec2(0.,c)))/c*cf*1.25;ao*=1.-(.20-.09*uFlat)*cf*smoothstep(.10,-.26,a);tone*=1.+.035*(1.-uFlat)*cf*smoothstep(0.,.08,a);}
 G+=nz(p,64.,1.0).xz*(.35+.65*un)*smoothstep(900.,200.,d)+(nz(p,7.,.55).xz+nz(p,31.,1.1).xz*(1.-m1.r))*un;
 vec2 wp=vec2(p.x*.42+p.y*.91,(-p.x*.91+p.y*.42)*.30);tone*=mix(.955+.09*smoothstep(.3,.7,texture2D(tNoise,wp/21.).g),1.,.72*uFlat);
 gl_FragColor=vec4(G,ao,tone);}`;
// read side: `m` = distance from the camera along the longest axis
export const RELIEF=/*glsl*/`uniform highp sampler2DArray tClip;uniform float uClipLo;
vec4 clipAt(vec2 p,float l){float s=exp2(-l)*${(1/(N*T0)).toFixed(8)};return textureGrad(tClip,vec3(p*s,l),gX.xz*s,gY.xz*s);}
vec4 relief(vec2 p,float m){const vec4 O=vec4(0.,0.,1.,1.);float l=max(ceil(log2(max(m,.01)/${reach(0).toFixed(4)})),uClipLo);if(l>${LV-1}.5)return O;float x=smoothstep(.75,.99,m*exp2(-l)/${reach(0).toFixed(4)});
 vec4 a=clipAt(p,l);if(x>0.)a=mix(a,l>${LV-2}.5?O:clipAt(p,l+1.),x);return a;}`;
export const FAR=reach(LV-1);
export class SnowMap{
  constructor(){
    this.rt=new THREE.WebGLArrayRenderTarget(N,N,LV,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,anisotropy:8});U.tClip.value=this.rt.texture;
    const Q=8,g=this.g=new THREE.BufferGeometry(),ix=[];this.P=new Float32Array(Q*12);this.W=new Float32Array(Q*8);g.setAttribute('position',this.pa=new THREE.BufferAttribute(this.P,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aW',this.wa=new THREE.BufferAttribute(this.W,2).setUsage(THREE.DynamicDrawUsage));for(let i=0;i<Q;i++)ix.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);g.setIndex(ix);
    this.m=mat({depthTest:false,depthWrite:false,blending:THREE.NoBlending,side:THREE.DoubleSide,vertexShader:'attribute vec2 aW;varying vec2 vW;void main(){vW=aW;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FS,uniforms:{uD:{value:1},uTx:{value:1}}});
    const q=new THREE.Mesh(g,this.m);q.frustumCulled=false;this.sc=new THREE.Scene();this.sc.add(q);this.cam=new THREE.Camera();this.box=Array(LV).fill(null);this.old=0;U.uClipLo.value=LV;}
  // only one size of the maps exists; said outright, the card may still read them slantwise (anisotropic), which three.js allows with mipmaps only
  init(r){r.initRenderTarget(this.rt);const gl=r.getContext(),t=r.properties.get(this.rt.texture).__webglTexture;r.state.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAX_LEVEL,0);r.state.unbindTexture();}
  // another resort: nothing painted so far is of use
  clear(){this.box.fill(null);this.old=0;U.uClipLo.value=LV;}
  // the state of the snow has changed: paint all of it again, map by map; until then the old ones will do
  stale(){this.old=(1<<LV)-1;}
  // world rectangle in points -> up to four pieces of the map
  rect(R,x0,z0,x1,z1){for(let x=x0;x<x1;){const a=Math.min(x1,(Math.floor(x/N)+1)*N);for(let z=z0;z<z1;){const b=Math.min(z1,(Math.floor(z/N)+1)*N);R.push([x,z,a,b]);z=b;}x=a;}}
  draw(r,i,R){const t=T0*2**i,w=v=>((v%N)+N)%N;let n=0;const go=()=>{if(!n)return;this.pa.needsUpdate=this.wa.needsUpdate=true;this.g.setDrawRange(0,n*6);this.m.uniforms.uD.value=i?reach(i)*.72:7;this.m.uniforms.uTx.value=t;r.setRenderTarget(this.rt,i);r.render(this.sc,this.cam);n=0;};
    for(const [x0,z0,x1,z1] of R){const a=w(x0)/N*2-1,b=w(z0)/N*2-1,c=a+(x1-x0)/N*2,d=b+(z1-z0)/N*2;this.P.set([a,b,0,c,b,0,a,d,0,c,d,0],n*12);this.W.set([x0*t,z0*t,x1*t,z0*t,x0*t,z1*t,x1*t,z1*t],n*8);if(++n===8)go();}go();}
  // `all`: everything at once (loading, single pictures); otherwise at most `full` whole maps in one frame, the wide ones first
  update(r,x,z,all=false,full=2){let left=all?LV:full,lo=U.uClipLo.value,did=false;for(let i=LV-1;i>=0;i--){const t=T0*2**i,cx=Math.round(x/t/SNAP)*SNAP-N/2,cz=Math.round(z/t/SNAP)*SNAP-N/2,b=this.box[i];
      if(b&&b[0]===cx&&b[1]===cz&&!(this.old>>i&1))continue;const R=[],dx=b?cx-b[0]:N,dz=b?cz-b[1]:N,jump=Math.abs(dx)>=N*.6||Math.abs(dz)>=N*.6;
      if(!b||jump||this.old>>i&1&&left>0){if(left<=0){/* its place is taken by the next wider map until its turn comes */if(!b||jump){this.box[i]=null;lo=Math.max(lo,i+1);}continue;}left--;this.old&=~(1<<i);this.rect(R,cx,cz,cx+N,cz+N);}
      else{if(!dx&&!dz)continue;if(dx>0)this.rect(R,b[0]+N,cz,cx+N,cz+N);else if(dx<0)this.rect(R,cx,cz,b[0],cz+N);if(dz>0)this.rect(R,cx,b[1]+N,cx+N,cz+N);else if(dz<0)this.rect(R,cx,cz,cx+N,b[1]);}
      this.draw(r,i,R);this.box[i]=[cx,cz];did=true;}
    let k=LV;while(k>0&&this.box[k-1])k--;U.uClipLo.value=k;if(did)r.setRenderTarget(null);}
}
