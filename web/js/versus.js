// Two players, one mountain, from A to B: meeting (at random or with a code), choosing the resort, the race and what it is worth.
import {Tr,Nm,LANG} from './i18n.js';
import {Live,mine,keepMine,open,known,shut} from './live.js';
import {Rival,Teller} from './rival.js';
const cl=(x,a,b)=>x<a?a:x>b?b:x,REACH=22,POLL=8000,WAIT=64,LIMIT=300,SEP={zh:',',en:', ',ja:'、'}[LANG];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),num=v=>Number.isFinite(+v)?+v:0;
const clock=s=>{s=Math.max(0,Math.ceil(s-1e-6));return `${s/60|0}:${String(s%60).padStart(2,'0')}`;},tenth=ms=>{const t=Math.round(ms/100);return `${t/600|0}:${(t%600/10).toFixed(1).padStart(4,'0')}`;},far=d=>d<1000?`${Math.round(d)} m`:`${(d/1000).toFixed(2)} km`;
// the colours of the slopes, from the first level on
const GRADE=[[1,Tr('綠線')],[3,Tr('藍線')],[6,Tr('紅線')],[10,Tr('黑線')],[15,Tr('雙黑線')],[22,Tr('雪稜')]],grade=v=>GRADE.reduce((a,[n,t])=>v>=n?t:a,'');
const opens=t=>new Date(t).toLocaleTimeString({zh:'zh-TW',en:'en',ja:'ja'}[LANG],{hour:'numeric',minute:'2-digit'});
export const shutText=q=>q.why==='quota'?Tr`今天的連線額度已用完,${opens(q.again)} 恢復`:q.why==='old'?Tr('對戰有新版本,請重新整理頁面。'):Tr('目前連不上對戰伺服器');
export class Versus{
  // C: what the main program lets a race do
  constructor(C){this.C=C;this.st='';this.on=false;this.rv=new Rival(C);const h=this.el=document.createElement('div');h.id='vs';h.hidden=true;h.innerHTML='<b></b><p class="me"><span></span><em></em></p><p class="he"><span></span><em></em></p>';document.querySelector('#hud').append(h);const m=this.mk=document.createElement('div');m.id='vm';m.hidden=true;m.innerHTML='<div class="b"><i></i><span></span></div><div class="f"><span></span></div>';document.querySelector('#hud').append(m);
    this.live=new Live(m=>{try{this.hear(m);}catch(e){console.error(e);}});this.R=null;}
  get T(){return this.C.T;}
  page(cls,html,soft){this.T.page('vsp '+cls,html,soft);}
  sheet(h){this.T.clear();this.page('slot',`<div class="sheet">${h()}</div>`);}
  every(ms,f){clearInterval(this.iv);this.iv=setInterval(f,ms);}
  // ---------- the hall
  show(note=''){this.stop();const q=known();if(q?.why==='quota'){this.closed(q);return;}
    this.st='hall';this.note=note;this.me=null;this.hall();this.live.start(()=>({g:this.C.S.gear}));}
  // the line could not be had: ask why
  async why(){this.stop();this.st='why';const T=this.T;T.wait(Tr('連線中'));const n=T.seq,q=await open(true);if(T.seq===n&&this.st==='why')this.closed(q.ok?{why:'down'}:q);}
  closed(q){this.stop();this.st='';this.sheet(()=>`<h2>${Tr('雙人對戰')}</h2><p class="note" role="status">${shutText(q)}</p><p>${Tr('探索模式、故事模式和每日雪道都不受影響。')}</p><div class="act">${this.T.b(Tr('再試一次'),()=>this.show(),'p')}${this.T.b(Tr('回首頁'),()=>this.home())}</div>`);}
  hall(){const T=this.T,m=this.me,no=!m||m.left<=0;this.st='hall';
    this.sheet(()=>`<h2>${Tr('雙人對戰')}</h2>${this.note?`<p class="note" role="status">${esc(this.note)}</p>`:''}<p>${Tr('從山上的 A 點滑到山下的 B 點,路線自己選,滑雪道外也可以。先到的人贏;5 分鐘內都沒到,就比誰離終點近。')}</p>
      ${m?`<div class="lvl"><b>Lv.${num(m.lv)}</b><span>${grade(m.lv)}</span><em>${Tr`${num(m.pts)} 分`}</em><div class="bar"><u style="width:${cl((m.pts-m.lo)/(m.hi-m.lo)*100,0,100).toFixed(1)}%"></u></div><small>${Tr`再 ${num(m.hi-m.pts)} 分升級`}${SEP}${Tr`${num(m.w)} 勝 ${num(m.l)} 敗 ${num(m.d)} 平`}</small></div>`:`<p class="lvl">${Tr('連線中')}</p>`}
      <div class="row"><label for="vn">${Tr('暱稱')}</label><input id="vn" maxlength="12" autocomplete="off" spellcheck="false" value="${esc(mine.n)}" placeholder="${Tr('最多 12 個字')}" data-c="${T.acts.push(v=>this.rename(v))-1}"></div>
      <div class="act">${T.b(Tr('隨機配對'),()=>this.find(),'p')}${T.b(Tr('建立邀請'),()=>this.host())}</div>
      <div class="row"><label for="vc">${Tr('邀請碼')}</label><input id="vc" maxlength="6" autocomplete="off" spellcheck="false" class="code">${T.b(Tr('加入'),()=>this.join())}</div>
      <p class="fine">${m?Tr`今天還能玩 ${num(m.left)} 場(每天 6 場,台灣時間午夜重新計算)。`+(LANG==='en'?' ':''):''}${Tr('對戰時控制難度固定為「低」。伺服器只保存暱稱、積分和場數。')}</p><div class="act">${T.b(Tr('回首頁'),()=>this.home())}</div>`);T.esc=()=>this.home();
    if(no)for(const b of T.el.querySelectorAll('.act:first-of-type button,.row button'))b.disabled=true;const c=T.el.querySelector('#vc');c.addEventListener('keydown',e=>{if(e.key==='Enter')this.join();});}
  rename(v){v=v.normalize('NFKC').replace(/[<>&"'`\\]/g,'').trim();mine.n=[...v].slice(0,12).join('');keepMine();this.live.say({t:'name',n:mine.n});}
  named(){const v=this.T.el.querySelector('#vn')?.value;if(v!==undefined&&v!==mine.n)this.rename(v);if(!mine.n)this.rename(Tr('滑雪客')+(100+Math.random()*900|0));}
  // ---------- meeting: a question every eight seconds, for 64 seconds
  find(){this.named();this.st='find';const t0=performance.now();let n=0;const ask=()=>{this.live.say({t:'find'});n++;};ask();
    this.sheet(()=>`<h2>${Tr('尋找對手')}</h2><p class="big" id="vt">${WAIT}</p><p>${Tr('最多等 64 秒。找到人就會自動開始。')}</p><div class="act">${this.T.b(Tr('取消'),()=>this.cancel(),'p')}</div>`);this.T.esc=()=>this.cancel();
    this.every(250,()=>{const s=(performance.now()-t0)/1000;if(s>=WAIT){this.cancel(Tr('這次沒有等到對手。可以再試一次,或建立邀請找朋友一起玩。'));return;}if(s*1000>=n*POLL&&n<WAIT*1000/POLL)ask();const e=this.T.el.querySelector('#vt');if(e)e.textContent=Math.ceil(WAIT-s);});}
  cancel(note=''){clearInterval(this.iv);this.live.say({t:'quit'});this.note=note;this.hall();}
  host(){this.named();this.live.say({t:'host'});}
  join(){const v=this.T.el.querySelector('#vc').value.trim().toUpperCase();if(v.length!==6){this.note=Tr('邀請碼是 6 個字。');this.named();this.hall();return;}this.named();this.live.say({t:'join',c:v});}
  invite(c){this.st='host';this.sheet(()=>`<h2>${Tr('邀請朋友')}</h2><p>${Tr('把這組邀請碼告訴朋友。對方在「雙人對戰」輸入後,就會自動開始。')}</p><p class="big code">${esc(c)}</p><div class="act">${this.T.b(Tr('複製邀請碼'),async()=>{let ok=true;try{await navigator.clipboard.writeText(c);}catch{ok=false;}const e=this.T.el.querySelector('#vk');if(e)e.textContent=ok?Tr('已複製'):Tr('無法複製,請直接唸給對方聽');},'p')}${this.T.b(Tr('取消'),()=>this.cancel())}</div><p id="vk" class="fine" role="status">${Tr('10 分鐘內有效。')}</p>`);this.T.esc=()=>this.cancel();}
  // ---------- choosing the resort
  picking(m){clearInterval(this.iv);this.st='pick';this.foe={n:m.foe.n,lv:m.foe.lv,g:m.foe.g==='board'?'board':'ski'};this.side=m.you?1:0;this.live.room=m.c;this.live.sync();const end=performance.now()+m.in;let mineI=-1;this.C.ding();
    const draw=()=>{this.sheet(()=>`<h2>${Tr('選一座雪場')}</h2><p>${Tr`對手:${`<b>${esc(this.foe.n)}</b>`} Lv.${num(this.foe.lv)} ${grade(this.foe.lv)}`}</p><div class="sites">${m.sites.map((k,i)=>this.T.b(`<b>${esc(this.C.name(k))}</b><small>${esc(this.C.area(k))}</small>`,()=>{if(mineI>=0)return;mineI=i;this.live.say({t:'site',i});draw();},i===mineI?'on':'')).join('')}</div><p>${mineI<0?Tr('兩人選的不同時,隨機決定去哪一座。'):Tr('選好了,等對方選。')}</p><p class="big" id="vt"></p>`);tick();if(mineI>=0)for(const b of this.T.el.querySelectorAll('.sites button'))b.disabled=true;this.T.esc=()=>this.leaveAsk();},tick=()=>{const e=this.T.el.querySelector('#vt');if(e)e.textContent=Math.max(0,Math.ceil((end-performance.now())/1000));};draw();this.every(250,tick);}
  // ---------- getting there
  async load(m){clearInterval(this.iv);this.st='load';const k=m.k,T=this.T;T.wait(Tr`前往${this.C.name(k)}`);const n=this.run_=(this.run_||0)+1,here=()=>this.run_===n&&this.st==='load';
    try{const q=(await this.routes())[k]?.[m.n];if(!q)throw new Error(k);const g=this.R={k,ci:q[0],b:[q[1],q[2]],d:q[3],drop:q[4],hour:m.h,weather:m.w,fresh:!!m.f};await this.C.load(k,()=>here());if(!here())return;this.C.place(g,this.side);g.by=this.C.W.H0(...g.b);/* the start as it really is: some runs begin a little further down in the game */{const p=this.C.ph.p;g.d=Math.hypot(p[0]-g.b[0],p[2]-g.b[1]);g.drop=Math.round(p[1]-g.by);}this.on=true;this.t0=null;this.fin=this.sent=false;this.tl=new Teller();this.see=1.5;this.rv.begin(this.foe.g,(this.C.S.suit+2)%4);this.heard=null;this.live.say({t:'ready'});
      T.clear();this.page('mid soft vw',`<div class="sheet"><h2>${esc(this.C.name(k))}</h2><p>${Tr`終點在 ${far(g.d)} 外,低 ${num(g.drop)} 公尺。`}</p><p>${this.C.sky()}</p><p class="note" role="status">${Tr('等對手準備好')}</p></div>`,true);T.esc=()=>this.leaveAsk();
    }catch(e){console.error(e);if(!here())return;this.live.say({t:'quit'});this.back(Tr('雪場資料沒有讀到,這場取消,不計場數。'));}}
  async routes(){return this.J||=await fetch('data/versus.json').then(r=>{if(!r.ok)throw new Error('versus.json');return r.json();});}
  // seconds since the start; negative while counting down
  get t(){return this.t0===null||this.t0===undefined?-99:(this.live.now()-this.t0)/1000;}
  // nobody moves before the start
  get hold(){return this.on&&this.t<0;}
  go(m){if(!this.on)return;this.st='run';this.t0=m.at;this.T.hide();this.cd=99;clearTimeout(this.et);this.et=setTimeout(()=>this.time(),Math.max(0,(LIMIT-this.t)*1000));this.C.tip(Tr('路線自己選,往紅色的終點標記滑。M 開地圖,時間照走'),7);}
  // ---------- racing. Called for every frame
  step(dt){if(!this.on)return;const C=this.C,ph=C.ph,t=this.t,g=this.R;if(t<0){C.pin();const n=Math.ceil(-t);if(this.t0&&n<this.cd&&n<=3){this.cd=n;C.pop(String(n));C.beep(n);}}else if(this.cd>0){this.cd=0;C.pop(Tr('出發!'));C.beep(0);}
    const dB=Math.hypot(ph.p[0]-g.b[0],ph.p[2]-g.b[1]);if(this.st==='run'&&!this.fin&&t>0&&dB<REACH){this.fin=true;this.live.say({t:'fin',ms:Math.round(t*1000)});C.ding();C.pop(Tr('抵達終點'),tenth(t*1000));}
    const f=this.rv.p,D=f?Math.hypot(f[0]-ph.p[0],f[2]-ph.p[2]):0;let c=0;if(f&&D>1){const v=this.rv.v;c=((ph.v[0]-v[0])*(f[0]-ph.p[0])+(ph.v[2]-v[2])*(f[2]-ph.p[2]))/D;}
    if(this.t0&&(this.st==='run')){/* is the other one in my picture? What has just left it still counts for a moment */const q=f&&(D<12||C.project(f[0],f[2],1).on);this.see=q||!f?1.5:this.see-dt;const s=this.tl.step(dt,Math.round(t*1000),ph,C.W,D,c,!this.rv.q||!!(this.rv.q.fg&128),this.see>0);if(s)this.live.say(s);}
    if(this.heard){for(const s of this.heard)this.rv.hear(s,t*1000,C.W);this.heard=null;}this.rv.step(dt,ph.p,C.W,C.E.time);}
  jumped(){if(this.tl)this.tl.j++;}
  // the respawn key: not a way of getting ahead
  may(){const t=performance.now();if(this.hold||t-(this.rs||-1e9)<4000)return false;this.rs=t;return true;}
  time(){if(this.st!=='run'||this.fin||this.sent)return;this.sent=true;const p=this.C.ph.p,g=this.R;this.live.say({t:'end',d:+Math.hypot(p[0]-g.b[0],p[2]-g.b[1]).toFixed(1)});this.C.pop(Tr('時間到'));}
  marks(){const P=this.C.ph.p,g=this.R,G=[[...g.b,Tr('終點'),'#132133',Math.hypot(g.b[0]-P[0],g.b[1]-P[2]),true]],f=this.rv.p;if(f){const d=Math.hypot(f[0]-P[0],f[2]-P[2]);G.push([f[0],f[2],d<25?'':this.foe.n,'#7a2fb0',d]);}return G;}
  hud(){const h=this.el,m=this.mk;h.hidden=m.hidden=!this.on;if(!this.on)return;const g=this.R,P=this.C.ph.p,put=(e,t)=>{if(e.textContent!==t)e.textContent=t;},line=(e,n,p)=>{put(e.children[0],n);put(e.children[1],p?`${far(Math.max(0,Math.hypot(p[0]-g.b[0],p[2]-g.b[1])-REACH))}  ↓${Math.max(0,Math.round(p[1]-g.by))} m`:'–');};const t=this.t;put(h.children[0],clock(t<0?LIMIT:LIMIT-t));h.children[0].className=t>LIMIT-30?'hot':'';line(h.children[1],Tr('我'),P);const f=this.rv.p;line(h.children[2],this.foe.n+(this.away?Tr('(斷線)'):''),f);
    const D=p=>p?Math.hypot(p[0]-g.b[0],p[2]-g.b[1]):1e9;h.className=f?D(P)<=D(f)?'lead':'trail':'';
    const [b,o]=m.children,q=this.C.project(g.b[0],g.b[1],3);put(b.lastChild,Tr`終點 ${far(q.d)}`);b.classList.toggle('off',!q.on);b.style.transform=`translate(${q.x}px,${q.y}px)`;b.firstChild.style.transform=q.on?'':`rotate(${q.a}rad)`;const a=f&&this.rv.r.root.visible?this.C.project(f[0],f[2],2.1+Math.max(0,f[1]-this.C.W.seen(f[0],f[2]))):null;o.hidden=!a||!a.on||a.d<4;if(!o.hidden){put(o.firstChild,`${this.foe.n} ${Math.round(a.d)} m`);o.style.transform=`translate(${a.x}px,${a.y}px)`;}}
  key(e){if(!this.on)return false;const k=e.code;if(k==='Escape'){this.leaveAsk();return true;}if(/^Key[RVBTOF]$/.test(k)&&(k!=='KeyF'||this.C.ph.grounded)){this.C.tip(Tr('對戰中不能這樣做'),2);return true;}return false;}
  leaveAsk(){const T=this.T,was=this.st;if(was==='done')return;T.clear();const go=()=>{T.hide();if(this.st==='load')this.waiting();};this.page('mid soft',`<div class="sheet"><h2>${Tr('離開對戰?')}</h2><p>${was==='run'?Tr('現在離開算輸,而且沒有積分。時間不會停。'):Tr('還沒出發,離開不計場數。')}</p><div class="act">${was==='pick'?'':T.b(Tr('繼續'),go,'p')}${T.b(Tr('離開'),()=>{this.live.say({t:'quit'});if(this.st==='run')this.st='gone';else this.back();})}</div></div>`,true);T.esc=was==='pick'?null:go;}
  waiting(){const T=this.T;T.clear();this.page('mid soft vw',`<div class="sheet"><p class="note" role="status">${Tr('等對手準備好')}</p></div>`,true);T.esc=()=>this.leaveAsk();}
  // ---------- what the service says
  hear(m){const T=this.T;if(m.t==='p'){(this.heard||=[]).push(m.s);if(this.away){this.away=false;}return;}
    switch(m.t){case'me':if(m.lost&&this.on){this.back(Tr('斷線太久,這場已經結束。'));return;}this.me=m;if(this.st==='hall'){const a=document.activeElement;if(a?.id==='vn'||a?.id==='vc'){const v=[T.el.querySelector('#vn').value,T.el.querySelector('#vc').value],i=a.id;this.hall();T.el.querySelector('#vn').value=v[0];T.el.querySelector('#vc').value=v[1];T.el.querySelector('#'+i).focus();}else this.hall();}break;
      case'code':this.invite(m.c);break;case'room':this.picking(m);break;case'course':this.load(m);break;case'go':this.go(m);break;
      case'foefin':this.C.tip(Tr`${this.foe.n} 已抵達終點`,3);break;case'away':this.away=true;this.C.tip(Tr('對手斷線了,等 20 秒'),4);break;case'back':this.away=false;break;
      case'res':this.result(m);break;case'off':this.back({left:Tr('對手離開了,這場取消,不計場數。'),load:Tr('有一方太久沒有準備好,這場取消,不計場數。'),old:Tr('邀請碼過期了。')}[m.why]||'');break;
      case'no':if(m.why==='quota'){shut(m.again);this.closed({ok:false,why:'quota',again:m.again});return;}if(m.why==='old'){this.closed({why:'old'});return;}clearInterval(this.iv);this.note={day:Tr('今天的 6 場都玩完了,台灣時間午夜後再來。'),code:Tr('找不到這個邀請碼,可能打錯或過期了。'),full:Tr('現在人太多,請稍後再試。')}[m.why]||'';this.hall();break;
      case'down':if(m.why==='other'){this.back('',{why:'other'});return;}if(this.st){const on=this.on;this.stop();if(on)this.C.leave();this.why();}break;}}
  result(m){clearTimeout(this.et);this.st='done';this.live.room=null;this.me=m.me;const T=this.T,s=m.me,row=i=>m.fin[i]!==null&&m.fin[i]!==undefined?tenth(m.fin[i]):m.d[i]!==null&&m.d[i]!==undefined?Tr`還差 ${far(Math.max(0,m.d[i]-REACH))}`:'–';this.C.ding();if(m.up)this.C.pop(Tr('升級!'),`Lv.${num(s.lv)} ${grade(s.lv)}`);
    T.clear();this.page('mid soft',`<div class="sheet"><h2>${m.w>0?Tr('贏了!'):m.w<0?Tr('輸了'):Tr('平手')}</h2>${m.why==='left'?`<p>${m.w>0?Tr('對手離開了。'):Tr('你離開了對戰。')}</p>`:m.why==='time'?`<p>${Tr('5 分鐘到,比誰離終點近。')}</p>`:m.why==='odd'?`<p>${m.w>0?Tr('對手的抵達時間不合理,這場判你贏。'):Tr('抵達時間不合理,這場判輸。')}</p>`:''}<dl><dt>${esc(mine.n||Tr('我'))}</dt><dd>${row(0)}</dd><dt>${esc(this.foe.n)}</dt><dd>${row(1)}</dd></dl><div class="lvl"><b>Lv.${num(s.lv)}</b><span>${grade(s.lv)}</span><em>${Tr`+${num(m.add)} 分`}</em><div class="bar"><u style="width:${cl((s.pts-s.lo)/(s.hi-s.lo)*100,0,100).toFixed(1)}%"></u></div><small>${Tr`共 ${num(s.pts)} 分`}${SEP}${Tr`今天還能玩 ${num(s.left)} 場`}</small></div><div class="act col">${T.b(Tr('回對戰大廳'),()=>this.back(),'p')}${T.b(Tr('回首頁'),()=>this.home())}</div></div>`,true);T.esc=()=>this.back();}
  // ---------- ways out
  // back to the hall, still connected
  back(note=''){this.clean();this.C.leave();if(this.live.ws&&this.me){this.note=note;this.live.room=null;this.hall();}else this.show(note);}
  home(){this.stop();this.T.home();}
  clean(){clearInterval(this.iv);clearTimeout(this.et);this.run_=(this.run_||0)+1;const on=this.on;this.on=this.away=false;this.st='';this.t0=null;this.heard=null;this.rv.end();this.el.hidden=this.mk.hidden=true;if(on||this.R)this.C.done();this.R=null;}
  // everything over, the line closed
  stop(){this.clean();this.live.end();}
}
