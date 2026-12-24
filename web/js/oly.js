// Freestyle venues of the Games (雲頂 in 2022, and the same three courses at the other host resorts): moguls, slopestyle and aerials. The snow shapes are baked once into a 25 cm grid
// that the physics reads directly and the terrain shader samples as a texture, so what you see is what the skis ride on.
import {Tr,Nm} from './i18n.js';
import * as THREE from 'three';
import {U} from './glsl.js';
import {MB,objMat,objShadow} from './props.js';
import {Race} from './race.js';
const cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);},rad=Math.PI/180,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const D=.25;
export const OLY=[{n:Tr('雪上技巧'),d:Tr('25° 陡坡,滿場半公尺高的雪包,兩座小跳台。先煞車控速,轉彎吃掉每一顆'),c:'雪上技巧(奧運)'},{n:Tr('坡面障礙技巧'),d:Tr('連續滾浪加三座跳台,最後一座台高 5 m、平台 21 m;右側有較小的跳台'),c:'坡面障礙技巧(奧運)'},{n:Tr('空中技巧'),d:Tr('三座跳台:左 25°、中 33°、右 42°。約 45 km/h 起跳最剛好,太快會飛過落地坡'),c:'空中技巧(奧運)'}];
// kickers: s = lip, q = lane centre (+ right), th = lip angle against the slope under it, H height, T flat deck, w width
const DEF={'雪上技巧(奧運)':{k:'mogul',HW:19,lv:4,grade:[[0,6],[16,10],[22,25.1],[250,25.1],[262,14],[400,5]],zone:[[23,47],[69,204],[226,250]],J:[{s:55,q:0,th:25,H:.85,T:1.2,w:11,ld:12},{s:212,q:0,th:27,H:1.0,T:1.2,w:11,ld:12}]},
 '坡面障礙技巧(奧運)':{k:'slope',HW:46,lv:4,roll:[[34,126,1.0],[388,452,1.15]],J:[{s:208,q:-9,th:24,H:2.0,T:9,w:13},{s:208,q:10,th:18,H:1.1,T:5,w:10},{s:322,q:-9,th:27,H:3.0,T:13,w:14},{s:322,q:10,th:20,H:1.5,T:7,w:10},{s:520,q:-9,th:31,H:5.0,T:21,w:17},{s:520,q:12,th:22,H:2.1,T:10,w:11}]},
 '空中技巧(奧運)':{k:'air',HW:21,lv:4,grade:[[0,8],[6,20.2],[45,20.2],[51,3],[66,3],[69,33],[93,33],[104,7],[300,5]],J:[{s:59,q:-9,th:25,H:1.0,T:.6,w:4.2,ld:0},{s:59,q:0,th:33,H:1.6,T:.6,w:4.2,ld:0},{s:59,q:9,th:42,H:2.4,T:.6,w:4.2,ld:0}]}};
class Patch{
  constructor(w,c,d){this.w=w;this.c=c;this.d=d;this.k=d.k;c.feat=this;c.level=d.lv;const P=c.pts,A=this.A=P[0],B=P[P.length-1],L=Math.hypot(B[0]-A[0],B[1]-A[1]);this.u=[(B[0]-A[0])/L,(B[1]-A[1])/L];this.n=[-this.u[1],this.u[0]];this.yaw=Math.atan2(...this.u);this.L=L;this.HW=d.HW;
    // the mapped line may bend a little: the lane centre follows it
    const C=P.map(p=>this.uv(...p));this.mid=s=>{let i=0;while(i<C.length-2&&C[i+1][0]<s)i++;const a=C[i],b=C[i+1];return a[1]+(b[1]-a[1])*cl((s-a[0])/(b[0]-a[0]||1),0,1);};
    if(d.grade)this.sculpt(d.grade);this.clear();this.bake();
    let mx=0,h0=w.H0(...A),h1=w.H0(...this.xz(L,this.mid(L)));for(let s=8;s<L-8;s+=2)mx=Math.max(mx,Math.atan((w.H0(...this.xz(s-6,this.mid(s)))-w.H0(...this.xz(s+6,this.mid(s))))/12)/rad);c.max=Math.round(mx);c.avg=+(Math.atan((h0-h1)/L)/rad).toFixed(1);}
  uv(x,z){const X=x-this.A[0],Z=z-this.A[1];return [X*this.u[0]+Z*this.u[1],X*this.n[0]+Z*this.n[1]];}
  xz(s,q){return [this.A[0]+this.u[0]*s+this.n[0]*q,this.A[1]+this.u[1]*s+this.n[1]*q];}
  cells(m,f){const w=this.w,X=[],Z=[];for(const s of[-m,this.L+m])for(const q of[-this.HW-m,this.HW+m]){const [x,z]=this.xz(s,q);X.push(x);Z.push(z);}const i0=Math.max(0,Math.floor((Math.min(...X)+w.hx)/w.cell)),i1=Math.min(w.nx-1,Math.ceil((Math.max(...X)+w.hx)/w.cell)),j0=Math.max(0,Math.floor((Math.min(...Z)+w.hz)/w.cell)),j1=Math.min(w.nz-1,Math.ceil((Math.max(...Z)+w.hz)/w.cell));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const [s,q]=this.uv(i*w.cell-w.hx,j*w.cell-w.hz);f(j*w.nx+i,s,q);}}
  // cut the mountain to the competition profile: slope angles in degrees along the run, scaled to meet the real drop
  sculpt(G){const w=this.w,ang=s=>{let i=0;while(i<G.length-2&&G[i+1][0]<s)i++;const a=G[i],b=G[i+1];return a[1]+(b[1]-a[1])*cl((s-a[0])/(b[0]-a[0]),0,1);},N=Math.ceil(this.L)+60,Y=[w.H0(...this.A)];for(let i=1;i<N;i++)Y.push(Y[i-1]-Math.tan(ang(i-.5)*rad));
    const e=this.L-4,ty=w.H0(...this.xz(e,0)),gap=ty-Y[e|0];this.gap=gap;const y=s=>{const i=cl(s,0,N-1.01),k=i|0;return Y[k]+(Y[k+1]-Y[k])*(i-k);};
    // whatever does not fit is taken up beside and below the run
    this.cells(34,(k,s,q)=>{if(s<-14||s>this.L+34)return;const a=(1-ss(this.HW-2,this.HW+15,Math.abs(q)))*ss(-14,3,s)*(1-ss(this.L-6,this.L+34,s));if(a>0)w.h[k]+=(y(s)-w.h[k])*a;});}
  // groomed snow around the shapes instead of the random natural bumps
  clear(){const w=this.w;this.cells(8,(k,s,q)=>{if(s>-6&&s<this.L+6&&Math.abs(q-this.mid(s))<this.HW+4){w.m1[k*4+2]=0;w.m1[k*4+3]=0;const e=Math.min(this.HW-Math.abs(q-this.mid(s)),s+6,this.L+6-s);if(w.sd[k]<cl(e,-2,6)){w.sd[k]=cl(e,-2,6);w.m1[k*4]=0;}}});}
  bake(){const d=this.d,ns=this.ns=Math.ceil(this.L/D)+1,nq=this.nq=Math.round(2*this.HW/D)+1,F=this.F=new Float32Array(ns*nq),T=this.T=new Float32Array(ns*nq),g=[0,0,0],w=this.w;
    const base=(s,q)=>w.base(...this.xz(s,q),g)[0],grade=(s,q)=>(base(s-9,q)-base(s+9,q))/18,put=(s0,s1,q0,q1,f)=>{for(let i=Math.max(0,Math.ceil(s0/D));i<=Math.min(ns-1,s1/D);i++)for(let j=Math.max(0,Math.ceil((q0+this.HW)/D));j<=Math.min(nq-1,(q1+this.HW)/D);j++){const k=i*nq+j;F[k]=f(i*D,j*D-this.HW,F[k],k);}};
    let sd=4711;const rnd=()=>(sd=(sd*1103515245+12345)&0x7fffffff,(sd>>8&0xffff)/65536);
    // moguls: staggered rows every 3.6 m, 3.9 m apart across, each with its own size, a gentle upper face and a steep lower one
    if(d.zone){const P=3.6,W=3.9,M=[],R=Math.ceil(this.L/P)+2,Q=5;for(let r=0;r<R;r++){M.push([]);for(let m=-Q;m<=Q;m++)M[r].push([r*P+(rnd()-.5)*.8,(m+(r&1?.5:0))*W+(rnd()-.5)*.7,.80+rnd()*.42]);}
      const O=new Float32Array(F.length);for(let i=0;i<ns;i++){const s=i*D;let z=0;for(const [a,b] of d.zone)z=Math.max(z,ss(a-1.5,a+2.5,s)*(1-ss(b-2.5,b+1.5,s)));if(!z)continue;for(let j=0;j<nq;j++){const q=j*D-this.HW,e=z*(1-ss(10.2,13,Math.abs(q)));if(!e)continue;let h=0;const r0=Math.round(s/P);for(let r=Math.max(0,r0-1);r<=Math.min(R-1,r0+1);r++)for(const o of M[r]){const x=s-o[0],y=q-o[1];if(Math.abs(y)>2.4)continue;const t=1-(x*x)/(x>0?5.0:9.0)-(y*y)/3.7;if(t>0)h=Math.max(h,o[2]*(1-(1-t)*(1-t)*.55-.45*(1-t)));}O[i*nq+j]=e*(h*.74-.30);}}
      let B=O;for(let p=0;p<3;p++){const o=B;B=o.slice();for(let i=1;i<ns-1;i++)for(let j=1;j<nq-1;j++){const k=i*nq+j;B[k]=(o[k]*4+(o[k-1]+o[k+1]+o[k-nq]+o[k+nq])*2+o[k-nq-1]+o[k-nq+1]+o[k+nq-1]+o[k+nq+1])/16;}}for(let k=0;k<F.length;k++)F[k]=B[k];}
    for(const [a,b,H] of d.roll||[]){const n=Math.round((b-a)/15.5),l=(b-a)/n;put(a,b,-this.HW,this.HW,(s,q,o)=>o+H*.5*(1-Math.cos((s-a)/l*2*Math.PI))*(1-ss(14,20,Math.abs(q-this.mid(s)))));}
    this.J=d.J.map(j=>{const m=this.mid(j.s),q0=j.q+m,air=d.k==='air',al=grade(j.s+j.T/2,q0),R=j.H/(1-Math.cos(j.th*rad)),Lr=R*Math.sin(j.th*rad),table=j.T>3,N=Math.ceil((Lr+j.T+70)/D),r=new Float32Array(N),rise=al-Math.tan(3.5*rad),fall=Math.tan(Math.min(37*rad,Math.atan(al)+14*rad))-al;let e=0;
      for(let i=0;i<N;i++){const x=i*D-Lr;let y;if(x<=0)y=R-Math.sqrt(Math.max(0,R*R-(x+Lr)**2));else if(table){const top=j.H-.30*Math.min(1,x/.5)+rise*Math.min(x,j.T);y=x<j.T?top:top-fall*(x-j.T);}else y=j.H*(1-ss(j.T*.5,j.T+j.H*.9,x));if(y<=0&&x>0){y=0;e=e||x;}r[i]=y;}
      if(table){const l0=Math.ceil((Lr+1.4)/D);for(let p=0;p<3;p++){const o=r.slice();for(let i=l0;i<N-8;i++){let v=0;for(let k=-6;k<=6;k++)v+=o[Math.max(l0-1,Math.min(N-1,i+k))];r[i]=v/13;}}}
      const end=e+(table?6:0);put(j.s-Lr,j.s+end,q0-j.w/2-9,q0+j.w/2+9,(s,q,o,k)=>{const t=(s-j.s+Lr)/D,i=Math.min(N-2,t|0),y=r[i]+(r[i+1]-r[i])*(t-i),X=j.w/2+(table?1.6*ss(1,j.T,s-j.s):0),b=(X+y*(table?1.15:.35)-Math.abs(q-q0))/(table?1.15:.35),v=Math.min(y,Math.max(0,b));const dq=Math.abs(q-q0);if((s<=j.s+.01&&s>j.s-.5&&dq<j.w/2+.1)||(s>j.s-Lr&&s<=j.s&&Math.abs(dq-j.w/2)<.2)||(table&&s>j.s+j.T-.2&&s<j.s+j.T+.4&&dq<j.w/2+2))T[k]=1;return table?Math.max(o,v):y>0?Math.max(o*(1-ss(0,.25,v)),v):o;});
      return {...j,q0,Lr,end};});
    // never a ledge at the rim of the grid
    for(let i=0;i<ns;i++)for(let j=0;j<nq;j++){const e=Math.min(i,ns-1-i,j,nq-1-j)*D;if(e<3)F[i*nq+j]*=ss(0,3,e);}}
  f(s,q,o){const a=s/D,b=(q+this.HW)/D;if(!(a>=0&&b>=0&&a<this.ns-1&&b<this.nq-1)){o[0]=o[1]=o[2]=0;return o;}const i=a|0,j=b|0,f=a-i,e=b-j,F=this.F,n=this.nq,k=i*n+j,A=F[k],B=F[k+1],C=F[k+n],E=F[k+n+1];o[0]=(A*(1-e)+B*e)*(1-f)+(C*(1-e)+E*e)*f;o[1]=((C-A)*(1-e)+(E-B)*e)/D;o[2]=((B-A)*(1-f)+(E-C)*f)/D;return o;}
  // a kicker (or its deck) at this spot?
  ramp(s,q){for(const j of this.J)if(s>j.s-j.Lr-2&&s<j.s+j.T+2&&Math.abs(q-j.q0)<j.w/2+2)return j;return null;}
}
export class Oly{
  constructor(w){this.w=w;this.P=[];for(const c of w.meta.courses)if(DEF[c.name])this.P.push(new Patch(w,c,DEF[c.name]));this.o=[0,0,0];this.atlas();}
  atlas(){const W=Math.max(...this.P.map(p=>p.ns)),H=this.P.reduce((a,p)=>a+p.nq+8,0),A=new Uint16Array(W*H*4),h=THREE.DataUtils.toHalfFloat;let v0=0;for(const p of this.P){p.v0=v0;const {F,T,ns,nq}=p;for(let i=0;i<ns;i++)for(let j=0;j<nq;j++){const k=i*nq+j,o=((v0+j)*W+i)*4;A[o]=h(F[k]);A[o+1]=h((F[Math.min(ns-1,i+1)*nq+j]-F[Math.max(0,i-1)*nq+j])/(2*D));A[o+2]=h((F[i*nq+Math.min(nq-1,j+1)]-F[i*nq+Math.max(0,j-1)])/(2*D));A[o+3]=h(T[k]);}v0+=nq+8;}
    const t=this.tex=new THREE.DataTexture(A,W,H,THREE.RGBAFormat,THREE.HalfFloatType);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;this.sz=[W,H];}
  bind(){U.tFx.value=this.tex;U.uFxS.value.set(1/this.sz[0],1/this.sz[1],1/D);this.P.forEach((p,i)=>{U.uFx.value[i].set(p.A[0],p.A[1],p.u[0],p.u[1]);U.uFxL.value[i].set((p.ns-1)*D,p.HW,p.v0,1);});U.uFxN.value=this.P.length;}
  at(x,z){for(const p of this.P){const [s,q]=p.uv(x,z);if(s>=0&&s<=p.L&&Math.abs(q)<p.HW)return [p,s,q];}return null;}
  add(x,z,g){for(const p of this.P){const X=x-p.A[0],Z=z-p.A[1],s=X*p.u[0]+Z*p.u[1];if(s<0||s>p.L)continue;const q=X*p.n[0]+Z*p.n[1];if(q>p.HW||q<-p.HW)continue;const o=p.f(s,q,this.o);g[0]+=o[0];g[1]+=o[1]*p.u[0]+o[2]*p.n[0];g[2]+=o[1]*p.u[1]+o[2]*p.n[1];break;}return g;}
  mog(x,z){const a=this.at(x,z);return !!a&&a[0].k==='mogul'&&Math.abs(a[2])<12.5&&a[0].d.zone.some(q=>a[1]>q[0]&&a[1]<q[1]);}
  // close enough for the terrain mesh to need its finest squares?
  near(p){for(const c of this.P){const [s,q]=c.uv(p.x,p.z);if(s>-110&&s<c.L+110&&Math.abs(q)<c.HW+110)return true;}return false;}
  build(){const w=this.w,b=new MB(),R=[.70,.045,.05],B=[.035,.13,.62],GY=[.55,.57,.60];this.g=new THREE.Group();this.sh=new THREE.Group();
    for(const p of this.P){const y=(s,q)=>w.seen(...p.xz(s,q)),at=(s,q,h)=>{const [x,z]=p.xz(s,q);return V(x,y(s,q)+h,z);},M=(s,q,h)=>{const [x,z]=p.xz(s,q);return new THREE.Matrix4().makeRotationY(p.yaw).setPosition(x,y(s,q)+h,z);};
      const flag=(s,q,c)=>{b.cyl(at(s,q,-.4),at(s,q,1.9),.022,.018,[.2,.2,.22],6);const n=at(s,q,1.85),o=at(s,q,1.2),[x,z]=p.xz(s,q),d=q>p.mid(s)?1:-1,e=(h,k)=>V(x+p.n[0]*d*k,n.y-1.85+h,z+p.n[1]*d*k);b.quad(n,e(1.85,.62),e(1.2,.62),o,c);b.quad(o,e(1.2,.62),e(1.85,.62),n,c);};
      const arch=(s,wd,t,co,h)=>{for(const g of[-1,1]){b.cyl(at(s,p.mid(s)+g*wd,-1),at(s,p.mid(s)+g*wd,h+1.6),.11,.11,GY,8);}const [x,z]=p.xz(s,p.mid(s)),m=new THREE.Matrix4().makeRotationY(p.yaw).setPosition(x,w.H0(x,z)+h+.8,z);b.box(0,0,0,wd*2,1.4,.14,co,0,1,m);Race.prototype.sign.call(this,t,wd*2-.3,1.26,m);};
      const T=OLY.find(o=>o.c===p.c.name).n,red=[.62,.05,.05],nav=[.05,.14,.42];
      if(p.k==='mogul'){arch(11,8,T+'  START',nav,4.2);arch(p.L-22,9,'FINISH',red,4.6);// control gates the skier passes between, red and blue in turn
        for(let s=30,i=0;s<250;s+=24,i++)for(const g of[-1,1])flag(p.ramp(s,0)?s-10:s,g*5.2,i&1?B:R);for(let s=24;s<252;s+=9)for(const g of[-1,1])b.cyl(at(s,g*13.4,-.4),at(s,g*13.4,1.1),.03,.03,[.85,.36,.06],6);
        const m=M(p.L-14,15,0);b.box(0,2.2,0,6,3.0,3,[.75,.77,.80],0,1,m);b.box(0,2.7,-1.53,5.4,1.1,.06,[.05,.07,.10],.35,0,m);for(const x of[-2.6,2.6])for(const z of[-1.2,1.2])b.box(x,-.2,z,.2,2.6,.2,GY,0,0,m);}
      else if(p.k==='air'){arch(3,8,T+'  START',nav,4.0);for(let s=70;s<96;s+=6)for(const g of[-1,1])flag(s,g*16,B);const m=M(58,17.5,0);b.box(0,1.9,0,3,3.8,5,[.75,.77,.80],0,1,m);b.box(-1.53,2.9,0,.06,1.1,4.2,[.05,.07,.10],.35,0,m);}
      else{arch(12,12,T+'  START',nav,4.8);arch(p.L-20,14,'FINISH',red,5.2);}
      for(const j of p.J)for(const g of[-1,1]){const e=j.w/2+(j.T>3?j.H*1.15+1:.7);flag(j.s-1,j.q0+g*e,R);if(j.T>3)flag(j.s+j.T,j.q0+g*(e+3),B);}}
    const G=b.geo();this.g.add(new THREE.Mesh(G,objMat(.4)));this.sh.add(new THREE.Mesh(G,objShadow()));}
  dispose(){this.tex.dispose();for(const m of[...(this.g?.children||[]),...(this.sh?.children||[])]){m.geometry.dispose();m.material.dispose();}}
}
