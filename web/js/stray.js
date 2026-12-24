// Story task: a snowboard has got away and shoots down the run. Catch it before it reaches the people further down, or warn them in time.
import * as THREE from 'three';
import {Tr,Nm} from './i18n.js';
import {Job,JOBS,clock} from './jobs.js';
import {at,avoid} from './path.js';
import {stand,loose} from './crew.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),cl=(x,a,b)=>x<a?a:x>b?b:x;
const REACH=3.2,DV=9,CALL=75;
// the key to press, floating over the board (or over the people) as soon as it matters
class KeyHint{
  constructor(key){const e=this.el=document.createElement('div');e.className='khint';e.innerHTML='<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28"/><circle class="a" cx="32" cy="32" r="28" pathLength="100"/></svg><kbd></kbd><span></span>';e.children[1].textContent=key;this.a=e.querySelector('.a');document.querySelector('#hud').append(e);this.off();}
  off(){this.el.style.display='none';this.k='';}
  // o = where on the screen, k = far | soon | now, f = how close to the moment (0..1)
  set(o,k,f,text){const e=this.el;if(this.k!==k){this.k=k;e.className='khint '+k;e.style.display='';}const x=cl(o.x,innerWidth*.1,innerWidth*.9),y=cl(o.y,innerHeight*.24,innerHeight*.76);e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;this.a.style.strokeDasharray=`${(100*cl(f,0,1)).toFixed(0)} 100`;const s=e.lastChild;if(s.textContent!==text)s.textContent=text;}
  drop(){this.el.remove();}
}
export class Stray extends Job{
  cond(){const q=super.cond();return {...q,weather:q.weather==='storm'?'snow':q.weather};}
  begin(){this.cs=this.choose(2,2,1000,2200);this.k=0;this.res=[];this.b=loose(this.C,true,[[.93,.74,.12],[.10,.12,.15],[.93,.74,.12],[.92,.91,.88],[.93,.74,.12]]);this.own=this.person('owner');this.hf=new KeyHint('F');this.he=new KeyHint('E');this.round();}
  round(){const c=this.c=this.cs[this.k];this.ride(c);this.C.crowd(0);const L=c.L;this.wr=0;this.s=11;this.q=2.2;this.v=0;this.vq=0;this.yw=0;this.hop=0;this.vh=0;this.st='wait';this.t0=this.t;this.miss=0;this.fell=0;
    // three groups of people: two on the way, one at the end of the run
    const R=this.r,N=this.C.riders;this.G=[.40+R()*.05,.70+R()*.05,1].map((f,j)=>{const s=f===1?L-14:L*f,q=(R()<.5?-1:1)*(1+R()*2);return {s,q,j,w:0,done:0,m:[0,1].map(i=>{const n=N[j*2+i];if(!n)return null;const qq=avoid(c,s+i*1.2,q+(i?.9:-.9));return {n,s:s+i*1.2,q:qq,q0:qq,down:0,y:undefined};}).filter(Boolean)};});
    const [x,z]=at(c,9,3.6);this.op=[x,z];this.own.c=null;this.C.pop(this.k?Tr('又有一片板子滑走了!'):Tr('雪板滑走了!'),Tr('追上去按 F 抓住,來不及就按 E 吹哨,叫前面的人閃開'));this.C.tip(Tr('按住 W 加速追上去'),4);this.board(0);this.people();}
  get ms(){const r=this.C.run;return r?r.c.s[Math.min(r.i,r.c.s.length-1)]:0;}
  next(){return this.G.find(g=>!g.done&&g.s>this.s-2);}
  // the slope under the board, straight down the run
  fall(s){const a=at(this.c,s,this.q),b=at(this.c,Math.min(this.c.L,s+4),this.q);return (this.W.ground(a[0],a[1])-this.W.ground(b[0],b[1]))/4;}
  step(dt){this.t+=dt;this.wr+=dt;const c=this.c;if(this.own.r.root.visible||this.wr<1){const y=this.W.seen(...this.op),p=at(c,30,0);stand(this.own.r,V(this.op[0],y-.01,this.op[1]),Math.atan2(p[0]-this.op[0],p[1]-this.op[1]),this.C.E.time,'shoes');this.own.r.root.visible=Math.hypot(this.op[0]-this.ph.p[0],this.op[1]-this.ph.p[2])<300;this.own.r.sync();}
    if(this.st==='wait'&&this.wr>1.3){this.st='go';this.v=4;this.C.snd.hit(.3,180);}
    if(this.st==='go')this.slide(dt);else if(this.st==='held'){const f=this.ph.yaw,p=this.ph.p;this.pos=V(p[0]-Math.cos(f)*.55,p[1]+.95,p[2]+Math.sin(f)*.55);this.b.g.position.copy(this.pos);this.b.g.quaternion.setFromEuler(new THREE.Euler(-Math.PI/2+.25,f,0,'YXZ'));this.b.sync();}
    for(const g of this.G)this.group(g,dt);this.hints();
    if(this.st!=='go'&&this.st!=='wait'&&(this.end-=dt)<=0)this.over();}
  slide(dt){const c=this.c,gap=this.s-this.ms,sl=this.fall(this.s);
    // gravity against rubbing and air; a board without a rider is slowed by every bump, so a good skier gains on it
    let top=15.5;if(gap>90)top=12;if(gap>160)top=8.5;if(this.wr<7&&gap<42)this.v=Math.max(this.v,11.5);this.v+=(9.81*cl(sl,-.05,.6)*.72-.35-.0052*this.v*this.v)*dt;this.v=cl(this.v,5.5,this.wr<7?Math.max(top,12.5):top);this.s+=this.v*dt;
    // it wanders over the run, and always seems to find the people
    const g=this.next(),aim=g&&g.s-this.s<70?g.q:Math.sin(this.s/46+this.k*2)*5.5;this.vq+=((aim-this.q)*1.1-this.vq*1.7)*dt;this.q+=this.vq*dt;this.q=cl(this.q,-9,9);
    if(this.hop<=0&&Math.random()<dt*.35*this.v/12){this.vh=1.6+Math.random()*1.8;}if(this.vh||this.hop>0){this.hop+=this.vh*dt;this.vh-=9.81*dt;if(this.hop<=0){this.hop=0;this.vh=0;}}
    this.board(dt);
    if(g&&!g.done&&this.s>=g.s-.6)this.meet(g);
    if(this.st==='go'&&this.s>c.L-6){this.st='gone';this.end=1.8;this.C.tip(Tr('雪板撞進終點的防護網,停住了'),3);}}
  board(dt){const c=this.c,q=avoid(c,this.s,this.q),[x,z]=at(c,this.s,q),[x1,z1]=at(c,Math.min(c.L,this.s+1.5),avoid(c,this.s+1.5,this.q+this.vq*.1)),g=this.W.sample(x,z,[0,0,0]),n=V(-g[1],1,-g[2]).normalize(),ya=Math.atan2(x1-x,z1-z);this.yw+=dt*(.5*Math.sin(this.t*.9)+(this.hop>.03?1.6:0));const y=ya+.35*Math.sin(this.yw*2+this.t*.7),f=V(Math.sin(y),0,Math.cos(y));f.addScaledVector(n,-f.dot(n)).normalize();const r=V().crossVectors(n,f),b=this.b,t=this.t;
    b.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r,n,f)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(this.hop>.03?-.12:.012*Math.sin(t*31),0,.05*Math.sin(t*9.7)*(this.v>3?1:0))));b.g.position.set(x,this.W.seen(x,z)+.012+this.hop,z);b.g.visible=true;b.sync();this.pos=b.g.position;
    if(dt&&this.hop<=.02){const T=this.C.track,s=Math.sin(y),k=Math.cos(y),d=this.dist();if(d<120)T('stray','board',x,z,s,k,.1,.1,Math.abs(Math.sin(y-ya))*.8);if(d<90)for(let i=0;i<3;i++)this.C.E.spray.grain(x+(Math.random()-.5)*.5,b.g.position.y+.04,z+(Math.random()-.5)*.5,s*this.v*.5+(Math.random()-.5)*2,.6+Math.random()*1.5,k*this.v*.5+(Math.random()-.5)*2,.016+Math.random()*.03,.9);}else if(dt)this.C.E.tracks.lift('stray');}
  people(){for(const g of this.G)this.group(g,0);}
  // people stand and talk; warned, they look up the hill and step out of the way
  group(g,dt){const c=this.c,cam=this.C.E.cam.position;if(g.w)g.w+=dt;g.m.forEach((m,i)=>{const n=m.n;n.c=null;if(m.down){m.down+=dt;const [x,z]=n.at;n.r.root.visible=Math.hypot(x-cam.x,z-cam.z)<400;if(n.r.root.visible)this.C.fell(n);else n.r.sync();return;}const e=cl((g.w-.45-i*.15)/1.5,0,1),u=e*e*(3-2*e);m.q=m.q0+(m.away||0)*u;const [x,z]=at(c,m.s,m.q);n.p=[x,z];const see=Math.hypot(x-cam.x,z-cam.z)<400;n.r.root.visible=see;if(!see){n.r.sync();return;}const up=at(c,m.s-20,0),o=at(c,g.m[1-i]?g.m[1-i].s:m.s+4,g.m[1-i]?g.m[1-i].q:m.q+1),a0=Math.atan2(o[0]-x,o[1]-z)+(i?-.5:.5),a1=Math.atan2(up[0]-x,up[1]-z),w=g.w>.25?a1:a0;m.y=m.y===undefined?w:m.y+Math.atan2(Math.sin(w-m.y),Math.cos(w-m.y))*(1-Math.exp(-dt*5));stand(n.r,V(x,this.W.seen(x,z)-.01,z),m.y,this.C.E.time+i*2.3+g.j,'talk');});}
  warn(){const g=this.next();if(!g||this.st!=='go')return;const p=g.m[0]?.n.p;if(!p)return;const d=Math.hypot(p[0]-this.ph.p[0],p[1]-this.ph.p[2]);if(g.w){this.C.tip(Tr('他們已經聽到了'),1.5);return;}if(d>CALL){this.C.tip(Tr`太遠了,聽不到。離人群 ${CALL} 公尺以內再吹哨`,2);return;}
    g.w=.01;g.m.forEach(m=>{const s=m.q0>=g.q?1:-1;m.away=s*(4.6+Math.abs(g.q-m.q0));});this.C.snd.whistle();this.C.pop(Tr('小心雪板!'),Tr('前面的人聽到了,正在閃開'));}
  meet(g){g.done=1;const hit=g.m.find(m=>Math.abs(m.q-this.q)<1.7&&g.w<1.35);if(!hit){this.miss++;if(g.w)this.C.tip(Tr('人群閃開了,雪板還在往下滑'),2.5);return;}
    hit.down=.01;hit.n.at=[...hit.n.p];hit.n.r.root.visible=true;this.fell=1;this.st='hit';this.end=3.2;this.C.snd.hit(.8,90);this.C.pop(Tr('雪板撞到人了'),Tr('巡邏隊正在趕過去'));}
  hints(){const F=this.hf,E=this.he,p=this.ph.p;if(this.st!=='go'||this.ph.crash>0||!this.pos){F.off();E.off();return;}const d=this.dist(),ahead=(this.pos.x-p[0])*Math.sin(this.ph.yaw)+(this.pos.z-p[2])*Math.cos(this.ph.yaw);
    if(d<30){const slow=this.dv()>DV,up=this.hop>.8,on=d<=REACH;F.set(this.C.project(this.pos.x,this.pos.z,.9+this.hop),on&&!slow&&!up?'now':d<9?'soon':'far',1-(d-REACH)/(30-REACH),on&&!slow&&!up?Tr('按 F 抓住!'):on&&up?Tr('等板子落下'):on?Tr('速度差太多,跟上它'):ahead<-1?Tr('板子在後面,慢一點'):Tr`再靠近 ${Math.ceil(d-REACH)} m 就按 F`);}else F.off();
    const g=this.next(),q=g?.m[0]?.n.p,D=q?Math.hypot(q[0]-p[0],q[1]-p[2]):999;if(g&&!g.w&&D<CALL&&g.s>this.s){E.set(this.C.project(q[0],q[1],2.5),'now',1,Tr('按 E 吹哨'));}else E.off();}
  dist(){return this.pos?Math.hypot(this.pos.x-this.ph.p[0],this.pos.z-this.ph.p[2]):999;}
  dv(){const h=.5,a=at(this.c,this.s,this.q),b=at(this.c,Math.min(this.c.L,this.s+h),this.q),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return Math.hypot(this.ph.v[0]-(b[0]-a[0])/l*this.v,this.ph.v[2]-(b[1]-a[1])/l*this.v);}
  press(e){if(this.st!=='go'||!/^Key[EF]$/.test(e.code))return false;if(e.repeat)return true;if(e.code==='KeyE'){this.warn();return true;}
    if(this.ph.crash>0)return true;const d=this.dist();if(d>REACH){this.C.tip(d<9?Tr('差一點,再靠近'):Tr`還差 ${Math.round(d)} 公尺`,1.2);return true;}if(this.hop>.8){this.C.tip(Tr('板子彈起來了,等它落下'),1.2);return true;}if(this.dv()>DV){this.C.tip(Tr('速度差太多,抓不穩'),1.5);return true;}
    this.st='held';this.end=2;this.C.E.tracks.lift('stray');this.C.snd.ding();this.C.pop(Tr('抓到了!'),this.miss?Tr('沒有人受傷'):Tr('在碰到任何人之前就攔下來'));return true;}
  over(){const ok=this.st==='held',cr=this.C.run?.crash||0,s=ok?cl(1-.16*this.miss-.05*cr,.45,1):this.fell?.08+.10*this.miss:.40;this.res.push({s,ok,hit:this.fell,t:this.wr,miss:this.miss});if(++this.k<this.cs.length){this.T.card({h:ok?Tr('攔到了'):this.fell?Tr('有人受傷'):Tr('沒有攔到'),big:Math.round(s*100),rows:[[Tr('花費時間'),clock(this.wr)],[Tr('板子滑過的人群'),Tr`${this.miss} 群`]],b:[[Tr('繼續'),()=>{this.C.fade();this.st='wait';this.round();}]]});this.st='card';this.end=1e9;return;}
    const A=this.res,n=A.filter(a=>a.ok).length,h=A.filter(a=>a.hit).length;this.T.finish(this,{score:A.reduce((a,b)=>a+b.s,0)/A.length,caught:n,hurt:h,lines:[[Tr('攔下的雪板'),`${n} / ${A.length}`],[Tr('受傷的人'),Tr`${h} 人`],[Tr('總時間'),clock(A.reduce((a,b)=>a+b.t,0))]]});}
  hud(){const n=this.cs.length>1?Tr`第 ${this.k+1} / ${this.cs.length} 片`+'  ':'';if(this.st==='wait')return {s:n+Tr('雪板正要滑走')};if(this.st!=='go')return {s:n+(this.st==='held'?Tr('抓到了'):this.st==='hit'?Tr('有人被撞到'):Tr('雪板停住了')),bad:this.st==='hit'};const g=this.next(),d=this.dist(),a=g?Math.max(0,g.s-this.s):0,near=g&&g.m[0]?.n.p&&Math.hypot(g.m[0].n.p[0]-this.ph.p[0],g.m[0].n.p[1]-this.ph.p[2])<CALL&&!g.w;
    return {s:n+(d<REACH+1.5?Tr('按 F 抓住'):Tr`雪板在前方 ${Math.round(d)} m`)+(g?'  '+(g.w?Tr('人群正在閃開'):near?Tr`離人群 ${Math.round(a)} m,按 E 吹哨`:Tr`離人群 ${Math.round(a)} m`):''),bad:!!g&&!g.w&&a<70,at:d>30?{at:[this.pos.x,this.pos.z]}:null,go:Tr('雪板')};}
  ended(){return true;}
  stop(){this.hf?.drop();this.he?.drop();this.b?.drop();this.b=null;this.C.crowd(0);this.C.noGuest();}
}
JOBS.stray=Stray;
