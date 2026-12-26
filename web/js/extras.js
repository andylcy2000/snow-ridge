// The people at the lifts: many figures for little work. A figure is posed once, its skin is worked out for good, and then it is drawn as often as needed;
// the card itself lets them shift their weight, step and breathe. Colours of clothes come with each figure.
import * as THREE from 'three';
import {Rider,SUITS,BODY,BODY2} from './rider.js';
import {share} from './wear.js';
import {MB,lightVP} from './mb.js';
import {COMMON,mat} from './glsl.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),E3=(x,y=0,z=0)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));
// clothes: the four of the player's list and a few more; the last two belong to the lift crew
const hex=h=>{const c=new THREE.Color(h);return [c.r,c.g,c.b];};
const COL=[...SUITS,{j:'#7a2f6d',j2:'#20222a',p:'#1f2937',h:'#e4e0d6',g:'#6bb3c9'},{j:'#e9e4d6',j2:'#8a6a3c',p:'#41372c',h:'#20242a',g:'#c99a3a'},{j:'#1d6f78',j2:'#0f2f36',p:'#d2cbb8',h:'#d9d6cc',g:'#e07a3a'},{j:'#2b2f38',j2:'#c4202c',p:'#33363c',h:'#8d1f28',g:'#d8d2c4'},{j:'#e8b9c6',j2:'#7a4a5c',p:'#f0ece2',h:'#f3efe6',g:'#c98aa0'},{j:'#24402f',j2:'#b9a36a',p:'#6a5a42',h:'#2b2d2c',g:'#b9a36a'},
  {j:'#d9e021',j2:'#e0591a',p:'#1d2a44',h:'#e0591a',g:'#cfd4d8'},{j:'#e0591a',j2:'#d9e021',p:'#22262e',h:'#e9e6dc',g:'#cfd4d8'}];
export const SUITN=10,CREW=10; // numbers below SUITN are guests, CREW and CREW+1 the staff
const YAWB=1.0;
// ---------- the poses. Each one is a skeleton solved once; `kit` adds things that are carried
const talk=(r,o)=>{const sk=r.gear==='ski',P=r.parts,feet=[],on=o.on;for(const n of['skL','skR','poL','poR','bd'])if(P[n])P[n].visible=false;
  for(const g of[1,-1]){if(!on)feet.push({a:V(g*(o.w||.115),.105,g*(o.st||0)-.02),q:E3(0,g*.16),pole:V(g*.15,0,1)});else if(sk){feet.push({a:V(g*.12,.152,-.02+g*.03),q:E3(0,g*.04),pole:V(g*.15,0,1)});const s=P[g>0?'skL':'skR'];s.visible=true;s.position.set(g*.12,0,.015+g*.03);s.quaternion.copy(E3(0,g*.04));}
    else{/* front foot strapped in, the other one free beside the board */const q=E3(0,-Math.PI/2+(g>0?.26:.9));feet.push(g>0?{a:V(0,.146,.26).add(V(0,0,-.045).applyQuaternion(q)),q,pole:V(-1,0,.2)}:{a:V(-.20,.105,-.10),q:E3(0,-.5),pole:V(-.6,0,.8)});if(g>0){P.bd.visible=true;P.bd.position.set(0,0,0);P.bd.quaternion.copy(E3(0));}}}
  const yw=on&&!sk?-.55:0,qp=E3(0,yw*.7),qc=E3(o.lean||.03,yw+(o.tw||0)),fw=v=>v.applyQuaternion(E3(0,yw));
  r.solve({pelvis:V(o.hip||0,on?.945:.938,.01),qp,qs:qp.clone().slerp(qc,.5),qc,look:fw(V(Math.sin(o.look||0),o.nod??-.05,Math.cos(o.look||0))),headUp:V(0,1,0),feet,hands:o.h.map(h=>({t:fw(V(...h.t)).add(V(0,on&&h.d?0:.05,0)),pole:V(...h.p),dir:h.d?fw(V(...h.d)).normalize():null}))});
  for(const s of['poL','poR'])if(P[s])P[s].visible=!!o.poles&&on;};
const arms={rest:[{t:[.27,.86,.08],p:[1,-.3,-.6]},{t:[-.27,.86,.08],p:[-1,-.3,-.6]}],poles:[{t:[.30,1.02,.22],p:[1,-.4,-.4],d:[.04,-1,.10]},{t:[-.30,1.02,.22],p:[-1,-.4,-.4],d:[-.04,-1,.10]}],fold:[{t:[-.06,1.12,.23],p:[1,-.6,-.1]},{t:[.07,1.05,.25],p:[-1,-.6,-.1]}],speak:[{t:[.24,1.12,.30],p:[1,-.5,-.3]},{t:[-.27,.86,.10],p:[-1,-.3,-.6]}],phone:[{t:[.05,1.20,.28],p:[1,-.6,-.2]},{t:[-.05,1.17,.27],p:[-1,-.6,-.2]}],carry:[{t:[.25,1.18,.12],p:[1,-.6,-.4]},{t:[-.27,.88,.08],p:[-1,-.3,-.6]}],come:[{t:[.27,.92,.16],p:[1,-.3,-.6]},{t:[-.40,1.46,.32],p:[-1,-.7,-.1]}],shovel:[{t:[.13,1.05,.27],p:[1,-.4,-.3]},{t:[-.17,.88,.24],p:[-1,-.4,-.5]}],lap:[{t:[.11,.66,.33],p:[1,-.3,-.4]},{t:[-.11,.66,.33],p:[-1,-.3,-.4]}],hold:[{t:[.17,1.74,.12],p:[1,-.2,.1]},{t:[-.27,.86,.08],p:[-1,-.3,-.6]}]};
const bench=(r,o)=>{const P=r.parts;for(const n of['skL','skR','poL','poR','bd'])if(P[n])P[n].visible=false;const feet=[1,-1].map(g=>({a:V(g*.14,.105,.40+g*(o.f||.03)),q:E3(0,g*.12),pole:V(g*.1,.6,1)})),qp=E3(-.16),qc=E3(o.lean||.02,o.tw||0);r.solve({pelvis:V(0,.545,-.03),qp,qs:qp.clone().slerp(qc,.5),qc,look:V(Math.sin(o.look||0),o.nod||0,Math.cos(o.look||0)),headUp:V(0,1,0),feet,hands:o.h.map(h=>({t:V(...h.t),pole:V(...h.p),dir:null}))});};
// skis and poles carried upright against the shoulder, or a board under the arm
const kitSkis=(b,h)=>{const [x,y,z]=h;for(const g of[-1,1])for(const [y0,y1,c] of[[.02,.75,0],[.75,1.25,1],[1.25,1.62,0]])b.push({k:'box',a:[x+.055+g*.016,(y0+y1)/2,z+.03],s:[.026,y1-y0,.078],c});for(const g of[-1,1])b.push({k:'cyl',a:[x+.10,.02,z-.045+g*.02],e:[x+.075,1.16,z-.03+g*.02],r:.008,c:2});};
const kitShovel=b=>{b.push({k:'cyl',a:[.17,1.22,.27],e:[-.24,.30,.42],r:.016,c:3});b.push({k:'box',a:[-.30,.17,.44],s:[.30,.30,.035],c:4});};
export const POSES={
  skiA:['ski',r=>talk(r,{on:1,poles:1,h:arms.poles}),null,1],skiB:['ski',r=>talk(r,{on:1,poles:1,h:arms.poles,look:.75,tw:.2,nod:0,hip:.03}),null,1],skiC:['ski',r=>talk(r,{on:1,h:arms.speak,look:-.7,tw:-.25,nod:.02}),null,1],
  bdA:['board',r=>talk(r,{on:1,h:arms.rest,look:.3}),null,1],bdB:['board',r=>talk(r,{on:1,h:arms.fold,look:-.4}),null,1],
  carA:['ski',r=>talk(r,{h:arms.carry,look:.2}),b=>kitSkis(b,[.25,1.18,.12]),1],carB:['ski',r=>talk(r,{h:arms.carry,look:-.8,tw:-.2,st:.05}),b=>kitSkis(b,[.25,1.18,.12]),1],phone:['board',r=>talk(r,{h:arms.phone,nod:-.55,lean:.08}),null,1],
  sitS:['ski',r=>r.sit([0,0,0],0,.6),null,0],sitB:['board',r=>r.sit([0,0,0],0,2.1),null,0],
  benA:['ski',r=>bench(r,{h:arms.lap,look:.5,tw:.1}),null,0],benB:['board',r=>bench(r,{h:arms.lap,look:-.35,nod:-.25,lean:.10,f:-.05}),null,0],holdA:['ski',r=>talk(r,{h:arms.hold,look:.6}),null,.5],
  come:['board',r=>talk(r,{h:arms.come,look:-.15,nod:.03}),null,2],shovel:['board',r=>talk(r,{h:arms.shovel,nod:-.35,lean:.16,st:.12}),kitShovel,1]};
// the player's own figure in a cabin: seated in a gondola, holding on in a cable car
export function aboard(r,kind,M,look=0){const q=new THREE.Vector3(),s=new THREE.Vector3();if(kind===1)bench(r,{h:arms.lap,look:0});else talk(r,{h:arms.hold,look:0});M.decompose(q,r.root.quaternion,s);r.root.position.set(kind===1?0:-.40,.998,kind===1?-.62:1.60).applyMatrix4(M);r.sync();}
export const EYE={1:[0,2.20,-.50],2:[-.40,2.62,1.72]};
// ---------- skin worked out for one pose
const TOOLC=[[.62,.10,.09],[.80,.80,.78],[.50,.52,.55],[.45,.33,.20],[.16,.30,.52]];
function bake(name,lod){const [gear,fn,kit]=POSES[name],r=new Rider(gear,0,lod);r.root.position.set(0,0,0);r.root.quaternion.identity();fn(r);r.root.position.set(0,0,0);r.root.quaternion.identity();r.root.updateMatrixWorld(true);
  const g=r.parts.body.geometry.attributes,n=g.position.count,B=r.u.uB.value.map(m=>m.elements),P=[],N=[],R=[],P0=[],N0=[],AO=[],I=[],nw=r.parts.body.geometry.wear,fx=r.u.uFx.value.toArray();
  for(let i=0;i<n;i++){let x=g.position.getX(i),y=g.position.getY(i),z=g.position.getZ(i),a=g.normal.getX(i),b=g.normal.getY(i),c=g.normal.getZ(i),bx=x,by=y,bz=z,ao=1;if(nw){bx=g.aC.getX(i);by=g.aC.getY(i);bz=g.aC.getZ(i);const k=share(g.aR.array[i],bx,by,fx),m=(p,q)=>p+(q-p)*k;ao=m(g.aO.getX(i),g.aO.getY(i));if(k){x=m(x,g.aD.getX(i));y=m(y,g.aD.getY(i));z=m(z,g.aD.getZ(i));a=m(a,g.aN1.getX(i));b=m(b,g.aN1.getY(i));c=m(c,g.aN1.getZ(i));}}let X=0,Y=0,Z=0,A=0,D=0,C=0;for(let k=0;k<4;k++){const w=g.aW.array[i*4+k];if(!w)continue;const m=B[g.aB.array[i*4+k]];X+=w*(m[0]*x+m[4]*y+m[8]*z+m[12]);Y+=w*(m[1]*x+m[5]*y+m[9]*z+m[13]);Z+=w*(m[2]*x+m[6]*y+m[10]*z+m[14]);A+=w*(m[0]*a+m[4]*b+m[8]*c);D+=w*(m[1]*a+m[5]*b+m[9]*c);C+=w*(m[2]*a+m[6]*b+m[10]*c);}
    const l=Math.hypot(A,D,C)||1;P.push(X,Y,Z);N.push(A/l,D/l,C/l);R.push(g.aR.array[i]);P0.push(bx,by,bz);N0.push(a,b,c);AO.push(ao);}
  I.push(...r.parts.body.geometry.index.array);
  // skis, poles, boards and tools: their colour travels where the bind position of the cloth would be. Colours of the first suit become numbers of the clothes
  const add=(q,M)=>{const o=P.length/3,v=V(),nm=new THREE.Matrix3().getNormalMatrix(M);for(let i=0;i<q.position.count;i++){v.fromBufferAttribute(q.position,i).applyMatrix4(M);P.push(v.x,v.y,v.z);v.fromBufferAttribute(q.normal,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);R.push(9);P0.push(q.color.getX(i),q.color.getY(i),q.color.getZ(i));N0.push(0,1,0);}return o;};
  for(const k of['skL','skR','poL','poR','bd']){const m=r.parts[k];if(!m||!m.visible)continue;const o=add(m.geometry.attributes,m.matrixWorld);for(const i of m.geometry.index.array)I.push(i+o);}
  if(kit){const L=[];kit(L);const b=new MB();for(const q of L)q.k==='box'?b.box(...q.a,...q.s,TOOLC[q.c],0,0):b.cyl(V(...q.a),V(...q.e),q.r,q.r,TOOLC[q.c],6);const h=b.geo(),o=add(h.attributes,new THREE.Matrix4());for(const i of h.index.array)I.push(i+o);}
  for(const [a] of r.pairs)if(a!==r.parts.body)a.geometry.dispose();r.mat.dispose();r.sm.dispose();r.bm.dispose();r.bsm.dispose();
  const G=new THREE.BufferGeometry(),n8=a=>{const m=a.length/3,o=new Int8Array(m*4);for(let i=0;i<m;i++)for(let k=0;k<3;k++)o[i*4+k]=Math.round(Math.max(-1,Math.min(1,a[i*3+k]))*127);return new THREE.BufferAttribute(o,4,true);};G.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));G.setAttribute('normal',n8(N));G.setAttribute('aR',new THREE.BufferAttribute(new Uint8Array(R),1));G.setAttribute('aP0',new THREE.BufferAttribute(new Float32Array(P0),3));const n0=n8(N0);for(let i=0;i<n0.count;i++)n0.array[i*4+3]=Math.round(Math.max(0,Math.min(1,AO[i]??1))*127);G.setAttribute('aN0',n0);G.wear=nw;G.setIndex(I);return G;}
const VS=sh=>/*glsl*/`${COMMON}attribute float aR;attribute vec3 aP0;attribute vec4 aN0;attribute vec4 aS;uniform mat4 uLVP;uniform vec3 uCol[${COL.length*5}];uniform float uMode;varying vec3 vP,vN,vB,vM;varying float vR,vH,vF,vA;varying vec3 cJ,cK,cL,cH,cG;
void main(){float wz=fract(aS.z*.5)*2.;vF=step(1.99,aS.z)*.32;vec3 p=position,n=normal;float t=uTime,ph=aS.y*6.283,h=max(p.y-.15,0.),leg=1.-smoothstep(.74,.90,p.y);
// steps: the legs swing about the hips, the arms a little against them
if(aS.w>.001&&aR!=9.){float s=sign(aP0.x),a=sin(t*7.5+ph)*s*aS.w*.42*leg,c=cos(a),q=sin(a),y=p.y-.86;float z=p.z;p.y=.86+y*c-z*q*.0;p.z=z*c-y*q;p.y+=max(0.,-cos(t*7.5+ph)*s)*.05*aS.w*(1.-smoothstep(.0,.4,p.y))+.015*aS.w*abs(sin(t*7.5+ph));}
// weight from one leg to the other, breath
p.x+=(.013*sin(t*.63+ph)+.006*sin(t*1.7+ph*2.))*h*wz;p.z+=.009*sin(t*.47+ph*1.7)*h*wz;
// beckoning with the raised right arm
if(uMode>1.5&&aP0.x<-.30&&aR!=9.){float a=.35*sin(t*4.2+ph)*step(.0,sin(t*.5+ph)+.45);vec2 d=vec2(p.x+.26,p.y-1.18);float w=smoothstep(.0,.12,length(d))*smoothstep(-.42,-.50,aP0.x);p.x=-.26+d.x*cos(a*w)-d.y*sin(a*w);p.y=1.18+d.x*sin(a*w)+d.y*cos(a*w);}
mat4 M=modelMatrix*instanceMatrix;vec4 w=M*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(M)*n);vB=aP0;vM=aN0.xyz;vA=aN0.w;vR=aR;vH=0.;int k=int(aS.x+.5)*5;cJ=uCol[k];cK=uCol[k+1];cL=uCol[k+2];cH=uCol[k+3];cG=uCol[k+4];gl_Position=${sh?'uLVP*w':'projectionMatrix*viewMatrix*w'};}`;
const N_=48,FAR=170,NEAR=17;
export class Extras{
  constructor(E){this.E=E;this.M=new Map();this.cv={value:COL.flatMap(c=>[c.j,c.j2,c.p,c.h,c.g].map(h=>V(...hex(h))))};this.n=0;this.o=V();this.m=new THREE.Matrix4();this.at=[];}
  // the drawing set of one pose, made when it is first needed
  set(name,lod){const k=name+lod;let s=this.M.get(k);if(s)return s;const G=bake(name,lod),bd=POSES[name][0]==='board'?1:0,u={uCol:this.cv,uMode:{value:POSES[name][3]},uBoard:{value:bd},uPack:{value:1},uLVP:lightVP};
    const frag=(G.wear?BODY2:BODY).replace('uniform vec3 cJ,cK,cL,cH,cG;','varying vec3 cJ,cK,cL,cH,cG;varying float vF;').replace('gl_FragColor=vec4(fog(c,vP),1.);}','c+=a*vF;gl_FragColor=vec4(fog(c,vP),1.);}').replace('if(vR<.5){cloth=1.;a=cL;','if(vR>8.5&&vR<9.5){a=vB;gl=.4;pw=60.;}else if(vR<.5){cloth=1.;a=cL;');
    const m=mat({vertexShader:VS(0),fragmentShader:frag,uniforms:u,side:THREE.DoubleSide}),q=mat({vertexShader:VS(1),fragmentShader:'void main(){gl_FragColor=vec4(1.);}',uniforms:u,side:THREE.DoubleSide,colorWrite:false});
    const a=new THREE.InstancedMesh(G,m,N_),b=new THREE.InstancedMesh(G,q,N_);b.instanceMatrix=a.instanceMatrix;a.instanceMatrix.setUsage(THREE.DynamicDrawUsage);const S=new THREE.InstancedBufferAttribute(new Float32Array(N_*4),4);S.setUsage(THREE.DynamicDrawUsage);G.setAttribute('aS',S);for(const o of[a,b]){o.frustumCulled=false;o.count=0;o.visible=false;o.matrixAutoUpdate=false;}this.E.near.add(a);this.E.sh.add(b);s={a,b,S,n:0};this.M.set(k,s);return s;}
  // one figure close by and one far away: all the others are drawn by the same two programs
  prep(){this.set('phone',2.6);this.set('phone',6);}
  begin(cam){this.cam=cam;this.at.length=0;for(const s of this.M.values())s.n=0;}
  // one figure: pose, place, heading, clothes, a number of its own (0..1), how much it steps. solid = can be run into
  put(name,x,y,z,yaw,suit,id,step=0,solid=true,size=1,lit=0){const c=this.cam,d=Math.hypot(x-c.x,y-c.y,z-c.z);if(d>FAR)return;const s=this.set(name,d<NEAR?2.6:6);if(s.n>=N_)return;const i=s.n++,A=s.a.instanceMatrix.array,k=i*16,C=Math.cos(yaw)*size,D=Math.sin(yaw)*size;A[k]=C;A[k+1]=0;A[k+2]=-D;A[k+3]=0;A[k+4]=0;A[k+5]=size;A[k+6]=0;A[k+7]=0;A[k+8]=D;A[k+9]=0;A[k+10]=C;A[k+11]=0;A[k+12]=x;A[k+13]=y;A[k+14]=z;A[k+15]=1;const q=s.S.array;q[i*4]=suit;q[i*4+1]=id;q[i*4+2]=(POSES[name][3]?1:.25)+lit*2;q[i*4+3]=step;if(solid&&d<40)this.at.push([x,z,.30,y]);}
  end(){for(const s of this.M.values()){const v=s.n>0;s.a.visible=s.b.visible=v;s.a.count=s.b.count=s.n;if(v){s.a.instanceMatrix.needsUpdate=true;s.S.needsUpdate=true;}}}
}
