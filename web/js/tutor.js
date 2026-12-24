// First lesson: eleven short exercises on an easy slope. Every step watches what the player does and moves on by itself.
import {Tr} from './i18n.js';
const AT='gala',RUN='エーデルワイス',K=3.6,cl=x=>x<0?0:x>1?1:x;
// n name, t text, k keys shown, on(T) when the step begins, f(T,dt,i) -> 0..1, s(T) short live remark
const ALT={KeyW:'ArrowUp',KeyS:'ArrowDown',KeyA:'ArrowLeft',KeyD:'ArrowRight'}; // the arrow keys do the same
const STEPS=[
 {n:Tr('環顧四周'),t:Tr('按住滑鼠拖曳可以看四周。再按 C 切換視角,共有三種,按三次會回到原本的視角。'),k:['C'],f:T=>(T.saw.look?.4:0)+Math.min(3,T.saw.cam||0)*.2+1e-9,s:T=>{const n=T.saw.cam||0;return n>2?Tr('再按住滑鼠拖曳看看四周'):Tr`視角 ${n} / 3`;}},
 {n:Tr('出發'),t:Tr('按住 W 蹲低並推進,滑到時速 15 公里。平地也是這樣前進。'),k:['W'],on:T=>T.C.view(0),f:T=>T.v*K/15},
 {n:Tr('煞車'),t:Tr('按住 S 橫過板子,一直到完全停下來。'),k:['S'],f:T=>T.v<.5&&T.C.input.brake?1:Math.min(.95,1-T.v*K/20)},
 {n:Tr('轉彎'),t:Tr('一左一右輪流轉,完成 6 個彎。板子要一點時間才咬住雪,所以提早按。'),k:['W','A','D'],f:(T,dt)=>T.turns(dt)/6,s:T=>T.v<2&&T.c<6?Tr('先按住 W 起步,滑動後再轉彎'):Tr`${Math.min(6,T.c)} / 6 個彎`},
 {n:Tr('用轉彎控速'),t:Tr('連續轉彎,把時速維持在 15 到 35 公里,累計 8 秒。直衝太快時「穩定度」會下降,歸零就摔倒。'),k:['A','D'],f:(T,dt)=>{T.turns(dt);T.lt=T.C.input.steer?0:(T.lt??9)+dt;const v=T.v*K;if(v>15&&v<35&&T.lt<1.6)T.t+=dt;return T.t/8;},s:T=>{const v=T.v*K;return v>=35?Tr('太快了,轉大一點或按 S'):v<=15?Tr('太慢了,按一下 W'):T.lt>1.6?Tr('繼續左右轉彎'):Tr`${Math.min(8,T.t).toFixed(0)} / 8 秒`;}},
 {n:Tr('刻滑'),t:Tr('時速 20 公里以上,按住 W 再轉彎,板子會立刃切過雪面,幾乎不掉速。累計 4 秒。'),k:['W','A','D'],f:(T,dt)=>{const i=T.C.input;if(i.tuck&&i.steer&&T.v*K>20&&T.C.ph.grounded)T.t+=dt;return T.t/4;},s:T=>T.v*K<20?Tr('先加速到時速 20 公里'):Tr`${Math.min(4,T.t).toFixed(1)} / 4 秒`},
 {n:Tr('緊急煞車'),t:Tr('先加速到時速 30 公里,再按住 S 停下來,看看需要多少距離。'),k:['W','S'],f:T=>{const p=T.C.ph;if(!T.c){if(T.v*K>=30)T.c=1;return T.v*K/60;}if(T.c===1){if(T.C.input.brake){T.c=2;T.d=p.dist;T.v0=T.v*K;}else return .5;}if(!T.C.input.brake&&T.v*K>12){T.c=1;return .5;}if(T.v>.6)return .5+.45*cl(1-T.v*K/T.v0);T.C.pop(Tr`${(p.dist-T.d).toFixed(0)} m 停下來`,Tr`從時速 ${T.v0.toFixed(0)} 公里`);return 1;},s:T=>T.c?Tr('現在按住 S'):Tr`時速 ${(T.v*K).toFixed(0)} / 30 公里`},
 {n:Tr('跳躍'),t:Tr('滑行時按住空白鍵蓄力,放開就起跳。落地前保持板子朝前。'),k:[Tr('空白鍵')],f:(T,dt)=>{const p=T.C.ph;if(p.crash>0){T.t=0;return 0;}if(!p.grounded){T.t+=dt;return .7;}if(T.t>.18)return 1;T.t=0;return p.charge*.6;}},
 {n:Tr('重生'),t:Tr('卡住出不去時按 G,會回到附近的雪道上。現在按一次。'),k:['G'],f:T=>T.saw.respawn?1:0},
 {n:Tr('地圖'),t:Tr('按 M 打開地圖,遊戲會暫停。看完再按一次 M 回來。自由滑行時,點雪道就能移動過去。'),k:['M'],f:T=>T.saw.map?1:0},
 {n:Tr('搭纜車'),t:Tr('滑到藍色「搭乘處」附近,減速後按 F。搭乘中按住 W 快轉,再按 F 直接到站。'),k:['F'],on:T=>T.C.toLift(),s:T=>T.saw.lift?'':T.C.liftHint(),f:T=>T.saw.lift?T.C.lift?.6:1:0}];
export class Tutor{
  constructor(C,T){this.C=C;this.T=T;this.on=false;const e=this.el=document.createElement('div');e.id='tut';e.hidden=true;e.innerHTML='<header><b></b><em></em></header><p></p><div class="ks"></div><div class="bar"><u></u></div><small></small>';C.$('#hud').append(e);}
  get done(){try{return !!localStorage.getItem('skitut');}catch{return false;}}
  get v(){return this.C.ph.speed;}
  // `after` is where the player goes when the lesson is over or not wanted
  ask(first=false){const T=this.T;T.clear();const go=k=>()=>this.begin(k);T.page('slot',`<div class="sheet"><h2>${first?Tr('第一次滑嗎?'):Tr('新手教學')}</h2><p>${Tr('在 GALA湯澤的緩坡上學 11 個動作,大約 5 到 10 分鐘。每一步都可以跳過,隨時能離開。')}</p><p>${Tr('先選裝備:')}</p><div class="act two">${T.b(Tr('雙板'),go('ski'),'p')}${T.b(Tr('單板'),go('board'),'p')}</div><div class="act">${first?T.b(Tr('不用,直接開始'),()=>{this.mark();this.leave();}):T.b(Tr('回首頁'),()=>T.home())}</div></div>`);}
  mark(){try{localStorage.setItem('skitut','1');}catch{}}
  leave(){const T=this.T;T.hide();T.mode='free';this.C.explore();}
  async begin(gear){const {C,T}=this;this.gear=gear;T.mode='tutor';T.wait(Tr('載入中'));try{C.hold(true);await C.quiet(AT);C.cond({hour:9.5,weather:'clear'},gear);C.pick(C.W.meta.courses.find(c=>c.name===RUN)||C.W.meta.courses.find(c=>c.level===1));T.hide();C.stage();this.on=true;this.el.hidden=false;C.view(0);this.top();this.i=-1;this.next();}catch(e){this.end();T.oops(e,()=>this.begin(gear));}}
  // back to the top of the slope, alone on the snow
  top(){this.C.start();this.C.crowd(0);this.C.tip('',0);}
  next(){this.i++;this.ok=0;this.t=this.c=this.acc=0;this.lt=undefined;this.yw=null;this.saw={};const q=STEPS[this.i];if(!q){this.finish();return;}const e=this.el;e.className='';e.querySelector('b').textContent=q.n;e.querySelector('em').textContent=`${this.i+1} / ${STEPS.length}`;e.querySelector('p').textContent=q.t;e.querySelector('.ks').replaceChildren(...q.k.map(k=>{const b=document.createElement('kbd');b.textContent=k;b.dataset.k=k.length===1?'Key'+k:'Space';return b;}));e.querySelector('small').textContent=Tr('N 跳過這一步,Esc 離開教學');this.show(0);q.on?.(this);}
  show(f){const q=STEPS[this.i],s=q.s?.(this)||'';this.el.querySelector('u').style.width=cl(f)*100+'%';let m=this.el.querySelector('.ks span');if(!m){m=document.createElement('span');this.el.querySelector('.ks').append(m);}const t=this.ok?Tr('完成!'):s;const K=this.C.keys;if(m.textContent!==t)m.textContent=t;for(const b of this.el.querySelectorAll('kbd'))b.classList.toggle('on',!!(K[b.dataset.k]||K[ALT[b.dataset.k]]));}
  // counts turns: 20 degrees one way after a turn the other way
  turns(){const y=this.C.ph.yaw;if(this.yw!==null&&this.v>2){const d=Math.atan2(Math.sin(y-this.yw),Math.cos(y-this.yw));if(this.acc*d<0){this.rev=(this.rev||0)+d;if(Math.abs(this.rev)>.06){this.acc=this.rev;this.rev=0;this.cnt=false;}}else{this.acc+=d;this.rev=0;}if(!this.cnt&&Math.abs(this.acc)>.35){this.cnt=true;this.c++;}}this.yw=y;return this.c;}
  note(k){if(this.on)this.saw[k]=(this.saw[k]||0)+1;}
  step(dt){if(!this.on)return;if(this.ok){if((this.ok-=dt)<=0)this.next();else this.show(1);return;}const f=STEPS[this.i].f(this,dt);if(f>=1){this.ok=1.3;this.el.className='ok';this.C.snd.ding();this.show(1);}else this.show(f);}
  key(e){if(!this.on||!this.T.el.hidden)return false;const k=e.code;if(k==='Escape'){this.pause();return true;}if(k==='KeyN'){if(!e.repeat&&!this.ok)this.next();return true;}if(k==='KeyR'){if(!e.repeat){this.top();STEPS[this.i]?.on?.(this);}return true;}if(/^Key[VBT]$/.test(k)){this.C.tip(Tr('教學中先不能換裝備或開車'),2.5);return true;}return false;}
  pause(){const T=this.T;T.halt('',[[Tr('繼續'),()=>T.hide(),'p'],[Tr('回到坡頂'),()=>{T.hide();this.top();STEPS[this.i].on?.(this);}],[Tr('設定'),()=>T.options(()=>this.pause())],[Tr('離開教學,開始探索'),()=>{this.end();this.leave();}],[Tr('回首頁'),()=>{this.end();T.home();}]]);}
  end(){this.on=false;this.el.hidden=true;this.C.hold(false);}
  finish(){const {C,T}=this;this.end();this.mark();C.wear(this.gear);C.leave();T.clear();T.page('slot',`<div class="sheet"><h2>${Tr('教學完成')}</h2><ul class="tips"><li>${Tr('時速 65 公里以下正常轉彎很穩,坡愈陡就要滑得愈慢。')}</li><li>${Tr('滑完一條雪道會在圖鑑蓋章,也會留下你最快一次的幽靈,下次可以跟它比。')}</li><li>${Tr('完整按鍵表在雪場選單的「操作說明」。')}</li></ul><div class="act">${T.b(Tr('開始探索'),()=>this.leave(),'p')}${T.b(Tr('回首頁'),()=>T.home())}</div></div>`);}
}
