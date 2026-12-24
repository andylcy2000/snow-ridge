// The water buffalo of 擎天崗: they graze, wander about their patch of pasture, look up at skiers and trot out of the way.
import * as THREE from 'three';
import {COMMON,SURF,LIGHT,mat,mulberry} from './glsl.js';
import {lightVP} from './mb.js';
const PIV=[[0,0,0],[.62,.86,.25],[.62,.86,-.25],[-.72,.90,.26],[-.72,.90,-.26],[.86,1.16,0],[-1.17,1.20,0]]; // body, four legs (front l r, rear l r), neck, tail
const VERT=/*glsl*/`${COMMON}attribute float aPart;attribute vec3 aCol;attribute vec4 iA,iB,iC;varying vec3 vP,vN,vC,vL;uniform float uLight;uniform mat4 uLVP;
void rz(inout vec3 p,inout vec3 n,vec3 c,float a){float s=sin(a),k=cos(a);p-=c;p=vec3(k*p.x-s*p.y,s*p.x+k*p.y,p.z)+c;n=vec3(k*n.x-s*n.y,s*n.x+k*n.y,n.z);}
void ry(inout vec3 p,inout vec3 n,vec3 c,float a){float s=sin(a),k=cos(a);p-=c;p=vec3(k*p.x+s*p.z,p.y,-s*p.x+k*p.z)+c;n=vec3(k*n.x+s*n.z,n.y,-s*n.x+k*n.z);}
void main(){vec3 p=position,n=normal;vL=p;vC=aCol;float g=iB.x,ph=iB.y,hd=iB.z,lk=iB.w; // gait 0..1.6, phase, head down 0..1, head turn
  if(aPart>.5&&aPart<4.5){float o=aPart<1.5?0.:aPart<2.5?3.1416:aPart<3.5?4.4:1.26,a=ph+o,sw=sin(a),up=max(cos(a),0.);bool fr=aPart<2.5;vec3 hip=vec3(fr?.62:-.72,fr?.86:.90,0.),kn=vec3(fr?.63:-.80,.46,0.);
    float low=smoothstep(.56,.36,p.y);rz(p,n,kn,(fr?-1.:-1.)*low*up*min(g,1.)*(fr?1.05:.80));rz(p,n,hip,sw*.36*min(g,1.25));}
  else if(aPart>4.5&&aPart<5.5){vec3 c=vec3(.86,1.16,0.);float w=clamp((p.x-.80)/.55,0.,1.);rz(p,n,c,-w*(hd*.92+.03*sin(ph*2.)*g+hd*.05*sin(uTime*2.1+iC.w)));ry(p,n,c,w*lk);}
  else if(aPart>5.5){float w=clamp((1.2-p.y)/.8,0.,1.);float s=sin(uTime*1.7+iC.w)*.35+sin(uTime*4.3+iC.w*2.)*.12;p.z+=w*w*s*.55;p.x-=w*w*.12*abs(s);}
  p.y+=abs(sin(ph))*.022*g;p.z+=sin(ph)*.012*g;
  p*=iC.x;rz(p,n,vec3(0.),iC.y);{float s=sin(iC.z),k=cos(iC.z);p=vec3(p.x,k*p.y-s*p.z,s*p.y+k*p.z);n=vec3(n.x,k*n.y-s*n.z,s*n.y+k*n.z);}
  ry(p,n,vec3(0.),iA.w);vP=p+iA.xyz;vN=n;gl_Position=(uLight>.5?uLVP:projectionMatrix*viewMatrix)*vec4(vP,1.);}`;
const FRAG=/*glsl*/`${COMMON}${SURF}${LIGHT}varying vec3 vP,vN,vC,vL;void main(){vec3 N=normalize(vN),V=normalize(uCam-vP);if(dot(N,V)<0.)N=-N;float d=length(uCam-vP);
  float h=texture2D(tNoise,vec2(vL.x*1.3+vL.z*.4,vL.y*3.2+vL.z)).g,f=texture2D(tNoise,vec2(vL.x*2.6,vL.y*7.+vL.z*5.)).b;vec3 a=vC*(.62+.55*h+.35*(f-.5)*smoothstep(30.,6.,d));
  a=mix(a,vec3(.16,.12,.085),smoothstep(.62,.30,vL.y)*smoothstep(.45,.62,h)*.6);a=mix(a,vec3(.82,.86,.91),smoothstep(.72,.98,N.y+(h-.5)*.7)*smoothstep(1.1,1.4,vL.y)*.45);
  float sh=sunShadow(vP,N);vec3 c=lit(a,N,vP,sh,.18,mix(.55,1.,smoothstep(.2,1.1,vL.y)));vec3 H=normalize(V+uSunDir);c+=uSunCol*sh*pow(max(dot(N,H),0.),26.)*.05+a*(uHor*.8+uSunCol*sh*.4)*pow(1.-clamp(dot(N,V),0.,1.),3.)*.7;gl_FragColor=vec4(fog(c,vP),1.);}`;
function model(){
  const p=[],n=[],c=[],t=[],I=[],HD=[.075,.068,.066],LT=[.17,.155,.14],HN=[.20,.18,.155],DK=[.03,.028,.028];
  // tube through elliptical rings [x,y,z, half height, half width]; ends closed
  const loft=(R,part,col,k=14)=>{const o=p.length/3,m=R.length,C=R.map(r=>new THREE.Vector3(r[0],r[1],r[2]));const at=i=>{const d=C[Math.min(m-1,i+1)].clone().sub(C[Math.max(0,i-1)]).normalize(),s=new THREE.Vector3(0,0,1).addScaledVector(d,-d.z).normalize(),u=new THREE.Vector3().crossVectors(s,d).normalize();return [d,s,u];};
    for(let i=0;i<m;i++){const [d,s,u]=at(i),q=C[i],a=R[i][3],b=R[i][4],cl=typeof col==='function'?col(i/(m-1),R[i]):col,pr=R[Math.max(0,i-1)],nx=R[Math.min(m-1,i+1)],sl=((pr[3]+pr[4])-(nx[3]+nx[4]))/2/(C[Math.min(m-1,i+1)].distanceTo(C[Math.max(0,i-1)])||1);for(let j=0;j<k;j++){const h=j/k*6.2832,y=Math.cos(h),z=Math.sin(h);p.push(q.x+u.x*y*a+s.x*z*b,q.y+u.y*y*a+s.y*z*b,q.z+u.z*y*a+s.z*z*b);const w=u.clone().multiplyScalar(y/Math.max(a,.004)).addScaledVector(s,z/Math.max(b,.004)).normalize().addScaledVector(d,sl).normalize();n.push(w.x,w.y,w.z);c.push(...cl);t.push(part);}}
    for(let i=0;i<m-1;i++)for(let j=0;j<k;j++){const a=o+i*k+j,b=o+i*k+(j+1)%k;I.push(a,b,a+k,b,b+k,a+k);}
    for(const [i,sg] of[[0,-1],[m-1,1]]){const [d]=at(i),q=p.length/3,cl=typeof col==='function'?col(i/(m-1),R[i]):col;p.push(C[i].x,C[i].y,C[i].z);n.push(d.x*sg,d.y*sg,d.z*sg);c.push(...cl);t.push(part);for(let j=0;j<k;j++)I.push(q,o+i*k+j,o+i*k+(j+1)%k);}};
  // barrel body with a high wither, sagging belly and bony rump
  loft([[-1.22,1.10,0,.10,.09],[-1.18,1.12,0,.24,.22],[-1.02,1.09,0,.36,.34],[-.78,1.06,0,.44,.41],[-.45,1.00,0,.49,.46],[-.05,.98,0,.52,.49],[.32,1.00,0,.51,.46],[.62,1.05,0,.48,.38],[.80,1.09,0,.39,.29],[.94,1.12,0,.20,.13]],0,HD,18);
  for(const s of[-1,1]){
    loft([[.60,1.04,s*.20,.24,.14],[.62,.80,s*.25,.17,.12],[.64,.58,s*.26,.105,.085],[.63,.46,s*.26,.085,.075],[.62,.30,s*.26,.058,.055],[.62,.14,s*.26,.062,.058],[.64,.08,s*.26,.080,.072],[.65,0,s*.26,.095,.082]],s>0?1:2,u=>u>.93?DK:u>.45&&u<.9?LT:HD,10);
    loft([[-.80,1.08,s*.18,.34,.18],[-.74,.84,s*.26,.23,.14],[-.72,.64,s*.27,.13,.095],[-.82,.47,s*.27,.085,.070],[-.80,.30,s*.27,.060,.055],[-.77,.14,s*.27,.062,.058],[-.75,.08,s*.27,.082,.072],[-.74,0,s*.27,.095,.082]],s>0?3:4,u=>u>.93?DK:u>.45&&u<.9?LT:HD,10);
    // wide crescent horns sweeping out and back, drooping ears, eyes
    const H=[];for(let i=0;i<=9;i++){const a=i/9;H.push([1.40-.10*a-.36*a*a,1.36+.10*Math.sin(a*2.6)+.10*a*a,s*(.09+.62*Math.sin(a*1.75)),.062*(1-a)+.008,.050*(1-a)+.007]);}loft(H,5,u=>u>.8?DK:HN,8);
    loft([[1.38,1.24,s*.14,.03,.02],[1.35,1.21,s*.24,.075,.02],[1.31,1.17,s*.33,.070,.018],[1.29,1.13,s*.41,.018,.010]],5,HD,8);loft([[1.52,1.235,s*.118,.022,.018],[1.55,1.23,s*.126,.028,.020],[1.58,1.225,s*.112,.018,.014]],5,DK,8);
    loft([[1.845,1.055,s*.050,.018,.016],[1.862,1.05,s*.052,.013,.012]],5,DK,6);
  }
  loft([[.52,1.07,0,.30,.24],[.70,1.085,0,.41,.315],[.84,1.11,0,.385,.265],[1.00,1.145,0,.325,.21],[1.18,1.19,0,.25,.165],[1.34,1.25,0,.205,.150],[1.44,1.25,0,.200,.150],[1.56,1.19,0,.170,.128],[1.68,1.12,0,.135,.105],[1.80,1.06,0,.118,.105],[1.87,1.02,0,.088,.090],[1.89,1.005,0,.04,.05]],5,u=>u>.86?DK:HD,16);
  loft([[-1.17,1.24,0,.045,.045],[-1.24,1.12,0,.032,.032],[-1.27,.85,0,.022,.022],[-1.28,.60,0,.020,.020],[-1.28,.50,0,.050,.045],[-1.28,.34,0,.012,.012]],6,u=>u>.7?DK:HD,6);
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('aCol',new THREE.Float32BufferAttribute(c,3));g.setAttribute('aPart',new THREE.Float32BufferAttribute(t,1));g.setIndex(I);return g;
}
const cl=(v,a,b)=>Math.min(b,Math.max(a,v)),wrap=a=>a-Math.round(a/6.28318)*6.28318;
export class Herd{
  // homes: [x,z] centres of each animal's patch; free(x,z) tells whether it may stand there
  constructor(w,homes,free){this.w=w;this.free=free;const r=this.r=mulberry(77),L=this.list=[];homes.forEach(([x,z],i)=>{let ok=false;for(let k=0;k<160&&!ok;k++){const a=k*2.4,d=k*.28,X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;if(free(X,Z)&&L.every(o=>Math.hypot(o.x-X,o.z-Z)>4)){x=X;z=Z;ok=true;}}if(!ok)return;const s=i%5===4?.58:.94+.14*r();L.push({hx:x,hz:z,x,z,a:r()*6.28,s,v:0,ph:r()*6,hd:r()<.7?1:0,lk:0,m:'graze',t:2+r()*9,tx:x,tz:z,k:r()*50,y:null});});
    const n=L.length,g=this.g=model(),A=k=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1,n)*4),4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a;};this.A=A('iA');this.B=A('iB');this.C=A('iC');g.instanceCount=n;
    const o={vertexShader:VERT,side:THREE.DoubleSide};this.mesh=new THREE.Mesh(g,mat({...o,fragmentShader:FRAG,uniforms:{uLight:{value:0},uLVP:lightVP}}));this.shadow=new THREE.Mesh(g,mat({...o,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',uniforms:{uLight:{value:1},uLVP:lightVP},colorWrite:false}));this.mesh.frustumCulled=this.shadow.frustumCulled=false;this.update(0,null);}
  target(q,far){for(let i=0;i<14;i++){const a=this.r()*6.283,d=far?4+this.r()*14:2+this.r()*9,x=q.hx+Math.cos(a)*d,z=q.hz+Math.sin(a)*d;if(this.free(x,z)&&this.list.every(o=>o===q||Math.hypot(o.x-x,o.z-z)>3.2)){q.tx=x;q.tz=z;return true;}}return false;}
  update(dt,me){dt=Math.min(dt,.05);const r=this.r,w=this.w;this.list.forEach((q,i)=>{
    const dm=me?Math.hypot(me.x-q.x,me.z-q.z):1e9;q.t-=dt;
    if(dm<7&&q.m!=='flee'){q.m='flee';q.t=2.2+r()*1.5;let b=-1;for(let k=0;k<16;k++){const a=k/16*6.283,x=q.x+Math.cos(a)*7,z=q.z+Math.sin(a)*7,s=Math.hypot(x-me.x,z-me.z)-.25*Math.hypot(x-q.hx,z-q.hz);if(this.free(x,z)&&this.free((x+q.x)/2,(z+q.z)/2)&&s>b){b=s;q.tx=x;q.tz=z;}}if(b<0){q.tx=q.x;q.tz=q.z;}}
    else if(dm<24&&(q.m==='graze'||q.m==='walk')&&r()<dt*1.2){q.m='look';q.t=2.5+r()*3;}
    else if(q.t<0){if(q.m==='graze'&&this.target(q,r()<.4)){q.m='walk';q.t=30;}else{q.m='graze';q.t=5+r()*13;}}
    const dx=q.tx-q.x,dz=q.tz-q.z,D=Math.hypot(dx,dz);let sp=0,hd=0,lk=0;
    if((q.m==='walk'||q.m==='flee')&&D>.5){const want=Math.atan2(-dz,dx),e=wrap(want-q.a),tr=q.m==='flee'?1.9:.75;q.a+=cl(e,-tr*dt,tr*dt);sp=(q.m==='flee'?2.7:.72)*cl(1.25-Math.abs(e)*.8,.12,1);hd=q.m==='walk'?.22:0;}
    else if(q.m==='walk'){q.m='graze';q.t=6+r()*14;}
    if(q.m==='graze'){hd=1;lk=.35*Math.sin(q.k+U0(q)*.35);if((U0(q)*.22+q.k)%1<.16)sp=.16;} // a slow step now and then while cropping
    if(q.m==='look'&&me){const e=wrap(Math.atan2(-(me.z-q.z),me.x-q.x)-q.a);lk=cl(e,-.95,.95);if(Math.abs(e)>1.2)q.a+=cl(e,-.5*dt,.5*dt);hd=-.12;}
    q.v+=(sp-q.v)*Math.min(1,dt*2.6);const nx=q.x+Math.cos(q.a)*q.v*dt,nz=q.z-Math.sin(q.a)*q.v*dt;if(this.free(nx,nz)&&this.list.every(o=>o===q||Math.hypot(o.x-nx,o.z-nz)>2.0*Math.min(1,o.s+.2)||Math.hypot(o.x-nx,o.z-nz)>Math.hypot(o.x-q.x,o.z-q.z))){q.x=nx;q.z=nz;}else{q.v*=.5;if(q.m!=='look'){q.m='graze';q.t=1+r()*3;}}
    q.T=(q.T||0)+dt;q.ph+=q.v*dt*4.6/q.s;q.hd+=(hd-q.hd)*Math.min(1,dt*1.7);q.lk+=(lk-q.lk)*Math.min(1,dt*2.2);
    // stand on the snow you see, tilted with the slope
    const c=Math.cos(q.a),s=Math.sin(q.a),f=w.seen(q.x+c*.7*q.s,q.z-s*.7*q.s),b=w.seen(q.x-c*.75*q.s,q.z+s*.75*q.s),l=w.seen(q.x+s*.4*q.s,q.z+c*.4*q.s),R=w.seen(q.x-s*.4*q.s,q.z-c*.4*q.s),y=(f+b)/2-.05,e=q.y===null?1:Math.min(1,dt*7),pt=cl(Math.atan2(f-b,1.45*q.s),-.45,.45),rl=cl(Math.atan2(R-l,.8*q.s),-.25,.25)*.5;q.y=q.y===null?y:q.y+(y-q.y)*e;q.pt=(q.pt??pt)+(pt-(q.pt??pt))*e;q.rl=(q.rl??rl)+(rl-(q.rl??rl))*e;
    this.A.setXYZW(i,q.x,q.y,q.z,q.a);this.B.setXYZW(i,Math.min(1.5,q.v/.72),q.ph,q.hd,q.lk);this.C.setXYZW(i,q.s,q.pt,q.rl,q.k);});
    this.A.needsUpdate=this.B.needsUpdate=this.C.needsUpdate=true;}
  hit(x,z){for(const q of this.list){const dx=x-q.x,dz=z-q.z;if(dx*dx+dz*dz>9)continue;const c=Math.cos(q.a),s=Math.sin(q.a),u=dx*c-dz*s,v=dx*s+dz*c,W=1.45*q.s,D=.62*q.s;if(Math.abs(u)<W&&Math.abs(v)<D){const pu=W-Math.abs(u),pv=D-Math.abs(v),nu=pu<pv?Math.sign(u):0,nv=pu<pv?0:Math.sign(v)||1;return [nu*c+nv*s,-nu*s+nv*c,Math.min(pu,pv)];}}return null;}
  dispose(){this.g.dispose();this.mesh.material.dispose();this.shadow.material.dispose();}
}
const U0=q=>q.T||0;
