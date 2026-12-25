// Story mode on screen: title page, the year page, tasks on the hill, results, saving, and the developer panel.
import {Tr,Nm,LANG,PUB} from './i18n.js';
import {Saga,EV,CAR,SIDE,GOAL,END,HOSTS,TESTS,title,brief,money} from './saga.js';
import {JOBS,rng} from './jobs.js';
import './snap.js';
import './stray.js';
import {Scenes} from './scene.js';
import {Bench} from './bench.js';
import * as BK from './backup.js';
import {SEP} from './daily.js';
import {life} from './keep.js';
import {open as live,known} from './live.js';
import {shutText} from './versus.js';
const REPO='https://github.com/andylcy2000/snow-ridge';
const KEY='skistory',esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),cl=(x,a,b)=>x<a?a:x>b?b:x,A=(...l)=>l;
const read=k=>{try{return life(JSON.parse(localStorage.getItem(k)||'null'),Saga.fresh({seed:1}));}catch{return null;}};
// what the hands have to do
const KEYS={ski:Tr('A D 轉彎,W 加速,S 煞車,卡住按 G 重生'),race:Tr('沿藍線從旗門外側繞過,碰到也算通過,漏一支加 3 秒'),jump:Tr('W 出發並蹲低,台端按空白鍵起跳,空中 W S 前傾、A D 平衡,落地前按空白鍵做弓步'),oly:Tr('先控速再轉彎;跳台上 A D 轉體、Q E 空翻、F 抓板,落地前轉正'),coach:Tr('和學員保持 5 到 35 公尺。學員跌倒時,滑到旁邊停住 2 秒'),find:Tr('看距離變化找人,靠近後停下來 2 秒'),cat:Tr('W S 前進倒車、A D 轉向,空白鍵放下推雪鏟與滾筒,壓滿標示的路段'),sled:Tr('W 油門、S 煞車,停在傷者旁按 F 固定,再平穩開到救護站'),shop:Tr('滑鼠刷雪、上蠟,滾輪調整固定器'),snap:Tr('在對方旁邊停下來,按 F 拿起手機。滑鼠拖曳或 A D W S 取景,滾輪或 Q E 變焦,空白鍵拍照'),stray:Tr('W 加速追上雪板,靠近後按 F 抓住。離人群不遠時按 E 吹哨,叫他們閃開'),film:Tr('空中 A D 轉體、Q E 空翻、F 抓板,分數越高越好')};
const keysOf=k=>KEYS[{run:'ski',trial:'ski',torch:'ski',duel:'ski',last:'ski',test:'ski',groom:'cat',haul:'cat',rescue:'sled'}[k]||k];
// short scenes before a task
const EVN={gpill:Tr('爺爺過世'),cold:Tr('2016 年寒流'),retire:Tr('退役'),hurt:Tr('受傷'),adult:Tr('成年'),wed:Tr('結婚'),grand:Tr('孫子出生'),cool:Tr('全球降溫'),scout:Tr('被球探發現'),scout2:Tr('夜裡的球探'),cut:Tr('落選'),cat:Tr('第一次開壓雪機'),coach1:Tr('當上教練'),coach2:Tr('教練生涯'),shop1:Tr('接手雪具店'),broke:Tr('暖冬停業'),poach:Tr('學員奪冠'),send:Tr('外派'),groomer:Tr('轉任壓雪'),letter:Tr('爺爺的信'),award:Tr('年度人物'),storm:Tr('暴風雪'),sponsor:Tr('贊助'),thief:Tr('店裡失竊'),partner:Tr('大老闆合作')};
const INTRO={
 coach:[['slope','me kid',A(['kid',Tr('今天可以滑到最下面嗎?')],['me',Tr('可以。你滑前面,跌倒了我會過去。')])]],
 shop:[['shop','me boss',A(['boss',Tr('昨晚下雪,還回來的雪板全堆在外面。')],['me',Tr('先把雪刷掉,再一副一副調。')])]],
 groom:[['night','me boss',A(['boss',Tr('明天早上八點半開放,雪道要像新的一樣。')],['me',Tr('天亮以前會好。')])]],
 rescue:[['lodge','me boss',A(['boss',Tr('無線電剛才又響了,有人在雪道上受傷。')],['me',Tr('摩托車加好油了,我現在出發。')])]],
 race:[['stadium','me coach',A(['coach',Tr('雪面比昨天硬,第一支旗門別太早進。')],['me',Tr('知道了,先把線走對。')])]],
 trial:[['slope','me coach',A(['coach',Tr('同一條雪道,每個人都滑,看誰先到底。')],['me',Tr('好,我準備好了。')])]],
 jump:[['stadium','me coach',A(['coach',Tr('起跳的時機最重要,太早太晚都飛不遠。')],['me',Tr('我聽到風的聲音就跳。')])]],
 oly:[['stadium','me coach',A(['coach',Tr('裁判看的是控制,不是速度。')],['me',Tr('那我慢一點,滑乾淨。')])]],
 cold:[['yangming','me',A(['',Tr('雪還在下。上山的路只剩一條車道能走。')],['me',Tr('我從日本學的,今天要用在自己的家。')])]],
 photo:[['lodge','me boss',A(['boss',Tr('合照?以前是有一位老管理員在收這些東西。')],['boss',Tr('他今天在下面的雪道附近巡視,你去問問看。')])]],
 aval:[['night','me boss',A(['boss',Tr('一夜下了七十公分,上面還不能開放。')],['me',Tr('我先滑一趟,確認過再讓人上來。')])]],
 lost:[['lodge','me boss',A(['boss',Tr('有個孩子和家人走散了,最後看到是在上面那條雪道。')],['me',Tr('天黑之前我會把孩子帶下來。')])]],
 torch:[['night','me coach',A(['coach',Tr('全村的人都在下面等,一支都不要漏掉。')],['me',Tr('好,關燈吧。')])]],
 film:[['slope','me scout',A(['scout',Tr('鏡頭架在落地區,你想做什麼就做什麼。')],['me',Tr('那我先暖身,第一趟就給你們。')])]],
 rival:[['slope','me kid',A(['kid',Tr('聽說你第一次測試的時候,排在一個很快的孩子後面?')],['me',Tr('那個孩子現在就在起點等我。')])]],
 warm:[['paper','warm',A(['',Tr('雪量創下新低,好幾座雪場延後開放。')],['me',Tr('樹林邊還有一點雪,今晚推過去。')])]],
 docu:[['office','me boss',A(['boss',Tr('我們想拍你回到最初那三條雪道的樣子。')],['me',Tr('那時候我才九歲,雪道看起來好長。')])]],
 charity:[['slope','me kid',A(['kid',Tr('今天的錢真的會拿去買雪衣給別的小朋友嗎?')],['me',Tr('會,所以我要滑好一點。')])]],
 gpa:[['lodge','gp me',A(['gp',Tr('我坐在這裡看就好,你慢慢滑。')],['me',Tr('我會滑到你看得到的地方。')])]],
 school:[['slope','me kid',A(['kid',Tr('這個真的是雪嗎?不會化掉嗎?')],['me',Tr('在這裡不會。來,先把腳扣好。')])]],
 star:[['slope','star me',A(['star',Tr('我要三種感覺的照片,全身、半身,還有一張人小小的、山很大的。')],['me',Tr('你先滑,找到喜歡的地方就停下來,我跟在後面。')])]],
 stray:[['slope','boss me',A(['boss',Tr('有人綁雪板的時候沒抓住,板子自己衝下去了。我們都叫它魚雷。')],['me',Tr('下面還有人在休息,我去追。')])]]};
const OUTRO={
 photo:x=>x.score>.3?[['paper','hehuan',A(['',Tr('照片後排第三個人,笑得和爺爺一模一樣。')],['me',Tr('找到了。')])]]:null,
 lost:x=>x.score>.55?[['lodge','me kid',A(['kid',Tr('我剛才一直喊,可是雪把聲音都吃掉了。')],['me',Tr('下次停在雪道旁邊等,一定會有人經過。')])]]:null,
 gpa:x=>[['living','gp me',A(['gp',Tr('你轉彎的樣子,比我們當年整個排的人都好看。')],['me',Tr('下次換你選雪道。')])]],
 star:x=>[['slope','star me',x.score>.7?A(['star',Tr('這張我要放在第一張。山和我都很好看!')],['me',Tr('下次換你幫我拍。')]):A(['star',Tr('嗯……我回去再修一下圖好了。')],['me',Tr('抱歉,我比較會滑,不太會拍。')])]],
 stray:x=>[['slope','boss me',x.hurt?A(['boss',Tr('傷者送下山了,腳踝扭傷,休息幾個星期就會好。')],['me',Tr('以後每一片板子,我都要看到繫上安全繩。')]):A(['boss',Tr('下面的人到現在還在聊天,完全不知道剛才發生什麼事。')],['me',Tr('不知道最好。')])]]};
export class Tale{
  // C is what the main program lets the story do (see core() in main.js)
  constructor(C){this.C=C;this.mode='';this.job=null;this.dev=false;this.seq=0;const e=this.el=document.createElement('div');e.id='tale';e.hidden=true;document.body.append(e);const h=this.h=document.createElement('div');h.id='tj';h.hidden=true;h.innerHTML='<b></b><span></span><div class="bar"><u></u></div>';document.querySelector('#hud').append(h);const m=this.mk=document.createElement('div');m.id='tm';m.hidden=true;m.innerHTML='<i></i><span></span>';document.querySelector('#hud').append(m);
    this.sc=new Scenes({E:C.E,world:k=>C.ensure(k),before:()=>C.hideAll(true),after:()=>C.hideAll(false)});this.bench=new Bench({E:C.E,snd:C.snd});this.acts=[];
    e.addEventListener('click',x=>{const b=x.target.closest('[data-t]');if(!b||b.disabled)return;x.stopPropagation();C.snd.start?.();const f=this.acts[+b.dataset.t];f&&f();});
    e.addEventListener('change',x=>{const f=x.target.closest('[data-c]');if(f)this.acts[+f.dataset.c]?.(f.value);});
    addEventListener('pagehide',()=>this.g&&this.save());}
  get stop(){return this.sc.on||this.bench.on||!this.el.hidden&&!this.soft||this.busy;}
  get rn(){return k=>this.C.name(k);}
  me(){return this.g?.s.name||Tr('你');}
  // ---------- saving: the last good state is kept as a second copy
  save(){if(!this.g||this.trial)return;try{const o=localStorage.getItem(KEY);if(o&&read(KEY)&&o.length>80&&Date.now()-(this.bk||0)>60000){localStorage.setItem(KEY+'_b',o);this.bk=Date.now();}localStorage.setItem(KEY,JSON.stringify({s:this.g.s,at:Date.now()}));this.C.free.story(this.g.s.un);}catch(e){this.C.tip(Tr('存檔失敗,請確認瀏覽器允許儲存資料'),5);}}
  load(){this.g=null;for(const k of[KEY,KEY+'_b']){const q=read(k);if(q)try{const g=new Saga(q.s,this.rn);g.pool();for(const o of g.s.off)title(o,g);this.g=g;break;}catch(e){console.warn(e);}/* a copy that cannot be used any more is dropped */try{localStorage.removeItem(k);}catch{}}return this.g;}
  ended(){try{return +localStorage.getItem('skidone')||0;}catch{return 0;}}
  // ---------- pages
  // `seq` tells a page that had to wait for something whether the player has gone elsewhere; `wt` is on while a place is loading
  page(cls,html,soft=false){this.seq++;this.esc=null;this.wt=false;if(!soft)this.C.mute();this.soft=soft;this.el.className=cls;this.el.innerHTML=html;this.el.hidden=false;this.el.scrollTop=0;document.body.classList.toggle('paged',!soft);const p=this.el.querySelector('.p')||this.el.querySelector('button');p?.focus?.({preventScroll:true});}
  clear(){this.acts=[];}
  b(txt,f,cls='',sub=''){this.acts.push(f);return `<button data-t="${this.acts.length-1}" class="${cls}">${txt}${sub?`<small>${sub}</small>`:''}</button>`;}
  hide(){this.seq++;this.wt=false;this.el.hidden=true;document.body.classList.remove('paged');}
  wait(t){this.clear();this.page('mid dark',`<p class="w">${t}</p>`);this.wt=true;}
  // days since the progress was last written to a file
  kept(){const t=BK.last();if(!t)return Tr('還沒匯出過');const n=Math.floor((Date.now()-t)/864e5);return n>0?Tr`${n} 天前匯出`:Tr('今天匯出過');}
  home(){this.C.leave();this.mode='';this.clear();this.g=null;this.trial=false;this.back=null;this.load();const g=this.g,f=this.C.free,n=f.s.un.length;const L=['zh','en','ja'].map((l,i)=>`<button data-v="${l}" class="${LANG===l?'on':''}">${['中文','English','日本語'][i]}</button>`).join('');
    this.page('home',`<div class="hb"><h1>${Tr('雪稜')}</h1><svg class="rg" viewBox="0 0 640 60" aria-hidden="true"><path pathLength="1" d="M0 52 46 47 78 31 104 37 150 9 176 25 201 19 236 41 272 35 306 46 352 28 380 36 420 22 452 40 498 45 548 39 640 50"/></svg><p>${Tr('真實地形的世界雪場')}</p></div><nav>${this.b(`<b>${Tr('探索模式')}</b>`,()=>{if(!this.tutor.done&&!f.s.runs&&!f.all){this.tutor.ask(true);return;}this.hide();this.mode='free';this.C.explore();},'p',Tr`自由滑行,一路解鎖雪場。已滑 ${f.s.km.toFixed(1)} km,解鎖 ${n} 座`)}${this.b(`<b>${Tr('故事模式')}</b>`,()=>this.story(),'',g?g.s.step==='over'?Tr`${g.s.year} 年,故事已完成`:Tr`${g.s.year} 年,${g.age} 歲,${CAR[g.s.car]||Tr('孩子')}`:Tr('1990 年出生的孩子,和爺爺口中的合歡山'))}${this.b(`<b>${Tr('每日一條雪道')}</b>`,()=>{this.C.snd.start?.();this.daily.show();},'dy',(d=>`${Nm(d.n)}${SEP}${this.C.name(d.k)}${this.daily.best(d)?SEP+this.daily.best(d):''}`)(this.daily.now))}${this.b(`<b>${Tr('雙人對戰')}</b>`,()=>{this.C.snd.start?.();this.versus.show();},'vs',Tr('和另一個人從 A 點滑到 B 點,先到的贏'))}</nav><div class="seg lang" data-k="lang" lang="mul" aria-label="Language">${L}</div><footer><div class="dv">${this.b(Tr('設定'),()=>this.options(()=>this.home(),true))}${this.b(Tr('新手教學'),()=>this.tutor.ask())}${this.b(Tr('存檔備份')+(g||f.s.runs?SEP+this.kept():''),()=>this.saves())}</div><p class="star">${Tr`喜歡這個專案的話,歡迎到 ${`<a href="${REPO}" target="_blank" rel="noopener">GitHub</a>`} 給一顆星星,也可以捐款給任何一個公益團體。`}</p><p class="lic"><a href="data/LICENSE.txt" target="_blank" rel="noopener">${Tr('資料來源與授權')}</a><a href="LICENSE.txt" target="_blank" rel="noopener">${Tr('© 2026 雪稜,保留所有權利')}</a></p></footer>${this.dev?`<div class="dv">${this.b(Tr('開發者模式'),()=>this.devPanel())}</div>`:''}`);
    /* are races open today? Asked when somebody reaches for the button, not for every visitor */{const b=this.el.querySelector('nav .vs'),say=q=>{if(q&&!q.ok&&q.why==='quota'&&b.isConnected){b.disabled=true;b.querySelector('small').textContent=shutText(q);}},ask=()=>live().then(say);say(known());for(const e of['pointerenter','focus'])b.addEventListener(e,ask,{once:true});}if(g||f.s.runs)BK.keep();clearTimeout(this.pt);if(!g||g.s.step==='open')this.pt=setTimeout(async()=>{for(const q of g?[g.s.g]:['m','f'])await this.soon(EV.open,{g:q,age:8,year:1998});},700);}
  // ---------- saves as files
  sum(d){const s=d.skistory?.s,f=d.skifree;return `<dl><dt>${Tr('故事')}</dt><dd>${s?Tr`${s.year} 年`:Tr('沒有')}</dd><dt>${Tr('雪道印章')}</dt><dd>${Object.keys(f?.seen||{}).length}</dd><dt>${Tr('滑行距離')}</dt><dd>${(f?.km||0).toFixed(1)} km</dd></dl>`;}
  async saves(msg=''){this.save();const n=this.seq,q=await BK.pack();if(this.seq!==n)return;this.clear();this.page('slot',`<div class="sheet"><h2>${Tr('存檔備份')}</h2><p>${Tr('進度存在這個瀏覽器裡,清除瀏覽資料就會消失。匯出成檔案可以留底,也能搬到另一台電腦。')}</p>${msg?`<p class="note" role="status">${esc(msg)}</p>`:''}<h3>${Tr('目前的進度')}</h3>${this.sum(q.data)}<div class="act">${this.b(Tr('匯出存檔'),()=>{BK.download(q);this.saves(Tr('已匯出,檔案在瀏覽器的下載資料夾。'));},'p')}${this.b(Tr('匯入存檔'),()=>this.el.querySelector('#fi').click())}${this.b(Tr('回首頁'),()=>this.home())}</div><input id="fi" type="file" accept=".json,application/json" hidden></div>`);
    this.el.querySelector('#fi').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>8e7)throw new Error(Tr('這不是雪稜的存檔檔案'));this.confirm(BK.unpack(await f.text()),q);}catch(x){this.saves(x.message);}});}
  confirm(n,old){this.clear();this.page('slot',`<div class="sheet"><h2>${Tr('用這個存檔取代目前的進度?')}</h2><p>${n.at?Tr`匯出時間:${new Date(n.at).toLocaleString({zh:'zh-TW',en:'en',ja:'ja'}[LANG])}`:''}</p><h3>${Tr('檔案裡的進度')}</h3>${this.sum(n.data)}<h3>${Tr('目前的進度')}</h3>${this.sum(old.data)}<p>${Tr('取代後無法復原。需要的話,先把目前的進度匯出。')}</p><div class="act">${this.b(Tr('取代並重新載入'),async()=>{const g=this.g;this.g=null;try{await BK.apply(n);this.C.free.off=true;location.reload();}catch(x){this.g=g;this.saves(x.message);}})}${this.b(Tr('先匯出目前進度'),()=>BK.download(old))}${this.b(Tr('取消'),()=>this.saves(),'p')}</div></div>`);}
  story(){this.mode='story';this.C.leave();if(!this.g)this.load();if(!this.g){this.create();return;}const g=this.g,s=g.s,over=s.step==='over';this.clear();
    this.page('slot',`<div class="sheet"><h2>${esc(this.me())}</h2><p class="yr">${s.year}</p><p>${over?Tr('故事已完成'):Tr`${g.age} 歲,${CAR[s.car]||Tr('孩子')},資產 ${money(s.money)}`}</p>
      <div class="act">${over?this.b(Tr('去合歡山滑雪'),()=>this.visit(),'p')+this.b(Tr('看這一生的紀錄'),()=>this.credits()):this.b(Tr('繼續故事'),()=>this.flow(),'p')}${!over&&this.ended()?this.b(Tr('去合歡山滑雪'),()=>this.visit()):''}${this.b(Tr('重新開始一生'),()=>this.again())}${this.b(Tr('回首頁'),()=>this.home())}</div></div>`);}
  again(){this.clear();this.page('slot',`<div class="sheet"><h2>${Tr('重新開始?')}</h2><p>${Tr`目前這一生停在 ${this.g.s.year} 年。重新開始後,這份進度會被取代;已經解鎖給探索模式的雪場會保留。`}</p><div class="act">${this.b(Tr('重新開始'),()=>{this.g=null;this.create();})}${this.b(Tr('保留現在的進度'),()=>this.story(),'p')}</div></div>`);}
  create(){const q={g:Math.random()<.5?'m':'f',name:''};const draw=()=>{this.clear();const sg=(v,t)=>this.b(t,()=>{q.name=this.el.querySelector('input')?.value||q.name;q.g=v;draw();},q.g===v?'on':'');this.page('slot',`<div class="sheet"><h2>${Tr('1990 年,台灣')}</h2><p>${Tr('一個孩子出生了。')}</p><label>${Tr('名字')}<input maxlength="14" value="${esc(q.name)}" placeholder="${Tr('可以留空')}"></label><fieldset><legend>${Tr('性別')}</legend><div class="seg">${sg('m',Tr('男孩'))}${sg('f',Tr('女孩'))}</div></fieldset><div class="act">${this.b(Tr('開始'),()=>{q.name=(this.el.querySelector('input')?.value||'').trim().slice(0,14);this.g=new Saga(Saga.fresh(q),this.rn);this.save();this.flow();},'p')}${this.b(Tr('回首頁'),()=>this.home())}</div></div>`);};draw();this.pt=setTimeout(async()=>{for(const g of[q.g,q.g==='m'?'f':'m'])await this.soon(EV.open,{g,age:8,year:1998});},300);}
  async visit(){this.wait(Tr('載入中'));try{await this.C.open('hehuan');this.hide();this.at='hehuan';}catch(e){this.oops(e,()=>this.visit());}}
  oops(e,f){console.error(e);this.clear();this.job=null;this.page('mid dark',`<div class="sheet"><h2>${Tr('載入失敗')}</h2><p>${esc(e.message||e)}</p><div class="act">${this.b(Tr('再試一次'),f,'p')}${this.b(Tr('回首頁'),()=>this.home())}</div></div>`);}
  play(L,x={}){if(!L?.length)return Promise.resolve();const s=this.g.s;this.hide();return this.sc.play(L,{me:{age:x.age??this.g.age,g:s.g},year:x.year??s.year,name:s.name,gear:s.gear,rn:x.rn||'',mood:x.mood,hour:x.hour});}
  // gets indoor scenes that are likely to come next ready while a page is being read
  soon(L,x={}){if(!L?.length)return;const s=this.g?.s||{},o={me:{age:x.age??this.g?.age??8,g:x.g||s.g||'m'},year:x.year??s.year??1998,name:'',gear:s.gear||'ski',rn:''};return this.sc.prep(L,o,()=>this.el.hidden||!!this.job||this.bench.on);}
  soonNext(){const g=this.g,s=g?.s;if(!s)return;let L=[];try{const n={...s,year:s.year+1},h=Object.create(g,{s:{value:n},r:{value:()=>0}});for(const e of EV.list){if(!e.scene||s.seen[e.id]||L.length>5)continue;let q=null;try{if(e.now(n,g.age+1,h))q=e.scene(h);}catch{}if(q)L.push(...q);}}catch{}this.soon(L,{age:g.age+1,year:s.year+1});}
  // ---------- goes on from the saved step
  async flow(){const g=this.g,s=g.s;this.busy=true;try{
    if(s.step==='open'){await this.play(EV.open,{year:1998,age:8});s.year=1999;s.first={r:g.pick(TESTS),runs:[],sc:[]};g.unlock(s.first.r);s.fresh=[];s.step='trip';this.save();}
    if(s.step==='trip'){this.wait(this.rn(s.first.r));await this.C.quiet(s.first.r);await this.play(EV.trip(g),{rn:this.rn(s.first.r)});this.busy=false;this.gear();return;}
    if(s.step==='test'){this.busy=false;return this.work({k:'test',r:s.first.r,id:'test'});}
    if(s.step==='after'){await this.play(EV.after[s.car],{mood:s.car==='ath'?'glad':'calm'});g.begin();this.save();}
    if(s.step==='events'){this.busy=false;return this.events();}
    if(s.step==='end'){this.wait(Tr('合歡山'));await this.C.quiet('hehuan');await this.play(EV.ending.scene(g),{mood:'glad'});if(!s.seen.ending){s.seen.ending=1;EV.ending.do(s,g);}this.save();this.busy=false;return this.work({k:'last',r:'hehuan',id:'last'});}
    if(s.step==='credits'){await this.C.quiet('hehuan');await this.play(EV.credits(g),{mood:'glad'});s.step='over';this.save();if(this.trial){this.busy=false;return this.devPanel();}try{localStorage.setItem('skidone',this.ended()+1);}catch{}this.busy=false;return this.credits();}
    }catch(e){this.busy=false;return this.oops(e,()=>this.flow());}
    this.busy=false;if(s.step==='over')this.credits();else this.year();}
  gear(){const s=this.g.s;this.clear();const go=k=>()=>{s.gear=k;s.step='test';this.save();this.flow();};this.page('slot',`<div class="sheet"><h2>${Tr('選擇裝備')}</h2><p>${Tr`${this.rn(s.first.r)},三條雪道,由簡單到難。之後每次任務前都可以更換。`}</p><div class="act two">${this.b(Tr('雙板'),go('ski'),'p')}${this.b(Tr('單板'),go('board'),'p')}</div></div>`);}
  // ---------- the year page
  year(){const g=this.g,s=g.s;this.C.leave();this.clear();const left=2-s.q,O=left>0?s.off:[];const fresh=(s.fresh||[]).filter(k=>k!==s.first?.r);
    const note=[s.inc?Tr`股份分紅 ${money(s.inc)}`+(s.warm?Tr(',今年是暖冬'):''):'',fresh.length?Tr`新解鎖:${fresh.map(this.rn).join(Tr('、'))}`:''].filter(Boolean);
    const sh=s.shares.reduce((a,h)=>a+h.v,0);
    this.page('year',`<aside><p class="yr">${s.year}</p><h2>${esc(this.me())}<small>${Tr`${g.age} 歲`}</small></h2><p>${CAR[s.car]||''}</p>
      <dl><dt>${Tr('資產')}</dt><dd>${money(s.money)}</dd>${sh?`<dt>${Tr('持有股份')}</dt><dd>${money(sh)}</dd>`:''}<dt>${Tr('名聲')}</dt><dd>${Math.round(s.fame)}</dd><dt>${Tr('去過的雪場')}</dt><dd>${s.un.length}</dd>${s.oly?`<dt>${Tr('冬季奧運')}</dt><dd>${Tr`${s.oly} 次`}</dd>`:''}</dl><div class="bar" title="${Tr('重建合歡山的心願')}"><u style="width:${cl(s.money/GOAL*100,0,100).toFixed(1)}%"></u></div><p class="fine">${s.money>=GOAL?Tr('資金已經足夠,等雪回來'):Tr('重建合歡山的心願')}</p>
      <div class="act">${this.b(Tr('人生紀錄'),()=>this.log())}${this.b(Tr('回首頁'),()=>{this.save();this.home();})}</div></aside>
      <main>${note.length?`<p class="note">${note.map(esc).join('<br>')}</p>`:''}<h3>${left>0?Tr`今年還可以接 ${left} 個任務`:Tr('今年的任務都完成了')}</h3><ul class="jobs">${O.map(o=>`<li>${this.b(`<b>${title(o,g)}</b><span>${esc(this.rn(o.r))}${s.un.includes(o.r)?'':`<em>${Tr('新雪場')}</em>`}</span><i>${o.tier?Tr`冠軍 ${money(o.pay)}`:Tr`最高 ${money(o.pay*(o.give?.29:1.15))}`}</i>`,()=>this.brief(o),o.cold?'hot':o.side?'side':'',o.side?SIDE.find(q=>q.id===o.side).txt:brief(o))}</li>`).join('')}</ul>
      <div class="act end">${this.b(left>0?Tr`略過剩下的任務,進入 ${s.year+1} 年`:Tr`進入 ${s.year+1} 年`,()=>this.turn(),left>0?'':'p')}</div></main>`);this.soonNext();}
  log(){this.clear();const s=this.g.s;let y=0;this.page('slot',`<div class="sheet tall"><h2>${Tr('人生紀錄')}</h2><ol class="log">${s.log.map(([a,t])=>{const h=a!==y?`<time>${a}</time>`:'<time></time>';y=a;return `<li>${h}<span>${esc(t)}</span></li>`;}).join('')}</ol><div class="act">${this.b(Tr('返回'),()=>s.step==='over'?this.credits():this.year(),'p')}</div></div>`);this.el.querySelector('.log').scrollTop=1e6;}
  brief(o){const s=this.g.s;this.clear();const mach=/groom|haul|rescue|shop|jump/.test(o.k),sg=(k,t)=>this.b(t,()=>{s.gear=k;this.save();this.brief(o);},s.gear===k?'on':'');this.page('slot',`<div class="sheet"><h2>${title(o,this.g)}</h2><p class="pl">${esc(this.rn(o.r))}</p>${o.side?`<p>${SIDE.find(q=>q.id===o.side).txt}</p>`:''}<p>${brief(o)}</p><p class="keys">${keysOf(o.k)}</p>${mach?'':`<fieldset><legend>${Tr('裝備')}</legend><div class="seg">${sg('ski',Tr('雙板'))}${sg('board',Tr('單板'))}</div></fieldset>`}<div class="act">${this.b(Tr('出發'),()=>this.work(o),'p')}${this.b(Tr('返回'),()=>this.year())}</div></div>`);this.soon(INTRO[o.cold?'cold':o.side]||INTRO[o.k]);}
  // the year ends: income, events, a new page
  turn(){const g=this.g,s=g.s;s.fresh=[];const ev=g.next();if(s.step==='end'){this.save();this.flow();return;}s.ev=ev.map(e=>e.id);s.step='events';this.save();this.events();}
  async events(){const g=this.g,s=g.s;this.busy=true;try{while(s.ev?.length){const e=EV.list.find(q=>q.id===s.ev[0]);if(e){const L=e.scene?.(g);if(L){const r=s.ev[0].startsWith('games')?HOSTS[s.year]:null;if(L.some(q=>/^(slope|podium|stadium|night)$/.test(q[0]))){this.wait(Tr`${s.year} 年`);await this.C.quiet(r||s.un[s.un.length-1]||s.first.r);}await this.play(L,{rn:r?this.rn(r):'',mood:e.id==='gpill'?'sad':/games|grand|wed|cool|award/.test(e.id)?'glad':'calm'});}
        const K=e.ask?.(g);if(K){const i=await new Promise(r=>{this.asking=true;this.clear();this.page('slot',`<div class="sheet"><h2>${Tr('你的決定')}</h2><div class="act col">${K.map(([t],i)=>this.b(t,()=>r(i))).join('')}</div></div>`);});this.asking=false;K[i][1](s);}e.do?.(s,g);}
      s.ev.shift();this.save();}}catch(e){this.busy=false;return this.oops(e,()=>this.events());}
    this.busy=false;g.begin();this.save();this.year();}
  // ---------- a task
  async work(o){const C=this.C,s=this.g.s,J=new (JOBS[o.k]||Object)(this,o);this.o=o;C.hold(true);const side=INTRO[o.cold?'cold':o.side],own=side||INTRO[o.k],seen=s.seen['i_'+o.k],R=rng(o.id+'i');const intro=o.k==='test'||o.k==='last'||o.quick?null:side?side:own&&(!seen||R()<.3)?own:null;s.seen['i_'+o.k]=1;
    try{if(o.k==='shop'){this.wait(this.rn(o.r));if(intro)await this.play(intro);this.hide();this.job={o};const x=await this.bench.run({r:rng(o.id),n:o.rush?6:o.help?3:4,limit:o.rush?330:o.help?240:270});this.job=null;C.canvas();if(x&&!this.quit)this.finish({o,stop(){}},{score:x.score,lines:[[Tr('完成'),Tr`${x.done} / ${x.n} 件`],[Tr('剩下時間'),`${x.left/60|0}:${String(Math.floor(x.left%60)).padStart(2,'0')}`]]});else if(!this.quit)o.dev?this.devPanel():this.year();return;}
      this.wait(this.rn(o.r));this.busy=true;await C.quiet(J.key());if(intro)await this.play(intro,{rn:this.rn(o.r)});const q=J.cond();C.cond(q,s.gear);if(J.ready)await J.ready();this.busy=false;this.hide();C.stage();this.job=J;this.h.hidden=false;this.h.classList.remove('bad');this.h.querySelector('.bar').hidden=true;J.begin();}
    catch(e){this.busy=false;C.hold(false);this.oops(e,()=>this.work(o));}}
  // called by the main program after every frame of a task
  step(dt){const J=this.job;if(!J?.step||!this.el.hidden)return;J.step(dt);if(this.job!==J)return;if((this.ht=(this.ht||0)-dt)<=0){this.ht=.12;const h=J.hud(),b=this.h.querySelector('b'),t=J.o.k==='test'?Tr('滑雪測試'):J.o.k==='last'?Tr('重新開幕'):title(J.o,this.g);if(b.textContent!==t)b.textContent=t;const p=this.h.querySelector('span');if(h&&p.textContent!==h.s)p.textContent=h.s;this.h.classList.toggle('bad',!!h?.bad);const u=this.h.querySelector('.bar');u.hidden=h?.p===undefined;if(!u.hidden)u.firstChild.style.width=cl(h.p*100,0,100)+'%';this.hv=h;}
    this.point();}
  // pointer to the place or person that matters
  point(){const h=this.hv,m=this.mk,a=h?.at;if(!a){m.hidden=true;return;}const p=a.p||a.at||a,q=this.C.project(p[0],p[1],2.1);m.hidden=false;m.lastChild.textContent=h.go+(q.d>9?` ${Math.round(q.d)} m`:'');m.classList.toggle('off',!q.on);m.style.transform=`translate(${q.x}px,${q.y}px)`;m.firstChild.style.transform=q.on?'':`rotate(${q.a}rad)`;}
  // the main program reports the end of a run, a jump or a race. True: do not show the usual result
  done(k,d){const J=this.job;if(!J)return false;J.ended?.(k,d);return true;}
  ran(){this.save();}
  // small card between two parts of a task; the skier goes on to a stop behind it
  card(o){this.clear();this.page('mid soft',`<div class="sheet card"><h2>${esc(o.h)}</h2><div class="big">${o.big}</div><dl>${o.rows.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><div class="act">${o.b.map(([t,f],i)=>this.b(esc(t),()=>{this.hide();f();},i?'':'p')).join('')}</div></div>`,true);}
  finish(J,x){const o=J.o,g=this.g,s=g.s;J.stop();this.job=null;this.h.hidden=true;this.mk.hidden=true;this.C.settleDown();const pct=Math.round(cl(x.score,0,1)*100);this.last={o,x};
    const lines=(x.lines||[]).map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('');
    if(o.k==='test'){const car=g.tested(x);s.step='after';this.save();this.clear();this.page('mid soft',`<div class="sheet"><h2>${Tr('滑雪測試結束')}</h2><div class="big">${pct}</div><p>${{ath:Tr('表現出色,教練在名單上寫下你的名字。'),train:Tr('基礎不錯,還需要多練。'),staff:Tr('今天的雪對你來說太難了,但教練留住了你。')}[car]}</p><dl>${lines}</dl><div class="act">${this.b(Tr('繼續'),()=>this.flow(),'p')}</div></div>`,true);return;}
    if(o.k==='last'){s.step='credits';this.save();this.C.hold(false);this.flow();return;}
    let r=null;if(!o.dev){r=g.settle(o,x);this.save();}const news=!x.dnf&&(s.fresh||[]).includes(o.r)&&!o.dev&&!(this.told||={})[o.r+s.year];if(news)this.told[o.r+s.year]=1;
    const tb=x.table?`<table class="rk">${x.table.map((q,i,a)=>`${i&&q.r-a[i-1].r>1?'<tr class="gap"><td colspan="4"></td></tr>':''}<tr class="${q.me?'me':''}"><td>${q.r}</td><td>${esc(q.n)}</td><td>${q.c}</td><td>${q.v}</td></tr>`).join('')}</table>`:'';
    this.clear();this.page('mid soft',`<div class="sheet ${tb||x.pics?.length?'wide':''}"><h2>${title(o,g)}</h2><div class="cols"><div><div class="big">${x.dnf?Tr('放棄'):x.rank?Tr`第 ${x.rank} 名`:x.win!==undefined?x.win?Tr('獲勝'):Tr('落敗'):pct}</div><dl>${lines}${r?`<dt>${Tr('收入')}</dt><dd class="pay">${money(r.pay)}</dd>${r.fame?`<dt>${Tr('名聲')}</dt><dd>+${r.fame}</dd>`:''}`:''}</dl>${news?`<p class="note">${Tr`解鎖雪場:${esc(this.rn(o.r))}`}</p>`:''}</div>${tb}${x.pics?.length?`<div class="sn">${x.pics.map((u,i)=>`<a href="${u}" download="snow-ridge-${i+1}.jpg" title="${Tr('下載這張照片')}"><img src="${u}" alt="${esc(Tr`第 ${i+1} 個地方的照片`)}"></a>`).join('')}</div>`:''}</div><div class="act">${this.b(Tr('繼續'),()=>this.outro(o,x),'p')}</div></div>`,true);}
  async outro(o,x){const g=this.g;let L=!x.dnf&&OUTRO[o.side]?.(x)||null;if(x.rank&&x.rank<=3&&o.tier>=3)L=[['podium','me coach',o.tier===4?A(['',Tr`冬季奧運,第 ${x.rank} 名。`],['coach',Tr('抬頭,看著鏡頭。')],['me',Tr('爺爺,你看得到嗎?')]):A(['',Tr`第 ${x.rank} 名。冷風裡,獎牌貼著脖子冰得發燙。`],['coach',Tr('下一站,也這樣滑。')])]];
    try{if(L)await this.play(L,{mood:x.rank?'glad':'calm',rn:this.rn(o.r)});}catch(e){console.error(e);}this.C.hold(false);if(o.dev&&this.trial){this.g=null;this.trial=false;this.devPanel();return;}this.year();}
  // ---------- pause and giving up
  pause(){const J=this.job;if(!J)return;this.clear();this.bench.held=true;const e=J.early?.(),o=J.o,out=o.k==='test'||o.k==='last';this.halt(out?Tr('離開後,下次會從還沒完成的雪道繼續。'):Tr('回到故事或首頁,任務會保留,下次從頭開始。放棄會算作沒有完成,並用掉今年的一次任務。'),[[Tr('繼續'),()=>{this.hide();this.bench.held=false;},'p'],...e?[[e,()=>{this.hide();J.end_();}]]:[],[Tr('設定'),()=>this.options(()=>this.pause())],[Tr('回到故事模式'),()=>this.aside_(false)],[Tr('回首頁'),()=>this.aside_(true)],...out?[]:[[Tr('放棄任務'),()=>this.giveUp()]]],keysOf(o.k)||'');}
  halt(txt,L,note=''){this.clear();this.page('mid halt',`<div class="sheet wide"><h2>${Tr('暫停')}</h2>${txt?`<p>${txt}</p>`:''}<div class="hc"><div class="act col">${L.map(([t,f,c])=>this.b(t,f,c||'')).join('')}</div><section><h3>${Tr('操作說明')}</h3>${note?`<p class="note">${note}</p>`:''}<table>${document.querySelector('#opt details table').innerHTML}</table></section></div></div>`);this.esc=L[0][1];}
  // settings: from the home page all of them, from a pause those that work at once
  options(back,all=false){const S=this.C.S,row=(t,k,L,p='')=>`<fieldset><legend>${t}</legend><div class="seg" data-k="${k}">${L.map(([v,n])=>`<button data-v="${v}" class="${String(S[k])===String(v)?'on':''}">${n}</button>`).join('')}</div>${p?`<p>${p}</p>`:''}</fieldset>`,/* not Tr: there the word means closing a window */no={zh:'關閉',en:'Off',ja:'オフ'}[LANG],yn=[['1',Tr('顯示')],['0',Tr('隱藏')]];this.clear();
    this.page((all?'slot':'mid')+' opts',`<div class="sheet wide"><h2>${Tr('設定')}</h2><div class="og">${row(Tr('陡坡與超速的控制難度'),'ctl',[['high',Tr('高')],['low',Tr('低')],['off',no]],Tr('高:坡愈陡、滑得愈快就愈難站穩。低:能穩住的速度高約三成,穩定度掉得慢。關閉:不會因為超速或陡坡摔倒,速度只受重力、摩擦和空氣阻力影響;撞到樹、岩石,或落地時板子方向不對還是會摔。三種難度的最佳紀錄分開記。'))}${row(Tr('單板自動調頭'),'flip',[['0',no],['1',Tr('開啟')]],Tr('開啟後,板頭朝山上滑超過 2 秒,左右方向鍵的意義會對調,變成以滑行方向為準。畫面會顯示倒數;板頭轉回山下 2 秒後復原。'))}${row(Tr('坡度提示'),'slope',yn,Tr('遇到超過 30° 的坡,畫面偏上方會顯示坡度。'))}${row(Tr('最佳紀錄的幽靈'),'ghost',yn)}${row(Tr('音量'),'vol',[[0,Tr('靜音')],[.35,Tr('小')],[.7,Tr('中')],[1,Tr('大')]])}${row(Tr('畫面更新率'),'fps',[['low',Tr('省電')],['std',Tr('標準')]],Tr('標準每秒最多 60 張。省電每秒 30 張,電腦比較不熱、也比較安靜。'))}${all?row(Tr('畫質(重新載入後生效)'),'quality',[['high',Tr('高')],['mid',Tr('中')],['low',Tr('低')]])+`<fieldset><legend>語言 / Language / 言語</legend><div class="seg" data-k="lang">${[['zh','中文'],['en','English'],['ja','日本語']].map(([v,n])=>`<button data-v="${v}" class="${LANG===v?'on':''}">${n}</button>`).join('')}</div></fieldset>`:''}</div>${all?'':`<p class="fine">${Tr('語言和畫質需要重新載入,請在首頁的設定裡更改。')}</p>`}<div class="act">${this.b(all?Tr('回首頁'):Tr('返回'),back,'p')}</div></div>`);this.esc=back;}
  // out of a task without giving it up: it can be started again from the beginning
  aside_(home){const d=this.job?.o.dev;this.drop();if(d){this.devPanel();return;}if(this.g)this.save();home?this.home():this.story();}
  drop(){const J=this.job;this.job=null;J?.stop?.();this.quit=true;this.bench.held=false;if(this.bench.on)this.bench.end();setTimeout(()=>this.quit=false,0);this.h.hidden=true;this.mk.hidden=true;this.C.hold(false);this.C.canvas();}
  giveUp(){const J=this.job,o=J.o;if(this.bench.on){this.hide();this.drop();this.finish({o,stop(){}},{score:0,dnf:1,lines:[]});return;}this.hide();this.finish(J,/trial|race|jump|oly/.test(o.k)?{score:0,dnf:1,rank:30,lines:[[Tr('結果'),Tr('未完成')]]}:J.early?{score:0,pieces:0,dnf:1,lines:[]}:{score:0,dnf:1,lines:[]});}
  // returns true when the key was for the story
  key(e){const k=e.code;if(this.sc.on)return true;
    if(!this.el.hidden){if(e.target.closest?.('input,select')){if(k==='Escape')e.target.blur();return true;}if(k==='Escape'){if(this.el.classList.contains('dev'))this.closeDev();else if(this.esc&&!e.repeat)this.esc();e.preventDefault();return true;}if(this.soft&&!/Enter|Space/.test(k))/* the task is over: no map, camera or machine under its result */return /^Key[RVBTMOGF]$/.test(k);if(k==='Enter'||k==='Space'){if(e.repeat){e.preventDefault();return true;}return true;}return true;}
    if(this.bench.on){if(k==='Escape')this.pause();else if(k==='KeyA'||k==='ArrowLeft')this.bench.turn(-1);else if(k==='KeyD'||k==='ArrowRight')this.bench.turn(1);else if((k==='Enter'||k==='Space')&&!e.repeat){e.preventDefault();this.bench.turn(0);}return true;}
    if(!this.job)return false;if(this.job.press?.(e))return true;if(k==='Escape'){this.pause();return true;}if(k==='KeyR'||k==='KeyV'||k==='KeyB'||k==='KeyT'){this.C.tip(Tr('任務中不能這樣做。按 Esc 可以暫停'),2.5);return true;}return false;}
  // ---------- the end
  credits(){const g=this.g,s=g.s;this.clear();const med=s.games.filter(q=>q[2]&&q[2]<=3).length;this.page('slot end',`<div class="sheet"><h2>${Tr('雪回來了')}</h2><p>${Tr`${esc(this.me())},1990 年生。${s.year} 年,在合歡山重新開設滑雪場。`}</p><dl><dt>${Tr('完成任務')}</dt><dd>${s.n}</dd><dt>${Tr('去過的雪場')}</dt><dd>${s.un.length}</dd><dt>${Tr('冬季奧運')}</dt><dd>${Tr`${s.oly} 次,獎牌 ${med} 面`}</dd><dt>${Tr('最後的資產')}</dt><dd>${money(s.money)}</dd></dl><p class="note">${Tr('合歡山已解鎖')}</p><div class="act">${this.b(Tr('去合歡山滑雪'),()=>this.visit(),'p')}${this.b(Tr('人生紀錄'),()=>this.log())}${this.b(Tr('重新開始一生'),()=>this.again())}${this.b(Tr('回首頁'),()=>this.home())}</div></div>`);}
  // ---------- developer panel: any place, any year, any event, any task
  // the switch lasts as long as the window, also when the page loads again (language, picture quality, a save read in)
  setDev(on){this.dev=this.C.free.all=on;try{sessionStorage.setItem('skidev',on?'1':'0');}catch{}}
  devOn(asked){if(PUB)return;let v=null;try{v=sessionStorage.getItem('skidev');}catch{}if(v?v==='1':asked)this.setDev(true);}
  // Ctrl+Shift+D: works on every page, but not in the middle of loading or of a scene
  devKey(){if(PUB||this.sc.on||this.wt||this.busy&&!this.asking)return false;this.setDev(true);this.devPanel();return true;}
  closeDev(){if(this.back){const f=this.back;this.back=null;f();}else this.home();}
  devPanel(){if(this.sc.on)this.sc.end();if(this.job)this.drop();if(this.tutor.on)this.tutor.end();if(this.asking)this.asking=this.busy=false;/* what a trial did is dropped */if(this.trial){this.trial=false;this.g=null;}const D=this.D||={k:'run',r:'happo',tier:3,ev:'open',year:2016,car:'ath',money:3000,fame:40,score:80,rank:1};if(!this.g)this.load();const g=this.g,s=g?.s;this.back=this.back||(this.mode==='free'?()=>{this.hide();this.C.explore();}:()=>this.home());
    this.clear();const opt=(L,v)=>L.map(([a,b])=>`<option value="${a}" ${String(a)===String(v)?'selected':''}>${esc(b)}</option>`).join('');const sel=(k,L)=>{this.acts.push(v=>{D[k]=v;});return `<select data-c="${this.acts.length-1}">${opt(L,D[k])}</select>`;},num=(k,a,b)=>{this.acts.push(v=>{D[k]=cl(+v||0,a,b);});return `<input type="number" data-c="${this.acts.length-1}" value="${D[k]}" min="${a}" max="${b}">`;};
    const RS=this.C.names(),KS=Object.keys(JOBS).filter(k=>k!=='last'&&k!=='test').concat('shop').map(k=>[k,title({k,tier:3},{s:{}})]),EVS=[['open',Tr('開頭:爺爺與報紙')],['trip',Tr('去日本測試')],...['ath','train','staff'].map(c=>['after_'+c,Tr('測試之後:')+CAR[c]]),...EV.list.map(e=>[e.id,EVN[e.id]||(e.id.startsWith('games')?Tr`${e.id.slice(5)} 年冬奧`:e.id)]),...Object.keys(INTRO).map(k=>['i:'+k,Tr('任務前:')+(k==='cold'?EVN.cold:title({k,tier:3,side:SIDE.some(q=>q.id===k)?k:undefined},{s:{}}))]),['ending',Tr('結局')],['credits',Tr('結局之後')]];
    /* always on a copy, so that the save stays as it is */const need=f=>()=>{if(this.g)this.g=new Saga(JSON.parse(JSON.stringify(this.g.s)),this.rn);else{this.g=new Saga(Saga.fresh({g:'m'}),this.rn);this.g.s.first={r:'happo',runs:[],sc:[]};this.g.unlock('happo');}this.trial=true;f(this.g,this.g.s);};
    const run=(o)=>need((g)=>{o={id:'dev'+Date.now(),pay:100,tier:+D.tier,dev:1,...o()};this.g.s.year<2008&&this.trial&&(this.g.s.year=2012);this.work(o);});
    const T=t=>`<h3>${t}</h3>`;
    this.page('dev slot',`<div class="sheet wide"><h2>${Tr('開發者模式')}</h2>
     ${T(Tr('所有雪場'))}<p>${Tr('世界地圖上的雪場全部開放,包含合歡山。')}</p><div class="act">${this.b(Tr('打開世界地圖'),()=>{this.back=null;this.setDev(true);this.hide();this.mode='free';this.C.explore();},'p')}${this.b(Tr('關閉開發者模式'),()=>{this.setDev(false);this.home();})}</div>
     ${T(Tr('單獨試一個任務(不影響存檔)'))}<div class="row">${sel('k',KS)}${sel('r',RS)}${sel('tier',[[1,1],[2,2],[3,3],[4,4]])}${this.b(Tr('開始'),run(()=>({k:D.k,r:D.r})))}${this.b(Tr('陽明山寒流救援'),run(()=>({k:'rescue',r:'yangming',cold:1})))}${this.b(Tr('合歡山終章'),run(()=>({k:'last',r:'hehuan'})))}</div>
     ${T(Tr('播放一段過場'))}<div class="row">${sel('ev',EVS)}${this.b(Tr('播放'),need(async(g,s)=>{const k=D.ev,E_=EV.list.find(e=>e.id===k),L=k==='open'?EV.open:k==='trip'?EV.trip(g):k.startsWith('after_')?EV.after[k.slice(6)]:k.startsWith('i:')?INTRO[k.slice(2)]:k==='ending'?EV.ending.scene(g):k==='credits'?EV.credits(g):E_.scene?.(g);const a={open:8,trip:9,gpill:22,cold:26,ending:63,credits:63,cool:57,grand:58,wed:31}[k];try{this.wait(Tr('載入中'));this.busy=true;if((L||[]).some(q=>/^(slope|podium|stadium|night)$/.test(q[0])))await this.C.quiet(D.r);await this.play(L,{age:a||(k.startsWith('after_')?10:this.g.age>12?this.g.age:26),year:a?1990+a:s.year,rn:this.rn(D.r)});this.busy=false;this.devPanel();}catch(e){this.busy=false;this.oops(e,()=>this.devPanel());}}))}</div>
     ${T(Tr('改變故事進度(會改到存檔)'))}<div class="row"><label>${Tr('年份')}${num('year',2000,2090)}</label><label>${Tr('身分')}${sel('car',['ath','train','staff','coach','shop'].map(c=>[c,CAR[c]]))}</label><label>${Tr('資產')}${num('money',0,99999)}</label><label>${Tr('名聲')}${num('fame',0,100)}</label>${this.b(Tr('套用並進入那一年'),()=>{this.trial=false;if(!this.g||!read(KEY))this.g=new Saga(Saga.fresh({g:'m'}),this.rn);const g=this.g,s=g.s;s.first||={r:'happo',runs:[],sc:[]};s.first.sc||=[];g.unlock(s.first.r);Object.assign(s,{year:+D.year-1,car:D.car,money:+D.money,fame:+D.fame,ev:[]});if(s.year>=2014)s.gp='gone';if(s.gp==='gone')s.seen.gpill=1;s.seen.adult=1;this.mode='story';this.back=null;this.turn();})}${this.b(Tr('直接到結局'),()=>{this.trial=false;if(!this.g||!read(KEY))this.g=new Saga(Saga.fresh({g:'m'}),this.rn);const s=this.g.s;s.first||={r:'happo',runs:[],sc:[]};s.year=2053;s.money=Math.max(s.money,GOAL);s.step='end';this.mode='story';this.back=null;this.save();this.flow();})}</div>
     <p>${s?Tr`目前存檔:${s.year} 年,${CAR[s.car]||s.car},資產 ${money(s.money)},步驟 ${s.step}`:Tr('目前沒有故事存檔')}</p>
     <div class="act">${this.b(Tr('關閉'),()=>this.closeDev())}</div></div>`);}
  // developer: end the running task with a chosen score
  force(score=.9,rank=1){const J=this.job;if(!J)return;const x={score,lines:[[Tr('開發者'),Tr('直接完成')]]};if(this.bench.on){this.drop();this.finish({o:J.o,stop(){}},x);return;}if(/trial|race|jump|oly/.test(J.o.k))x.rank=rank;if(J.early)x.pieces=3;if(J.o.k==='test'){J.sc=J.L.map(()=>({score}));}this.finish(J,x);}
}
