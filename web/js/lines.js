// Reasons to ski a run again. A chain joins jumps, clean carving and trees passed close by into one score that is lost with a fall;
// the featured runs each have three stars, worked out from the run itself: how well, how fast, and something off the beaten line.
import {Tr} from './i18n.js';
import {at} from './path.js';
import {quick,clock,rng} from './jobs.js';
import {isPick} from './picks.js';
import {keep,sums,moved} from './keep.js';
const KEY='skiline',HOLD=4.5,WANT=[0,1200,2000,3000,4000],cl=(x,a,b)=>x<a?a:x>b?b:x;
export class Lines{
  // C: W, ph, run, ok() whether free skiing is going on, pop, ding, key() of the resort
  constructor(C){this.C=C;this.s=keep(KEY,q=>{if(q===undefined)return {};const s=sums(q);return s&&moved(Object.fromEntries(Object.entries(s).map(([k,v])=>[k,v&7])));},(a,b)=>{for(const k in b)a[k]=(a[k]||0)|b[k];return a;});
    const h=document.querySelector('#hud');this.el=document.createElement('div');this.el.id='cb';this.el.hidden=true;this.el.innerHTML='<b></b><span></span><i><u></u></i>';this.gl=document.createElement('ol');this.gl.id='ch';this.gl.hidden=true;h.append(this.el,this.gl);this.reset();}
  reset(){this.n=0;this.p=0;this.t=0;this.free=0;this.last='';this.gone=0;this.el.hidden=true;}
  // ---------- the chain
  add(name,pts){if(!this.C.ok())return;if(name===this.last)pts*=.6;this.last=name;this.n++;this.p+=pts;this.t=HOLD;this.free=5;this.gone=0;this.draw(name);}
  get x(){return Math.min(4,1+.25*(this.n-1));}get sum(){return Math.round(this.p*this.x/10)*10;}
  trick(e){if(e.grind||e.air>.7||e.pts>=170){this.add(e.name,e.pts);if(this.n<2)this.el.hidden=true;/* the first one has its own message */}const r=this.r;if(r&&!e.grind)r.far=Math.max(r.far,e.d);}
  fall(){if(this.n>1){this.el.className='lost';this.el.children[1].textContent=Tr('連段中斷');this.gone=1.6;}this.n=this.p=0;this.t=0;this.near=null;}
  bank(){const v=this.sum;if(this.n>1){this.el.className='kept';this.gone=2.2;if(this.r){this.r.chain=Math.max(this.r.chain,v);this.r.best=Math.max(this.r.best,v);}}else if(this.r)this.r.chain=Math.max(this.r.chain,Math.round(this.p/10)*10);this.n=this.p=0;this.t=0;this.last='';}
  draw(name){const e=this.el;e.hidden=false;e.className='';e.children[0].textContent=this.sum.toLocaleString('en');if(name)e.children[1].textContent=(this.n>1?`×${this.x}  `:'')+name;}
  // ---------- three stars of a featured run
  goals(c){const k=this.C.key(),r=rng(k+c.name),W=this.C.W;let wood=0;const n=22;for(let i=1;i<n;i++)for(const q of[-1,1]){const w=(c.w?c.w[Math.round(i/n*(c.w.length-1))]:12)+10,a=at(c,c.L*i/n,q*w);if(W.R(3,a[0],a[1])>.3&&W.SD(a[0],a[1])<-3)wood++;}
    const fast=quick(c)*1.18,air=c.level>2?18:13,v=[0,45,60,72,78][c.level];return [{t:Tr('滑行評價 75 分以上'),k:'rate'},r()<.6?{t:Tr`${clock(fast)} 以內滑完`,k:'time',v:fast}:{t:Tr`時速衝到 ${v} km/h,不能摔倒`,k:'top',v},wood>n*.4?{t:Tr('鑽進雪道外的樹林,滑滿 100 m'),k:'wood',v:100}:c.max>=30&&r()<.6?{t:Tr`一次飛越 ${air} m`,k:'far',v:air}:{t:Tr`連段拿到 ${WANT[c.level]} 分`,k:'chain',v:WANT[c.level]}];}
  begin(run){this.reset();this.r=null;this.gl.hidden=true;const c=run?.c;if(!c||c.park||c.feat||c.race||c.jump||!this.C.ok())return;this.r={run,chain:0,best:0,far:0,wood:0,top:0,ps:null,on:0,got:0};if(!this.C.stars()||!isPick(this.C.key(),c.name))return;this.id=this.C.key()+'|'+c.name;this.r.G=this.goals(c);this.r.show=16;this.list();}
  list(){const r=this.r,had=this.s[this.id]||0;this.gl.replaceChildren(...r.G.map((g,i)=>{const e=document.createElement('li');e.className=(had|r.got)>>i&1?'on':'';e.append(document.createElement('i'),document.createTextNode(g.t));return e;}));this.gl.hidden=false;this.gl.className='';}
  met(g,r){return g.k==='far'?r.far>=g.v:g.k==='wood'?r.wood>=g.v:g.k==='chain'?r.chain>=g.v:false;}
  step(dt){const C=this.C,ph=C.ph;if(!C.ok()){if(this.n||!this.el.hidden)this.reset();if(!this.gl.hidden)this.gl.hidden=true;return;}
    const r=this.r&&this.r.run===C.run?this.r:null;if(this.r&&!r){this.r=null;this.gl.hidden=true;}
    if(this.gone>0&&(this.gone-=dt)<=0)this.el.hidden=true;
    if(this.n){const carve=ph.grounded&&!ph.rail&&Math.abs(ph.edge)>.32&&ph.skid<2&&ph.speed>7;if(carve&&this.free>0){this.free-=dt;this.p+=32*dt;}else if(ph.grounded)this.t-=dt;if(this.t<=0)this.bank();else if(this.n>1){this.draw();this.el.lastChild.firstChild.style.width=this.t/HOLD*100+'%';}}
    // a trunk within an arm's length, passed at speed and left behind without a touch
    if(this.nr){this.nr.t-=dt;if(ph.crash>0)this.nr=null;else if(this.nr.t<=0){this.add(Tr('貼樹而過'),90);this.nr=null;this.rest=1.1;}}else if((this.rest=(this.rest||0)-dt)<=0&&ph.speed>8.5&&ph.crash<=0){const h=ph.forest?.hit(ph.p[0],ph.p[2],ph.p[1],1.15);if(h)this.nr={t:.35};}
    if(!r||C.run.done)return;if(C.run.on){r.top=Math.max(r.top,ph.speed*3.6);if(ph.grounded&&r.ps!==null&&ph.dist>r.ps&&ph.dist-r.ps<8&&r.G?.[2].k==='wood'){const x=ph.p[0],z=ph.p[2];if(C.W.R(3,x,z)>.25&&C.W.SD(x,z)<-2)r.wood+=ph.dist-r.ps;}r.ps=ph.dist;}
    if(r.G){if(r.show>0&&C.run.on&&(r.show-=dt)<=0)this.gl.className='small';r.G.forEach((g,i)=>{if(!(r.got>>i&1)&&this.met(g,r)){r.got|=1<<i;if(!((this.s[this.id]||0)>>i&1)){C.ding();C.pop(Tr('達成一顆星'),g.t);}this.list();r.show=4;}});}}
  // the run is over. `score`: the marks for style; `whole`: not cut short, gear and difficulty kept. Returns what the result page shows
  end(run,score,whole){const r=this.r;if(!r||r.run!==run)return null;if(this.n)this.bank();this.gl.hidden=true;const o={best:r.best,G:null,fresh:0};if(!r.G)return o;r.G.forEach((g,i)=>{if(g.k==='rate'?whole&&score>=75:g.k==='time'?whole&&run.t<=g.v:g.k==='top'?whole&&!run.crash&&r.top>=g.v:this.met(g,r))r.got|=1<<i;});
    const had=this.s[this.id]||0,now=had|r.got;for(let i=0;i<3;i++)if((now&~had)>>i&1)o.fresh++;if(now!==had){this.s[this.id]=now;try{localStorage.setItem(KEY,JSON.stringify(this.s));}catch{}}o.G=r.G.map((g,i)=>({t:g.t,on:now>>i&1,now:r.got>>i&1,nw:(now&~had)>>i&1}));return o;}
  html(o){return o?.G?`<ol class="goal">${o.G.map(g=>`<li class="${g.nw?'nw':''}"><span class="ss"><i class="${g.on?'on':''}"></i></span><span>${g.t}</span></li>`).join('')}</ol>`:'';}
  stars(k,n){const v=this.s[k+'|'+n]||0;return (v&1)+(v>>1&1)+(v>>2&1);}
  total(k){let t=0;for(const q in this.s)if(!k||q.startsWith(k+'|')){const v=this.s[q];t+=(v&1)+(v>>1&1)+(v>>2&1);}return t;}
}
