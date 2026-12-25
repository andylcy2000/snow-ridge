// The rules of the two-player races: who meets whom, what is skied, who has won, what it is worth.
// It knows nothing of Cloudflare (index.js does), so that the same code can be tried out in any browser.
// H, the host: now(), rand(), send(id,text), shut(id,why), mark(id,data), alarm(at|null), get(player), put(player,record), keep(code,room|null)
import {ROUTES} from './routes.js';
export const PROTO=1,DAILY=6,LIMIT=300000,POLL=8000,WAIT=64000;
const PICK=16000,LOAD=90000,LEAD=6000,GRACE=2500,AWAY=20000,HOST=600000,ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
// the free allowance of a day (100,000 requests, 20 messages count as one; 100,000 rows written): no new race once this much is used, so that those under way can end
const REQ=90000,ROWS=88000;
const cl=(x,a,b)=>x<a?a:x>b?b:x,num=Number.isFinite;
// points only grow; level n needs 50, 150, 300, 500 ...
export const level=p=>Math.floor((1+Math.sqrt(1+p/6.25))/2),need=n=>25*n*(n-1);
export const name=s=>[...String(s??'').normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}<>&"'`\\]/gu,'').replace(/\s+/g,' ').trim()].slice(0,12).join('');
// a day of play begins at midnight in Taiwan, for everybody
export const dayOf=t=>Math.floor((t+288e5)/864e5);
export class Arena{
  constructor(H,rooms=[],conns=[]){this.H=H;this.R=new Map(rooms.map(r=>[r.c,r]));this.C=new Map(conns);this.Q=new Map();this.B=new Map();this.U=H.get('#use')||{day:0,n:0,w:0};this.u0=this.U.n;}
  // what was used since midnight UTC, when Cloudflare starts counting again
  use(n,w=0){const t=Math.floor(this.H.now()/864e5),U=this.U;if(U.day!==t){U.day=t;U.n=U.w=this.u0=0;}U.n+=n;U.w+=w;if(U.n-this.u0>60||U.n<this.u0){this.u0=U.n;U.w++;this.H.put('#use',U);}}
  get full(){this.use(0);return this.U.n>REQ||this.U.w>ROWS;}
  // asked by the start page
  state(){this.use(2);return {ok:!this.full,again:(Math.floor(this.H.now()/864e5)+1)*864e5};}
  say(id,m){if(id)this.H.send(id,JSON.stringify(m));}
  mark(id){this.H.mark(id,this.C.get(id));}
  save(r){this.use(0,2);this.H.keep(r.c,this.R.has(r.c)?r:null);this.arm();}
  arm(){let a=null;for(const r of this.R.values())if(a===null||r.dl<a)a=r.dl;if(a!==this.al)this.H.alarm(this.al=a);}
  rec(p){const q=this.H.get(p)||{n:'',pts:0,w:0,l:0,d:0,day:0,c:0},t=dayOf(this.H.now());if(q.day!==t){q.day=t;q.c=0;}return q;}
  card(q){const v=level(q.pts);return {n:q.n,pts:q.pts,lv:v,lo:need(v),hi:need(v+1),w:q.w,l:q.l,d:q.d,left:Math.max(0,DAILY-q.c)};}
  // ---------- what comes in. `p` is the player, worked out by the host from the secret of the browser
  text(id,s){this.use(.05);const c=this.C.get(id);if(typeof s!=='string'||s.length>600)return;
    // no more than the game itself ever sends: the free allowance belongs to everybody
    const t=this.H.now(),b=this.B.get(id)||{n:20,t,x:0};b.n=Math.min(20,b.n+(t-b.t)*.005);b.t=t;this.B.set(id,b);if(b.n<1){if(++b.x>100)this.H.shut(id,'flood');return;}b.n--;
    if(!c)return;
    if(s[0]==='p'){const r=c.r&&this.R.get(c.r);if(r&&(r.ph==='run'||r.ph==='load'))this.H.send(r.P[1-c.s].id,s);return;}
    let m;try{m=JSON.parse(s);}catch{return;}if(!m||typeof m!=='object')return;const f={k:this.clock,find:this.find,host:this.host,join:this.join,site:this.site,ready:this.ready,fin:this.fin,end:this.end,quit:this.quit,name:this.named}[m.t];if(f)f.call(this,id,c,m);}
  hello(id,p,m){this.use(2,1);if(m.v!==PROTO){this.say(id,{t:'no',why:'old'});return;}
    for(const [o,c] of [...this.C])if(c.p===p&&o!==id){const r=c.r&&this.R.get(c.r),back=r&&m.rm===r.c;if(back){this.C.delete(o);r.P[c.s].id=null;}else this.gone(o);this.H.shut(o,'other');}
    const q=this.rec(p);q.n=name(m.n)||q.n||'Skier';this.H.put(p,q);const c={p,g:m.g==='board'?'board':'ski',r:null,s:0};this.C.set(id,c);
    const r=m.rm&&this.R.get(m.rm),s=r?r.P.findIndex(x=>x.p===p):-1;
    if(s>=0&&(r.ph==='run'||r.ph==='load')){c.r=r.c;c.s=s;const x=r.P[s];x.id=id;delete x.away;r.dl=this.due(r);this.save(r);this.say(r.P[1-s].id,{t:'back'});this.say(id,{t:'still',s:this.H.now()});}
    else this.say(id,{t:'me',...this.card(q),lost:!!m.rm});this.mark(id);}
  named(id,c,m){const n=name(m.n);if(!n||c.r)return;const q=this.rec(c.p);if(q.n===n)return;q.n=n;this.use(0,1);this.H.put(c.p,q);}
  clock(id,c,m){this.say(id,{t:'k',c:m.c,s:this.H.now()});}
  may(id,c){if(c.r)return false;if(this.full){this.say(id,{t:'no',why:'quota',again:this.state().again});return false;}if(this.rec(c.p).c>=DAILY){this.say(id,{t:'no',why:'day'});return false;}return true;}
  // ---------- meeting
  find(id,c){if(!this.may(id,c))return;const t=this.H.now();for(const [k,q] of this.Q)if(t-q.t>POLL*1.5||!this.C.has(q.id)||this.C.get(q.id).r)this.Q.delete(k);
    const o=[...this.Q].find(([k])=>k!==c.p);if(!o){this.Q.set(c.p,{id,t});this.say(id,{t:'wait'});return;}this.Q.delete(o[0]);this.Q.delete(c.p);const r=this.open('r',o[1].id);this.enter(r,id);}
  code(){for(;;){let s='';for(let i=0;i<6;i++)s+=ABC[this.H.rand()*ABC.length|0];if(!this.R.has(s))return s;}}
  open(kind,id){const c=this.C.get(id),r={c:this.code(),kind,ph:'wait',P:[],dl:this.H.now()+HOST};this.R.set(r.c,r);this.seat(r,id,c);return r;}
  seat(r,id,c){const q=this.rec(c.p);c.r=r.c;c.s=r.P.length;r.P.push({p:c.p,id,n:q.n,pts:q.pts,g:c.g});this.mark(id);}
  host(id,c){if(!this.may(id,c))return;if(this.R.size>400){this.say(id,{t:'no',why:'full'});return;}this.Q.delete(c.p);const r=this.open('i',id);this.save(r);this.say(id,{t:'code',c:r.c});}
  join(id,c,m){if(!this.may(id,c))return;const r=this.R.get(String(m.c||'').toUpperCase());if(!r||r.kind!=='i'||r.ph!=='wait'||r.P[0].p===c.p){this.say(id,{t:'no',why:'code'});return;}this.Q.delete(c.p);this.enter(r,id);}
  enter(r,id){this.seat(r,id,this.C.get(id));const K=Object.keys(ROUTES),L=[];while(L.length<3){const k=K[this.H.rand()*K.length|0];if(!L.includes(k))L.push(k);}r.sites=L;r.ph='pick';r.dl=this.H.now()+PICK;
    r.P.forEach((x,i)=>{const o=r.P[1-i];this.say(x.id,{t:'room',c:r.c,you:i,foe:{n:o.n,lv:level(o.pts),g:o.g},sites:L,in:PICK-1000});});this.save(r);}
  // ---------- choosing where: each names one of the three; when they differ, chance decides between the two
  site(id,c,m){const r=this.R.get(c.r);if(!r||r.ph!=='pick'||!(m.i>=0&&m.i<3))return;r.P[c.s].site=m.i|0;if(r.P.every(x=>x.site!==undefined))this.chosen(r);else this.save(r);}
  chosen(r){const W=r.P.map(x=>x.site).filter(x=>x!==undefined),i=W.length?W[this.H.rand()*W.length|0]:this.H.rand()*3|0,k=r.sites[i],R=()=>this.H.rand(),x=R(),w=x<.5?'clear':x<.76?'cloud':x<.95?'snow':'storm';
    r.k=k;r.n=R()*ROUTES[k].length|0;r.ph='load';r.dl=this.H.now()+LOAD;const h=R()<.12?18.5:8+Math.round(R()*32)/4,f=w==='snow'||w==='storm'?R()<.6:R()<.22;
    for(const p of r.P)this.say(p.id,{t:'course',k,n:r.n,h,w,f,both:W.length===2&&W[0]===W[1]});this.save(r);}
  ready(id,c){const r=this.R.get(c.r);if(!r||r.ph!=='load')return;r.P[c.s].ok=1;if(!r.P.every(x=>x.ok)){this.save(r);return;}
    r.ph='run';r.at=this.H.now()+LEAD;r.dl=this.due(r);for(const x of r.P){const q=this.rec(x.p);q.c++;this.use(0,1);this.H.put(x.p,q);}for(const x of r.P)this.say(x.id,{t:'go',at:r.at,lim:LIMIT});this.save(r);}
  // when to look at a race again if nothing is heard
  due(r){let d=r.ph==='run'?r.at+LIMIT+5000:r.dl;for(const x of r.P){if(x.away)d=Math.min(d,x.away+AWAY);if(x.fin!==undefined)d=Math.min(d,x.got+GRACE);}return d;}
  // ---------- the end. Times come from the two computers; one that cannot be true is replaced by the clock here
  fin(id,c,m){const r=this.R.get(c.r),x=r?.P[c.s];if(!r||r.ph!=='run'||x.fin!==undefined)return;const t=this.H.now()-r.at,d=ROUTES[r.k][r.n];if(t<d/42*1000){this.over(r,1-c.s,'odd');return;}x.fin=num(m.ms)&&m.ms<=t+500&&m.ms>=t-4000?Math.round(m.ms):t;x.got=this.H.now();
    if(r.P.every(q=>q.fin!==undefined)){this.settle(r);return;}this.say(r.P[1-c.s].id,{t:'foefin',ms:x.fin});r.dl=this.due(r);this.save(r);}
  end(id,c,m){const r=this.R.get(c.r),x=r?.P[c.s];if(!r||r.ph!=='run'||!num(m.d)||this.H.now()<r.at+LIMIT-3000)return;x.end=cl(m.d,0,9999);if(r.P.every(q=>q.end!==undefined||q.fin!==undefined))this.settle(r);else this.save(r);}
  settle(r){const [a,b]=r.P;let w=-1;if(a.fin!==undefined||b.fin!==undefined){const A=a.fin??1e9,B=b.fin??1e9;w=Math.abs(A-B)<10?-1:A<B?0:1;}else{const A=a.end??1e5,B=b.end??1e5;w=Math.abs(A-B)<1?-1:A<B?0:1;}this.over(r,w,a.fin===undefined&&b.fin===undefined?'time':'');}
  over(r,w,why){const L=r.P.map(x=>level(x.pts));this.R.delete(r.c);this.save(r);r.P.forEach((x,i)=>{const q=this.rec(x.p),left=why==='left'&&i!==w,odd=why==='odd'&&i!==w,g=w<0?15:i===w?30+cl((L[1-i]-L[i])*3,0,15):left||odd?0:10;q.pts+=g;w<0?q.d++:i===w?q.w++:q.l++;this.H.put(x.p,q);
      this.free(x);this.say(x.id,{t:'res',w:w<0?0:i===w?1:-1,why,add:g,up:level(q.pts)>L[i],me:this.card(q),fin:[x.fin??null,r.P[1-i].fin??null],d:[x.end??null,r.P[1-i].end??null]});});}
  free(x){const c=x.id&&this.C.get(x.id);if(c){c.r=null;this.mark(x.id);}}
  // nothing was skied yet: nobody wins, and it does not count
  off(r,why){this.R.delete(r.c);this.save(r);for(const x of r.P){this.free(x);this.say(x.id,{t:'off',why});}}
  // ---------- leaving
  quit(id,c){this.Q.delete(c.p);const r=c.r&&this.R.get(c.r);if(!r){c.r=null;return;}if(r.ph==='run')this.over(r,1-c.s,'left');else{const x=r.P[c.s];this.free(x);x.id=null;this.off(r,'left');}}
  gone(id){const c=this.C.get(id);this.C.delete(id);this.B.delete(id);if(!c)return;if(this.Q.get(c.p)?.id===id)this.Q.delete(c.p);const r=c.r&&this.R.get(c.r);if(!r||r.P[c.s].id!==id)return;const x=r.P[c.s];x.id=null;
    if(r.ph==='run'||r.ph==='load'){x.away=this.H.now();r.dl=this.due(r)<r.dl?this.due(r):r.dl;this.save(r);this.say(r.P[1-c.s].id,{t:'away'});}else this.off(r,'left');}
  tick(){this.use(1,1);const t=this.H.now();this.al=undefined;for(const r of [...this.R.values()]){if(r.dl>t+20)continue;
      if(r.ph==='pick')this.chosen(r);else if(r.ph==='run'){const a=r.P.findIndex(x=>x.away&&t>=x.away+AWAY-50);if(a>=0&&r.P[a].fin===undefined&&!(r.P[1-a].away))this.over(r,1-a,'left');else if(t>=this.due(r)-50)this.settle(r);else r.dl=this.due(r);}else this.off(r,r.ph==='wait'?'old':r.P.some(x=>x.away)?'left':'load');}this.arm();}
}
