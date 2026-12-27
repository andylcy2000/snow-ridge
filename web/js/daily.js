// One run for every day, worked out from the date alone: no server, and the same for everybody. The last days stay open, so nothing is missed.
import {Tr,Nm,LANG} from './i18n.js';
import {PICKS,about} from './picks.js';
import {rng} from './jobs.js';
import {snowLine} from './snow.js';
import {keep,obj,num,MOVED} from './keep.js';
export const SEP={zh:',',en:', ',ja:'、'}[LANG];
const KEY='skiday',BACK=6,cl=(x,a,b)=>x<a?a:x>b?b:x,fmt=t=>{t=Math.round(t*10)/10;return `${t/60|0}:${(t%60).toFixed(1).padStart(4,'0')}`;};
export const clockText=h=>`${h|0}:${String(Math.round(h%1*60)).padStart(2,'0')}`;
// A resort that is added later takes part from its own day on, so that the days before it, and the times skied on them, keep their runs. A new one: add it here with the day after its release
const FROM={catedral:20812,high1:20812,muju:20812,valle:20812,avoriaz:20813,etna:20813,gulmarg:20813,narvik:20813,treble:20813};
const SITES=Object.keys(PICKS).filter(k=>k!=='hehuan').sort(),sites=n=>SITES.filter(k=>!(FROM[k]>n)),shuffled=(c,S)=>{const L=[...S],r=rng(c*7919+101);for(let i=L.length-1;i>0;i--){const j=r()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]];}return L;};
export const today=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5;};
export function dayOf(n){const S=sites(n),N=S.length,c=Math.floor(n/N),i=n-c*N,L=shuffled(c,S);/* no resort on two days running */if(i<2&&shuffled(c-1,S)[N-1]===L[0])[L[0],L[1]]=[L[1],L[0]];
  const k=L[i],r=rng(n*131+7),P=PICKS[k],x=r(),weather=x<.52?'clear':x<.76?'cloud':'snow',hour=r()<.10?18.5:8+Math.round(r()*32)/4,fresh=weather==='snow'?r()<.6:r()<.22,d=new Date(n*864e5);return {i:n,id:d.toISOString().slice(0,10),k,n:P[r()*P.length|0][0],hour,weather,fresh};}
// two results of the same day: the better of each. t, s: time and marks; p: time with the expert difficulty, which has its own forces
const low=(a,b)=>a===undefined?b:b===undefined?a:Math.min(a,b),both=(x,y)=>{const o={r:x.r,s:Math.max(x.s??0,y.s??0)},t=low(x.t,y.t),p=low(x.p,y.p);if(t!==undefined)o.t=t;if(p!==undefined)o.p=p;return o;};
export class Daily{
  constructor(C){this.C=C;this.s=keep(KEY,q=>q===undefined?{}:obj(q)&&Object.values(q).every(d=>obj(d)&&(d.t===undefined||num(d.t))&&(d.s===undefined||num(d.s))&&(d.p===undefined||num(d.p)))?q:undefined,(a,b)=>{for(const k in b){const x=a[k],y=b[k];a[k]=!x||x.r!==y.r&&(y.t??1e9)<(x.t??1e9)?y:x.r!==y.r?x:both(x,y);}return a;});for(const d of Object.values(this.s))if(MOVED[d.r])d.r=MOVED[d.r];}
  get now(){return dayOf(today());}
  // the best time and the best marks of a day are kept side by side
  done(q,t,score,pro){const o=this.of(q)||{},r=q.k+'|'+q.n,n=both({...o,r},pro?{p:t}:{t,s:score||0}),was=pro?o.p:o.t;this.s[q.id]=n;for(const k of Object.keys(this.s).sort().slice(0,-400))delete this.s[k];try{localStorage.setItem(KEY,JSON.stringify(this.s));}catch{}return {t:was===undefined||t<was,s:o};}
  // what is kept for a day, if it was skied on this very run
  of(q){const o=this.s[q.id];return o&&(!o.r||o.r===q.k+'|'+q.n)?o:undefined;}
  best(q){const o=this.of(q);return o?[o.t===undefined?'':Tr`最佳 ${fmt(o.t)}`+(o.s?Tr`,評價 ${o.s}`:''),o.p===undefined?'':Tr`專家 ${fmt(o.p)}`].filter(Boolean).join(SEP):'';}
  date(q){return new Date(q.i*864e5).toLocaleDateString({zh:'zh-TW',en:'en',ja:'ja'}[LANG],{timeZone:'UTC',month:'long',day:'numeric',weekday:'short'});}
  sky(q){return `${clockText(q.hour)}${SEP}${{clear:Tr('晴'),cloud:Tr('多雲'),snow:Tr('降雪'),storm:Tr('大雪')}[q.weather]}${SEP}${snowLine(q)}`;}
  show(){const T=this.C.T,q=this.now;T.clear();const old=[];for(let i=1;i<=BACK;i++)old.push(dayOf(q.i-i));
    T.page('slot daily',`<div class="sheet wide"><p class="dd">${this.date(q)}</p><h2>${Nm(q.n)}</h2><p class="pl">${this.C.name(q.k)}</p><p>${about(q.k,q.n)||''}</p><p class="note">${this.sky(q)}${this.best(q)?`<br><b>${this.best(q)}</b>`:''}</p><div class="act">${T.b(this.best(q)?Tr('再滑一次'):Tr('開始滑行'),()=>this.go(q),'p')}${T.b(Tr('回首頁'),()=>T.home())}</div>
      <h3>${Tr('前幾天的雪道')}</h3><p>${Tr('每天換一條。過去六天的都還能滑,沒滑到也不會少什麼。')}</p><ul class="jobs">${old.map(o=>`<li>${T.b(`<b>${Nm(o.n)}</b><em>${this.best(o)}</em><span>${this.date(o)}${SEP}${this.C.name(o.k)}</span>`,()=>this.go(o))}</li>`).join('')}</ul></div>`);}
  go(q){return this.C.go(q);}
}
