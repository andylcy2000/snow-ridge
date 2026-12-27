// Moments to remember: three descents that ask for something else than a clean run. An avalanche to outrun, a way down to find in a storm, and a
// start with everybody at once. They are played from the front page, every resort open or not; the avalanche also happens in the story.
import {Tr,Nm} from './i18n.js';
import {at} from './path.js';
import {Job,JOBS,quick,clock} from './jobs.js';
import {keep,momentsOk} from './keep.js';
const cl=(x,a,b)=>x<a?a:x>b?b:x,KEY='skimom',mmss=t=>`${Math.max(0,t)/60|0}:${String(Math.floor(Math.max(0,t)%60)).padStart(2,'0')}`;
// metres along the run, finer than its points
export function along(r,p){const P=r.c.pts,S=r.c.s;let b=1e9,s=S[r.i];for(let i=Math.max(1,r.i-2);i<Math.min(P.length,r.i+4);i++){const A=P[i-1],B=P[i],dx=B[0]-A[0],dz=B[1]-A[1],t=cl(((p[0]-A[0])*dx+(p[2]-A[1])*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(p[0]-A[0]-dx*t,p[2]-A[1]-dz*t);if(d<b){b=d;s=S[i-1]+(S[i]-S[i-1])*t;}}along.d=b;return s;}
export class Moment extends Job{
  find(lv,a,b){const n=this.o.run,c=n&&this.W.meta.courses.find(q=>q.name===n);return c||this.choose(lv,1,a,b)[0];}
  // R starts the run anew: so does everything that belongs to it
  step(dt){const r=this.C.run;if(!r||this.over)return;if(r!==this.rn){this.rn=r;this.T.h.hidden=false;this.fresh();}this.t+=dt;this.tick(dt,r);}
  again(h,t,note){this.T.h.hidden=true;this.C.settleDown();this.halted();this.fail=(this.fail||0)+1;/* nobody gets stuck in the story */const out=this.o.ev&&this.fail>1;this.T.card({h,big:t,rows:[],note,b:[[Tr('再試一次'),()=>{this.go();}],...out?[[Tr('就到這裡,故事繼續'),()=>this.T.finish(this,{score:.25,stars:0,t:this.t,crash:0,lines:[]})]]:[]]});}
  halted(){this.stop();}
  steep(s){const a=at(this.c,s),g=this.W.sample(a[0],a[1],[0,0,0]);return Math.hypot(g[1],g[2]);}
}
// ---------- an avalanche breaks loose behind the skier
export class Flee extends Moment{
  cond(){return {hour:this.o.mo?9.2:7.8,weather:'clear',fresh:true};}
  ready(){return this.C.slide.ready();}
  // the dust still settles while the page to try again is up
  idle(dt){const S=this.C.slide;if(this.over&&S.on)S.step(dt,0,this.W);}
  begin(){this.c=this.find(3,900,2800);this.bur=0;this.falls=0;this.go();}
  go(){this.over=false;this.ride(this.c);this.C.crowd(0);this.C.pop(Nm(this.c.name),Tr('昨夜的新雪還沒站穩。滑下去,留意背後'));}
  fresh(){this.st='calm';this.gap=null;this.min=1e9;this.t=0;this.C.veil(0);this.C.slide.set(this.c);this.go_=Math.min(130,this.c.L*.1);this.v0=this.c.L/(quick(this.c)*1.14);}
  tick(dt,r){const p=this.ph.p,s=along(r,p),S=this.C.slide;
    if(this.st==='calm'){if(s>=this.go_){this.st='run';S.loose(s-88,11);this.C.snd.crack?.(1);this.C.snd.hit(1,42);this.C.shake(1.3);this.C.pop(Tr('雪崩!'),Tr('往下衝,不要停。按住 Z 回頭看'));}return;}
    if(this.st==='under'){S.out=cl(this.u-.3,0,1);S.step(dt,cl(14-this.u*14,0,20),this.W);this.C.veil(cl(this.u*3,0,1)*cl((2.4-this.u)/.8,0,1));if((this.u+=dt)>2.4){this.over=true;this.bur++;this.C.veil(0);this.again(Tr('被雪埋住了'),Tr`${Math.round(s)} m`,Tr('雪崩會配合坡度加速。直線衝刺時按住 W,跌倒後盡快起身'));}return;}
    // it presses harder when left behind and gives a little air when close: a fall is forgiven once, dawdling is not
    const g=this.gap=s-S.f-S.lobe(Math.min(.72,along.d/S.hw)),k=this.steep(S.f);S.step(dt,this.v0*cl(.72+k*1.35,.74,1.24)*cl(1+(g-40)*.008,.80,1.5),this.W);this.min=Math.min(this.min,g);const c=cl(1-g/46,0,1);this.C.snd.rumble?.(cl(1.15-g/130,.12,1));
    if(c>0){this.C.shake(.25+.75*c);S.throw(p,this.ph.v,c,dt);}this.C.veil(cl((9-g)/16,0,.42));
    if(g<1.5){this.st='under';this.u=0;this.C.snd.hit(1,60);if(this.ph.crash<=0)this.ph.fall(Tr('被雪崩追上了'));}}
  // the snow that came down stays where it is
  halted(){this.C.veil(0);this.C.snd.rumble?.(0);}
  hud(){const g=this.gap;return g===null||g===undefined?{s:Tr('留意背後的聲音')}:{s:Tr`雪崩在後方 ${Math.max(0,Math.round(g))} m`,p:cl(g/110,0,1),bad:g<30};}
  ended(k,r){if(k!=='run'||this.st==='under')return;this.over=true;const near=this.min<1e8?Math.max(0,Math.round(this.min)):null;this.T.finish(this,{score:cl(1-.18*this.bur-.09*r.crash,.25,1),stars:1+!this.bur+(!this.bur&&!r.crash),t:r.t,crash:r.crash,lines:[[Tr('時間'),clock(r.t)],...near===null?[]:[[Tr('最近的時候'),`${near} m`]],[Tr('被埋住'),Tr`${this.bur} 次`],[Tr('摔倒'),Tr`${r.crash} 次`]]});}
  stop(){this.C.slide.hide();this.C.veil(0);this.C.snd.rumble?.(0);}
}
// ---------- a storm in the evening: from lantern to lantern, before the cold wins
export class Lost extends Moment{
  // no map in here: only the lanterns show the way
  get blind(){return true;}
  // the night grandfather told of: a short way, and nobody freezes
  get tale(){return this.o.ev==='gp';}
  cond(){return {hour:16.9,weather:'storm'};}
  begin(){this.C.$('#hud').classList.add('nomap');this.c=this.find(2,1300,2800);this.try=0;this.go();}
  go(){this.over=false;this.ride(this.c);this.C.crowd(0);if(this.tale){this.C.pop(Tr('合歡山,那一夜'),Tr('從一支火把滑到下一支'));this.C.tip(Tr('W 往前,A D 轉彎,S 煞車'),14);}else this.C.pop(Nm(this.c.name),Tr('看不見下面了。從一盞火光滑到下一盞'));}
  fresh(){this.t=0;this.warm=100;this.lit=0;const c=this.c,n=this.n=this.tale?5:cl(Math.round(c.L/230),5,9),P=[];for(let i=0;i<n;i++){let a=null;const s=c.L*(i+1)/(n+.35);for(let t=0;t<60&&!a;t++){const q=(i&1?-1:1)*(t<40?6+this.r()*14:this.r()*5),b=at(c,s,q);if(!this.C.clear(b[0],b[1],.4))continue;const g=this.W.sample(b[0],b[1],[0,0,0]);if(Math.hypot(g[1],g[2])>.7)continue;a=b;}a||=at(c,s,0);P.push({x:a[0],z:a[1],on:0,s});}this.P=P;P[0].on=1;this.C.torches(P);}
  tick(dt,r){const p=this.ph.p,q=this.P[this.lit];this.C.veil(cl((42-this.warm)/42,0,1)*.34);this.C.snd.breath?.(cl((55-this.warm)/55,0,1));if(!r.on&&this.t<8)return;
    this.warm-=dt*(this.tale?.7:this.ph.speed<1.5?1.7:1.1);if(this.tale)this.warm=Math.max(this.warm,12);if(this.warm<=0){this.over=true;this.try++;this.C.veil(0);this.again(Tr('太冷了,巡邏隊把你接了回來'),`${this.lit} / ${this.n}`,Tr('火光在風雪中只看得到一百多公尺。跟著距離變化修正方向'));return;}
    if(!q)return;const d=this.d=Math.hypot(q.x-p[0],q.z-p[2]),s=along(r,p);if((this.w=(this.w||0)-dt)<0){this.tr=d-(this.d1??d);this.d1=d;this.w=.7;}
    // a lantern that was passed is behind: the next one is lit, without its warmth
    if(d<7||s>q.s+45){if(d<7){this.warm=Math.min(100,this.warm+46);this.C.snd.ding();this.C.pop(Tr`第 ${this.lit+1} 盞`,Tr('暖和一點了'));}else{this.miss=(this.miss||0)+1;this.C.pop(Tr('錯過了一盞'),Tr('繼續往下找'));}this.lit++;this.d1=undefined;const m=this.P[this.lit];if(m)m.on=1;else this.C.tip(Tr('快到了,沿著雪道滑到底'),5);}}
  hud(){const q=this.P?.[this.lit],d=this.d||0;return {s:Tr`體溫 ${Math.max(0,Math.round(this.warm??100))}%`+(q?Tr`,火光 ${this.lit+1} / ${this.n} 約 ${Math.round(d/10)*10} m`+(this.tr>.8?Tr('(越來越遠)'):''):''),p:cl((this.warm??100)/100,0,1),at:q&&d<55?{at:[q.x,q.z]}:null,go:Tr('火光'),bad:(this.warm??100)<35};}
  ended(k,r){if(k!=='run')return;this.over=true;const w=Math.round(this.warm);this.T.finish(this,{score:cl(.55+.45*w/80-.1*this.try,.25,1),stars:1+(w>=35)+(w>=60&&!r.crash),t:r.t,crash:r.crash,lines:[[Tr('時間'),clock(r.t)],[Tr('剩下的體溫'),w+'%'],[Tr('找到的火光'),`${this.n-(this.miss||0)} / ${this.n}`],[Tr('摔倒'),Tr`${r.crash} 次`]]});}
  halted(){this.miss=0;this.C.torches(null);this.C.veil(0);this.C.snd.breath?.(0);}
  stop(){this.C.$('#hud').classList.remove('nomap');this.halted();}
}
// ---------- everybody at once
export class Pack extends Moment{
  cond(){return {hour:10.2,weather:'clear'};}
  begin(){this.c=this.find(3,1500,2800);this.go();}
  go(){this.over=false;this.ride(this.c);this.C.pop(Nm(this.c.name),Tr('七個人,一個終點。你一動,所有人就出發'));}
  fresh(){this.t=0;this.pos=7;const v=this.c.L/quick(this.c),K=[1.02,.985,.95,.915,.87,.82],L=this.L=this.C.riders;L.forEach((n,i)=>{n.c=this.c;n.hold=1;n.s=7+(i%3)*3.5;n.v=0;n.V=v*K[i%6]*(.985+.03*this.r());n.lam=[46,58,40,62,50,36][i%6];n.off=[-3,3,-6,6,-9,9][i%6];n.ft=0;n.yaw=undefined;});}
  tick(dt,r){const s=this.s=along(r,this.ph.p);if(!r.on){for(const n of this.L)n.v=0;return;}let k=1;for(const n of this.L){const g=n.p?this.W.sample(n.p[0],n.p[1],[0,0,0]):[0,0,0],sl=Math.hypot(g[1],g[2]),v=n.V*cl(.72+sl*1.4,.72,1.2)*cl(1+(s-n.s)*.0007,.95,1.06);if(n.ft)n.v=0;else n.v+=(v-n.v)*(1-Math.exp(-dt*.6));if(!n.ft&&n.s>this.c.L-10)n.ft=r.t;if(n.ft||n.s>s)k++;}if(k<this.pos&&this.t>4)this.C.snd.ding();this.pos=k;}
  hud(){let a=1e9;for(const n of this.L||[])if(!n.ft&&n.s>this.s)a=Math.min(a,n.s-this.s);return {s:Tr`第 ${this.pos||7} 名 / 7`+(this.pos>1&&a<1e8?Tr`,前面的人 ${Math.round(a)} m`:''),p:cl((this.s||0)/this.c.L,0,1)};}
  ended(k,r){if(k!=='run')return;this.over=true;const p=1+this.L.filter(n=>n.ft&&n.ft<r.t).length;this.T.finish(this,{score:cl(1.08-.13*p,.2,1),rank:p,stars:p===1?3:p<=3?2:p<=5?1:0,t:r.t,crash:r.crash,lines:[[Tr('時間'),clock(r.t)],[Tr('摔倒'),Tr`${r.crash} 次`]]});}
  stop(){for(const n of this.L||[])n.hold=0;}
}
Object.assign(JOBS,{flee:Flee,lost:Lost,pack:Pack});
export const LIST=[
 {id:'balls',k:'balls',r:'happo',run:'リーゼンスラロームコース',n:Tr('滾落的雪塊'),t:Tr('春天的午後,比人還高的雪塊從後面滾下來'),g:[Tr('滑到山下'),Tr('最多被撞倒兩次'),Tr('一次都沒被撞到,也沒有摔倒')]},
 {id:'dark',k:'dark',r:'nozawa',run:'1 やまびこAコース',n:Tr('停電之夜'),t:Tr('整座山停電,只剩你的頭燈。三個同伴還在雪道上'),g:[Tr('平安下山'),Tr('把三個同伴都帶下來'),Tr('而且電池剩 20% 以上,沒有摔倒')]},
 {id:'flee',k:'flee',r:'gulmarg',run:'Trajan Bowl',n:Tr('逃離雪崩'),t:Tr('海拔 3,800 公尺的大雪坡在你身後崩落。趕在它前面滑到谷底'),g:[Tr('滑到谷底'),Tr('一次都沒被埋住'),Tr('而且沒有摔倒')]},
 {id:'lost',k:'lost',r:'niseko',run:'シルバードリーム',n:Tr('暴風雪歸途'),t:Tr('傍晚的暴風雪,能見度只剩一百多公尺,也沒有地圖。沿著火光下山,別讓身體冷透'),g:[Tr('平安下山'),Tr('體溫剩 35% 以上'),Tr('體溫剩 60% 以上,而且沒有摔倒')]},
 {id:'pack',k:'pack',r:'stanton',run:'Skiroute - Mattunjoch',n:Tr('七人齊發'),t:Tr('所有人同時從山頂出發,沒有旗門,路線自己選'),g:[Tr('前五名'),Tr('前三名'),Tr('第一名')]},
 {id:'gaps',k:'gaps',r:'zermatt',run:'84 Ventina Glacier',n:Tr('冰河裂隙'),t:Tr('海拔 3,700 公尺的冰河裂開了。一道一道跳過去'),g:[Tr('滑到冰河下面'),Tr('最多掉下去一次'),Tr('一次都沒掉下去,也沒有摔倒')]},
 {id:'eights',k:'eights',r:'whistler',run:"Hugh's Heaven",n:Tr('雙人八字'),t:Tr('清晨的新雪上只有兩個人。他往右,你往左,畫出一串 8'),g:[Tr('滑到山下'),Tr('一半以上的交叉很漂亮'),Tr('八成以上很漂亮,而且沒有摔倒')]},
 {id:'eclipse',k:'eclipse',r:'treble',run:'Main Street',n:Tr('日全食'),t:Tr('2028 年 7 月 22 日,月亮的影子掃過紐西蘭。全食只有 2 分 58 秒'),g:[Tr('滑到山下'),Tr('站在山脊上看見全食'),Tr('而且趁月影還在時滑到山下,沒有摔倒')]},
 {id:'flyby',k:'flyby',r:'chamonix',run:'Bochard Bas',n:Tr('小行星之夜'),t:Tr('2029 年 4 月 13 日 23:45,小行星阿波菲斯從離地面不到三萬兩千公里處飛過'),g:[Tr('滑到山下'),Tr('在觀景處看見它飛過'),Tr('而且沒有摔倒')]},
 {id:'lead',k:'lead',r:'niseko',run:'センターコース',n:Tr('換孩子帶路'),t:Tr('孩子滑在前面,你跟著那道小小的雪痕'),g:[Tr('滑到山下'),Tr('45% 的路程跟在雪痕上'),Tr('70% 以上,而且沒有摔倒')]},
 {id:'ribbon',k:'ribbon',r:'wengen',run:'Standard Innerwengen',n:Tr('只剩一條白帶'),t:Tr('暖冬的山谷是綠的,只有雪道上還有造雪機鋪的雪。依研究推估的情景'),g:[Tr('滑到村子'),Tr('最多踩進一個缺口'),Tr('全部跳過,幾乎沒碰到草地,也沒有摔倒')]},
 {id:'rematch',k:'rematch',r:'happo',run:'兎平ゲレンデ',n:Tr('最後一場對決'),t:Tr('第一次測試時滑在你前面的那個孩子,約你再比一次'),g:[Tr('滑到終點'),Tr('比對手先到'),Tr('做出你不會後悔的選擇')]},
 {id:'years',k:'years',r:'zermatt',run:'71 Theodulgletscher',n:Tr('冰河的年份'),t:Tr('一支支標示牌記著冰河從前的邊緣。往下滑,就是往回走。位置是示意'),g:[Tr('滑到最下面'),Tr('經過六個年份'),Tr('九個年份都經過,也沒有摔倒')]},
 {id:'light',k:'light',r:'hehuan',run:'主峰往武嶺',n:Tr('換你點火把'),t:Tr('合歡山忽然起了暴風雪,四個人還在山頂'),g:[Tr('平安下山'),Tr('最多漏掉一支火把'),Tr('一支都沒漏,體溫一直在 30% 以上,也沒有摔倒')]}];
export class Moments{
  constructor(C){this.C=C;this.s=keep(KEY,q=>q===undefined?{}:momentsOk(q)?q:undefined,(a,b)=>{for(const k in b){const x=a[k],y=b[k];a[k]=x?{n:Math.max(x.n,y.n),t:x.n===y.n?Math.min(x.t,y.t):x.n>y.n?x.t:y.t}:y;}return a;});}
  get T(){return this.C.T;}
  stars(n){return `<span class="ss" role="img" aria-label="${n} / 3">${[1,2,3].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('')}</span>`;}
  total(){return LIST.reduce((a,m)=>a+(this.s[m.id]?.n||0),0);}
  // met in the story: the result stays, and it can be skied again from there
  met(k,x){const m=LIST.find(m=>m.k===k),o=m&&this.s[m.id],n=x.stars||0;if(!m||o&&(o.n>n||o.n===n&&o.t<=x.t))return;this.s[m.id]={n,t:x.t||0};try{localStorage.setItem(KEY,JSON.stringify(this.s));}catch{}}
  get any(){return LIST.some(m=>this.s[m.id]);}
  show(){const T=this.T;T.clear();T.page('slot moms',`<div class="sheet wide"><h2>${Tr('難忘時刻')}</h2><p>${Tr`故事裡經歷過的驚險時刻,可以隨時再滑一次。目前 ${this.total()} / ${LIST.length*3} 顆星。`}</p><ul class="jobs">${LIST.map(m=>{const o=this.s[m.id];if(!o)return `<li class="un"><b>${Tr('還沒遇到')}</b><span>${Tr('繼續故事就會遇到')}</span></li>`;return `<li>${T.b(`<b>${m.n}</b><em>${this.stars(o?.n||0)}</em><span>${this.C.name(m.r)}${o?.t>0?Tr`,最佳 ${clock(o.t)}`:''}</span><span class="tx">${m.t}</span>`,()=>this.brief(m))}</li>`;}).join('')}</ul><div class="act">${T.b(Tr('回到故事'),()=>T.story(),'p')}${T.b(Tr('回首頁'),()=>T.home())}</div></div>`);}
  brief(m){const T=this.T,S=this.C.S,sg=(k,t)=>T.b(t,()=>{this.gear=k;this.brief(m);},(this.gear||S.gear)===k?'on':'');T.clear();T.page('slot moms',`<div class="sheet"><h2>${m.n}</h2><p class="pl">${this.C.name(m.r)}</p><p>${m.t}</p><ol class="goal">${m.g.map((g,i)=>`<li>${this.stars(i+1)}<span>${g}</span></li>`).join('')}</ol><fieldset><legend>${Tr('裝備')}</legend><div class="seg">${sg('ski',Tr('雙板'))}${sg('board',Tr('單板'))}</div></fieldset><div class="act">${T.b(Tr('出發'),()=>this.play(m),'p')}${T.b(Tr('返回'),()=>this.show())}</div></div>`);this.C.ready(m.r);}
  async play(m){const T=this.T,C=this.C,o={k:m.k,r:m.r,run:m.run,mo:m,id:'mo'+m.id+Date.now()};C.snd.start();T.mode='free';C.hold(true);T.wait(C.name(m.r));T.busy=true;try{const J=new JOBS[m.k](T,o);await C.quiet(m.r);C.cond(J.cond(),this.gear||C.S.gear);if(J.ready)await J.ready();T.busy=false;T.hide();C.stage();T.begin(J);}catch(e){T.busy=false;C.hold(false);T.oops(e,()=>this.play(m));}}
  // the end of a moment: stars are only won, never lost
  done(J,x){if(J.o.k==='first'){J.o.mo.done(J,x);return;}const T=this.T,m=J.o.mo,o=this.s[m.id],n=x.stars||0,nb=!o||n>o.n||n===o.n&&x.t>0&&(x.t<o.t||!o.t);if(nb){this.s[m.id]={n,t:x.t};try{localStorage.setItem(KEY,JSON.stringify(this.s));}catch{}}const nx=m.g[n];if(n===3)this.C.snd.cheer?.(.6);T.clear();
    T.page('mid soft st moms',`<div class="sheet"><h2>${m.n}</h2><div class="big">${x.rank?Tr`第 ${x.rank} 名`:clock(x.t)}</div>${this.stars(n)}<dl>${x.lines.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}${o?.t>0?`<dt>${nb?Tr('先前最佳'):Tr('最佳紀錄')}</dt><dd>${clock(o.t)}</dd>`:''}</dl>${nx?`<p class="note">${Tr`下一顆星:${nx}`}</p>`:''}<div class="act">${T.b(Tr('再滑一次'),()=>this.play(m),nx?'p':'')}${T.b(Tr('其他時刻'),()=>{this.leave();this.show();},nx?'':'p')}</div></div>`,true);}
  leave(){this.C.hold(false);this.C.leave();this.T.mode='';}
  pause(J){if(J.o.k==='first'){J.o.mo.pause(J);return;}const T=this.T;T.halt('',[[Tr('繼續'),()=>T.hide(),'p'],[Tr('重新開始'),()=>{T.hide();J.stop();this.C.settleDown();J.go();}],[Tr('設定'),()=>T.options(()=>T.pause())],[Tr('其他時刻'),()=>{T.drop();this.leave();this.show();}],[Tr('回首頁'),()=>{T.drop();T.mode='';T.home();}]]);}
}
