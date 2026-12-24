// Story task: pictures for an influencer. They ski ahead to three places and pose; the player stops nearby, raises the phone and frames the shot.
// Through the phone the detailed figure of the story scenes stands on the real hill, so that a close picture holds up.
import * as THREE from 'three';
import {Tr,Nm} from './i18n.js';
import {Job,JOBS,rng} from './jobs.js';
import {at} from './path.js';
import {U} from './glsl.js';
import {Person,pics} from './people.js';
import {outside} from './scene.js';
import {Cine} from './cine.js';
import {stand,loose} from './crew.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),cl=(x,a,b)=>x<a?a:x>b?b:x;
// what is wanted: size = height of the figure in the frame, x = where they stand (0 left .. 1 right)
const ASK=[
 {t:Tr('全身照,站在正中間'),lo:.52,hi:.82,x:.5,feet:1,pose:['open','wave','heart']},
 {t:Tr('半身照,人站右邊,左邊留給雪山'),lo:1.15,hi:1.75,x:.67,pose:['cheek','hip','wave']},
 {t:Tr('人小小的站左邊,拍出很大的山'),lo:.17,hi:.34,x:.33,feet:1,pose:['open','heart','wave']},
 {t:Tr('跳起來的瞬間,全身都要拍到'),lo:.38,hi:.74,x:.5,feet:1,pose:['jump']}];
const UP={p:[.31,1.02,.10],dir:[.25,1,.05],palm:[0,0,1],curl:.08},HIP={p:[.135,.565,.045],dir:[-.75,-.45,.45],palm:[-.55,-.2,-.8],curl:.45,el:[1,-.05,-.35]};
const POSE={wave:{R:UP,L:HIP,head:[0,0,.10]},open:{L:{p:[.43,.87,.05],dir:[1,.35,.05],palm:[0,.2,1],curl:.05,el:[0,-1,-.3]},R:{p:[.43,.87,.05],dir:[1,.35,.05],palm:[0,.2,1],curl:.05,el:[0,-1,-.3]}},heart:{L:{p:[.035,1.075,.06],dir:[-.75,.35,.1],palm:[-.3,-1,.1],curl:.75,el:[1,.15,-.1]},R:{p:[.035,1.075,.06],dir:[-.75,.35,.1],palm:[-.3,-1,.1],curl:.75,el:[1,.15,-.1]}},cheek:{R:{p:[.075,.845,.105],dir:[-.15,1,.05],palm:[-.8,.1,.35],curl:.35,el:[.6,-1,.1]},L:HIP,head:[.08,0,-.12]},hip:{L:HIP,R:HIP,head:[.12,0,.08]},jump:{L:UP,R:UP}};
const REST={curl:.4,el:[.45,-.4,-1]},HOLD=[.9,2.9],T_=3.8;
export class Snap extends Job{
  cond(){return {hour:[9,10,11,14][this.r()*4|0],weather:this.r()<.85?'clear':'cloud'};}
  // everything that takes time happens before the page goes away
  async ready(){const g=this.T.g.s.g;this.id=g==='f'?'lovef_out':'adf_out';this.p=await Person.make(this.id,{seed:7});await Promise.all(pics.pending);pics.pending.length=0;for(const [a,b] of pics.late.splice(0)){b.image=a.image;b.needsUpdate=true;}
    const c=this.c=this.choose(1+(this.r()<.5),1,1000,2600)[0],R=rng(this.o.id+'a'),A=[0,1,2,3].sort(()=>R()-.5).slice(0,3).sort((a,b)=>(a===3)-(b===3));this.A=A.map(i=>ASK[i]);this.P=[.13,.46,.78].map(f=>this.place(c.L*f));await this.set(0);}
  // is the sun hidden behind the hill or a tree?
  shade(x,z){if(U.uOver.value>.5)return false;const s=U.uSunDir.value,w=this.W,y=w.seen(x,z)+1.2;for(let d=6;d<900;d*=1.22){const X=x+s.x*d,Z=z+s.z*d;if(!w.inside(X,Z,10))break;if(w.H0(X,Z)>y+s.y*d)return true;}for(const d of[4,8,13,19,26,34])if(this.C.E.forest.hit(x+s.x*d,z+s.z*d,w.seen(x,z)+s.y*d*.6,1.6))return true;return false;}
  // open snow beside the run with room for the camera, not too steep
  place(s0){const c=this.c;let b=null,bs=-1e9;for(let k=0;k<30;k++){const s=cl(s0+(k&1?-1:1)*(k>>1)*9,30,c.L-60);for(const q of[4,-4,6.5,-6.5,2]){const [x,z]=at(c,s,q);if(!this.C.clear(x,z,1.2))continue;const g=this.W.sample(x,z,[0,0,0]),v=-Math.hypot(g[1],g[2])*4-Math.abs(s-s0)*.01-(Math.abs(q)<3?.3:0)-(this.shade(x,z)?1.1:0);if(v>bs){bs=v;b=[x,z,s,q];}}}return b||[...at(c,s0,0).slice(0,2),s0,0];}
  // what a scene of its own holds on the card; the figure goes on to the next one
  bare(F){F?.sc.traverse(e=>{if(e.isLight)e.dispose?.();else if(e.isMesh&&e.material?.isShadowMaterial){e.geometry.dispose();e.material.dispose();}});}
  async set(i){const [x,z]=this.P[i],E=this.C.E;this.bare(this.F);const F=await outside({E,r:E.r,world:async()=>{}},'snap',{at:()=>[x,z,0]});F.A.star={p:this.p,pose:{}};this.p.root.position.set(0,F.y(0,0),0);F.sc.add(this.p.root);for(let n=0;n<20;n++)this.p.pose(n/12,1/12,{});const sc=this.T.sc;sc.cine||=new Cine(E.r);await sc.cine.warm(F.sc,sc.cam);this.dk=this.shade(x,z);if(this.dk)F.sc.traverse(e=>{if(e.isDirectionalLight)e.intensity*=.12;});if(this.over){this.bare(F);return;}/* given up while it was being made */this.F=F;this.fi=i;}
  begin(){this.ride(this.c);this.C.crowd(0);this.i=0;this.best=[];this.n=this.person(this.id==='lovef_out'?'star':'star2');const [x,z,s]=this.P[0];Object.assign(this.n,{c:null,at:null,down:0,p:[x,z]});this.sk=[[.85,.3,.55,.70,.72],[.90,.45,.60]].slice(0,1).flatMap(()=>[loose(this.C,false,[[.88,.46,.58],[.93,.90,.86],[.88,.46,.58],[.30,.32,.38]]),loose(this.C,false,[[.88,.46,.58],[.93,.90,.86],[.88,.46,.58],[.30,.32,.38]])]);this.stop_(0);
    const v=this.vf=document.createElement('div');v.id='vf';v.hidden=true;v.innerHTML=`<div class="fr"><i></i><i></i><i></i><i></i><b></b><span class="nw"></span></div><div class="ck">${[Tr('大小'),Tr('位置'),Tr('光線'),Tr('姿勢')].map(t=>`<em>${t}</em>`).join('')}</div><p>${Tr('拖曳或 A D W S 移動畫面,滾輪或 Q E 變焦,空白鍵拍照,F 放下手機')}</p><u></u>`;document.body.append(v);
    this.wh=e=>{if(this.eye){this.fov=cl(this.fov*(1+Math.sign(e.deltaY)*.08),9,58);}};addEventListener('wheel',this.wh,{passive:true});this.C.pop(Tr('幫網美拍照'),Tr('滑到對方旁邊停下來,按 F 拿起手機'));}
  // the figure is standing at place i
  stop_(i){this.st='pose';const [x,z]=this.P[i],n=this.n,y=this.W.seen(x,z);n.c=null;n.p=[x,z];this.tr=0;this.pt=0;this.pk=0;this.yw=undefined;const g=this.W.sample(x,z,[0,0,0]),a=Math.atan2(-g[1],-g[2])+1.9;this.sk.forEach((k,j)=>{const X=x+Math.sin(a)*(.75+j*.13),Z=z+Math.cos(a)*(.75+j*.13);k.g.visible=true;k.g.position.set(X,this.W.seen(X,Z)+.62,Z);k.g.quaternion.setFromEuler(new THREE.Euler(-Math.PI/2+.05,a,.03*(j?1:-1),'YXZ'));k.sync();});}
  lead(){const n=this.n,[,,s,q]=this.P[this.i];this.st='lead';n.lay=1;n.yaw=undefined;Object.assign(n,{c:this.c,s:this.from,v:2,lam:44,off:q,ph:0,hold:1,down:0});for(const k of this.sk){k.g.visible=false;k.sync();}}
  dist(){const p=this.n.p;return Math.hypot(p[0]-this.ph.p[0],p[1]-this.ph.p[2]);}
  me_(){const r=this.C.run;return r?r.c.s[Math.min(r.i,r.c.s.length-1)]:0;}
  step(dt){this.t+=dt;const n=this.n;this.pt+=dt;
    if(this.st==='lead'){const s1=this.P[this.i][2],left=s1-n.s,g=n.p?this.W.sample(n.p[0],n.p[1],[0,0,0]):[0,0,0],sl=Math.hypot(g[1],g[2]),d=this.dist();let v=11*cl(.75+sl,.75,1.15);if(d>70)v*=.6;if(left<34)v=Math.max(1.6,v*left/34);n.v+=(v-n.v)*(1-Math.exp(-dt*1.4));if(left<1.2&&this.fi===this.i&&!this.load){const p=n.p;n.c=null;this.stop_(this.i);}else if(left<1.2)n.v=0;return;}
    if(this.st!=='pose')return;
    const [x,z]=this.P[this.i],P=this.ph.p,ya=Math.atan2(P[0]-x,P[2]-z);this.yw=this.yw===undefined?ya:this.yw+Math.atan2(Math.sin(ya-this.yw),Math.cos(ya-this.yw))*(1-Math.exp(-dt*4));if(!this.eye){n.r.root.visible=true;stand(n.r,V(x,this.W.seen(x,z)-.01,z),this.yw,this.C.E.time,'shoes');
      // far below already: they come down to the next good place
      const m=this.me_();if(m>this.P[this.i][2]+60&&this.dist()>70&&!this.load){if(m>this.c.L-120){this.skip();return;}this.from=this.P[this.i][2];this.P[this.i]=this.place(Math.min(m+45,this.c.L-70));this.next_();this.C.tip(Tr('你滑過頭了,對方會到下面一點的地方等你'),4);}}
    else{n.r.root.visible=false;n.r.sync();}}
  get near(){return this.st==='pose'&&this.dist()<16&&this.dist()>1.8;}
  can(){return this.near&&this.ph.speed<1.6&&this.ph.crash<=0&&this.ph.grounded;}
  press(e){const k=e.code;if(this.eye){if(k==='KeyF'){if(!e.repeat)this.lower();return true;}if(k==='Space'){e.preventDefault();if(!e.repeat)this.shoot();return true;}if(k==='Escape')return false;this.C.keys[k]=true;if(/Arrow/.test(k))e.preventDefault();return true;}
    if(k==='KeyF'){if(e.repeat)return true;if(this.can())this.raise();else this.C.tip(this.st!=='pose'?Tr('對方還在往下滑,跟上去'):this.dist()<=1.8?Tr('太近了,退開一點'):this.near?Tr('先停下來再拿手機'):Tr('再靠近一點,距離 16 公尺以內'),2.5);return true;}return false;}
  raise(){if(this.load)return;const [x,z]=this.P[this.i],p=this.ph.p,E=this.C.E;this.eye=true;this.w=V(p[0],this.W.seen(p[0],p[2])+1.52,p[2]);const y=this.W.seen(x,z)+.95;this.ya=Math.atan2(x-p[0],z-p[2]);this.pi=Math.atan2(y-this.w.y,this.dist());this.fov=36;{const v=this.ya,r=[-Math.cos(v),Math.sin(v)],m=.5>this.r()?1:-1;this.sk.forEach((k,j)=>{const o=m*(.78+j*.14),X=x+r[0]*o+Math.sin(v)*.3,Z=z+r[1]*o+Math.cos(v)*.3;k.g.position.set(X,this.W.seen(X,Z)+.62,Z);k.g.quaternion.setFromEuler(new THREE.Euler(-Math.PI/2+.05,v,.03*(j?1:-1),'YXZ'));k.sync();});}for(const k in this.C.keys)this.C.keys[k]=false;this.C.look.x=this.C.look.y=0;document.body.classList.add('eye');this.vf.hidden=false;this.vf.querySelector('b').textContent=this.A[this.i].t;this.vf.querySelector('p').hidden=false;this.C.noTracks();this.say('');this.pt=0;}
  lower(){if(!this.eye)return;this.eye=false;for(const k in this.C.keys)this.C.keys[k]=false;document.body.classList.remove('eye');this.vf.hidden=true;this.C.eyeOff();}
  say(t,ok){const e=this.vf.querySelector('.nw');e.textContent=t;e.className='nw'+(ok?' ok':'');this.sy=t?2.6:0;}
  // the picture of this frame, drawn in place of the usual one
  draw(dt){const k=this.C.keys,z=this.fov/36*.75*dt,g=(a,b,c,d)=>(k[a]||k[c]?1:0)-(k[b]||k[d]?1:0),L=this.C.look,F=this.F,s=this.fov/60;this.ya+=-g('KeyD','KeyA','ArrowRight','ArrowLeft')*z+L.x*.75*s;this.pi=cl(this.pi+g('KeyW','KeyS','ArrowUp','ArrowDown')*z+L.y*.9*s,-.9,.9);L.x=L.y=0;L.t=0;this.fov=cl(this.fov*(1+((k.KeyQ?1:0)-(k.KeyE?1:0))*dt*1.1),9,58);
    // the figure changes the pose, holds it for a moment, then moves on
    const A=this.A[this.i],u=this.pt%T_,hold=this.hold=u>HOLD[0]&&u<HOLD[1],n=Math.floor(this.pt/T_),nm=A.pose[n%A.pose.length],jp=nm==='jump',q=F.back,back=v=>v.clone().sub(q.O).applyAxisAngle(V(0,1,0),-q.a),p=this.p,eye=back(this.w);let h=0;
    if(jp){const f=[1.15,2.35].map(a=>{const t=(u-a)/.62;return t>0&&t<1?4*t*(1-t):0;});h=Math.max(...f);this.hold=h>.55;}
    this.hp=h;const base=F.y(0,0);p.root.position.y=base+h*.30;const face=Math.atan2(eye.x,eye.z);p.root.rotation.y=face+.18*Math.sin(n*2.1);const pose=u>.15&&u<HOLD[1]+.1?jp?(h>0||u>.8&&u<2.9?{...POSE.jump}:{L:REST,R:REST}):POSE[nm]:{L:REST,R:REST};F.A.star.pose={...pose,mood:hold||jp?.95:.45,stance:h>.1?.085:undefined};F.A.star.gaze=()=>eye.clone();this.C.T.sc.act(F,this.C.E.time,Math.max(dt,1e-4),'',0);
    /* a long lens throws the hill out of focus, a wide one keeps it sharp */F.o.blur=.0006+.0042*cl((44-this.fov)/26,0,1);F.dt=dt;F.lt=this.C.liftT;const d=V(Math.sin(this.ya)*Math.cos(this.pi),Math.sin(this.pi),Math.cos(this.ya)*Math.cos(this.pi)).applyAxisAngle(V(0,1,0),-q.a),sc=this.C.T.sc;sc.fade=0;sc.draw(F,{p:eye,l:eye.clone().add(d),fov:this.fov,foc:p.at('chest')},0,this.C.E.time);
    if((this.sy-=dt)<=0&&this.sy>-dt*2)this.say('');const m=this.m=this.mark();this.vf.querySelectorAll('.ck em').forEach((e,i)=>e.className=m.v[i]>.72?'ok':'');}
  // 0..1 for size, place, light and moment of what the frame shows now
  mark(){const A=this.A[this.i],c=this.C.T.sc.cam,W=innerWidth,H=innerHeight,r=this.vf.querySelector('.fr').getBoundingClientRect(),p=this.p,X=v=>{const q=v.clone().project(c);return [((q.x*.5+.5)*W-r.left)/r.width,((.5-q.y*.5)*H-r.top)/r.height,q.z];},f=p.root.position,ft=X(V(f.x,f.y,f.z)),hd=X(V(f.x,f.y+p.h*1.02,f.z)),size=ft[1]-hd[1],x=(ft[0]+hd[0])/2,on=ft[2]<1&&x>0&&x<1&&hd[1]<.95&&ft[1]>.05&&size>0;if(!on)return {v:[0,0,0,0],s:0,size:0,x,on};
    const vs=cl(1-(size<A.lo?Math.log(A.lo/size):size>A.hi?Math.log(size/A.hi):0)/.5,0,1);let vp=cl(1-(Math.abs(x-A.x)-.075)/.22,0,1);if(hd[1]<.02)vp-=.5;if(A.feet&&ft[1]>.985)vp-=.5;vp=Math.max(0,vp);const s=U.uSunDir.value,d=this.w.clone().sub(this.F.back.O).setY(0).normalize(),fr=d.x*s.x+d.z*s.z,vl=U.uOver.value>.5?.85:this.dk?.7:cl(.30+.72*(fr+.45),.2,1),vt=this.hold?1:.2;return {v:[vs,vp,vl,vt],s:.33*vs+.29*vp+.16*vl+.22*vt,size,x,hd:hd[1],ft:ft[1],on};}
  word(m,A){if(!m.on)return Tr('人不在畫面裡');const [s,p,l,t]=m.v,w=Math.min(s,p,l+.15,t);if(m.s>.86)return Tr('就是這張!');if(w===s)return m.size<A.lo?this.fov<11?Tr('人太小了,放下手機走近一點'):Tr('人太小了,拉近一點'):this.fov>55?Tr('人太大了,放下手機退後一點'):Tr('人太大了,拉遠一點');if(w===p)return m.hd<.02?Tr('頭被切到了'):A.feet&&m.ft>.985?Tr('腳沒有拍到'):m.x<A.x?Tr('人再往右邊一點'):Tr('人再往左邊一點');if(w===t)return A.pose[0]==='jump'?Tr('要在跳到最高的時候按'):Tr('正在換動作,等擺好再拍');return Tr('臉太暗了,換到有陽光的那一側');}
  shoot(){if(this.busy||this.cool>performance.now())return;this.cool=performance.now()+500;const A=this.A[this.i],m=this.m;if(!m)return;this.draw(0);const r=this.vf.querySelector('.fr').getBoundingClientRect(),c=this.C.E.r.domElement,k=c.width/innerWidth,o=document.createElement('canvas');o.width=640;o.height=800;o.getContext('2d').drawImage(c,r.left*k,r.top*k,r.width*k,r.height*k,0,0,640,800);const s=cl(m.s,0,1),u=o.toDataURL('image/jpeg',.88),b=this.best[this.i];this.tr++;this.C.snd.hit(.22,2600);const f=this.vf.querySelector('u');f.classList.remove('on');void f.offsetWidth;f.classList.add('on');if(!b||s>b.s)this.best[this.i]={s,u};const t=this.word(m,A);
    if(s>.86||this.tr>=4){this.busy=true;this.say(s>.86?t:Tr`${t}。這裡先這樣,換下一個地方`,s>.86);this.T.timer=setTimeout(()=>{this.busy=false;if(this.T.job===this)this.on_();},1500);}else this.say(Tr`${t}(還能拍 ${4-this.tr} 張)`);}
  skip(){this.best[this.i]||={s:0,u:''};this.on_();}
  on_(){this.lower();this.from=this.P[this.i][2];if(++this.i>=this.A.length){this.done();return;}this.next_();this.C.pop(Tr`第 ${this.i} 個地方拍好了`,Tr('跟著往下滑,還有別的地方要拍'));}
  next_(){this.load=true;this.set(this.i).catch(e=>console.error(e)).finally(()=>this.load=false);this.lead();}
  done(){const B=this.best,s=this.A.reduce((a,_,i)=>a+(B[i]?.s||0),0)/this.A.length;this.T.finish(this,{score:cl(s*1.08-.04,0,1),pics:B.map(b=>b.u).filter(Boolean),lines:this.A.map((a,i)=>[a.t,Math.round((B[i]?.s||0)*100)])});}
  hud(){const d=this.dist(),n=Tr`第 ${this.i+1} / ${this.A?.length||3} 個地方`+"  ";return {s:n+(this.st==='lead'?Tr`跟著對方往下滑,距離 ${Math.round(d)} m`:this.can()?Tr('按 F 拿起手機'):this.near?Tr('停下來'):Tr`滑到旁邊,距離 ${Math.round(d)} m`),p:this.i/3,at:d>7?{at:this.n.p}:null,go:Tr('網美')};}
  ended(){return true;}
  stop(){this.over=true;clearTimeout(this.T.timer);if(this.eye)this.lower();this.bare(this.F);this.F=null;this.vf?.remove();if(this.wh)removeEventListener('wheel',this.wh);for(const k of this.sk||[])k.drop();this.sk=null;this.p?.dispose();this.C.noGuest();}
}
JOBS.snap=Snap;
