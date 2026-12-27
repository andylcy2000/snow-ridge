// Things that happen on the way down in the exploration mode: another skier wants to race, a board without its rider shoots past, a squall whips the snow up,
// balls of wet snow come rolling, the slope above lets go. One in a run at most, not in every run, and never where runs are compared between players.
import * as THREE from 'three';
import {Tr} from './i18n.js';
import {U} from './glsl.js';
import {at,avoid} from './path.js';
import {loose} from './crew.js';
import {along} from './moments.js';
import {balls,offset,width} from './perils.js';
import {quick} from './jobs.js';
import {sign} from './badge.js';
const cl=(x,a,b)=>x<a?a:x>b?b:x,E3=(x=0,y=0,z=0)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));
export const KINDS=['race','board','gust','balls','slide'];
export class Sudden{
  // C: the shared things of main.js, ok() whether a run is being skied freely, win(points) for the exploration
  constructor(C,ok,win){this.C=C;this.ok=ok;this.win=win;this.k=null;this.last='';this.runs=0;this.force='';}
  begin(run){this.stop();this.note=null;this.r=run;this.k=null;this.due=0;const c=run?.c;if(!c||!this.ok()||c.park||c.feat||c.race||c.jump||c.L<650)return;this.runs++;const f=this.force;/* the first run of a visit stays quiet, then about every second one */if(!f&&(this.runs<2||Math.random()>.55))return;
    const E=this.C.E,q=E.cond,L=[];L.push('race','race','board');if(q.weather!=='clear'||q.fresh)L.push('gust');if(q.hour>=11.5&&q.hour<17&&c.level>1)L.push('balls');if(c.level>2&&(q.fresh||q.weather==='snow'||q.weather==='storm'))L.push('slide','slide');const M=L.filter(k=>k!==this.last);this.next=f||M[Math.random()*M.length|0];if(!this.next)return;this.last=this.next;this.due=c.L*(.16+.24*Math.random());this.set=true;
    // what has to be built for the graphics card is built while the first turns are made
    const w=this.next==='balls'?balls(E):this.next==='slide'?this.C.slide:null;if(w&&!w.built){this.set=false;w.ready().then(()=>{w.built=true;if(this.r===run)this.set=true;});}}
  stop(){const k=this.k;this.k=null;this.due=0;if(!k)return;this.C.T.h.hidden=true;this['end_'+k]?.();}
  panel(t,s,p,bad){const h=this.C.T.h,b=h.querySelector('b'),u=h.querySelector('.bar');if(h.hidden){h.hidden=false;h.firstChild.innerHTML=sign({k:{race:'duel',board:'stray',gust:'lost',balls:'dodge',slide:'flee'}[this.k]});}if(b.textContent!==t)b.textContent=t;const n=b.nextSibling;if(n.textContent!==s)n.textContent=s;h.classList.toggle('bad',!!bad);u.hidden=p===undefined;if(p!==undefined)u.firstChild.style.width=cl(p*100,0,100)+'%';}
  // the end of it: good or not, one line for the page after the run
  over(good,txt,head){const k=this.k;this.note=[Tr('途中事件'),txt];this.C.pop(head||txt,head?txt:'');if(good){this.C.snd.cheer?.(.35);this.win(.6);}this.stop();}
  step(dt){const r=this.r;if(!r)return;if(this.C.run!==r||!this.ok()){this.stop();this.r=null;return;}const p=this.C.ph.p,s=this.s=along(r,p);this.d=along.d;
    if(!this.k){if(this.due&&this.set&&r.on&&!r.done&&s>=this.due&&s<r.c.L*.72&&this.d<30&&this.C.ph.crash<=0&&this.C.ph.speed>4){this.due=0;this.k=this.next;this.t=0;this.av=cl(s/Math.max(1,r.t),4,quick(r.c)?r.c.L/quick(r.c)*1.3:16);this['go_'+this.k](r.c,s);}return;}
    this.t+=dt;if(this.d>70&&this.k!=='slide'){this.stop();return;}this['do_'+this.k](dt,r,s,p);}
  finish(r){if(this.k==='race'&&this.r===r){const w=!(this.n?.s>=r.c.L-4);this.over(w,w?Tr('你先到終點'):Tr('對方先到終點'));}else if(this.k==='slide'&&this.r===r&&!this.hit)this.over(true,Tr('甩開了雪崩'));return this.note?[this.note]:[];}
  steep(c,s){const a=at(c,cl(s,0,c.L)),g=this.C.W.sample(a[0],a[1],[0,0,0]);return Math.hypot(g[1],g[2]);}
  // ---------- a race to the finish
  go_race(c,s){const n=this.n=this.C.riders.find(n=>n.c&&n.p&&Math.hypot(n.p[0]-this.C.ph.p[0],n.p[1]-this.C.ph.p[2])>60)||this.C.riders[0];if(!n){this.k=null;return;}const q=offset(c,s,this.C.ph.p);this.o={c:n.c,v:n.v,off:n.off,lam:n.lam};n.c=c;n.hold=1;n.s=Math.max(2,s-16);n.off=cl(q+(q>0?-4.5:4.5),-width(c,s)*.7,width(c,s)*.7);n.lam=24;this.sd=0;n.yaw=undefined;n.v=this.C.ph.speed+4;this.m=this.steep(c,s)||.2;this.C.pop(Tr('「敢不敢比到終點?」'),Tr('旁邊的人追上來了。先到終點的贏'));}
  do_race(dt,r,s){this.av+=(cl(this.C.ph.speed,5,26)-this.av)*dt*.09;const n=this.n,c=r.c,g=n.s-s,k=cl(.72+.28*this.steep(c,n.s)/this.m,.7,1.25);this.m+=(this.steep(c,n.s)-this.m)*dt*.05;/* alongside first, then at a pace a little above the one skied so far */const v=this.t<4?this.C.ph.speed+cl(3-g,-3,5):this.av*1.02*k*cl(1-(g-4)*.005,.9,1.12);n.v+=(cl(v,0,32)-n.v)*(1-Math.exp(-dt*1.4));/* it leaves room when it is level with the skier: off is moved, and the turns get smaller */const q=offset(c,s,this.C.ph.p),w=width(c,n.s)*.8,z=n.off+n.lam*.10*Math.sin(n.s/n.lam*6.283+n.ph);this.sd||=z>q?1:-1;if(Math.abs(q)>w-4&&g<-6)this.sd=q>0?-1:1;const near=cl(1-(Math.abs(g)-7)/12,0,1),to=q+this.sd*5.5;if(near>0&&(z-q)*this.sd<5.5)n.off+=(to-z)*cl(dt*4*near,0,1);else n.off+=(cl(n.off,-w*.6,w*.6)-n.off)*dt*.4;this.panel(Tr('比到終點'),g>1?Tr`對方領先 ${Math.round(g)} m`:g<-1?Tr`你領先 ${Math.round(-g)} m`:Tr('並排'),s/c.L,g>1);if(!r.done&&n.s>=c.L-4&&s<c.L-12){this.over(false,Tr('對方先到終點'));}}
  end_race(){const n=this.n,o=this.o;if(n&&o){n.hold=0;Object.assign(n,{v:o.v,off:o.off,lam:o.lam});}this.n=null;}
  // ---------- a board that got away
  go_board(c,s){this.b=loose(this.C,true,[[.93,.74,.12],[.10,.12,.15],[.93,.74,.12],[.92,.91,.88],[.93,.74,.12]]);this.bs=Math.max(4,s-22);this.bq=offset(c,s,this.C.ph.p)+(Math.random()<.5?-4:4);this.bv=this.C.ph.speed+8;this.spin=0;this.hop=this.vh=0;this.C.pop(Tr('有片板子滑走了!'),Tr('追上去,靠近就能抓住'));this.C.snd.whoosh(1,.7);}
  do_board(dt,r,s,p){const c=r.c,W=this.C.W,g=this.bs-s;let top=this.t<3?this.C.ph.speed+8:this.av*cl(1.08-g*.0032,.55,1.08);this.bv+=(cl(top,4,24)-this.bv)*(1-Math.exp(-dt*.9));this.bs+=this.bv*dt;const w=width(c,this.bs)*.6;this.bq+=(cl(Math.sin(this.bs/43)*7,-w,w)-this.bq)*dt*.45;if(this.hop<=0&&Math.random()<dt*.4)this.vh=1.4+Math.random()*1.4;this.hop=Math.max(0,this.hop+this.vh*dt);this.vh=this.hop>0?this.vh-9.8*dt:0;
    const a=at(c,this.bs,this.bq),e=at(c,Math.min(c.L,this.bs+1),this.bq),y=W.seen(a[0],a[1]),y1=W.seen(e[0],e[1]);this.spin+=dt*.5;this.b.g.position.set(a[0],y+.05+this.hop,a[1]);this.b.g.quaternion.copy(E3(Math.atan2(y-y1,1),Math.atan2(e[0]-a[0],e[1]-a[1])+Math.sin(this.spin)*.5));this.b.sync();
    if(Math.random()<dt*24)this.C.E.spray.emit(a[0],y+.1,a[1],(Math.random()-.5)*2,1+Math.random()*1.5,(Math.random()-.5)*2,.25,.4,.9);
    const d=Math.hypot(a[0]-p[0],a[1]-p[2]);this.panel(Tr('滑走的雪板'),Tr`前方 ${Math.max(0,Math.round(d))} m`,cl(1-d/90,0,1),this.bs>c.L*.9);if(this.t>2.5&&d<2.6&&this.C.ph.crash<=0)return this.over(true,Tr('抓到滑走的雪板'));if(this.bs>c.L-8||g>170)this.over(false,Tr('雪板滑到底下去了'));}
  end_board(){this.b?.drop();this.b=null;}
  // ---------- a squall
  go_gust(){this.f0=U.uFogD.value;this.f1=this.f0;this.dir=Math.random()*6.28;this.fall=this.C.ph.crash>0;this.lim=11+Math.random()*5;{const n=this.C.E.snow,u=n.mesh.material.uniforms.uAmt;this.sn=n.storm?null:[u.value];if(this.sn)n.set(.01,true),n.mesh.visible=true;}this.C.pop(Tr('陣風來了'),Tr('地上的雪被捲起來。看著腳下,跟著雪道邊的標桿滑'));this.C.snd.whoosh(1,1);}
  do_gust(dt,r,s,p){if(U.uFogD.value!==this.f1)this.f0=U.uFogD.value;/* the weather was set anew in between */const k=cl(this.t/2.2,0,1)*cl((this.lim-this.t)/3,0,1),w=k*(.86+.14*Math.sin(this.t*2.3));U.uFogD.value=this.f1=this.f0+w*.040;if(this.C.ph.crash>0)this.fall=true;
    const E=this.C.E,T=E.spray,x=Math.sin(this.dir)*14,z=Math.cos(this.dir)*14,cam=E.cam.position,f=this.C.ph.yaw;
    // the flakes of a snowstorm for as long as it blows, and drifts that run over the ground in front
    if(this.sn)E.snow.mesh.material.uniforms.uAmt.value=.95*k;this.m=(this.m||0)+dt*46*k;while(this.m>1){this.m--;const q=5+Math.random()*24,o=(Math.random()-.5)*26,X=p[0]+Math.sin(f)*q+Math.cos(f)*o-x*.4,Z=p[2]+Math.cos(f)*q-Math.sin(f)*o-z*.4;if(Math.hypot(X-cam.x,Z-cam.z)<9||!this.C.W.inside(X,Z,6))continue;T.emit(X,this.C.W.seen(X,Z)+.25,Z,x*1.6,.8+Math.random()*1.6,z*1.6,.9+Math.random()*1.3,.16,1.5);}
    if((this.wh=(this.wh||1.6)-dt)<0){this.wh=1.4+Math.random();this.C.snd.whoosh(.8,.7*k);}this.panel(Tr('陣風'),Tr('能見度很差,放慢一點'),cl(1-this.t/this.lim,0,1),k>.6);if(this.t>this.lim)this.over(!this.fall,this.fall?Tr('風停了'):Tr('穿過了陣風,沒有摔倒'));}
  end_gust(){if(this.sn&&this.C.E.snow.storm){this.C.E.snow.set(this.sn[0],false);}this.sn=null;if(U.uFogD.value===this.f1)U.uFogD.value=this.f0;}
  // ---------- balls of wet snow
  go_balls(c,s){this.G=balls(this.C.E);this.G.hide();this.hits=0;this.w=0;this.nx=.2;if(!this.el){const e=this.el=document.createElement('div');e.id='wrn';e.innerHTML='<i></i>'.repeat(4);this.C.$('#hud').append(e);}this.C.pop(Tr('後面有雪塊!'),Tr('看畫面下方的紅色箭頭,閃到旁邊'));}
  do_balls(dt,r,s,p){const c=r.c,G=this.G,ph=this.C.ph,q=offset(c,s,p),w=width(c,s),R=Math.random;if(this.w<3&&s<c.L-90&&(this.nx-=dt)<=0){this.w++;this.nx=3.4+R();for(let i=0;i<1+(this.w>1);i++)G.add({s:Math.max(2,s-56-i*12),q:cl(i?q+(R()<.5?-1:1)*(3.5+R()*5):q+(R()-.5)*2,-w,w),v:Math.max(ph.speed,9)+6+R()*3,vq:0,r:.8+R()*.7});}
    let near=0,on=0;const M=[],rx=-Math.cos(ph.yaw),rz=Math.sin(ph.yaw);for(const b of G.L)if(b.on){const d=s-b.s;b.v+=d>0?(Math.max(ph.speed,8)+7-b.v)*dt*.5:(cl(b.v,16,24)-b.v)*dt;if(d>0&&d<70){near=Math.max(near,1-d/70);M.push([d,b]);}if(d<-1&&!b.past){b.past=1;if(!b.hit&&b.x!==undefined&&Math.hypot(b.x-p[0],b.z-p[2])<7)this.C.snd.whoosh(1,.8);}if(d<-120)b.on=0;else if(d>-25)on++;
      const h=b.x===undefined?99:Math.hypot(b.x-p[0],b.z-p[2]);if(h<4)this.C.shake(.3);if(h<b.r+.34&&p[1]<b.y+b.r&&!b.hit&&ph.crash<=0){b.hit=1;this.hits++;b.vq=(b.q>q?1:-1)*3;this.C.shake(1.4);this.C.snd.hit(1,60);ph.fall(Tr('被雪塊撞倒了'));}}
    G.step(dt,c,this.C.W);this.C.snd.rumble?.(near*.5,near);M.sort((a,b)=>a[0]-b[0]);[...this.el.children].forEach((e,i)=>{const m=M[i];if(!m||m[0]<1||m[1].x===undefined){e.style.opacity=0;return;}const x=(m[1].x-p[0])*rx+(m[1].z-p[2])*rz,k=cl(1-m[0]/70,0,1);e.style.opacity=.35+.65*k;e.style.transform=`translate(${cl(x*46,-innerWidth*.4,innerWidth*.4)}px,0) scale(${(.55+k*.9)*(.7+.3*m[1].r)})`;e.classList.toggle('hot',Math.abs(x)<m[1].r+.8);});
    this.panel(Tr('滾落的雪塊'),this.hits?Tr`被撞 ${this.hits} 次`:Tr('閃到旁邊'),undefined,near>.5);if((this.w>=3||s>=c.L-90)&&!on&&this.t>2)this.over(!this.hits,this.hits?Tr`被雪塊撞倒 ${this.hits} 次`:Tr('雪塊全部閃過了'));}
  end_balls(){this.G?.hide();this.el?.remove();this.el=null;this.C.snd.rumble?.(0);}
  // ---------- the slope above lets go: a small one, that runs out after a while
  go_slide(c,s){const S=this.C.slide;S.set(c);S.loose(s-85,11);this.hit=0;this.lim=15+Math.random()*4;this.C.snd.crack?.(1);this.C.snd.hit(1,42);this.C.shake(1.2);this.C.pop(Tr('雪崩!'),Tr('往下衝,不要停。按住 Z 回頭看'));}
  do_slide(dt,r,s,p){const S=this.C.slide,ph=this.C.ph,g=s-S.f-S.lobe(Math.min(.72,this.d/S.hw)),end=this.hit||this.t>this.lim;if(end)S.out=Math.min(1,S.out+dt*.45);S.step(dt,end?cl(12-12*S.out,0,20):this.av*cl(.80+this.steep(r.c,S.f)*.9,.8,1.3)*cl(1+(g-40)*.008,.8,1.45),this.C.W);const c=end&&!this.hit?0:cl(1-g/46,0,1)*(1-S.out);this.C.snd.rumble?.(cl(1.1-g/130,.0,1)*(1-S.out));if(c>0){this.C.shake(.2+.7*c);S.throw(p,ph.v,c,dt);}this.C.veil(cl((9-g)/16,0,.42)*(1-S.out));
    if(!end&&g<1.5){this.hit=1;this.C.snd.hit(1,60);if(ph.crash<=0)ph.fall(Tr('被雪崩追上了'));}if(!end)this.panel(Tr('雪崩'),Tr`在後方 ${Math.max(0,Math.round(g))} m`,cl(g/110,0,1),g<30);
    if(end&&S.out>=1&&!this.told){this.told=1;const h=this.hit;this.note=[Tr('途中事件'),h?Tr('被雪崩追上了'):Tr('甩開了雪崩')];if(!h){this.C.pop(Tr('甩開了雪崩'),Tr('它在上面停住了'));this.C.snd.cheer?.(.35);this.win(1);}this.C.T.h.hidden=true;}if(this.told&&(g>190||this.t>this.lim+20))this.stop();}
  end_slide(){this.told=0;this.hit=0;this.C.slide.hide();this.C.veil(0);this.C.snd.rumble?.(0);}
}
