// Shapes of the drivable machines: a snow groomer, a rescue snowmobile and its toboggan.
// Space: +z forward, +y up, +x the driver's left, metres, y=0 on the snow.
import * as THREE from 'three';
import {MB} from './mb.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2;
const RED=[.60,.055,.045],DK=[.045,.048,.055],RUB=[.028,.029,.032],STEEL=[.42,.44,.47],CHR=[.62,.64,.67],GREY=[.17,.18,.20],WH=[.80,.81,.82],YEL=[.86,.58,.05],ORG=[.86,.27,.04];
// ---------- helpers
// rings of points joined into a smooth skin; col may depend on (ring, point)
function loft(b,R,col,{cap=true,loop=true,e=0,s=0}={}){const m=R.length,n=R[0].length,o=b.p.length/3,d1=V(),d2=V(),N=V(),A=V();for(let i=0;i<m;i++)A.add(R[i].reduce((a,p)=>a.add(p),V()).multiplyScalar(1/n));A.multiplyScalar(1/m);
  for(let i=0;i<m;i++){const c=R[i].reduce((a,p)=>a.add(p),V()).multiplyScalar(1/n);for(let k=0;k<n;k++){const p=R[i][k],a=loop?R[i][(k+n-1)%n]:R[i][Math.max(0,k-1)],q=loop?R[i][(k+1)%n]:R[i][Math.min(n-1,k+1)];d1.subVectors(q,a);d2.subVectors(R[Math.min(m-1,i+1)][k],R[Math.max(0,i-1)][k]);N.crossVectors(d1,d2);if(N.lengthSq()<1e-12)N.subVectors(p,c);N.normalize();if(loop&&N.dot(d1.subVectors(p,c))<0)N.negate();b.p.push(p.x,p.y,p.z);b.n.push(N.x,N.y,N.z);b.c.push(...(typeof col==='function'?col(i,k,p):col));b.u.push(e,s);}}
  for(let i=0;i<m-1;i++)for(let k=0;k<(loop?n:n-1);k++){const j=(k+1)%n,a=o+i*n+k,c=o+i*n+j,d=a+n,f=c+n;b.i.push(a,c,d,c,f,d);}
  if(cap&&loop)for(const i of[0,m-1]){const c=R[i].reduce((a,p)=>a.add(p),V()).multiplyScalar(1/n);for(let k=0;k<n;k++)b.tri(c,R[i][k],R[i][(k+1)%n],typeof col==='function'?col(i,k,c):col,e,s);}}
const ell=(z,cy,w,h,ex=2.6,n=22,y0=-9)=>Array.from({length:n},(_,k)=>{const a=k/n*TAU,c=Math.cos(a),s=Math.sin(a);return V(w*Math.sign(c)*Math.abs(c)**(2/ex),Math.max(y0,cy+h*Math.sign(s)*Math.abs(s)**(2/ex)),z);});
// a side profile [[z,y],...] pushed out to both sides; wf(y,z) gives the half width, so walls can lean in
function prism(b,P,wf,col,s=0){const n=P.length,w=typeof wf==='function'?wf:()=>wf,L=P.map(([z,y])=>V(w(y,z),y,z)),R=P.map(([z,y])=>V(-w(y,z),y,z)),c=P.reduce((a,p)=>[a[0]+p[0]/n,a[1]+p[1]/n],[0,0]),CL=V(w(c[1],c[0]),c[1],c[0]),CR=V(-w(c[1],c[0]),c[1],c[0]);
  for(let i=0;i<n;i++){const j=(i+1)%n;b.quad(L[i],R[i],R[j],L[j],col,0,s);b.tri(CL,L[i],L[j],col,0,s);b.tri(CR,R[i],R[j],col,0,s);}}
const bar=(b,a,c,r,col,k=8)=>b.cyl(V(...a),V(...c),r,r,col,k);
const path=(b,P,r,col,k=8)=>{for(let i=1;i<P.length;i++)bar(b,P[i-1],P[i],r,col,k);};
// outline of a belt wrapped round wheels [[z,y,r],...]
function wrap(W){const P=[];for(const [z,y,r] of W)for(let i=0;i<48;i++)P.push([z+Math.cos(i/48*TAU)*r,y+Math.sin(i/48*TAU)*r]);P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const X=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],hi=[];for(const p of P){while(lo.length>1&&X(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p);}for(const p of P.reverse()){while(hi.length>1&&X(hi[hi.length-2],hi[hi.length-1],p)<=0)hi.pop();hi.push(p);}
  const H=[...lo.slice(0,-1),...hi.slice(0,-1)],S=[0];for(let i=0;i<H.length;i++){const a=H[i],b=H[(i+1)%H.length];S.push(S[i]+Math.hypot(b[0]-a[0],b[1]-a[1]));}const L=S[H.length];return {H,L,at(s){s=((s%L)+L)%L;let i=0,j=H.length;while(j-i>1){const m=i+j>>1;S[m]<=s?i=m:j=m;}const a=H[i],b=H[(i+1)%H.length],t=(s-S[i])/(S[i+1]-S[i]||1);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,Math.atan2(b[1]-a[1],b[0]-a[0])];}};}
function belt(b,W,x,w,th,col){const n=W.H.length;for(let i=0;i<n;i++){const a=W.H[i],c=W.H[(i+1)%n],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<1e-5)continue;const nz=-(c[1]-a[1])/l*th,ny=(c[0]-a[0])/l*th,q=(p,u,k)=>V(x+u*w/2,p[1]+ny*k,p[0]+nz*k);b.quad(q(a,-1,0),q(a,1,0),q(c,1,0),q(c,-1,0),col);b.quad(q(a,-1,1),q(a,1,1),q(c,1,1),q(c,-1,1),col);for(const u of[-1,1])b.quad(q(a,u,0),q(c,u,0),q(c,u,1),q(a,u,1),col);}}
const wheel=(b,x,y,z,r,w,rim=RED)=>{b.cyl(V(x-w/2,y,z),V(x+w/2,y,z),r,r,RUB,20);b.cyl(V(x-w/2-.012,y,z),V(x+w/2+.012,y,z),r*.66,r*.66,rim,16);b.cyl(V(x-w/2-.03,y,z),V(x+w/2+.03,y,z),r*.22,r*.22,STEEL,10);};

// more rings between the given ones, on a smooth curve
const fine=(R,n)=>{const O=[],q=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);for(let i=0;i<R.length-1;i++)for(let k=0;k<n;k++)O.push(R[i].map((_,j)=>q(R[Math.max(0,i-1)][j],R[i][j],R[i+1][j],R[Math.min(R.length-1,i+2)][j],k/n)));O.push(R[R.length-1]);return O;};
// ---------- snow groomer: 4.2 m over the tracks, 5.2 m working width
export function catGeo(){const b=new MB(),g=new MB(),bl=new MB(),ti=new MB(),li=[];
  const W=wrap([[2.22,.60,.46],[-2.28,.62,.50],[1.62,.33,.33],[-1.68,.33,.33]]);
  for(const s of[-1,1]){belt(b,W,s*1.46,1.22,.045,RUB);for(const z of[1.62,.80,-.03,-.86,-1.68])for(const o of[-.30,.30])wheel(b,s*1.46+o,.33+.045,z,.285,.16);for(const o of[-.30,.30]){wheel(b,s*1.46+o,.60,2.22,.40,.16);b.cyl(V(s*1.46+o-.05,.62,-2.28),V(s*1.46+o+.05,.62,-2.28),.43,.43,STEEL,14);for(let k=0;k<7;k++){const a=k/7*TAU;b.box(s*1.46+o,.62+Math.sin(a)*.44,-2.28+Math.cos(a)*.44,.09,.10,.10,STEEL,0,0);}}
    bar(b,[s*.80,.62,1.9],[s*.80,.62,-1.95],.09,DK);
    // mudguard: a lipped plate over the track, dropping at both ends
    const M=new THREE.Matrix4().makeTranslation(s*1.42,0,0),f=new MB();prism(f,[[-2.50,1.00],[-2.30,1.20],[-2.30,1.26],[-2.54,1.03]],.66,RED,0);prism(f,[[-2.30,1.20],[1.95,1.20],[1.95,1.26],[-2.30,1.26]],.66,RED,0);prism(f,[[1.95,1.20],[2.62,.98],[2.64,1.03],[1.95,1.26]],.66,RED,0);
    const o=b.p.length/3;for(let i=0;i<f.p.length;i+=3){const p=V(f.p[i],f.p[i+1],f.p[i+2]).applyMatrix4(M);b.p.push(p.x,p.y,p.z);}b.n.push(...f.n);b.c.push(...f.c);b.u.push(...f.u);b.i.push(...f.i.map(i=>i+o));
    for(let k=0;k<9;k++)b.box(s*1.72,1.275,-1.9+k*.42,.62,.012,.05,GREY,0,0);
    b.box(s*2.085,1.13,-.15,.025,.16,4.2,YEL,0,0);}
  // hull between the tracks
  prism(b,[[-2.45,.50],[-2.55,1.0],[-2.45,1.26],[2.35,1.26],[2.62,.95],[2.35,.46]],.80,DK);
  // engine deck behind the cab, louvred, with the rear guard rail
  prism(b,[[-2.42,1.24],[-2.42,1.86],[-2.25,1.98],[-.62,2.06],[-.40,2.02],[-.40,1.24]],y=>1.16-.05*Math.max(0,y-1.5),RED,0);
  for(const s of[-1,1]){for(let k=0;k<9;k++)b.box(s*1.165,1.46+k*.052,-1.45,.025,.022,1.15,DK,0,0);b.box(s*1.168,1.60,-.60,.012,.42,.03,DK,0,0);}
  for(let k=0;k<8;k++)b.box(0,2.045-.0*k,-2.05+k*.17,1.5,.02,.06,DK,0,0);b.box(0,1.62,-2.43,1.9,.46,.02,DK,0,0);for(let k=0;k<11;k++)b.box(-.85+k*.17,1.62,-2.445,.03,.44,.02,GREY,0,0);
  for(const s of[-1,1]){bar(b,[s*.93,2.0,-.52],[s*.93,3.05,-.52],.075,CHR,14);b.cyl(V(s*.93,2.15,-.52),V(s*.93,2.72,-.52),.115,.115,GREY,14);bar(b,[s*.93,3.05,-.52],[s*.93,3.16,-.60],.075,CHR,14);
    path(b,[[s*1.12,1.95,-2.35],[s*1.12,2.42,-2.35],[s*1.12,2.42,-.85],[s*1.12,2.0,-.85]],.024,DK);bar(b,[s*1.12,2.0,-1.6],[s*1.12,2.42,-1.6],.022,DK);}
  path(b,[[-1.12,2.42,-2.35],[1.12,2.42,-2.35]],.024,DK);path(b,[[-1.12,2.2,-2.35],[1.12,2.2,-2.35]],.02,DK);
  // cab: red tub, black posts, big sloping screen
  const cw=y=>1.18-.085*Math.max(0,y-1.7);
  prism(b,[[-.32,1.24],[-.32,1.45],[2.40,1.45],[2.44,1.24]],cw,RED);prism(b,[[2.10,1.44],[2.10,1.72],[2.16,1.72],[2.42,1.54],[2.43,1.44]],cw,RED);prism(b,[[-.32,1.44],[-.32,1.72],[-.26,1.72],[-.26,1.44]],cw,RED);for(const s of[-1,1]){const w=cw(1.6);b.box(s*(w-.02),1.585,.92,.05,.28,2.42,RED,0,0);b.box(s*(w-.05),1.585,.92,.02,.27,2.38,GREY,0,0);}prism(b,[[2.14,1.725],[2.40,1.555],[2.36,1.50],[2.10,1.68]],y=>.9,DK);b.box(0,2.885,.75,2.12,.02,1.9,GREY,0,0);
  b.box(0,1.36,2.455,1.7,.10,.03,DK,0,0);
  const A0=[2.16,1.72],A1=[1.66,2.94],B0=[.62,1.72],B1=[.60,2.96],C0=[-.30,1.72],C1=[-.22,2.94],P=(q,s,o=0)=>[s*(cw(q[1])+o),q[1],q[0]];
  for(const s of[-1,1]){for(const [a,c,r] of[[A0,A1,.048],[B0,B1,.045],[C0,C1,.055]])bar(b,P(a,s,-.03),P(c,s,-.03),r,DK,10);bar(b,P(A0,s,-.03),P(C0,s,-.03),.040,DK);
    // side glass, door handle, step and grab rail
    const q=(a)=>V(...P(a,s,-.02));g.quad(q(A0),q(B0),q(B1),q(A1),[.1,.12,.14]);g.quad(q(B0),q(C0),q(C1),q(B1),[.1,.12,.14]);
    b.box(s*1.20,1.58,.80,.03,.03,.20,CHR,0,0);path(b,[[s*1.24,1.30,2.02],[s*1.27,1.95,1.93],[s*1.20,2.02,1.90]],.018,DK);b.box(s*1.42,1.285,1.3,.5,.03,.5,GREY,0,0);
    // mirrors
    path(b,[P(A1,s,0).map((v,i)=>i===1?v-.18:i===2?v+.08:v),[s*1.42,2.62,2.03],[s*1.42,2.25,2.03]],.018,DK);b.box(s*1.42,2.36,2.0,.20,.42,.055,DK,0,0);b.box(s*1.42,2.36,1.968,.165,.37,.01,[.10,.13,.17],0,0);}
  {const q=(a,s)=>V(...P(a,s,-.05));g.quad(q(A0,1),q(A0,-1),q(A1,-1),q(A1,1),[.1,.12,.14]);g.quad(q(C0,1),q(C0,-1),q(C1,-1),q(C1,1),[.1,.12,.14]);}
  prism(b,[[-.40,2.92],[-.42,3.02],[-.25,3.10],[1.45,3.12],[1.86,3.03],[1.90,2.94],[1.80,2.90]],1.13,RED,.12);
  // wiper, parked low across the screen
  path(b,[[.10,1.71,2.235],[.13,1.80,2.175],[-.30,1.875,2.145]],.011,DK,6);path(b,[[.42,1.815,2.150],[-.78,1.870,2.128]],.009,DK,6);
  // the inside is built in cockpit.js
  b.box(0,1.45,.9,2.1,.05,2.3,GREY,0,0);
  // roof lights and beacons
  b.box(0,3.17,1.62,1.95,.05,.08,DK,0,0);for(let i=0;i<6;i++){const x=-.85+i*.34;b.box(x,3.27,1.62,.23,.17,.12,DK,0,0);li.push({p:[x,3.27,1.686],s:[.19,.13],k:'w'});}
  for(const s of[-1,1]){b.box(s*.72,3.22,-.30,.22,.16,.12,DK,0,0);li.push({p:[s*.72,3.22,-.366],s:[.18,.12],k:'W',back:1});b.box(s*.84,1.47,2.452,.30,.15,.03,DK,0,0);li.push({p:[s*.84,1.47,2.475],s:[.26,.11],k:'w'});b.box(s*1.0,1.42,-2.45,.20,.10,.03,DK,0,0);li.push({p:[s*1.0,1.42,-2.47],s:[.17,.07],k:'r',back:1});
    b.cyl(V(s*.95,3.08,.45),V(s*.95,3.15,.45),.085,.085,DK,14);li.push({p:[s*.95,3.22,.45],dome:.075,k:'a'});}
  bar(b,[-.55,3.1,-.15],[-.62,4.05,-.30],.008,DK,5);
  // blade: curved steel, folding wings, push frame (pivot at 0,.62,2.35)
  const arc=(k,z0)=>{const t=k/9,a=-.62+t*1.40;return [z0+.62-.62*Math.cos(a)*1.0,.02+t*1.02];};
  const seg=(x0,x1,z0,z1)=>{const F=[],K=[];for(let k=0;k<10;k++){const A=arc(k,z0),B=arc(k,z1);F.push([V(x0,A[1],A[0]),V(x1,B[1],B[0])]);K.push([V(x0,A[1],A[0]-.045),V(x1,B[1],B[0]-.045)]);}for(const Q of[F,K])for(let k=0;k<9;k++)bl.quad(Q[k][0],Q[k][1],Q[k+1][1],Q[k+1][0],k<1?STEEL:RED,0,0);bl.quad(F[9][0],F[9][1],K[9][1],K[9][0],RED);for(const e of[0,1])for(let k=0;k<9;k++)bl.quad(F[k][e],F[k+1][e],K[k+1][e],K[k][e],DK);
    const n=Math.round(Math.abs(x1-x0)/.42);for(let i=0;i<=n;i++){const t=i/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;prism2(bl,x,[[z+.02,.10],[z-.13,.18],[z-.13,.86],[z+.06,.92]]);}};
  const prism2=(q,x,P)=>{const a=P.map(([z,y])=>V(x-.015,y,z)),c=P.map(([z,y])=>V(x+.015,y,z));q.quad(a[0],a[1],a[2],a[3],DK);q.quad(c[0],c[1],c[2],c[3],DK);q.quad(a[1],c[1],c[2],a[2],DK);};
  const zb=3.62;seg(-1.62,1.62,zb,zb);seg(1.64,2.60,zb,zb+.34);seg(-1.64,-2.60,zb,zb+.34);
  for(const s of[-1,1]){path(bl,[[s*.62,.62,2.35],[s*.78,.50,3.0],[s*.78,.42,zb-.08]],.075,DK,10);bar(bl,[s*.30,.98,2.45],[s*.42,.80,zb-.05],.05,GREY,10);bar(bl,[s*.36,.90,2.95],[s*.42,.80,zb-.05],.028,CHR,10);bar(bl,[s*1.1,.55,zb-.12],[s*1.95,.62,zb+.0],.035,CHR,8);}bl.box(0,.52,zb-.16,3.0,.14,.10,DK,0,0);
  // tiller: covered shaft, then the comb that leaves the corduroy (pivot at 0,.85,-2.45)
  for(const [x0,x1] of[[-2.55,-.04],[.04,2.55]]){const R=[x0,x1].map(x=>Array.from({length:14},(_,k)=>{const a=-.35+k/13*(Math.PI+.35);return V(x,.30+.30*Math.sin(a),-3.45-.40*Math.cos(a));}));loft(ti,R,RED,{loop:false,cap:false,s:.1});for(const x of[x0,x1])prism2(ti,x,[[-3.83,.20],[-3.74,.50],[-3.2,.50],[-3.06,.20]]);
    const n=22;for(let k=0;k<n;k++){const x=x0+(x1-x0)*(k+.5)/n;ti.box(x,.075,-4.36,.085,.02,.62,RUB,0,0);ti.box(x,.045,-4.62,.05,.05,.12,DK,0,0);}ti.quad(V(x0,.24,-3.80),V(x1,.24,-3.80),V(x1,.10,-4.10),V(x0,.10,-4.10),RUB);}
  ti.cyl(V(-2.5,.24,-3.42),V(2.5,.24,-3.42),.15,.15,DK,12);for(const s of[-1,1]){path(ti,[[s*.55,.85,-2.45],[s*.62,.78,-2.95],[s*.70,.58,-3.42]],.07,DK,10);bar(ti,[s*.25,1.15,-2.45],[s*.30,.72,-3.38],.045,GREY,10);}ti.box(0,.66,-3.30,2.2,.12,.12,DK,0,0);
  const cl=new MB();cl.box(0,.028,0,1.26,.034,.075,STEEL,0,0);cl.box(0,.066,0,1.24,.06,.018,CHR,0,0);for(const x of[-.42,0,.42])cl.box(x,.02,0,.14,.045,.13,DK,0,0);
  return {body:b.geo(),glass:g.geo(),blade:bl.geo(),tiller:ti.geo(),cleat:cl.geo(),lights:li,wrap:W,n:62,tx:[1.46,-1.46]};}

// ---------- snowmobile with a patrol rack
const plankZ=(b,x,z0,z1,w,y,tip,col,th=.022)=>{const n=16,R=[];for(let i=0;i<=n;i++){const t=i/n,z=z0+(z1-z0)*t,u=t>.72?((t-.72)/.28)**1.7*tip:0,W=w/2*(t>.8?1-.35*((t-.8)/.2)**2:1);R.push([V(x-W,y+u,z),V(x-W*.9,y+u+th,z),V(x+W*.9,y+u+th,z),V(x+W,y+u,z)]);}loft(b,R,col);};
export function sledGeo(){const b=new MB(),g=new MB(),sk=new MB(),li=[];
  const W=wrap([[.42,.30,.115],[-1.33,.30,.125],[.10,.10,.10],[-1.08,.10,.10]]);belt(b,W,0,.44,.018,RUB);for(const z of[.10,-.29,-.68,-1.08])for(const s of[-.13,.13])wheel(b,s,.105,z,.075,.04,GREY);for(const s of[-.13,.13]){wheel(b,s,.30,-1.33,.105,.04,GREY);bar(b,[s,.10,.14],[s,.10,-1.12],.018,STEEL,6);}
  // tunnel, running boards with raised edge, snow flap, rear bumper
  prism(b,[[-1.55,.44],[-1.55,.60],[.36,.62],[.50,.44]],.265,GREY);for(const s of[-1,1]){prism2x(b,s*.265,s*.52,[[-1.12,.335],[.40,.355],[.62,.44]],.018,DK);bar(b,[s*.52,.35,-1.12],[s*.52,.37,.40],.016,CHR,6);bar(b,[s*.52,.37,.40],[s*.50,.50,.66],.016,CHR,6);prism2x(b,s*.262,s*.268,[[-1.50,.30],[.45,.30]],.16,GREY);for(let k=0;k<8;k++)b.box(s*.39,.368,-1.0+k*.17,.20,.010,.03,STEEL,0,0);}
  prism(b,[[-1.55,.56],[-1.72,.12],[-1.70,.11],[-1.52,.54]],.24,RUB);path(b,[[.25,.52,-1.50],[.25,.58,-1.70],[-.25,.58,-1.70],[-.25,.52,-1.50]],.018,DK);
  // seat
  loft(b,[[-1.02,.72,.13,.08],[-.98,.735,.17,.115],[-.70,.735,.185,.125],[-.35,.715,.18,.105],[-.10,.745,.16,.12],[.10,.80,.13,.13],[.16,.81,.10,.10]].map(([z,y,w,h])=>ell(z,y,w,h,3,20)),(i,k,p)=>p.y>.80&&i<4&&Math.abs(p.x)<.10?[.09,.095,.105]:DK);b.box(0,.735,-1.035,.24,.08,.01,RED,0,0);
  // bodywork: belly, then the hood with a white band
  loft(b,[[-.02,.55,.22,.13],[.22,.50,.36,.17],[.60,.48,.42,.19],[.98,.46,.38,.15],[1.26,.44,.26,.09],[1.36,.44,.15,.05]].map(([z,y,w,h])=>ell(z,y,w,h,2.8)),DK);
  const HOOD=[[.02,.84,.13,.12],[.12,.83,.21,.17],[.30,.77,.32,.22],[.55,.72,.385,.225],[.82,.665,.38,.19],[1.06,.605,.325,.145],[1.24,.555,.235,.10],[1.36,.52,.12,.055]];loft(b,fine(HOOD,5).map(([z,y,w,h])=>ell(z,y,w,h,2.5,120)),(i,k,p)=>i<11||p.y<.60?DK:RED);
  // stripes laid along the skin, so their edges stay sharp
  {const H=fine(HOOD,5).slice(11).map(([z,y,w,h])=>ell(z,y,w+.002,h+.002,2.5,120));for(const [a,c,e] of[[27,33,WH],[25.99,26.99,DK],[33.01,34.01,DK],[7,10,WH],[50,53,WH]]){const i0=Math.round(a),i1=Math.round(c);loft(b,H.map(r=>r.slice(i0,i1+1)),e,{loop:false,cap:false});}}
  for(const s of[-1,1]){for(let k=0;k<4;k++)b.box(s*(.365-.012*k),.79-.028*k,.50+.05*k,.05,.012,.20,DK,0,0);b.cyl(V(s*.17,.675,1.09),V(s*.185,.655,1.185),.075,.080,DK,14);li.push({p:[s*.186,.657,1.192],s:[.13,.075],k:'w'});}
  path(b,[[-.24,.46,1.30],[-.19,.62,1.42],[.19,.62,1.42],[.24,.46,1.30]],.020,DK);path(b,[[-.24,.46,1.30],[-.15,.42,1.47],[.15,.42,1.47],[.24,.46,1.30]],.020,DK);
  // windscreen with a rubber edge and four screws; bars and gauges are in cockpit.js
  {const R=[];for(let i=0;i<=8;i++){const t=i/8,y=.90+.44*t,z=.70-.27*t-.05*t*t,w=.315-.085*t*t;R.push(Array.from({length:17},(_,k)=>{const a=(k/8-1);return V(a*w,y-.055*a*a*(.6+.4*t),z-.15*a*a);}));}loft(g,R,[.1,.12,.14],{loop:false,cap:false});const E=[...R.map(r=>r[0]),...R[8].slice(1,-1),...R.map(r=>r[16]).reverse()].map(v=>[v.x,v.y,v.z]);path(b,E,.006,DK,6);for(const s of[-1,1])for(const [i,k] of[[1,3],[3,1]]){const p=R[i][s>0?16-k:k];b.cyl(V(p.x,p.y,p.z-.006),V(p.x*1.01,p.y+.004,p.z+.010),.011,.011,CHR,10);}}
  // hitch for the toboggan, on the back bumper
  path(b,[[0,.60,-1.52],[0,.54,-1.68],[0,.44,-1.76]],.022,DK,10);for(const s of[-1,1])bar(b,[s*.22,.55,-1.68],[0,.46,-1.74],.014,DK,8);b.cyl(V(0,.40,-1.76),V(0,.50,-1.76),.016,.016,CHR,12);
  // front suspension
  for(const s of[-1,1]){for(const y of[.36,.46])path(b,[[s*.22,y,.62],[s*.49,y-.08,.93],[s*.24,y,1.12]],.015,DK,6);bar(b,[s*.27,.66,.86],[s*.46,.36,.92],.022,CHR,8);for(let k=0;k<9;k++){const t=.12+k*.08;b.cyl(V(s*(.27+.19*t),.66-.30*t,.86+.06*t),V(s*(.27+.19*(t+.035)),.66-.30*(t+.035),.86+.06*(t+.035)),.042,.042,YEL,10);}}
  // one ski, pivoting on its spindle (origin)
  plankZ(sk,0,-.52,.62,.155,.012,.17,RED);sk.box(0,.045,-.02,.05,.05,.50,DK,0,0);bar(sk,[0,.05,0],[0,.36,-.02],.026,DK,10);path(sk,[[0,.14,.56],[0,.19,.40],[0,.06,.18]],.012,DK,6);sk.box(0,.004,-.02,.012,.02,.75,STEEL,0,0);
  // patrol rack: box, rolled blanket, light bar on a post, flag
  prism(b,[[-1.52,.62],[-1.52,.98],[-1.46,1.02],[-1.14,1.02],[-1.08,.98],[-1.08,.62]],.27,RED,0);b.box(0,.985,-1.30,.56,.02,.46,DK,0,0);for(const s of[-1,1])b.box(s*.12,.98,-1.075,.05,.07,.015,CHR,0,0);
  for(const s of[-1,1])bar(b,[s*.20,1.0,-1.46],[s*.20,1.46,-1.46],.016,DK,8);b.box(0,1.47,-1.46,.56,.035,.10,DK,0,0);for(const s of[-1,1])li.push({p:[s*.16,1.52,-1.46],dome:.055,k:s>0?'b':'R',w:1.9});b.box(0,.52,-1.72,.30,.05,.02,DK,0,0);li.push({p:[0,.52,-1.735],s:[.26,.035],k:'r',back:1});
  const cl=new MB();cl.box(0,.022,0,.45,.044,.012,RUB,0,0);cl.box(0,.008,0,.46,.014,.035,DK,0,0);
  return {body:b.geo(),glass:g.geo(),ski:sk.geo(),cleat:cl.geo(),lights:li,wrap:W,n:46,tx:[0]};}
function prism2x(b,x0,x1,P,th,col){for(let i=1;i<P.length;i++){const [a,y]=P[i-1],[c,w]=P[i];const q=(x,z,h)=>V(x,h,z);b.quad(q(x0,a,y),q(x1,a,y),q(x1,c,w),q(x0,c,w),col);b.quad(q(x0,a,y+th),q(x1,a,y+th),q(x1,c,w+th),q(x0,c,w+th),col);for(const x of[x0,x1])b.quad(q(x,a,y),q(x,c,w),q(x,c,w+th),q(x,a,y+th),col);}}

// ---------- rescue toboggan: a shallow orange boat, hitch at z=+2.05 from its middle
export function akjaGeo(){const b=new MB(),k=new MB(),S=[],n=15;for(let i=0;i<=18;i++){const t=i/18,z=-1.12+2.24*t,e=Math.abs(t*2-1),w=.33*(1-.30*e**5),r=.20*e**6,h=.27+.10*e**3;S.push(Array.from({length:n},(_,j)=>{const a=(j/(n-1)-.5)*Math.PI,c=Math.sin(a);return V(w*Math.sign(c)*Math.abs(c)**.55,.03+r+(h-r)*(1-Math.cos(a))**1.5,z);}));}
  loft(b,S,ORG,{loop:false,cap:false});loft(b,S.map(R=>R.map(p=>V(p.x*.94,p.y+.018,p.z*.985))),[.80,.24,.04],{loop:false,cap:false});for(const j of[0,n-1])path(b,S.map(R=>[R[j].x,R[j].y,R[j].z]),.016,DK,6);for(const s of[-1,1]){b.box(s*.15,.025,0,.03,.05,1.7,STEEL,0,0);path(b,[[s*.24,.36,-1.08],[s*.22,.72,-1.52],[s*.22,.72,-1.70]],.015,CHR,8);path(b,[[s*.24,.34,1.05],[s*.17,.42,1.55],[s*.035,.44,1.98]],.015,CHR,8);}for(let k=0;k<14;k++){const a=k/14*TAU,c=(k+1)/14*TAU;bar(b,[Math.sin(a)*.040,.44,2.05+Math.cos(a)*.040],[Math.sin(c)*.040,.44,2.05+Math.cos(c)*.040],.012,CHR,6);}bar(b,[-.045,.44,1.98],[.045,.44,1.98],.015,CHR,8);bar(b,[-.22,.72,-1.52],[.22,.72,-1.52],.012,CHR,6);bar(b,[-.17,.42,1.55],[.17,.42,1.55],.012,CHR,6);
  b.box(0,.115,0,.36,.04,1.5,[.10,.13,.30],0,0);
  // cover and straps, only shown with somebody inside
  loft(k,[[-.38,.30,.27,.13],[-.30,.31,.285,.165],[.10,.30,.28,.16],[.55,.28,.26,.13],[.88,.28,.22,.15],[.98,.27,.18,.10]].map(([z,y,w,h])=>ell(z,y,w,h,2.6,22,.12)),[.82,.60,.06]);for(const z of[-.12,.30,.70]){const [w,h]=z<.4?[.292,.17]:[.262,.150];const R=[-.03,.03].map(d=>ell(z+d,.295,w,h,2.6,22,.12));loft(k,R,DK);}k.box(0,.475,-.12,.07,.02,.05,CHR,0,0);
  return {body:b.geo(),cover:k.geo()};}
// a pair of skis pushed into the snow as a cross: the sign for "someone is hurt here"
export function crossGeo(){const b=new MB();for(const s of[-1,1]){const M=new THREE.Matrix4().makeRotationZ(s*.42).setPosition(s*.31,0,s*.02),n=10;for(let i=0;i<n;i++){const y=-.25+i*.17,t=i/n;b.box(0,y+.085,t>.85?-.04:0,.085,.172,.016,i%4===1?WH:[.10,.30,.62],0,0,M);}b.box(0,.62,.03,.06,.26,.05,DK,0,0,M);}return b.geo();}
