// Frozen lakes, ponds and rivers: clear dark ice with milky patches, scratches and cracks, wind-blown snow lying on it, and the mountains around mirrored in it.
// The lines are kept in two spare channels of the slope picture (glsl.js), the mirrored skyline in a few numbers per direction (Mirror): no further texture and no further pass.
import {U} from './glsl.js';
const BINS=256,HAVE=128,STEP=Math.PI*2/BINS;
U.uMirA={value:new Float32Array(HAVE*4)};U.uMirB={value:new Float32Array(HAVE*4)};
export const ICE=/*glsl*/`
uniform vec4 uMirA[${HAVE}],uMirB[${HAVE}];
// what the ice shows in direction r: the mountains up to the height of the skyline there, above them the sky
vec3 mirr(vec3 r){float t=r.y/max(length(r.xz),1e-4),k=atan(r.z,r.x)*${(BINS/Math.PI/2).toFixed(5)};k+=k<0.?${BINS}.:0.;int i=int(k);float f=fract(k);vec4 a=mix(uMirA[i%${HAVE}],uMirA[(i+1)%${HAVE}],f),b=mix(uMirB[i%${HAVE}],uMirB[(i+1)%${HAVE}],f);
 return mix(mix(a.rgb,b.rgb,smoothstep(.15,.85,t/max(a.w,1e-3))),skyBase(r),smoothstep(a.w*.86-.004,a.w*1.08+.012,t));}
struct Ice{vec3 alb,N;float gl,sc,sn;};
// w: 0 at the shore .. 1 well inside; A, B: noise of 610 m and 83 m
Ice ice(vec2 p,float w,float d,vec4 A,vec4 B){Ice o;vec2 q=vec2(p.x*.83+p.y*.56,p.y*.83-p.x*.56),x=vec2(gX.x*.83+gX.z*.56,gX.z*.83-gX.x*.56),y=vec2(gY.x*.83+gY.z*.56,gY.z*.83-gY.x*.56);
 // the fine lines and the slight waves are read only where the eye can make them out
 float fa=smoothstep(220.,90.,d);vec2 a=vec2(0.),b=a;float fb=smoothstep(430.,250.,d);if(fb>0.)b=textureGrad(tGrad,q/118.+.3,x/118.,y/118.).ba*fb;if(fa>0.)a=textureGrad(tGrad,p/13.,gX.xz/13.,gY.xz/13.).ba*fa;b*=mix(.25,1.,smoothstep(8.,70.,d));
 // snow lies in long tongues along the wind and along the shore
 const vec2 S=vec2(.0034,.0125);vec2 n=textureGrad(tNoise,q*S,x*S,y*S).rg;float m=n.x*.34+n.y*.30+A.g*.22+B.g*.14,cl=B.g*.45+n.y*.25+A.r*.30;if(d<160.)m+=(TG(p/3.7,3.7).g*.6+TG(p/.9,.9).g*.4-.5)*.085*smoothstep(160.,40.,d);
 o.sn=smoothstep(.540,.578,m+.16*uSnowing+.30*smoothstep(.80,.42,w));
 float ck=max(a.y,b.y*.75);o.sc=max(a.x,b.x*.35)*(.35+1.1*smoothstep(.36,.62,n.y));
 o.alb=mix(vec3(.030,.060,.074),vec3(.16,.235,.265),smoothstep(.38,.62,cl));o.alb=mix(o.alb,vec3(.60,.70,.75),clamp(o.sc*.55+ck*.56,0.,1.));o.alb=mix(o.alb,vec3(.84,.87,.915),o.sn);
 o.gl=(1.-o.sn)*(1.-.45*o.sc)*(1.-.40*ck);
 o.N=vec3(0.,1.,0.);if(d<420.)o.N=normalize(o.N+nz(p,47.,.07)*((1.+4.*o.sn)*smoothstep(420.,200.,d)));return o;}
// light that the smooth surface throws back: mirrored surroundings, and the sun as a bright spot that the scratches draw out
vec3 gloss(vec3 c,Ice o,vec3 V,float sh,float k){if(o.gl*k<.02)return c;vec3 r=reflect(-V,o.N);r.y=abs(r.y);float g=o.gl*k;c=mix(c,mirr(r),(.035+.965*pow(1.-clamp(V.y,0.,1.),5.))*g*.92);// worn ice draws the sun out into a streak towards the eye: narrow across, long in height
 vec2 u=normalize(r.xz),s=normalize(uSunDir.xz);float a=u.x*s.y-u.y*s.x,e=r.y-uSunDir.y;a*=a;e*=e;if(a*130.+e*14.>5.||dot(u,s)<0.)return c;return c+uSunCol*(sh*g*(exp(-a*900.-e*260.)*1.5+exp(-a*130.-e*14.)*(.16+1.1*o.sc)));}`;
// scratches (first channel) and cracks (second) of a tile that repeats, drawn once
export function lines(n){
  const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true});let s=77;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
  x.fillStyle='#000';x.fillRect(0,0,n,n);x.globalCompositeOperation='lighter';x.lineCap='round';
  // every line is drawn again beyond the edges it crosses, so that the tiles join
  const path=(P,w,col)=>{let a=1e9,b=-1e9,e=1e9,f=-1e9;for(const q of P){a=Math.min(a,q[0]);b=Math.max(b,q[0]);e=Math.min(e,q[1]);f=Math.max(f,q[1]);}x.strokeStyle=col;x.lineWidth=w;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(b+i*n<-3||a+i*n>n+3||f+j*n<-3||e+j*n>n+3)continue;x.beginPath();P.forEach((q,k)=>x[k?'lineTo':'moveTo'](q[0]+i*n,q[1]+j*n));x.stroke();}};
  const arc=(px,py,a,l,b)=>{const P=[];for(let k=0;k<=10;k++){P.push([px,py]);px+=Math.cos(a)*l/10;py+=Math.sin(a)*l/10;a+=b/10;}return P;};
  for(let i=0;i<210;i++){const l=n*(.05+.55*rnd()**2),v=22+125*rnd()**2|0,a=rnd()*6.283,b=(rnd()-.5)*1.1,px=rnd()*n,py=rnd()*n;path(arc(px,py,a,l,b),.9+.6*rnd(),`rgb(${v},0,0)`);if(rnd()<.3)path(arc(px+3+3*rnd(),py+2,a,l*.9,b),.7,`rgb(${v*.7|0},0,0)`);}
  const crack=(px,py,a,l,w,v,dep)=>{const P=[[px,py]];let k=0;while(k<l){const t=n*(.012+.035*rnd());a+=(rnd()-.5)*.75;px+=Math.cos(a)*t;py+=Math.sin(a)*t;P.push([px,py]);k+=t;if(dep&&rnd()<.13)crack(px,py,a+(rnd()<.5?-1:1)*(.5+.7*rnd()),l*.35*rnd()+n*.03,w*.65,v*.75,dep-1);}path(P,w*3.4,`rgb(0,${v*.16|0},0)`);path(P,w,`rgb(0,${v*.8|0},0)`);};
  for(let i=0;i<5;i++)crack(rnd()*n,rnd()*n,rnd()*6.283,n*(.5+.7*rnd()),1.5+.7*rnd(),215,2);
  // softened a little: seen from close by a slanting line would show its steps
  const d=x.getImageData(0,0,n,n).data,o=new Uint8Array(n*n*4),K=[1,2,1,2,4,2,1,2,1];for(let j=0;j<n;j++)for(let i=0;i<n;i++)for(let c=0;c<2;c++){let t=0;for(let k=0;k<9;k++)t+=K[k]*d[((j+(k/3|0)-1+n)%n*n+(i+k%3-1+n)%n)*4+c];o[(j*n+i)*4+c]=Math.min(255,t/11);}
  return o;
}
// The skyline as the water sees it. A ray that touches the ice at distance s and climbs again reaches the height y at distance D beyond when (y+h)/D equals h/s, h = height of the eye above the ice:
// so one number per direction, the largest (y+h)/D behind the water, tells where the mirrored mountains end
export class Mirror{
  constructor(w){this.w=w;this.at=null;this.i=0;this.n=0;this.lvl=0;const L=this.cells=[],{m2,h,nx,nz,cell}=w,s=Math.max(1,Math.round(48/cell));if(!w.meta.snowcore||w.meta.lakes)for(let j=s>>1;j<nz;j+=s)for(let i=s>>1;i<nx;i+=s){const k=j*nx+i;if(m2[k*4+1]>150)L.push(i*cell-w.hx,j*cell-w.hz,h[k]);}
    this.A=U.uMirA.value;this.B=U.uMirB.value;for(let i=0;i<HAVE;i++){this.A.set([.25,.29,.35,.05],i*4);this.B.set([.4,.45,.52,0],i*4);}}
  // the ice that counts: the nearest in front of the eye
  level(c,fx,fz){const L=this.cells;let b=1e9,y=null;for(let i=0;i<L.length;i+=3){const x=L[i]-c.x,z=L[i+1]-c.z,d=Math.hypot(x,z);if(d<b&&(d<90||x*fx+z*fz>d*.3)&&L[i+2]<c.y){b=d;y=L[i+2];}}this.near=b;return y;}
  update(c,fx,fz){
    if(!this.cells.length)return;const w0=this.was;if(!w0||(w0[0]-c.x)**2+(w0[1]-c.z)**2>400)this.n=0;/* a cut to another place */this.was=[c.x,c.z];if(this.n--<=0){this.n=20;const y=this.level(c,fx,fz);if(y!==null){if(Math.abs(y-this.lvl)>3)this.at=null;this.lvl=y;}}if(this.near>3000)return;
    const mid=Math.floor(Math.atan2(fz,fx)/STEP),a=mid-HAVE/2+1,o=this.at,S=U.uSunDir.value,q=U.uSunCol.value,z=U.uAmb.value,li=S.x*3+S.y*5+S.z+q.x+q.z*2+z.x*7+U.uHor.value.y,/* another place or another light: all of it at once */jump=!o||(o[0]-c.x)**2+(o[1]-c.z)**2>1600||Math.abs(li-this.li)>.05;if(jump)this.li=li;
    if(jump)for(let k=0;k<HAVE;k++)this.bin(c,a+k,S);
    else{let t=mid-o[2];if(t>BINS/2)t-=BINS;if(t<-BINS/2)t+=BINS;/* the directions that have just come into range, then a few of the others in turn */const m=Math.min(HAVE,Math.abs(t));for(let k=0;k<m;k++)this.bin(c,t>0?a+HAVE-1-k:a+k,S);for(let k=0;k<6;k++)this.bin(c,a+(this.i=(this.i+37)%HAVE),S);}
    this.at=jump?[c.x,c.z,mid]:[o[0]+(c.x-o[0])*.06,o[1]+(c.z-o[1])*.06,mid];
  }
  bin(c,k,S){
    const w=this.w,M=w.mid,l=this.lvl,h=Math.max(.5,c.y-l),ux=Math.cos(k*STEP),uz=Math.sin(k*STEP),T=this.T||(this.T=new Float32Array(64*4)),q=w.cell,m=M.cell,nx=w.nx,sc=U.uSunCol.value,am=U.uAmb.value,ho=U.uHor.value,fd=U.uFogD.value;let n=0,top=0,wet=0,see=-9;
    for(let D=9;D<14000&&n<64;D+=!wet&&D<1600?Math.min(24,D*.13):D*(D<400?.13:.19)){const x=c.x+ux*D,z=c.z+uz*D;let y,gx,gz,tr=0;
      if(Math.abs(x)<w.hx-4*q&&Math.abs(z)<w.hz-4*q){const i=Math.round((z+w.hz)/q)*nx+Math.round((x+w.hx)/q),j=i*4;y=w.h[i];/* what counts is the land behind the last water that the eye can see */if(w.m2[j+1]>128){if(Math.abs(y-l)<4&&(y+.5-c.y)/D>=see){wet=1;top=n=0;}continue;}see=Math.max(see,(y-c.y)/D);if(!wet)continue;const e=D>300?3:1;gx=(w.h[i+e]-w.h[i-e])/(2*e*q);gz=(w.h[i+e*nx]-w.h[i-e*nx])/(2*e*q);/* trees: an average across the direction, since seen flat they hide the snow between them */const s=Math.min(D*.022,60)/q,oi=Math.round(-uz*s),oj=Math.round(ux*s),m1=w.m1,at=f=>m1[Math.min(m1.length-4,Math.max(0,j+(oj*f*nx+oi*f)*4))]||0;tr=(m1[j]*2+at(1)+at(-1)+at(2)+at(-2))/1530;y+=9*tr;tr=Math.min(1,tr*1.7);}
      else{const r=M.size/2;if(Math.abs(x)>r-m*2||Math.abs(z)>r-m*2)break;const i=Math.round((z+r)/m)*M.n+Math.round((x+r)/m);y=M.h[i];gx=(M.h[i+1]-M.h[i-1])/(2*m);gz=(M.h[i+M.n]-M.h[i-M.n])/(2*m);}
      const t=(y-l+h)/D;if(y<l+.8||t<=top)continue;top=t;const f=1/Math.hypot(gx,1,gz),L=Math.max(0,(S.y-gx*S.x-gz*S.z)*f),v=Math.exp(-D*fd),st=Math.hypot(gx,gz),ro=Math.min(.9,Math.max(0,(st-.5)*1.5)),B=(1-ro)*(1-tr*.82);
      for(let e=0;e<3;e++){const alb=.86*B+(e===2?.11:e?.10:.085)*(1-B),s=e===0?'x':e===1?'y':'z';T[n*4+e]=alb*(sc[s]*L+am[s])*v+ho[s]*(1-v);}T[n*4+3]=t;n++;}
    const o=((k%HAVE)+HAVE)%HAVE*4,A=this.A,B=this.B;if(!n){A[o]=B[o]=ho.x;A[o+1]=B[o+1]=ho.y;A[o+2]=B[o+2]=ho.z;A[o+3]=.004;return;}
    // lower and upper half of the mirrored slope, each step weighted by the height it takes up
    let p=0,wa=0,wb=0;const a=[0,0,0],b=[0,0,0];for(let i=0;i<n;i++){const t=T[i*4+3],e=t-p,hi=Math.min(1,Math.max(0,(t+p)/2/top)),g=e*hi,f=e*(1-hi);p=t;wa+=f;wb+=g;for(let j=0;j<3;j++){a[j]+=T[i*4+j]*f;b[j]+=T[i*4+j]*g;}}
    for(let j=0;j<3;j++){A[o+j]=wa>1e-9?a[j]/wa:T[j];B[o+j]=wb>1e-9?b[j]/wb:T[(n-1)*4+j];}A[o+3]=top;B[o+3]=0;/* neighbours share some of their colour, so that no direction stands out */for(const p of[o?o-4:HAVE*4-4,(o+4)%(HAVE*4)])if(Math.abs(A[p+3]-top)<.05)for(let j=0;j<3;j++){A[o+j]+=(A[p+j]-A[o+j])*.3;B[o+j]+=(B[p+j]-B[o+j])*.3;}
  }
}
