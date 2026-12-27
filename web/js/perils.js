// Three more dangers of the story: great lumps of wet snow that come rolling down from behind, a night when the lights of the whole mountain go out,
// and a glacier with open crevasses across the way.
import * as THREE from 'three';
import {Tr,Nm} from './i18n.js';
import {COMMON,SURF,LIGHT,mat,U} from './glsl.js';
import {at} from './path.js';
import {JOBS,quick,clock} from './jobs.js';
import {Moment,along} from './moments.js';
const cl=(x,a,b)=>x<a?a:x>b?b:x;
const side=(c,s)=>{const a=at(c,cl(s,0,c.L)),b=at(c,cl(s+1,1,c.L)),dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return [a[0],a[1],dx/l,dz/l];};
export const width=(c,s)=>c.w?cl(c.w[cl(Math.round(s/c.L*(c.w.length-1)),0,c.w.length-1)]||12,7,30):14;
// metres to the side of the run, to the same hand as at(c,s,q)
export const offset=(c,s,p)=>{const a=side(c,s),b=at(c,cl(s,0,c.L),1);return (p[0]-a[0])*(b[0]-a[0])+(p[2]-a[1])*(b[1]-a[1]);};
// ---------- rolling lumps
const NB=12;
class Lumps{
  constructor(E){this.E=E;const g=new THREE.IcosahedronGeometry(1,7).attributes.position,K=new Map(),p=[],I=[],v=new THREE.Vector3();
    // a snowball that has rolled for a while: thicker around the middle, with the snow it picked up sticking out in plates
    for(let i=0;i<g.count;i++){v.fromBufferAttribute(g,i).normalize();const k=v.toArray().map(x=>x.toFixed(3)).join();if(!K.has(k)){K.set(k,p.length/3);const w=Math.sin(v.x*7+v.y*3)*Math.sin(v.y*6-v.z*5)*Math.sin(v.z*8+v.x*4),r=1+.09*Math.sin(v.x*4.3+1)*Math.sin(v.z*3.7)+.11*(w>.12?1:w<-.2?-.6:w*4)*.6+.03*Math.sin(v.y*23+v.x*11)*Math.sin(v.z*19);p.push(v.x*r*.94,v.y*r,v.z*r);}I.push(K.get(k));}
    const b=this.g=new THREE.InstancedBufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(p,3));b.setIndex(I);b.computeVertexNormals();this.a=new Float32Array(NB*4);this.q=new Float32Array(NB*4);b.setAttribute('aP',this.aa=new THREE.InstancedBufferAttribute(this.a,4).setUsage(THREE.DynamicDrawUsage));b.setAttribute('aQ',this.qa=new THREE.InstancedBufferAttribute(this.q,4).setUsage(THREE.DynamicDrawUsage));b.instanceCount=NB;
    this.m=new THREE.Mesh(b,mat({vertexShader:`${COMMON}attribute vec4 aP,aQ;varying vec3 vP,vN,vL;varying float vO;vec3 rot(vec3 v){return v+2.*cross(aQ.xyz,cross(aQ.xyz,v)+aQ.w*v);}void main(){vL=position*aP.w;vec3 p=rot(position)*aP.w;vN=rot(normal);vO=clamp(.70+.34*p.y/max(.05,aP.w),.32,1.);vP=aP.xyz+p;gl_Position=aP.w<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragmentShader:`${COMMON}${SURF}${LIGHT}varying vec3 vP,vN,vL;varying float vO;void main(){vec3 n=texture2D(tNoise,vL.xz*.19+vL.y*.13).rgb-.5,m=texture2D(tNoise,vL.zy*.71+vL.x*.5).rgb-.5,N=normalize(normalize(vN)+n*1.1+m*.8);gl_FragColor=vec4(fog(lit(vec3(.915,.93,.95),N,vP,sunShadow(vP,vec3(0,1,0)),.40,clamp(vO*(1.+n.g*.5+m.g*.5),.3,1.)),vP),1.);}`}));
    // their shade on the snow
    const s=new THREE.InstancedBufferGeometry(),f=new THREE.PlaneGeometry(2,2);s.index=f.index;s.setAttribute('position',f.attributes.position);s.setAttribute('aP',this.sa=new THREE.InstancedBufferAttribute(this.s=new Float32Array(NB*4),4).setUsage(THREE.DynamicDrawUsage));s.setAttribute('aN',this.na=new THREE.InstancedBufferAttribute(this.n=new Float32Array(NB*3),3).setUsage(THREE.DynamicDrawUsage));s.instanceCount=NB;
    this.d=new THREE.Mesh(s,mat({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-12,vertexShader:`attribute vec4 aP;attribute vec3 aN;varying vec2 vU;void main(){vU=position.xy;vec3 x=normalize(cross(vec3(0.,0.,1.),aN)),z=cross(x,aN);gl_Position=aP.w<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(aP.xyz+(x*position.x+z*position.y)*aP.w,1.);}`,fragmentShader:`varying vec2 vU;void main(){float r=length(vU);gl_FragColor=vec4(.10,.16,.27,.62*smoothstep(1.,.25,r));}`}));this.d.renderOrder=3;
    for(const m of this.all=[this.m,this.d]){m.frustumCulled=false;m.visible=false;E.near.add(m);}this.L=Array.from({length:NB},()=>({on:0,Q:new THREE.Quaternion()}));}
  async ready(){const E=this.E,T=E.r.getRenderTarget();for(const m of this.all)m.visible=true;try{E.r.setRenderTarget(E.comp.readBuffer);await Promise.race([Promise.all(this.all.map(m=>E.r.compileAsync(m,E.cam,E.near))),new Promise(q=>setTimeout(q,5000))]);}catch(e){console.warn(e);}finally{E.r.setRenderTarget(T);this.hide();}}
  hide(){for(const m of this.all)m.visible=false;for(const b of this.L)b.on=0;}
  add(o){const b=this.L.find(b=>!b.on);if(!b)return null;Object.assign(b,{on:1,s:0,q:0,v:10,vq:0,r:1,hop:0,vh:0,hit:0,past:0},o);b.Q.setFromAxisAngle(new THREE.Vector3(.3,.8,.5).normalize(),Math.random()*6);for(const m of this.all)m.visible=true;return b;}
  step(dt,c,W){const V=new THREE.Vector3(),Q=new THREE.Quaternion(),T=this.E.spray;this.L.forEach((b,i)=>{const o=i*4;if(!b.on){this.a[o+3]=this.s[o+3]=0;return;}b.s+=b.v*dt;b.q+=b.vq*dt;if(b.s>c.L-4){b.on=0;return;}
      const a=side(c,b.s),[x,z]=at(c,b.s,b.q),y=W.seen(x,z),g=W.sample(x,z,[0,0,0]);b.vh-=9.8*dt;b.hop+=b.vh*dt;if(b.hop<=0){b.hop=0;b.vh=Math.random()<.10?1.2+Math.random()*2.2:0;}b.x=x;b.z=z;b.y=y+b.r*.93+b.hop;
      Q.setFromAxisAngle(V.set(a[3],0,-a[2]),b.v*dt/b.r);b.Q.premultiply(Q).normalize();this.a.set([x,b.y,z,b.r],o);this.q.set([b.Q.x,b.Q.y,b.Q.z,b.Q.w],o);const l=1/Math.hypot(g[1],1,g[2]);this.s.set([x,y+.06,z,b.r*1.35/(1+b.hop*.25)],o);this.n.set([-g[1]*l,l,-g[2]*l],i*3);
      if(b.hop<.1&&Math.random()<dt*46)T.emit(x+(Math.random()-.5)*b.r,y+.2,z+(Math.random()-.5)*b.r,a[2]*b.v*.5+(Math.random()-.5)*4,1+Math.random()*3,a[3]*b.v*.5+(Math.random()-.5)*4,.3+Math.random()*.4,.5,1.2);});
    this.aa.needsUpdate=this.qa.needsUpdate=this.sa.needsUpdate=this.na.needsUpdate=true;}
}
let lumps=null;export const balls=E=>lumps||=new Lumps(E);
export class Dodge extends Moment{
  cond(){return {hour:13.5,weather:'clear'};}
  ready(){return (lumps||=new Lumps(this.C.E)).ready();}
  begin(){this.c=this.find(2,900,2000);this.all=0;const e=this.el=document.createElement('div');e.id='wrn';e.innerHTML='<i></i>'.repeat(4);this.C.$('#hud').append(e);this.go();}
  go(){this.over=false;this.ride(this.c);this.C.crowd(0);this.C.pop(Nm(this.c.name),Tr('午後的雪又濕又重,上面開始有雪塊滾下來'));}
  fresh(){this.t=this.hits=this.gone=this.wave=0;this.next=3;lumps.hide();this.C.snd.rumble?.(0);}
  tick(dt,r){const c=this.c,p=this.ph.p,s=this.s=along(r,p),q=offset(c,s,p),G=lumps,w=width(c,s);if(r.on&&s>90&&s<c.L-130&&(this.next-=dt)<=0){const k=this.wave++,n=k<2?1:k<6?1+(this.r()<.5):2+(this.r()<.45),v=Math.max(this.ph.speed,9);
      for(let i=0;i<n;i++){const R=i&&this.r()<.5?.7+.3*this.r():.85+.95*this.r()*Math.min(1,.4+k*.1);G.add({s:Math.max(2,s-62-i*(9+this.r()*9)),q:cl(i?q+(this.r()<.5?-1:1)*(3.5+this.r()*6):q+(this.r()-.5)*2.4,-w,w),v:v+5.5+this.r()*3.5,vq:0,r:R});}
      this.next=Math.max(2.5,5.2-k*.22)+this.r()*1.2;if(!k)this.C.pop(Tr('後面!'),Tr('看畫面下方的紅色箭頭,閃到旁邊'));}
    const f=side(c,s),yaw=[f[2],f[3]];let near=0;const M=[];
    for(const b of G.L)if(b.on){if(b.s<s)b.v+=((Math.max(this.ph.speed,8)+7)-b.v)*dt*.5;else b.v+=(cl(b.v,16,24)-b.v)*dt;
      // it follows the hollows of the hill a little, and the skier not at all
      const d=s-b.s;if(d>0&&d<70){near=Math.max(near,1-d/70);M.push([d,b]);}if(d<-1&&!b.past){b.past=1;this.gone++;if(!b.hit&&b.x!==undefined&&Math.hypot(b.x-p[0],b.z-p[2])<7)this.C.snd.whoosh(1,.8);}if(d<-150)b.on=0;
      const h=b.x===undefined?99:Math.hypot(b.x-p[0],b.z-p[2]);if(h<4&&h>0)this.C.shake(.3);if(h<b.r+.34&&p[1]<b.y+b.r&&!b.hit&&this.ph.crash<=0){b.hit=1;this.hits++;this.all++;b.vq=(b.q>q?1:-1)*3;this.C.shake(1.4);this.C.snd.hit(1,60);this.ph.fall(Tr('被雪塊撞倒了'));}}
    G.step(dt,c,this.W);this.C.snd.rumble?.(near*.5,near);
    // where they come from, seen in the direction one skis: right is right
    const rx=-Math.cos(this.ph.yaw),rz=Math.sin(this.ph.yaw);M.sort((a,b)=>a[0]-b[0]);[...this.el.children].forEach((e,i)=>{const m=M[i];if(!m||m[0]<1){e.style.opacity=0;return;}const x=(m[1].x-p[0])*rx+(m[1].z-p[2])*rz,k=cl(1-m[0]/70,0,1);e.style.opacity=.35+.65*k;e.style.transform=`translate(${cl(x*46,-innerWidth*.4,innerWidth*.4)}px,0) scale(${(.55+k*.9)*(.7+.3*m[1].r)})`;e.classList.toggle('hot',Math.abs(x)<m[1].r+.8);});}
  hud(){return {s:Tr`閃過 ${Math.max(0,this.gone-this.hits)} 塊`+(this.hits?Tr`,被撞 ${this.hits} 次`:''),p:cl((this.s||0)/this.c.L,0,1)};}
  ended(k,r){if(k!=='run')return;this.over=true;const h=this.hits;this.T.finish(this,{score:cl(1-.13*h-.05*Math.max(0,r.crash-h),.25,1),stars:1+(h<=2)+(h===0&&!r.crash),t:r.t,crash:r.crash,lines:[[Tr('時間'),clock(r.t)],[Tr('閃過'),Tr`${Math.max(0,this.gone-h)} 塊`],[Tr('被撞倒'),Tr`${h} 次`]]});}
  halted(){this.C.snd.rumble?.(0);}
  stop(){lumps?.hide();this.el?.remove();this.C.snd.rumble?.(0);}
}
// ---------- the night without lights
export class Dark extends Moment{
  cond(){return {hour:20.5,weather:'cloud'};}
  begin(){this.c=this.find(2,1000,2200);this.try=0;this.go();}
  go(){this.over=false;this.E.dress.out=0;this.sky=null;this.E.setCond({});/* the lights are back */this.ride(this.c);this.C.pop(Nm(this.c.name),Tr('今晚的最後一趟,三個同伴已經滑在前面'));}
  get E(){return this.C.E;}
  // without the lamps of the valley under the clouds the night itself is darker too
  dim(k){const L=[U.uAmb,U.uZen,U.uHor,U.uSunCol,U.uBounce,U.uGlow];this.sky||=L.map(u=>u.value.clone());L.forEach((u,i)=>u.value.copy(this.sky[i]).multiplyScalar(k));}
  fresh(){this.t=0;this.out=0;this.bat=100;this.n=0;this.lim=quick(this.c)*1.75;this.E.dress.out=0;const c=this.c,L=this.L=this.C.riders.slice(0,3);this.C.crowd(3);L.forEach((n,i)=>{n.c=c;n.hold=1;n.s=c.L*[.22,.45,.68][i]+this.r()*40;n.v=0;n.lam=[46,40,52][i];n.off=cl([-5,5,-4][i],-width(c,n.s)*.6,width(c,n.s)*.6);n.yaw=undefined;n.in=0;});}
  tick(dt,r){const p=this.ph.p,c=this.c,s=this.s=along(r,p);if(!this.out){if(s>70){this.out=.01;this.C.snd.hit(1,50);this.C.pop(Tr('停電了!'),Tr('整座山都暗了。打開頭燈,把三個同伴一個個帶下去'));}return;}
    this.out+=dt;const o=this.out,B=this.bat=Math.max(0,this.bat-dt*100/this.lim);/* the lights go out in two or three jerks */const D=this.E.dress;D.out=o<.12?.8:o<.28?.25:o<.42?.7:1;this.dim(1-.70*D.out);
    // the beam: weaker with the battery, and it begins to flicker
    const f=[Math.sin(this.ph.yaw),Math.cos(this.ph.yaw)],k=o<1.1?0:(.42+.58*B/100)*(B<25&&Math.sin(o*23)*Math.sin(o*7.3)>.55?.25:1)*(B>0?1:0),y=(x,z)=>this.W.ground(x,z),l=(d,h,w)=>{const x=p[0]+f[0]*d,z=p[2]+f[1]*d;return [x,Math.max(y(x,z),p[1]-d*.5)+h,z,w*k];};D.extra=[l(3,2.2,.10),l(13,3.6,.34),l(29,5.5,.26)];
    this.near=null;let nd=1e9;for(const n of this.L){if(!n.p)continue;const d=Math.hypot(n.p[0]-p[0],n.p[1]-p[2]);if(n.in){const g=s-9-n.in*6-n.s,v=cl(g*.6+(this.ph.speed>1?2:0),0,20);n.v+=(v-n.v)*(1-Math.exp(-dt*1.2));}else{n.v=0;if(s>n.s+60&&!n.m){n.m=1;this.C.pop(Tr('錯過了一個人'),Tr('他們會等巡邏隊來接'));}if(n.m)continue;if(d<nd){nd=d;this.near=n;}if(d<9&&this.ph.speed<6&&this.ph.crash<=0){n.in=++this.n;this.C.snd.ding();this.C.pop(Tr`找到第 ${this.n} 個人`,Tr('他會跟在你後面'));}}}this.nd=nd;
    if(B<=0&&(this.dead=(this.dead||0)+dt)>9){this.over=true;this.try++;this.dead=0;this.again(Tr('頭燈沒電了,巡邏隊把你們接了下去'),`${this.n} / 3`,Tr('頭燈的電只夠滑到山下。看到同伴時煞車到時速 20 公里以下,他就會跟上'));}}
  hud(){if(!this.out)return {s:Tr('晚上八點半,最後一趟')};const n=this.near,d=this.nd;return {s:Tr`頭燈 ${Math.ceil(this.bat)}%,同伴 ${this.n} / 3`+(n&&d<400?Tr`,有人在喊,約 ${Math.round(d/10)*10} m`:''),p:this.bat/100,at:n&&d<70?{at:[n.p[0],n.p[1]]}:null,go:d<25&&this.ph.speed>6?Tr('煞車'):Tr('同伴'),bad:this.bat<25};}
  ended(k,r){if(k!=='run')return;this.over=true;const B=Math.ceil(this.bat);this.T.finish(this,{score:cl(.40+.16*this.n+.12*B/40-.06*r.crash-.08*this.try,.2,1),stars:1+(this.n===3)+(this.n===3&&B>=20&&!r.crash),t:r.t,crash:r.crash,lines:[[Tr('時間'),clock(r.t)],[Tr('帶下山的同伴'),`${this.n} / 3`],[Tr('頭燈剩下的電'),B+'%'],[Tr('摔倒'),Tr`${r.crash} 次`]]});}
  halted(){if(this.sky)this.dim(1);this.E.dress.out=0;this.E.dress.extra=null;}
  stop(){this.halted();for(const n of this.L||[])n.hold=n.in=n.m=0;}
}
// ---------- crevasses
const M=48;
class Rifts{
  constructor(E){this.E=E;this.mat=mat({side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-40,vertexShader:`${COMMON}attribute vec4 aG;attribute vec2 aT;varying vec3 vP;varying vec4 vG;varying vec2 vT;void main(){vP=position;vG=aG;vT=aT;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    // looks into the ice: where the line of sight meets one of the two walls decides how deep and how blue it is
    fragmentShader:`${COMMON}${SURF}${LIGHT}varying vec3 vP;varying vec4 vG;varying vec2 vT;void main(){float h=vG.y,x=vG.x*h,u=vG.z,e=(texture2D(tNoise,vec2(u*.07,vG.w)).g-.5)*.9+(texture2D(tNoise,vec2(u*.31,vG.w+.4)).g-.5)*.34;float w=h-.10-abs(e)*min(h,1.2)*.55;if(abs(x)>w||h<.12)discard;vec3 d=normalize(vP-uCam);float a=dot(d.xz,vT),k=a>0.?(w-x)/max(a,.02):(w+x)/max(-a,.02),z=max(0.,-d.y*k);float hit=u+dot(d.xz,vec2(-vT.y,vT.x))*k;
      vec3 n=texture2D(tNoise,vec2(hit*.09,z*.21+vG.w)).rgb-.5,m=texture2D(tNoise,vec2(hit*.33,z*.9)).rgb-.5;float g=exp(-z*.85);vec3 ice=mix(vec3(.010,.045,.115),mix(vec3(.10,.42,.62),vec3(.78,.88,.95),smoothstep(.75,.05,z+n.r*.6)),g);ice*=1.+n.g*.5+m.g*.35;vec3 N=normalize(vec3(vT.x*(a>0.?-1.:1.),.35,vT.y*(a>0.?-1.:1.))+n*.5);
      vec3 c=ice*(uSunCol*clamp(dot(N,uSunDir)*.5+.35,0.,1.)*g*.55+ambient(vec3(0.,1.,0.),1.)*(.25+.75*g));gl_FragColor=vec4(fog(c,vP),1.);}`});this.g=null;}
  async ready(){const E=this.E,T=E.r.getRenderTarget();if(!this.g)this.build([{s:0,h:()=>1,mid:()=>0}],null,null);this.m.visible=true;try{E.r.setRenderTarget(E.comp.readBuffer);await Promise.race([E.r.compileAsync(this.m,E.cam,E.near),new Promise(q=>setTimeout(q,5000))]);}catch(e){console.warn(e);}finally{E.r.setRenderTarget(T);this.m.visible=false;}}
  build(L,c,W){const P=[],G=[],T=[],I=[];L.forEach((r,k)=>{const o=P.length/3,R=4;for(let j=0;j<=M;j++){const q=c?(j/M*2-1)*r.w:j-M/2,h=r.h(q),s=r.s+r.mid(q),f=c?side(c,s):[0,0,0,1];for(let i=0;i<=R;i++){const a=i/R*2-1,[x,z]=c?at(c,s+a*h,q):[q,a*h];P.push(x,W?W.seen(x,z)+.09:0,z);G.push(a,h,q,k*.37);T.push(f[2],f[3]);if(j<M&&i<R){const n=o+j*(R+1)+i;I.push(n,n+1,n+R+1,n+1,n+R+2,n+R+1);}}}});
    this.g?.dispose();const g=this.g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aG',new THREE.Float32BufferAttribute(G,4));g.setAttribute('aT',new THREE.Float32BufferAttribute(T,2));g.setIndex(I);if(!this.m){this.m=new THREE.Mesh(g,this.mat);this.m.frustumCulled=false;this.m.renderOrder=2;this.E.near.add(this.m);}this.m.geometry=g;this.m.visible=!!c;}
  hide(){if(this.m)this.m.visible=false;}
}
let rifts=null;
export class Gaps extends Moment{
  cond(){return {hour:10.5,weather:'clear'};}
  ready(){return (rifts||=new Rifts(this.C.E)).ready();}
  begin(){this.c=this.find(2,1000,2000);this.go();}
  go(){this.over=false;this.ride(this.c);this.C.crowd(0);this.C.pop(Nm(this.c.name),Tr('冰河在雪底下裂開了。看到藍色的縫,就跳過去'));}
  fresh(){this.t=this.fell=this.i=this.down=this.sunk=0;this.said=-1;const c=this.c,n=this.n=cl(Math.round((c.L-260)/150),5,9),R=[];for(let k=0;k<n;k++){const s=190+(c.L-320)*k/(n-1)+(this.r()-.5)*24,w=width(c,s)+13,W=1.55+1.35*k/(n-1)+.35*this.r()/* half the width */,b=(this.r()<.5?-1:1)*(width(c,s)*(.45+.35*this.r())),p=this.r()*6,t=(this.r()-.5)*.24;R.push({s,w,W,b,mid:q=>t*q+1.6*Math.sin(q*.17+p)+.6*Math.sin(q*.43+p*2),
      // closed at both ends, and over a bridge of old snow
      h:q=>W*(.82+.18*Math.sin(q*.31+p))*Math.min(1,(w-Math.abs(q))/6)*cl((Math.abs(q-b)-1.5)/2.6,0,1)});}this.R=R;rifts.build(R,c,this.W);}
  tick(dt,r){const p=this.ph.p,c=this.c;if(this.down>0){/* into the gap, until the rope holds */const t=1.25-(this.down-=dt);this.sunk=Math.min(3.2,4.9*t*t);this.ph.v=this.ph.v.map(v=>v*Math.exp(-14*dt));if(this.down<=0)this.back(r);return;}const s=this.s=along(r,p),q=offset(c,s,p),R=this.R;while(this.i<R.length&&s>R[this.i].s+R[this.i].mid(q)+R[this.i].h(q)+1.5){this.i++;if(this.ph.crash<=0){this.C.snd.ding();}}
    const g=R[this.i];this.d=g?g.s+g.mid(q)-g.h(q)-s:null;if(g&&this.d<75&&this.said!==this.i){this.said=this.i;if(!this.i)this.C.pop(Tr('前面有裂隙!'),Tr('按住空白鍵蓄力,到邊緣再放開。跳不過就找雪橋'));}
    if(g&&this.ph.grounded&&Math.abs(s-g.s-g.mid(q))<g.h(q)*.86-.12){this.fell++;this.down=1.25;this.C.shake(1.6);this.C.snd.crack(1);if(this.ph.crash<=0)this.ph.fall(Tr('掉進裂隙!'));this.g0=g;}}
  // pulled out by the rope, a run-up before the same crevasse
  back(r){this.sunk=0;const c=this.c,s=Math.max(4,this.g0.s-58),a=side(c,s),S=c.s;this.ph.reset(a[0],a[1],Math.atan2(a[2],a[3]));let i=0;while(i<S.length-1&&S[i+1]<s)i++;r.i=i;this.C.noTracks();this.C.fade();this.C.pop(Tr('繩索拉住了你'),Tr('再試一次'));}
  hud(){const d=this.d,g=this.R?.[this.i];return {s:Tr`跳過 ${Math.min(this.i,this.n||0)} / ${this.n||0} 道裂隙`+(g&&d<200?Tr`,前方 ${Math.max(0,Math.round(d))} m,寬 ${(g.W*2).toFixed(1)} m`:''),p:this.i/(this.n||1),bad:d!==null&&d<30&&d>0,at:g&&d<160&&d>4?{at:at(this.c,g.s,g.b)}:null,go:Tr('雪橋')};}
  ended(k,r){if(k!=='run')return;this.over=true;const f=this.fell;this.T.finish(this,{score:cl(1-.12*f-.06*Math.max(0,r.crash-f),.25,1),stars:1+(f<=1)+(f===0&&!r.crash),t:r.t,crash:r.crash,lines:[[Tr('時間'),clock(r.t)],[Tr('越過裂隙'),`${this.n}`],[Tr('掉下去'),Tr`${f} 次`],[Tr('摔倒'),Tr`${Math.max(0,r.crash-f)} 次`]]});}
  stop(){rifts?.hide();}
}
Object.assign(JOBS,{balls:Dodge,dark:Dark,gaps:Gaps});
