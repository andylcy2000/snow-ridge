// The rider near the camera: ski wear that was hung on the body and left to fold by itself (once standing tall, once crouching deep),
// helmet, goggles, face, boots, gloves and pack. data/rider.bin holds a coarse net of the cloth; it is refined here, once.
import * as THREE from 'three';
import {wt} from './body.js';
let K=null;
try{const r=await fetch('data/rider.bin');if(r.ok){const b=await r.arrayBuffer(),n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),T={i2:Int16Array,u2:Uint16Array,i1:Int8Array,u1:Uint8Array};K={bend:h.bend,s:h.s/32767,a:k=>{const [o,m,t]=h.a[k];return new T[t](b,4+n+o,m);}};}}catch{}
export const BEND=K?K.bend:null;
const f3=q=>{const o=new Float32Array(q.length);for(let i=0;i<o.length;i++)o[i]=q[i]*K.s;return o;};
// one step of refining a net of four-sided faces: which old points make up each new one. Hems stay on their own line
function refine(F,nv){const nf=F.length/4,id=new Map(),ea=[],eb=[],ec=[],fe=new Uint32Array(F.length);
  for(let f=0;f<nf;f++)for(let k=0;k<4;k++){const a=F[f*4+k],b=F[f*4+(k+1&3)],q=a<b?a*65536+b:b*65536+a;let e=id.get(q);if(e===undefined){id.set(q,e=ea.length);ea.push(a);eb.push(b);ec.push(0);}ec[e]++;fe[f*4+k]=e;}
  const ne=ea.length,Q=new Uint32Array(nf*24);let o=0;for(let f=0;f<nf;f++)for(let k=0;k<4;k++){const a=F[f*4+k],b=nv+fe[f*4+k],c=nv+ne+f,d=nv+fe[f*4+(k+3&3)];Q[o++]=a;Q[o++]=b;Q[o++]=c;Q[o++]=a;Q[o++]=c;Q[o++]=d;}
  const n=new Float32Array(nv),rim=new Uint8Array(nv);for(let e=0;e<ne;e++){n[ea[e]]++;n[eb[e]]++;if(ec[e]!==2)rim[ea[e]]=rim[eb[e]]=1;}
  const run=(X,w)=>{const O=new Float32Array((nv+ne+nf)*w),E=nv*w,G=(nv+ne)*w,S=new Float32Array(nv*w),R=new Float32Array(nv*w),B=new Float32Array(nv*w);
    for(let f=0;f<nf;f++)for(let c=0;c<w;c++){let s=0;for(let k=0;k<4;k++)s+=X[F[f*4+k]*w+c];s*=.25;O[G+f*w+c]=s;for(let k=0;k<4;k++){S[F[f*4+k]*w+c]+=s;O[E+fe[f*4+k]*w+c]+=s;}}
    for(let e=0;e<ne;e++)for(let c=0;c<w;c++){const a=ea[e]*w+c,b=eb[e]*w+c,m=(X[a]+X[b])/2,i=E+e*w+c;if(ec[e]===2)O[i]=(m*2+O[i])/4;else{O[i]=m;B[a]+=X[b];B[b]+=X[a];}R[a]+=m;R[b]+=m;}
    for(let v=0;v<nv;v++)for(let c=0;c<w;c++){const i=v*w+c,q=n[v];O[i]=rim[v]?X[i]:(S[i]/q+2*R[i]/q+(q-3)*X[i])/q;}return O;};
  return {Q,run};}
const flat=F=>{const o=new Uint32Array(F.length*1.5);for(let i=0,j=0;i<F.length;i+=4){o[j++]=F[i];o[j++]=F[i+1];o[j++]=F[i+2];o[j++]=F[i];o[j++]=F[i+2];o[j++]=F[i+3];}return o;};
function normals(P,I){const N=new Float32Array(P.length);for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const i of[a,b,c]){N[i]+=x;N[i+1]+=y;N[i+2]+=z;}}return N;}
// lod 1 for the player, up to 2.7 for company; farther people keep the plain body
export function wear(gear,lod,slim){if(!K||lod>2.7)return null;const near=lod<1.5,L=[],I=[];let nv=0;
  ['pants','jacket'].forEach((j,r)=>{const F=K.a(j+'F'),X=[j+'P',`${gear}_${j}_tall`,`${gear}_${j}_deep`].map(k=>f3(K.a(k))),A=['tall','deep'].map(p=>Float32Array.from(K.a(`${gear}_${j}_${p}_a`))),n0=X[0].length/3;let P=X,O=A,T;
    if(near){const q=refine(F,n0);P=X.map(x=>q.run(x,3));O=A.map(x=>q.run(x,1));T=q.Q;}else T=flat(F);
    const n=P[0].length/3,B=new Uint8Array(n*4),W=new Float32Array(n*4);for(let i=0;i<n;i++){const w=wt(P[0][i*3],P[0][i*3+1],P[0][i*3+2],!!r).sort((a,b)=>b[1]-a[1]);let s=0;for(let k=0;k<4;k++)s+=w[k]?.[1]||0;for(let k=0;k<4;k++){B[i*4+k]=w[k]?.[0]||0;W[i*4+k]=(w[k]?.[1]||0)/s;}}
    L.push({n,r,C:P[0],P:P[1],D:P[2],N:normals(P[1],T),M:normals(P[2],T),O,B,W});for(const i of T)I.push(i+nv);nv+=n;});
  // hard parts: only the points in use
  const l=near?'near':'far',S=[...['all',...(slim?[]:['pack']),gear].flatMap(k=>[...K.a(`i_${k}_${l}`)])],mp=new Map(),us=[];for(const i of S){let q=mp.get(i);if(q===undefined){mp.set(i,q=us.length);us.push(i);}I.push(q+nv);}
  const hp=K.a('hP'),hn=K.a('hN'),hr=K.a('hR'),hb=K.a('hB'),hw=K.a('hW'),ha=K.a('hA_'+gear),n=us.length,G={n,R:new Uint8Array(n),P:new Float32Array(n*3),N:new Float32Array(n*3),B:new Uint8Array(n*4),W:new Float32Array(n*4),O:[new Float32Array(n),new Float32Array(n)]};
  us.forEach((u,i)=>{for(let c=0;c<3;c++){G.P[i*3+c]=hp[u*3+c]*K.s;G.N[i*3+c]=hn[u*3+c];}const a=hw[u*2],b=hw[u*2+1];G.B[i*4]=hb[u*2];G.B[i*4+1]=hb[u*2+1];G.W[i*4]=a/(a+b);G.W[i*4+1]=b/(a+b);G.R[i]=hr[u];G.O[0][i]=G.O[1][i]=ha[u];});G.C=G.D=G.P;G.M=G.N;L.push(G);nv+=n;
  const g=new THREE.BufferGeometry(),at=(k,w,Ty,fn,nm=false)=>{const a=new Ty(nv*w);let o=0;for(const q of L){fn(q,a,o);o+=q.n*w;}g.setAttribute(k,new THREE.BufferAttribute(a,w,nm));},cp=k=>(q,a,o)=>a.set(q[k],o),nb=k=>(q,a,o)=>{const N=q[k];for(let i=0;i<q.n;i++){const m=127/(Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1);for(let c=0;c<3;c++)a[o+i*4+c]=Math.round(N[i*3+c]*m);}};
  at('position',3,Float32Array,cp('P'));at('aD',3,Float32Array,cp('D'));at('aC',3,Float32Array,cp('C'));at('normal',4,Int8Array,nb('N'),true);at('aN1',4,Int8Array,nb('M'),true);at('aB',4,Uint8Array,cp('B'));at('aW',4,Float32Array,cp('W'));
  at('aR',1,Uint8Array,(q,a,o)=>q.R?a.set(q.R,o):a.fill(q.r,o,o+q.n));at('aO',4,Uint8Array,(q,a,o)=>{for(let i=0;i<q.n;i++){a[o+i*4]=Math.min(255,q.O[0][i]);a[o+i*4+1]=Math.min(255,q.O[1][i]);}},true);g.setIndex(I);g.wear=true;return g;}
// how far hip and knee are bent, 0 = as in the tall fitting, 1 = as in the deep one
export const flex=(gear,side,hip,knee)=>{const a=K.bend[gear+'_tall'],b=K.bend[gear+'_deep'],q=(v,i)=>Math.max(-.2,Math.min(1.12,(v-a[i])/(b[i]-a[i])));return [q(hip,side*2),q(knee,side*2+1)];};
// the same share the drawing program uses, for figures worked out once
export const share=(r,x,y,fx)=>{if(r>1.5)return 0;const s=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);},m=s(-.06,.06,x),h=fx[1]+(fx[0]-fx[1])*m,k=fx[3]+(fx[2]-fx[3])*m;return r>.5?h:k+(h-k)*s(.50,.68,y);};
