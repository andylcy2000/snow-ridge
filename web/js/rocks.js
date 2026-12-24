// Boulders and outcrops on steep ground: beside the steep runs, on the open faces and, sparsely, inside the hardest runs.
// The same deterministic list drives rendering and collisions.
import * as THREE from 'three';
import {COMMON,SURF,LIGHT,mat,mulberry} from './glsl.js';
import {lightVP} from './mb.js';
import {RUBBLE} from './rubble.js';
const CH=64,N=11,NV=5,NEAR=75,ss=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
// a lump of rock: a ball cut by random planes, then roughened
function lump(seed,det){const g=new THREE.IcosahedronGeometry(1,det),p=g.attributes.position,r=mulberry(seed),P=[],v=new THREE.Vector3();for(let i=0;i<17;i++){const n=new THREE.Vector3(r()*2-1,r()*1.7-.7,r()*2-1).normalize();P.push([n,.58+.30*r()]);}const sq=[.85+.4*r(),.72+.35*r(),.85+.4*r()],o=[r()*9,r()*9,r()*9];
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();let d=1.05;for(const [n,h] of P){const c=v.dot(n);if(c>.05)d=Math.min(d,h/c);}const w=Math.sin(v.x*7+o[0])*Math.sin(v.y*8+o[1])*Math.sin(v.z*7+o[2]);d*=1+.07*w+.03*Math.sin(v.x*19+o[1])*Math.sin(v.z*17+v.y*15);p.setXYZ(i,v.x*d*sq[0],v.y*d*sq[1],v.z*d*sq[2]);}
  const G=new THREE.BufferGeometry();G.setAttribute('position',p.clone());return G;}
const VS=/*glsl*/`${COMMON}attribute vec4 aI,aJ;varying vec3 vP,vL;varying vec4 vJ;uniform float uLight;uniform mat4 uLVP;
void main(){float c=cos(aI.w),s=sin(aI.w);vec3 q=position*vec3(1.,aJ.y,1.);q=vec3(c*q.x+s*q.z,q.y,-s*q.x+c*q.z)*aJ.x;vP=q+aI.xyz;vL=position;vJ=aJ;gl_Position=(uLight>.5?uLVP:projectionMatrix*viewMatrix)*vec4(vP,1.);}`;
const FS=/*glsl*/`${COMMON}${SURF}${LIGHT}${RUBBLE}uniform float uGeo;uniform vec3 uMarb;varying vec3 vP,vL;varying vec4 vJ;
void main(){gX=dFdx(vP);gY=dFdy(vP);vec3 G=normalize(cross(gX,gY));vec3 V=normalize(uCam-vP);if(dot(G,V)<0.)G=-G;float d=length(uCam-vP);
 vec2 a=vP.xz*.21+vJ.z*7.,b=vec2(vP.x+vP.z,vP.y*1.7)*.16+vJ.z*3.;float n0=texture2D(tNoise,b).g,n1=texture2D(tNoise,b*3.7+.3).g,n2=texture2D(tNoise,a*2.3).g,n3=texture2D(tNoise,b*11.).g;
 float dt=smoothstep(60.,6.,d);vec3 N=normalize(G+vec3(n1-.5,(n3-.5)*.6,n2-.5)*(.55+.5*dt));
 vec3 c0=mix(vec3(.085,.080,.078),vec3(.27,.245,.225),smoothstep(.32,.68,n0*.6+n1*.4));c0=mix(c0,vec3(.30,.21,.15),smoothstep(.58,.72,n2)*.35);c0*=.78+.45*n3;c0*=mix(vec3(.92,.96,1.05),vec3(1.10,1.0,.90),vJ.z);
 if(uMarb.z>.5){float mb=smoothstep(uMarb.x,uMarb.y,vP.x);vec3 mc=mix(vec3(.22,.225,.225),vec3(.62,.61,.585),smoothstep(.36,.62,texture2D(tNoise,vec2(dot(vL,normalize(vec3(vJ.z-.5,1.,.4)))*.09+vJ.z*7.+n0*.05,.3)).g))*(.72+.5*n1);c0=mix(c0,mc,mb);}
 float crack=smoothstep(.045,.0,abs(n1-.5))*dt;c0*=1.-.45*crack;
 float up=smoothstep(.55,.82,G.y+(n2-.5)*.7+vJ.w*.18);float foot=smoothstep(.42,.05,vL.y+.30+(n1-.5)*.5);float sn=max(up,foot*.9);
 // beside the vents: bleached stone without snow, sulphur on the ones next to the steam
 if(uGeo>.5){float t;vec4 r=rub(vP+vJ.z*31.,rubW(G),7.3,t);c0=hotRock(fract(vJ.z*5.7)*.86,n2*.5+n0*.5,vJ.w)*vec3(.95,.90,.82)*(.70+.55*n3)*(.70+.40*smoothstep(-.3,.9,G.y))*(.62+.38*r.w)*(1.-.35*crack);c0=mix(c0,vec3(.76,.69,.27),smoothstep(.55,1.,vJ.w)*smoothstep(.54,.66,n1*.6+n0*.4)*.75);c0=mix(c0,vec3(.40,.335,.25),foot*.6);sn=0.;N=normalize(G+vec3(n1-.5,(n3-.5)*.6,n2-.5)*.42+r.xyz*(.35+.75*dt));}
 vec3 alb=mix(c0,vec3(.86,.89,.94),sn);N=normalize(mix(N,normalize(G+vec3(0.,.9,0.)),sn*.6));
 vec3 c=lit(alb,N,vP,sunShadow(vP,G*2.),.06,mix(.62+.38*smoothstep(-.4,.5,vL.y),1.,sn)*mix(1.,.70+.30*smoothstep(-.2,.8,G.y),step(.5,uGeo)));gl_FragColor=vec4(fog(c,vP),1.);}`;
export class Rocks{
  constructor(q){this.far=q.near*6+120;this.group=new THREE.Group();this.shadow=new THREE.Group();this.chunks=new Map();this.sets=[];const m=mat({vertexShader:VS,fragmentShader:FS,uniforms:{uLight:{value:0},uLVP:lightVP}}),sm=mat({vertexShader:VS,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',uniforms:{uLight:{value:1},uLVP:lightVP},side:THREE.DoubleSide,colorWrite:false});
    for(let l=0;l<2;l++)for(let k=0;k<NV;k++){const M=l?900:160,b=lump(31+k*17,l?1:6),g=new THREE.InstancedBufferGeometry();g.setAttribute('position',b.attributes.position);const A=n=>{const t=new THREE.InstancedBufferAttribute(new Float32Array(M*4),4).setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,t);return t;};const s={g,a:A('aI'),b:A('aJ'),M,n:0};g.instanceCount=0;const me=new THREE.Mesh(g,m);me.frustumCulled=false;this.group.add(me);const sh=new THREE.Mesh(g,sm);sh.frustumCulled=false;this.shadow.add(sh);this.sets.push(s);}
    this.last=new THREE.Vector3(1e9,0,0);}
  setWorld(w,lifts,bld){this.w=w;this.lifts=lifts;this.bld=bld;this.chunks.clear();this.last.set(1e9,0,0);this.geo=!!w.meta.vents;this.on=w.part!=='hehuan';this.bed=!!w.meta.marble;this.st=w.meta.courses.map(c=>c.pts[0]);
  }
  // rocks close to a run, for the skiers that follow a line by themselves
  along(c){const w=this.w,seen=new Set(),out=[];if(this.on)for(const [x,z] of c.pts)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const i=Math.floor(x/CH)+a,j=Math.floor(z/CH)+b,k=i+','+j;if(seen.has(k))continue;seen.add(k);const q=this.get(i,j);for(const r of q)if(r[4]&&w.CD(r[0],r[2])<22)out.push([r[0],r[2],r[4]]);}return out;}
  // broken rock around the steaming vents: mostly small stones, a few blocks as big as a hut. Only those higher than a boot are in the way
  scree(cx,cz){const w=this.w,c=[],n=25,r=mulberry((cx*83492791)^(cz*29710231)^191),X=cx*CH,Z=cz*CH;let any=false;for(let a=0;a<=4&&!any;a++)for(let b=0;b<=4;b++){const x=X+a*16,z=Z+b*16;if(w.inside(x,z,12)&&w.R(3,x,z)>.08){any=true;break;}}if(!any)return c;const O=[0,1,2,3].map(()=>[X+r()*CH,Z+r()*CH,6+10*r()]);
    for(let a=0;a<n;a++)for(let b=0;b<n;b++){const x=X+(a+r())/n*CH,z=Z+(b+r())/n*CH,p=r(),sz=r(),ro=r(),hu=r(),v=r();if(!w.inside(x,z,12))continue;const h=w.R(3,x,z);if(h<.12)continue;const cl=O.reduce((m,o)=>Math.max(m,1-Math.hypot(o[0]-x,o[1]-z)/o[2]),0);if(p>ss(.12,.5,h)*(.45+.6*cl))continue;
      const st=Math.hypot(w.H0(x+4,z)-w.H0(x-4,z),w.H0(x,z+4)-w.H0(x,z-4))/8,sd=w.SD(x,z),cd=w.CD(x,z);let s=.13+.50*sz*sz+1.5*sz**9*(.5+st)+(.5+2.0*ss(.2,.8,st))*cl*sz**4;if(sd>-2||cd<9)s=Math.min(s,.22);else if(cd<s*1.3+8)s=Math.min(s,.6);if(s>.4&&(this.bld?.hit(x,z)||this.st.some(o=>Math.hypot(o[0]-x,o[1]-z)<24)))continue;
      const fl=.62+.5*hu,y=w.H0(x,z)-s*fl*.26,big=s>.5;let k=0;for(const q of w.meta.vents)k=Math.max(k,1-Math.hypot(q[0]-x,q[1]-z)/(q[2]*.55));c.push([x,y,z,ro*6.283,big?s*.92:0,s,fl,hu,v*NV|0,big?y+s*fl*.78:-1e9,Math.max(0,k)]);}
    return c;}
  // the steepest the ground gets anywhere in this square, to skip the many squares without a single rock
  steep(cx,cz){const {h,nx,nz,cell,hx,hz}=this.w,a=v=>Math.floor(v/cell),i0=Math.max(0,a(cx*CH-5+hx)),i1=Math.min(nx-2,a((cx+1)*CH+5+hx)+1),j0=Math.max(0,a(cz*CH-5+hz)),j1=Math.min(nz-2,a((cz+1)*CH+5+hz)+1);let X=0,Z=0;for(let j=j0;j<=j1;j++)for(let i=i0,q=j*nx+i0;i<=i1;i++,q++){const v=h[q],x=Math.abs(h[q+1]-v),z=Math.abs(h[q+nx]-v);if(x>X)X=x;if(z>Z)Z=z;}return Math.hypot(X,Z)/cell;}
  get(cx,cz){const k=cx+','+cz;let c=this.chunks.get(k);if(c)return c;if(this.geo){c=this.on?this.scree(cx,cz):[];this.chunks.set(k,c);return c;}c=[];const w=this.w,r=mulberry((cx*83492791)^(cz*29710231)^77),O=[0,1,2].map(()=>[(cx+r())*CH,(cz+r())*CH,7+13*r()]),K=w.meta.intl?1.5:1;if(this.on&&this.steep(cx,cz)>.5199)for(let a=0;a<N;a++)for(let b=0;b<N;b++){const x=(cx+(a+r())/N)*CH,z=(cz+(b+r())/N)*CH,p=r(),sz=r(),ro=r(),hu=r(),v=r();if(!w.inside(x,z,12))continue;
      const cl=O.reduce((m,o)=>Math.max(m,1-Math.hypot(o[0]-x,o[1]-z)/o[2]),0),cg=.55+2.1*ss(0,.5,cl);if(p>Math.max(.1,(.40*K+.14)*cg))continue;/* no chance here, whatever the ground is like */
      const gx=(w.H0(x+4,z)-w.H0(x-4,z))/8,gz=(w.H0(x,z+4)-w.H0(x,z-4))/8,st=Math.hypot(gx,gz);const wet=this.bed?w.R(1,x,z):0;if(wet>.03){/* boulders washed white along the river */if(wet>.85||p>.34||w.SD(x,z)>-1)continue;const s=.35+1.5*sz*sz,fl=.7+.4*hu,y=w.H0(x,z)-s*.3;c.push([x,y,z,ro*6.283,s*.92,s,fl,hu,v*NV|0,y+s*fl*.78]);continue;}if(st<.52||this.bed&&st>1.15)continue;const sd=w.SD(x,z),cd=w.CD(x,z);let q,s;
      if(sd>-2.5){/* inside a run: only the hardest ones, well off the middle */const ci=w.cid[Math.round((z+w.hz)/w.cell)*w.nx+Math.round((x+w.hx)/w.cell)],co=w.meta.courses[ci];if(!co||co.level<4||st<.62||cd<8.5)continue;q=.05*ss(.62,.9,st)+(sd<1.5?.05:0);s=.40+.55*sz;}
      else{if(cd<8.5)continue;q=ss(.54,1.05,st)*.40*cg*K;if(sd>-26&&cd<70)q+=.14*ss(.56,.75,st)*cg;q*=1-.65*w.M(0,x,z);s=.42+sz*sz*sz*(2.4+1.5*cl)*(.5+.5*ss(.65,1.1,st))+.35*sz+.5*cl*sz;if(sd>-s*1.6-1)s=Math.min(s,.9);if(cd<s*1.3+8)s=Math.min(s,1);}
      if(p>q||w.R(0,x,z)>.3||w.R(1,x,z)>.2||w.R(2,x,z)>.4)continue;if(this.bld?.hit(x,z)||this.lifts?.pyl.some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2]+s+5)||this.st.some(o=>Math.hypot(o[0]-x,o[1]-z)<24))continue;
      const fl=.72+.55*hu,y=w.H0(x,z)-s*fl*.22;c.push([x,y,z,ro*6.283,s*.92,s,fl,hu,v*NV|0,y+s*fl*.78]);}
    this.chunks.set(k,c);return c;}
  hit(x,z,y,rad){if(!this.on)return null;const cx=Math.floor(x/CH),cz=Math.floor(z/CH),m=4.6;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(a<0&&x-cx*CH>m||a>0&&(cx+1)*CH-x>m||b<0&&z-cz*CH>m||b>0&&(cz+1)*CH-z>m)continue;for(const r of this.get(cx+a,cz+b)){const dx=r[0]-x,dz=r[2]-z,R=r[4]+rad;if(dx*dx+dz*dz<R*R&&y<r[9])return r;}}return null;}
  update(cam){if(!this.on){for(const s of this.sets)s.g.instanceCount=0;return;}if(this.last.distanceTo(cam)<9)return;this.last.copy(cam);for(const s of this.sets)s.n=0;const R=Math.ceil(this.far/CH),cx=Math.floor(cam.x/CH),cz=Math.floor(cam.z/CH),t=performance.now();let late=false;
    for(let ring=0;ring<=R;ring++)for(let a=-ring;a<=ring;a++)for(let b=-ring;b<=ring;b++){if(Math.max(Math.abs(a),Math.abs(b))!==ring)continue;const k=(cx+a)+','+(cz+b);if(!this.chunks.has(k)&&ring>2&&performance.now()-t>4){late=true;continue;}for(const r of this.get(cx+a,cz+b)){const d=Math.hypot(r[0]-cam.x,r[2]-cam.z);if(d>(this.geo?22+r[5]*120:this.far*Math.min(1,.35+.45*r[5])))continue;const s=this.sets[(d<(this.geo?Math.min(NEAR,r[5]*32):NEAR)?0:NV)+r[8]];if(s.n>=s.M)continue;s.a.array.set([r[0],r[1],r[2],r[3]],s.n*4);s.b.array.set([r[5],r[6],r[7],r[10]??r[7]],s.n*4);s.n++;}}
    for(const s of this.sets){s.g.instanceCount=s.n;s.a.needsUpdate=s.b.needsUpdate=true;}if(late)this.last.x+=1e4;if(this.chunks.size>5000)this.chunks.clear();}
}
