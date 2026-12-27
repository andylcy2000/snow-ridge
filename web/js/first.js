// The first descent of a new player: straight onto the mountain, among the snow monsters of Zao at sunrise, and learning on the way down.
// One thing at a time, asked for where the hill suits it. Nothing stops the run: what is not done after a while is left out.
import {Tr} from './i18n.js';
import {JOBS,clock} from './jobs.js';
import {Moment,along} from './moments.js';
const AT='zao',RUN='樹氷原コース',cl=(x,a,b)=>x<a?a:x>b?b:x,ALT={KeyW:'ArrowUp',KeyS:'ArrowDown',KeyA:'ArrowLeft',KeyD:'ArrowRight'};
// t text, k keys, w(T) when it may be asked, f(T,dt) -> 0..1, m seconds before it is left out, y said when it worked. T.a and T.n start at 0
const L=[
 {t:Tr('按住 W 出發'),k:['W'],w:()=>true,f:T=>T.v/4.5,m:1e9,y:Tr('走吧')},
 {t:Tr('按 A 或 D 轉彎,在雪怪之間左右穿梭'),k:['A','D'],w:T=>T.s>35,f:(T,dt)=>{const s=Math.sign(T.C.input.steer);if(s&&T.v>3){if(s!==T.q){T.q=s;T.a=0;}const b=T.a;T.a+=dt;if(b<.3&&T.a>=.3)T.n++;}return T.n/3;},m:40,y:Tr('就是這樣')},
 {t:Tr('太快了就按住 S 煞車'),k:['S'],w:T=>T.s>230&&T.v>7.5,f:(T,dt)=>{if(T.C.input.brake)T.a+=dt;return T.a/.9;},m:22,y:Tr('隨時都停得下來')},
 {t:Tr('按住 W 再轉彎就是刻滑,板子切進雪裡,幾乎不掉速'),k:['W','A','D'],w:T=>T.s>520&&T.v>6,f:(T,dt)=>{const i=T.C.input;if(i.tuck&&i.steer&&T.C.ph.grounded)T.a+=dt;return T.a/2.2;},m:35,y:Tr('漂亮的弧線')},
 {t:Tr('按住空白鍵蓄力,放開就起跳'),k:[Tr('空白鍵')],w:T=>T.s>950&&T.v>6&&T.C.ph.grounded,f:(T,dt)=>{const p=T.C.ph;if(p.crash>0){T.a=0;return 0;}if(!p.grounded){T.a+=dt;return .7;}if(T.a>.18)return 1;T.a=0;return p.charge*.6;},m:35,y:Tr('在空中按 A 或 D 還能轉體')},
 {t:Tr('按住 Z 回頭,看看你滑過的地方'),k:['Z'],w:T=>T.s>1450,f:(T,dt)=>{if(T.C.keys.KeyZ)T.a+=dt;return T.a/.7;},m:25,y:Tr('剩下的雪道都是你的')}];
class First extends Moment{
  cond(){return {hour:8.6,weather:'clear',fresh:true};}
  begin(){this.c=this.W.meta.courses.find(c=>c.name===RUN)||this.choose(1,1,1500,3500)[0];const e=this.el=document.createElement('div');e.id='fst';e.hidden=true;e.setAttribute('role','status');e.innerHTML='<div></div><p></p><i><u></u></i>';this.C.$('#hud').append(e);this.i=0;this.go();}
  go(){this.over=false;this.ride(this.c);this.C.tip('',0);this.C.pop(Tr('藏王,清晨'),Tr('三公里長的緩坡,兩旁是結滿冰雪的「樹冰」'));}
  fresh(){this.t=this.top=0;this.on=false;this.rest=2.4;this.T.h.hidden=true;this.el.hidden=true;}
  ask(){const q=L[this.i],e=this.el;this.on=true;this.a=this.n=this.q=0;this.left=q.m;this.ok=0;e.className='';e.hidden=false;e.children[1].textContent=q.t;e.children[0].replaceChildren(...q.k.map(k=>{const b=document.createElement('kbd');b.textContent=k;b.dataset.k=k.length===1?'Key'+k:'Space';return b;}));}
  tick(dt,r){const p=this.C.ph,e=this.el;this.v=p.speed;this.s=along(r,p.p);this.top=Math.max(this.top,this.v*3.6);if(p.crash>0&&!this.hurt){this.hurt=1;this.C.tip(Tr('跌倒很正常,幾秒後會自己站起來。坡愈陡就要滑得愈慢'),6);}
    if(!this.on){if((this.rest-=dt)<=0&&this.i<L.length&&p.crash<=0&&L[this.i].w(this))this.ask();return;}
    if(this.ok>0){if((this.ok-=dt)<=0){this.on=false;e.hidden=true;this.i++;this.rest=1.6;}return;}
    const q=L[this.i],f=cl(q.f(this,dt),0,1),K=this.C.keys;e.querySelector('u').style.width=f*100+'%';for(const b of e.querySelectorAll('kbd'))b.classList.toggle('on',!!(K[b.dataset.k]||K[ALT[b.dataset.k]]));
    if(f>=1){this.ok=1.7;e.className='ok';e.children[1].textContent=q.y;this.C.snd.ding();}else if((this.left-=dt)<=0){this.on=false;e.hidden=true;this.i++;this.rest=1;}}
  hud(){return null;}
  ended(k,r){if(k!=='run')return;this.over=true;this.T.finish(this,{t:r.t,crash:r.crash,top:this.top,len:this.c.len,c:this.c});}
  stop(){this.el?.remove();}
}
JOBS.first=First;
export class FirstRun{
  constructor(C,tutor){this.C=C;this.tutor=tutor;}
  get T(){return this.C.T;}
  // the only thing to decide beforehand is what to stand on
  show(){const T=this.T,go=g=>()=>this.play(g);T.clear();T.page('slot',`<div class="sheet"><h2>${Tr('你的第一趟')}</h2><p>${Tr('清晨的藏王,滿山都是結滿冰雪的樹。一條三公里長的緩坡,邊滑邊學,大約四分鐘。')}</p><p>${Tr('先選裝備:')}</p><div class="act two">${T.b(Tr('雙板'),go('ski'),'p')}${T.b(Tr('單板'),go('board'),'p')}</div><div class="act">${T.b(Tr('想一步一步練習'),()=>this.tutor.ask())}${T.b(Tr('我會滑,直接看世界地圖'),()=>{this.tutor.mark();this.tutor.leave();})}</div></div>`);this.C.ready(AT);}
  async play(g){const T=this.T,C=this.C,o={k:'first',r:AT,mo:this,id:'first'+Date.now()};this.gear=g;C.snd.start();T.mode='free';C.hold(true);T.wait(C.name(AT));T.busy=true;try{const J=new First(T,o);await C.quiet(AT);C.cond(J.cond(),g);T.busy=false;T.hide();C.stage();T.begin(J);}catch(e){T.busy=false;C.hold(false);T.oops(e,()=>this.play(g));}}
  out(){this.C.hold(false);this.C.leave();this.T.mode='';}
  done(J,x){const T=this.T,C=this.C,F=C.free,k=AT+'|'+x.c.name,fresh=!F.has(AT,x.c.name);this.tutor.mark();if(!F.s.un.includes(AT))F.s.un.push(AT);if(!F.all)F.finished(k,x.c,x.crash);F.save();T.clear();
    T.page('mid soft st first',`<div class="sheet"><h2>${Tr('第一趟完成')}</h2><div class="big">${(x.len/1000).toFixed(1)} km</div><dl><dt>${Tr('時間')}</dt><dd>${clock(x.t)}</dd><dt>${Tr('最高時速')}</dt><dd>${Math.round(x.top)} km/h</dd><dt>${Tr('摔倒')}</dt><dd>${Tr`${x.crash} 次`}</dd></dl>${fresh?`<p>${Tr('圖鑑蓋下了第一個印章,藏王也為你打開了。')}</p>`:''}<p class="note">${Tr('接下來:滑完雪道會解鎖更多雪場。按 M 看地圖,滑到纜車旁按 F 搭乘。')}</p><div class="act">${T.b(Tr('打開世界地圖'),()=>{this.out();C.wear(this.gear);T.hide();T.mode='free';C.explore();},'p')}${T.b(Tr('開始故事'),()=>{this.out();C.wear(this.gear);T.story();})}${T.b(Tr('回首頁'),()=>{this.out();C.wear(this.gear);T.home();})}</div></div>`,true);}
  pause(J){const T=this.T;T.halt('',[[Tr('繼續'),()=>T.hide(),'p'],[Tr('重新開始'),()=>{T.hide();this.C.settleDown();J.i=0;J.go();}],[Tr('設定'),()=>T.options(()=>T.pause())],[Tr('跳過,打開世界地圖'),()=>{T.drop();this.out();this.C.wear(this.gear);this.tutor.mark();T.hide();T.mode='free';this.C.explore();}],[Tr('回首頁'),()=>{T.drop();T.mode='';T.home();}]]);}
}
