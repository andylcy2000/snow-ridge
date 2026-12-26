// The work the player does in story mode. Each class starts its task on the hill, follows it and hands a result to the story (tale.js).
import * as THREE from 'three';
import {Tr,Nm} from './i18n.js';
import {at} from './path.js';
import {lying} from './vehicle.js';
import {BARS} from './ruyi.js';
import {HEATS} from './race.js';
import {OLY} from './oly.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),cl=(x,a,b)=>x<a?a:x>b?b:x;
export const plain=c=>!(c.jump||c.race||c.park||c.feat);
export const clock=t=>{t=Math.round(t*10)/10;return `${t/60|0}:${(t%60).toFixed(1).padStart(4,'0')}`;};
const mmss=t=>`${Math.max(0,t)/60|0}:${String(Math.floor(Math.max(0,t)%60)).padStart(2,'0')}`;
export function rng(str){let h=2166136261;for(const c of String(str))h=Math.imul(h^c.codePointAt(0),16777619);return ()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
// the time a sound skier needs: gentle runs are slower, long steep ones faster
export function par(c){const g=(c.top-c.bot)/c.len,v=[0,10.2,12.4,13.2,12.6][c.level]*cl(.62+g*2.3,.72,1.06);return c.L/v+4;}
// what a good, clean run takes; `par` is generous, most of all on gentle runs
export const quick=c=>par(c)*[0,.64,.80,.90,.92][c.level];
// How the player usually does against the reference of an event (times: 1 = reference, less is faster; otherwise points). Opponents are never weaker than
// their class (`base`), and they are measured against a strong player's own form, so that a race stays a race. K: average of the field against that form
export const form=(s,k)=>s.form?.[k];
export function learn(s,k,v){if(!Number.isFinite(v))return;const f=s.form||={},T=k==='trial'||k==='race',q=x=>T&&x!==undefined?Math.max(.7,x):x/* nobody is that much faster: such a time says nothing */,o=q(f[k]);v=q(v);f[k]=o===undefined?v:o*.6+v*.4;}
export const level=(s,k,base,K,low=true)=>{const f=form(s,k);return f===undefined?base:low?Math.max(.74*base,Math.min(base,f*K)):Math.max(base,f*K);};
// ---------- the other competitors: invented names, results spread around the level of the event
const NAT=[['JPN',['Moritani','Kagehara','Ishiduka','Tomizaka','Hanamiya']],['SUI',['Zurwerra','Ambühler','Gredigen']],['AUT',['Kirchtaler','Pfandler','Hochreut']],['ITA',['Valserena','Dolmetti','Roccadora']],['FRA',['Montclaret','Belleval','Chamorin']],['NOR',['Fjellvang','Strandheim','Nordbakk']],['USA',['Hartwick','Callowell','Brinfield']],['CAN',['Tremont','Whitlow','Lacroisse']],['SWE',['Björkdal','Lindhage']],['SLO',['Kovarnik','Planinsek']],['KOR',['Seo M.','Han D.','Yoon S.']],['CHN',['Lu C.','Shen H.','Wei Q.']],['GER',['Oberwaldt','Schneeberg']],['FIN',['Koskivaara','Lumela']]];
export function field(n,mean,sd,r,home){const L=[],P=NAT.flatMap(([c,q])=>q.map(k=>[k,c])).filter(p=>!home||p[1]==='JPN'||p[1]==='KOR'||p[1]==='CHN'||r()<.35);while(L.length<n&&P.length){const [k,c]=P.splice(r()*P.length|0,1)[0],i=/ /.test(k)?'':'ABCDEFGHIKLMNORSTV'[r()*18|0]+'. ';const g=(r()+r()+r()+r()-2)/.577;L.push({n:i+k,c,v:mean+sd*g});}return L;}
// rows of the board: everybody near the top plus the player
export function table(F,v,low,me){const A=[...F.map(f=>({...f})),{n:me,c:'TPE',v,me:1}].sort((a,b)=>low?a.v-b.v:b.v-a.v);A.forEach((a,i)=>a.r=i+1);const m=A.find(a=>a.me);return {rank:m.r,n:A.length,rows:A.filter(a=>a.r<=(m.r>10?8:10)||a.me||Math.abs(a.r-m.r)===1&&m.r>10)};}
const rows=(...a)=>a.filter(Boolean);
export class Job{
  constructor(T,o){this.T=T;this.C=T.C;this.o=o;this.t=0;this.r=rng(o.id||o.k);this.sc=[];}
  get W(){return this.C.W;}get ph(){return this.C.ph;}
  key(){return this.o.r;}
  cond(){const q=this.r();return {hour:[8,9.5,11,13.5,15][this.r()*5|0],weather:q<.6?'clear':q<.82?'cloud':q<.95?'snow':'storm'};}
  // runs of a given level; named, of a sensible length, and never the same one twice in a row
  choose(lv,n=1,min=500,max=2600,not=[]){const A=this.W.meta.courses.filter(c=>plain(c)&&c.len>=250&&!not.includes(c)),D=(c)=>Math.abs(c.level-lv)*3+(c.len<min?(min-c.len)/250:0)+(c.len>max?(c.len-max)/900:0)+(/未命名/.test(c.name)?1.2:0)+this.r()*1.6;return A.map(c=>[D(c),c]).sort((a,b)=>a[0]-b[0]).slice(0,n).map(a=>a[1]);}
  ride(c){this.C.pick(c);this.C.start();}
  person(k){return this.C.guest(k);}
  step(){}hud(){return null;}stop(){}
  // the reference time of a run; the training squad is held to a faster one
  base(c){return par(c)*(this.o.k==='run'&&!this.o.side&&!this.o.cold&&this.T.g?.s.car==='ath'?.92:1);}
  // 0..1 for one ordinary run
  mark(r){if(!this.o.easy&&!this.o.patrol&&!r.crash)learn(this.T.g.s,'trial',r.t/quick(r.c));const p=this.base(r.c),q=cl((1.62-r.t/p)/.72,0,1);return {name:Nm(r.c.name),t:r.t,crash:r.crash,rs:r.rs||0,score:cl(.62*q+.38-.13*r.crash-.10*(r.rs||0),0,1),par:p};}
  avg(){return this.sc.reduce((a,b)=>a+b.score,0)/Math.max(1,this.sc.length);}
}
// ---------- several ordinary runs, one after another
export class Runs extends Job{
  begin(){const o=this.o;if(!this.L){if(o.first)this.L=(this.T.g.s.first.runs||[]).map(n=>this.W.meta.courses.find(c=>c.name===n)).filter(Boolean);if(!this.L?.length)this.L=o.easy?this.choose(1,1,700,2200):o.patrol?this.choose(o.lv||3,1,800,3200):o.demo?[...this.choose(1,1),...this.choose(2,1)]:[1,2,3].reduce((a,l)=>[...a,...this.choose(l,1,500,2600,a)],[]);}this.i=0;this.go();}
  cond(){return this.o.patrol?{hour:7.5,weather:'snow'}:super.cond();}
  go(){const c=this.L[this.i];this.ride(c);this.lim=this.o.patrol?par(c)*1.45:0;const n=this.L.length;this.C.pop(Nm(c.name),n>1?Tr`第 ${this.i+1} 條,共 ${n} 條`:this.o.easy?Tr('時速不要超過 45,也不要摔倒'):Tr`${c.len} m`);}
  hud(){const r=this.C.run,n=this.L.length;return this.o.patrol?{s:Tr`開放前剩下 ${mmss(this.lim-(r?.t||0))}`}:this.o.easy?{s:Tr`最高時速 ${Math.round(this.top||0)} km/h,上限 45`}:{s:Tr`第 ${this.i+1} / ${n} 條`+(r?Tr`,基準時間 ${mmss(this.base(r.c))}`:'')};}
  step(){if(this.o.easy)this.top=Math.max(this.top||0,this.ph.grounded?this.ph.speed*3.6:0);}
  ended(k,r){if(k!=='run')return;const m=this.mark(r);if(this.o.easy)m.score=cl(1-.3*r.crash-.15*(r.rs||0)-Math.max(0,(this.top-45)/40),0,1);if(this.lim)m.score=r.t<=this.lim?cl(.72+.28*(1-r.t/this.lim)/.35-.12*r.crash,0,1):.3;this.sc.push(m);this.T.ran?.(this,m);
    const last=this.i+1>=this.L.length,line=m=>[m.name,`${clock(m.t)}${m.crash?Tr`  摔倒 ${m.crash} 次`:''}  ${Math.round(m.score*100)}`];
    if(last){this.T.finish(this,{score:this.avg(),crash:this.sc.some(m=>m.crash),lines:this.sc.map(line)});return;}
    this.T.card({h:Tr`${m.name} 完成`,big:clock(m.t),rows:rows([Tr('基準時間'),clock(m.par)],[Tr('摔倒'),Tr`${m.crash} 次`],[Tr('這一趟的分數'),Math.round(m.score*100)]),b:[[Tr`前往下一條:${Nm(this.L[this.i+1].name)}`,()=>{this.i++;this.go();}]]});}
}
// ---------- the first test: three runs, easy to hard. Continues with the next run after the page was closed
export class Test extends Runs{
  cond(){return {hour:9.5,weather:'clear'};}
  begin(){const f=this.T.g.s.first,A=this.W.meta.courses;if(!f.runs?.length){const L=[];for(const l of[1,2,3]){const q=this.choose(l,4,550,2000,L).sort((a,b)=>a.max-b.max);L.push(q[0]);}L.sort((a,b)=>a.level-b.level||a.max-b.max);f.runs=L.map(c=>c.name);f.sc=[];}this.L=f.runs.map(n=>A.find(c=>c.name===n)).filter(Boolean);this.sc=[...(f.sc||[])];this.i=Math.min(this.sc.length,this.L.length-1);this.T.save();this.go();}
}
// ---------- competitions
class Contest extends Job{
  cond(){return {hour:[9.5,10.5,13][this.r()*3|0],weather:this.r()<.75?'clear':'cloud'};}
  // after a round: show it, then the next round or the final board
  round(txt,big,rw,again){const n=this.N,i=++this.i;if(i>=n){this.close();return;}this.T.card({h:Tr`第 ${i} 輪完成`,big,rows:rw,b:[[Tr`開始第 ${i+1} 輪`,again]]});}
  rivals(mean,sd){const o=this.o;return field(o.tier>=4?29:o.tier===3?25:o.tier===2?19:13,mean,sd,this.r,o.tier<2);}
  get tier(){return this.o.tier||1;}get s_(){return this.T.g.s;}
  // for somebody who races for a living the field is closer: clearly so in the first races after the test, less and less in the big ones, which are hard as they are
  get up(){return this.s_.car==='ath'&&!this.o.side?[0,.06,.04,.01,0][this.tier]:0;}
  // average of the field: times (less is better) or points
  mean(k,B,K,low=true,w=1){const t=this.tier,u=this.up*w;return low?level(this.s_,k,B[t]-u/3,K[t]-u):level(this.s_,k,B[t]*(1+u/3),K[t]+u,false);}
  board(v,low,F,fmt,lines){const T=table(F,v,low,this.T.me());this.T.finish(this,{score:cl(1.04-(T.rank-1)/(T.n*.72),0,1),rank:T.rank,n:T.n,crash:this.fell,table:T.rows.map(q=>({...q,v:fmt(q.v)})),lines});}
}
export class Trial extends Contest{
  begin(){this.N=this.o.tier>=3?2:1;this.i=0;this.c=this.choose(this.o.lv||2,1,900,2800)[0];this.sum=0;const b=quick(this.c)*this.N;/* the field is drawn before the start: the time to beat is the real one */this.F=this.rivals(b*this.mean('trial',[0,1.22,1.14,1.08,1.03],[0,1.12,1.10,1.08,1.07]),b*.05);this.go();}
  go(){this.ride(this.c);this.C.pop(Nm(this.c.name),this.N>1?Tr`第 ${this.i+1} 輪,共 ${this.N} 輪`:Tr('一趟定名次'));}
  hud(){return {s:(this.N>1?Tr`第 ${this.i+1} / ${this.N} 輪  `:'')+Tr`目前最快 ${clock(this.best())}`};}
  best(){return Math.min(...this.F.map(f=>f.v))/this.N;}
  ended(k,r){if(k!=='run')return;this.sum+=r.t;this.fell||=r.crash>0;(this.ln||=[]).push([Tr`第 ${this.i+1} 輪`,clock(r.t)+(r.crash?Tr`  摔倒 ${r.crash} 次`:'')]);this.round('',clock(r.t),[[Tr('摔倒'),Tr`${r.crash} 次`]],()=>this.go());}
  close(){learn(this.s_,'trial',this.sum/(quick(this.c)*this.N));this.board(this.sum,true,this.F,clock,this.ln);}
}
export class Race extends Contest{
  key(){return this.o.r==='chongli'?'race':'race@'+this.o.r;}
  begin(){this.N=2;this.i=0;this.sum=0;this.ln=[];this.gs=this.r()<.5;this.go();}
  go(){this.C.spot(this.gs?2:this.i);this.C.start();this.C.pop(HEATS[this.gs?2:this.i].n,Tr`第 ${this.i+1} 輪,共 ${this.N} 輪`);}
  hud(){return {s:Tr`第 ${this.i+1} / ${this.N} 輪`+(this.i?Tr`,前一輪 ${clock(this.sum)}`:'')};}
  ended(k,d){if(k!=='race')return;this.sum+=d.T;this.F=d.F;this.fell||=d.crash>0;this.ln.push([Tr`第 ${this.i+1} 輪`,clock(d.T)+(d.miss?Tr`(漏 ${d.miss} 支)`:'')]);this.round('',clock(d.T),[[Tr('漏門'),d.miss]],()=>this.go());}
  close(){const b=this.F/(this.gs?14.2:13.3)*2,F=this.rivals(b*this.mean('race',[0,1.25,1.20,1.12,1.07],[0,1.12,1.10,1.08,1.07]),b*.05);learn(this.s_,'race',this.sum/b);this.board(this.sum,true,F,clock,this.ln);}
  // the one in the other lane is among the best of the field (m/s, a little is lost at the start)
  foeV(){return Math.min(16.2,13.3/this.mean('race',[0,1.12,1.06,1,.96],[0,1.03,1.01,1,.985],true,.35)+.45);}
}
export class Leap extends Contest{
  key(){return this.o.r==='chongli'?'jump':'jump@'+this.o.r;}
  begin(){this.N=2;this.i=0;this.sum=0;this.ln=[];this.b=this.o.tier>=3?0:2;this.go();}
  go(){this.C.spot(this.b);this.C.start();this.C.pop(BARS[this.b].n,Tr`第 ${this.i+1} 輪,共 ${this.N} 輪`);}
  hud(){return {s:Tr`第 ${this.i+1} / ${this.N} 輪`+(this.i?Tr`,累計 ${this.sum.toFixed(1)} 分`:'')};}
  ended(k,j){if(k!=='jump')return;this.sum+=j.pts;this.fell||=!!j.bad;this.ln.push([Tr`第 ${this.i+1} 輪`,`${j.d.toFixed(1)} m  ${j.pts.toFixed(1)}`]);this.round('',`${j.d.toFixed(1)} m`,[[Tr('得分'),j.pts.toFixed(1)],[Tr('落地'),j.bad?Tr('摔倒'):Tr('站穩')]],()=>this.go());}
  close(){const F=this.rivals(2*this.mean('jump',[0,87,99,111,120],[0,.86,.88,.90,.91],false),18);learn(this.s_,'jump',this.sum/2);this.board(this.sum,false,F,v=>Math.max(20,v).toFixed(1),this.ln);}
}
export class Free extends Contest{
  key(){return this.o.r==='chongli'?'oly':'oly@'+this.o.r;}
  begin(){this.N=2;this.i=0;this.bst=0;this.ln=[];this.e=this.r()*3|0;this.go();}
  go(){this.C.spot(this.e);this.C.start();this.C.pop(OLY[this.e].n,Tr`第 ${this.i+1} 輪,共 ${this.N} 輪`);}
  hud(){return {s:Tr`第 ${this.i+1} / ${this.N} 輪,取較佳的一輪`+(this.i?Tr`(目前 ${this.bst.toFixed(1)} 分)`:'')};}
  // judges: air for all three, time and calm for the moguls; falls cost a lot
  judge(r){const f=1-Math.exp(-r.pts/[520,1150,600][this.e]),t=cl(1.7-r.t/([250,560,130][this.e]/[7,12,8][this.e]),0,1);return cl(100*(this.e===0?.52+.22*f+.26*t:this.e===1?.16+.84*f:.2+.8*f)-17*r.crash-11*(r.rs||0),3,99);}
  ended(k,r){if(k!=='run')return;const p=this.judge(r);this.bst=Math.max(this.bst,p);this.fell||=r.crash>0;this.ln.push([Tr`第 ${this.i+1} 輪`,p.toFixed(1)+(r.crash?Tr`  摔倒 ${r.crash} 次`:'')]);this.round('',p.toFixed(1),[[Tr('空中得分'),r.pts],[Tr('摔倒'),Tr`${r.crash} 次`]],()=>this.go());}
  close(){const F=this.rivals(this.mean('oly',[0,54,62,71,77],[0,.82,.85,.87,.88],false),8).map(f=>({...f,v:cl(f.v,8,98.5)}));learn(this.s_,'oly',this.bst);this.board(this.bst,false,F,v=>v.toFixed(1),this.ln);}
}
// ---------- 5 minutes with a student
export class Coach extends Job{
  begin(){this.lv=this.o.race?2:1;this.left=300;this.in_=0;this.all=0;this.falls=0;this.help=0;this.own=0;this.seq=[...this.choose(this.lv,3,900,3400)];this.i=0;this.next(true);}
  next(first){const c=this.seq[this.i%this.seq.length];this.i++;if(!first)this.C.fade();this.ride(c);this.C.crowd(3);const n=this.n=this.person(this.o.race?'pupil2':'pupil');Object.assign(n,{c,s:12,v:0,lam:this.o.race?46:34,off:0,ph:1,hold:1,down:0});this.st='ski';this.fall=first?38:22;this.u=0;this.C.pop(Nm(c.name),first?Tr('跟著學員,保持 5 到 35 公尺'):Tr('搭纜車回到山上,繼續練習'));}
  dist(){const p=this.n.p||at(this.n.c,this.n.s);return Math.hypot(p[0]-this.ph.p[0],p[1]-this.ph.p[2]);}
  step(dt){const n=this.n,d=this.dist();if(this.C.run?.crash>this.own_)this.own+=this.C.run.crash-this.own_;this.own_=this.C.run?.crash||0;if(this.st==='ski'){this.left-=dt;this.all+=dt;if(d<=38&&d>1.5)this.in_+=dt;const g=n.p?this.W.sample(n.p[0],n.p[1],[0,0,0]):[0,0,0],sl=Math.hypot(g[1],g[2]);let v=(this.o.race?11.2:6.9)*cl(.75+sl*1.3,.75,1.12);if(d>48)v*=.45;if(d>90)v=1.2;n.v+=(v-n.v)*(1-Math.exp(-dt*.7));this.fall-=dt;
      if(this.fall<=0&&n.s<n.c.L-90&&d<75){this.st='down';n.down=1;n.v=0;this.falls++;this.u=0;this.w=0;this.C.snd.hit(.4,80);this.C.pop(Tr('學員跌倒了'),Tr('滑到旁邊停下來,把學員扶起來'));}
      else if(n.s>n.c.L-14&&this.left>0){this.next();return;}}
    else{this.u+=dt;const near=d<7&&this.ph.speed<2.2&&this.ph.crash<=0;this.w=near?this.w+dt:Math.max(0,this.w-dt);if(this.w>1.6||this.u>75){if(this.u<=75)this.help+=cl(1.35-this.u/40,.35,1);n.down=0;this.st='ski';this.fall=34+this.r()*38;if(this.u<=75)this.C.pop(Tr('扶起來了'),Tr('繼續跟上'));}}
    if(this.left<=0&&this.st==='ski'){const k=this.in_/Math.max(1,this.all),h=this.falls?this.help/this.falls:1;this.T.finish(this,{score:cl(.62*k+.38*h-.06*this.own,0,1),lines:rows([Tr('跟上的時間'),Math.round(k*100)+'%'],[Tr('扶起學員'),Tr`${Math.round(this.help>0?this.falls:0)} 次`],[Tr('自己摔倒'),Tr`${this.own} 次`])});}}
  hud(){const d=this.dist();return {s:this.st==='down'?(d<7?Tr('停穩,扶學員起來'):Tr`學員跌倒,距離 ${Math.round(d)} m`):Tr`剩下 ${mmss(this.left)}  距離學員 ${Math.round(d)} m`+(d>38?Tr('(太遠了)'):''),p:1-this.left/300,at:this.st==='down'||d>16?this.n:null,go:Tr('學員'),bad:d>38};}
  ended(){return true;}
  stop(){this.C.noGuest();}
}
// ---------- somebody is somewhere along the run, off to the side: only the distance is known
export class Find extends Job{
  cond(){return this.o.cold?{hour:9,weather:'snow'}:{hour:this.o.what==='kid'?16.8:10,weather:this.o.what==='kid'?this.r()<.35?'storm':'snow':'cloud'};}
  begin(){const c=this.o.cold?this.W.meta.courses.find(c=>plain(c)&&c.name===this.W.meta.courses.filter(plain).map(c=>c).sort((a,b)=>(a.len<900)-(b.len<900)||b.level-a.level)[0].name):this.choose(2,1,1300,3400)[0];this.c=c;this.N=this.o.cold?3:2;this.k=0;this.lim=this.o.cold?540:480;this.ride(c);this.C.crowd(0);this.P=[];const n=this.N;for(let i=0;i<n;i++){let P=null;for(let t=0;t<90&&!P;t++){const s=c.L*((i+.45+.45*this.r())/n)*.94,q=(this.r()<.5?-1:1)*(11+this.r()*(t<50?20:9));if(s<90)continue;const [x,z]=at(c,s,t>75?q*.4:q);if(!this.C.clear(x,z,.6))continue;const g=this.W.sample(x,z,[0,0,0]);if(Math.hypot(g[1],g[2])>.62)continue;P=[x,z];}P||=at(c,c.L*(i+.7)/n,3).slice(0,2);this.P.push(P);}this.put();this.C.pop(Nm(c.name),this.o.cold?Tr`有 ${n} 位遊客受困在這條路線附近`:this.o.what==='photo'?Tr('先問到雪具小屋的管理員,再去找照片的主人'):Tr('沿著雪道往下找,注意距離變化'));}
  put(){const n=this.n=this.person(this.o.cold?'lost':this.o.what==='kid'&&this.k===this.N-1?'kid':'lost'),[x,z]=this.P[this.k];n.c=null;n.at=[x,z];n.down=1;this.d0=this.d1=this.dist();this.w=0;this.q=0;this.tr=0;}
  dist(){const [x,z]=this.P[this.k];return Math.hypot(x-this.ph.p[0],z-this.ph.p[2]);}
  step(dt){this.t+=dt;const d=this.dist();if((this.q-=dt)<0){this.tr=d-this.d1;this.d1=d;this.q=.8;}if(d<6.5&&this.ph.speed<2.5&&this.ph.crash<=0){if((this.w+=dt)>1.8){this.k++;this.C.snd.ding();if(this.k>=this.N){this.done();return;}this.C.pop(this.o.cold?Tr`已找到 ${this.k} 人`:Tr('問到線索了'),Tr('還在更下面的地方'));this.put();}}else this.w=0;if(this.t>this.lim)this.done();}
  done(){const a=this.k/this.N;this.T.finish(this,{score:cl(a*(.62+.38*cl((this.lim-this.t)/(this.lim*.6),0,1)),0,1),lines:[[Tr('找到'),`${this.k} / ${this.N}`],[Tr('花費時間'),mmss(this.t)]]});}
  hud(){const d=this.dist();return {s:d<6.5?Tr('停下來'):Tr`距離約 ${d>200?Math.round(d/50)*50:Math.round(d/10)*10} m,${this.tr<-.6?Tr('越來越近'):this.tr>.6?Tr('越來越遠'):Tr('沒有變化')}  剩下 ${mmss(this.lim-this.t)}`,p:this.k/this.N,at:d<60?{at:this.P[this.k]}:null,go:Tr('有人在這裡'),bad:this.tr>.6};}
  ended(){return true;}
  stop(){this.C.noGuest();}
}
// ---------- torches on a run at night
export class Torch extends Job{
  cond(){return {hour:19.5,weather:this.r()<.4?'snow':'clear'};}
  begin(){const c=this.c=this.choose(1,1,900,2400)[0];this.ride(c);this.C.crowd(0);const n=Math.min(16,Math.max(8,Math.floor((c.L-160)/95)));this.P=[];for(let i=0;i<n;i++){const s=90+(c.L-150)*i/(n-1);let p=null;for(const q of[(i&1?-1:1)*(3+this.r()*4),0]){const a=at(c,s,q);if(this.W.SD(a[0],a[1])>1.2&&this.C.clear(a[0],a[1],-.6)){p=a;break;}}if(p)this.P.push({x:p[0],z:p[1],on:0});}this.lit=0;this.C.torches(this.P);this.C.pop(Nm(c.name),Tr`把 ${this.P.length} 支火把全部點亮`);}
  step(dt){this.t+=dt;const [x,,z]=this.ph.p;for(const p of this.P)if(!p.on&&Math.hypot(p.x-x,p.z-z)<4.2&&this.ph.crash<=0){p.on=1;this.lit++;this.C.snd.ding();}}
  hud(){let b=null,bd=1e9;const [x,,z]=this.ph.p,f=[Math.sin(this.ph.yaw),Math.cos(this.ph.yaw)];for(const p of this.P)if(!p.on){const d=Math.hypot(p.x-x,p.z-z),a=(p.x-x)*f[0]+(p.z-z)*f[1];if(a>-3&&d<bd){bd=d;b=p;}}return {s:Tr`已點亮 ${this.lit} / ${this.P.length}`,p:this.lit/this.P.length,at:b?{at:[b.x,b.z]}:null,go:Tr('火把')};}
  ended(k,r){if(k!=='run')return;this.T.finish(this,{score:cl(this.lit/this.P.length-.12*r.crash,0,1),lines:[[Tr('點亮火把'),`${this.lit} / ${this.P.length}`],[Tr('摔倒'),Tr`${r.crash} 次`]]});}
  stop(){this.C.torches(null);}
}
// ---------- tricks for the camera
export class Film extends Job{
  key(){return this.o.r==='jiangjun'?'park':this.o.r==='chongli'?'oly':'oly@'+this.o.r;}
  cond(){return {hour:15,weather:'clear'};}
  begin(){this.N=2;this.i=0;this.bst=0;this.ln=[];this.go();}
  go(){this.C.spot(this.o.r==='jiangjun'?0:1);this.C.start();this.C.pop(Tr`第 ${this.i+1} 個鏡頭`,Tr('空中 A D 轉體、Q E 空翻、F 抓板'));}
  hud(){return {s:Tr`鏡頭 ${this.i+1} / ${this.N}  累積 ${this.C.run?.pts||0} 分`+(this.i?Tr`,最佳 ${this.bst} 分`:'')};}
  ended(k,r){if(k!=='run')return;const p=Math.max(0,r.pts-300*r.crash);this.bst=Math.max(this.bst,p);this.ln.push([Tr`鏡頭 ${this.i+1}`,Tr`${p} 分`]);if(++this.i<this.N){this.T.card({h:Tr('這個鏡頭拍好了'),big:p,rows:[[Tr('摔倒'),Tr`${r.crash} 次`]],b:[[Tr('拍下一個鏡頭'),()=>this.go()]]});return;}this.T.finish(this,{score:1-Math.exp(-this.bst/(this.o.r==='jiangjun'?2600:1300)),lines:this.ln});}
}
// ---------- one against one
export class Duel extends Job{
  begin(){const c=this.c=this.choose(2,1,900,2400)[0];this.ride(c);this.C.crowd(0);const n=this.n=this.person('rival');Object.assign(n,{c,s:8,v:0,lam:44,off:3.5,ph:0,hold:1,down:0});this.go_=0;this.v0=c.L/(quick(c)*level(this.T.g.s,'trial',1.10-.12*this.T.g.s.skill,1)*(.985+.03*this.r()));this.C.pop(Nm(c.name),Tr('你一出發,對手就出發'));}
  step(dt){const n=this.n,r=this.C.run;if(!r?.on){n.v=0;return;}this.t+=dt;const ms=r.c.s[r.i],g=n.p?this.W.sample(n.p[0],n.p[1],[0,0,0]):[0,0,0],sl=Math.hypot(g[1],g[2]);this.gap=ms-n.s;const v=this.v0*cl(.72+sl*1.4,.72,1.18)*cl(1+this.gap*.0009,.96,1.06);n.v+=(v-n.v)*(1-Math.exp(-dt*.55));if(n.s>n.c.L-12&&!this.ft)this.ft=this.t;}
  hud(){const g=Math.round(this.gap||0);return {s:g>=0?Tr`領先對手 ${g} m`:Tr`落後對手 ${-g} m`,bad:g<0};}
  ended(k,r){if(k!=='run')return;const ft=this.ft||this.t+(this.n.c.L-this.n.s)/Math.max(6,this.n.v),w=r.t<=ft;learn(this.T.g.s,'trial',r.t/quick(this.c));this.T.finish(this,{score:w?cl(.78+.22*(ft-r.t)/8,.78,1):cl(.55-(r.t-ft)/40,.1,.55),win:w,lines:[[Tr('你'),clock(r.t)],[Tr('對手'),clock(ft)],[Tr('結果'),w?Tr('贏了'):Tr('輸了')]]});}
  stop(){this.C.noGuest();}
}
// ---------- machines: paid for every piece of work
class Machine extends Job{
  begin(){this.n=0;this.q=[];this.w=0;const D=this.C.drive;D.len=this.o.k==='haul'?110:0;const L=this.o.cold?this.W.meta.courses.filter(plain):this.choose(this.kind==='cat'?1:2,4,600,3200);let ok=false;for(const c of L){this.C.pick(c);this.C.startDrive(this.kind);if(D.on){ok=true;break;}}if(!ok){this.T.finish(this,{score:.5,pieces:1,lines:[[Tr('狀況'),Tr('今天的路線無法出車,領取基本工資')]]});return;}this.seen=D.job;}
  end_(){const s=this.q.reduce((a,b)=>a+b,0)/Math.max(1,this.q.length);this.T.finish(this,{score:this.q.length?s:0,pieces:this.n,lines:[[this.unit,Tr`${this.n} 件`],[Tr('平均品質'),Math.round(s*100)+'%']]});}
  early(){return this.n?Tr`交班,以完成的 ${this.n} 件結算`:null;}
  ended(){return true;}
  stop(){this.C.drive.len=0;}
}
export class Groom extends Machine{
  get kind(){return 'cat';}get unit(){return this.o.k==='haul'?Tr('推平路段'):Tr('壓好路段');}
  cond(){return this.o.cold?{hour:7,weather:'snow'}:{hour:this.o.k==='haul'?18:19,weather:this.r()<.35?'snow':'clear'};}
  step(dt){const j=this.C.drive.job;if(!j)return;if(this.o.k==='haul'){this.t+=dt;if(this.t>600){this.end_();return;}}if(j.ok&&this.seen!==j){this.seen=j;this.n++;const m=Math.max(1,Math.round(j.hw*2/3.4)),p=m*(j.s1-j.s0)/4.4+m*9+20;this.q.push(cl(1.5-.5*j.t/p,.4,1));this.w=2.6;}if(this.seen===j&&j.ok&&this.w>0&&(this.w-=dt)<=0){if(this.n>=3)this.end_();else j.act();}}
  begin(){super.begin();this.seen=null;}
  hud(){return {s:Tr`完成 ${this.n} / 3 段`+(this.o.k==='haul'?Tr`  剩下 ${mmss(600-this.t)}`:''),p:this.n/3};}
}
export class Sled extends Machine{
  get kind(){return 'sled';}get unit(){return Tr('救援');}
  cond(){return this.o.cold?{hour:9,weather:'snow'}:{hour:[10,14,16.5][this.r()*3|0],weather:this.r()<.5?'cloud':'snow'};}
  begin(){super.begin();this.seen=null;}
  step(dt){const j=this.C.drive.job;if(!j)return;if(j.st==='none'){this.n=Math.max(1,this.n);if(!this.q.length)this.q.push(.6);this.end_();return;}if(j.st==='done'&&this.seen!==j){this.seen=j;this.n++;const p=(j.d1+j.d2)/8.5+30;this.q.push(cl(.65*j.care/100+.35*cl(1.6-.6*j.t/p,0,1),.2,1));this.w=3.2;}if(this.seen===j&&this.w>0&&(this.w-=dt)<=0){if(this.n>=3)this.end_();else j.act();}}
  hud(){return {s:Tr`已送達 ${this.n} / 3 人`,p:this.n/3};}
}
// ---------- the last run of the story, with the grandchild behind
export class Last extends Job{
  key(){return 'hehuan';}cond(){return {hour:9.5,weather:'clear'};}
  begin(){const A=this.W.meta.courses.filter(plain),c=this.c=A.find(q=>/纜車|舊/.test(q.name))||A[0];this.ride(c);this.C.crowd(0);const n=this.n=this.person('kid');Object.assign(n,{c,s:4,v:0,lam:30,off:-3,ph:0,hold:1,down:0});this.C.pop(Nm(c.name),Tr('慢慢滑,孫子跟在你後面'));}
  step(dt){const r=this.C.run,n=this.n,g=(r?r.c.s[r.i]:0)-14-n.s,v=cl(g*.6+(this.ph.speed>1?3:0),0,15);n.v+=(v-n.v)*(1-Math.exp(-dt*1.2));}
  hud(){return {s:Tr('合歡山,重新開放的第一天')};}
  ended(k){if(k==='run')this.T.finish(this,{score:1,lines:[]});}
  stop(){this.C.noGuest();}
}
export const JOBS={run:Runs,trial:Trial,race:Race,jump:Leap,oly:Free,coach:Coach,find:Find,torch:Torch,film:Film,duel:Duel,groom:Groom,haul:Groom,rescue:Sled,last:Last,test:Test};
