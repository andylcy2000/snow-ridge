// Exploration mode: skiing collects progress, progress opens every resort one after another, except 合歡山, which is kept for the end of the story.
import {Tr} from './i18n.js';
import {PICKS,COUNT,isPick} from './picks.js';
import {keep,obj,num,strs,sums,better,moved} from './keep.js';
const ORDER=['gala','appi','naeba','rusutsu','teine','zao','tomamu','tsugaike','jiangjun','nozawa','kiroro','myoko','furano','yangming','fuji','etna','happo','shiga','pyeongchang','muju','high1','narvik','chongli','niseko','wengen','zermatt','vail','jackson','courchevel','avoriaz','chamonix','stanton','catedral','treble','palisades','cortina','verbier','valle','alta','gulmarg','snowmass','alpedhuez','bigsky','whistler'],START=3;
const KEY='skifree',cost=i=>4+.28*i; // points for the i-th unlock after the first three
// titles for the number of different runs skied
export const RANKS=[[0,Tr('雪地新手')],[10,Tr('週末滑雪客')],[30,Tr('雪場常客')],[75,Tr('走線行家')],[150,Tr('山岳老手')],[300,Tr('雪稜行者')],[700,Tr('雪山傳說')],[1500,Tr('世界雪場通')]];
export class Explore{
  constructor(){this.s=keep(KEY,q=>{const F={km:0,pts:0,runs:0,seen:{},on:{},un:ORDER.slice(0,START),st:[],bar:0};if(q===undefined)return F;if(!obj(q))return;q={...F,...q};q.seen=sums(q.seen);q.on=sums(q.on||{});return [q.km,q.pts,q.runs,q.bar].every(v=>num(v)&&v>=0)&&q.seen&&q.on&&strs(q.un)&&strs(q.st)?q:undefined;},(a,b)=>{const m=a.pts>=b.pts?a:b,o=m===a?b:a;return {...o,...m,km:Math.max(a.km,b.km),runs:Math.max(a.runs,b.runs),seen:better(a.seen,b.seen),on:better(a.on,b.on,()=>true),un:[...new Set([...m.un,...o.un])],st:[...new Set([...m.st,...o.st])]};});moved(this.s.seen);moved(this.s.on);this.all=false;this.d=null;this.t=0;}
  save(){if(this.off)return;try{localStorage.setItem(KEY,JSON.stringify(this.s));}catch{}}
  // hehuan can only be reached from the end of the story
  open(k){k=k.split('@')[1]||({park:'jiangjun',jump:'chongli',race:'chongli',oly:'chongli'})[k]||k;return this.all||k!=='hehuan'&&(this.s.un.includes(k)||this.s.st.includes(k));}
  later(k){return ORDER.includes(k)&&k!=='hehuan';} // still to come in this mode
  story(L){let n=0;for(const k of L)if(k!=='hehuan'&&!this.s.st.includes(k)){this.s.st.push(k);n++;}if(n)this.save();}
  next(){return ORDER.find(k=>!this.s.un.includes(k));}
  get need(){return cost(this.s.un.length-START);}
  add(p){const s=this.s,L=[];s.pts+=p;s.bar+=p;while(this.next()&&s.bar>=this.need){s.bar-=this.need;const k=this.next();s.un.push(k);if(!s.st.includes(k))L.push(k);}if(!this.next())s.bar=0;return L;}
  // metres skied since the last frame; saved now and then
  ski(dist,dt){if(this.d===null||dist<this.d||dist-this.d>8){this.d=dist;return [];}const m=dist-this.d;this.d=dist;this.s.km+=m/1000;this.t+=dt;const L=this.add(m/1000*.8);if(L.length||this.t>12){this.t=0;this.save();}return L;}
  // `pts` is false where only the stamp counts (Hehuanshan after the story)
  finished(key,c,crash,pts=true){const s=this.s,first=!s.seen[key],[k]=key.split('|'),A=this.album(k),R=this.rank().i;s.seen[key]=(s.seen[key]||0)+1;if(first){const d=new Date();s.on[key]=d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate();}
    const B=this.album(k),Q=this.rank();this.news={first,pick:isPick(k,c.name),a:B,picks:B.p===5&&A.p<5,all:B.n>=B.N&&A.n<A.N,rank:Q.i>R?Q.t:''};let L=[];if(pts){s.runs++;const p=(first?1.6:.5)+c.level*(first?.55:.2)-(crash?.3:0);L=this.add(Math.max(.2,p));}this.save();return L;}
  // the opponent in the parallel race (m/s): quicker after every defeat, a little slower after a win over the player
  get foe(){const v=this.s.foe;return v>=12.4&&v<=16.2?v:13.9;}
  raced(d){this.s.foe=Math.min(16.2,Math.max(12.4,this.foe*(d>0?1+Math.min(.045,.012+d*.006):1-Math.min(.03,.008-d*.003))));this.save();}
  // ---------- the album: a stamp for every run skied to its end
  has(k,name){return !!this.s.seen[k+'|'+name];}
  day(k,name){const d=this.s.on[k+'|'+name];return d?`${(d/1e4|0)%100}.${(d/100|0)%100}.${d%100}`:'';}
  album(k){let n=0;for(const q in this.s.seen)if(q.startsWith(k+'|'))n++;const N=COUNT[k]||0;return {n:Math.min(n,N),N,p:(PICKS[k]||[]).filter(q=>this.has(k,q[0])).length};}
  total(){let n=0,p=0,five=0,all=0;for(const k in COUNT){const a=this.album(k);n+=a.n;p+=a.p;if(a.p===5)five++;if(a.n>=a.N)all++;}return {n,p,five,all};}
  rank(){const n=this.total().n;let i=0;while(i<RANKS.length-1&&n>=RANKS[i+1][0])i++;return {i,n,t:RANKS[i][1],next:RANKS[i+1]};}
  text(){return this.next()?Tr`再累積 ${Math.max(.1,this.need-this.s.bar).toFixed(1)} 點解鎖下一座雪場`:Tr('能解鎖的雪場都打開了,只剩合歡山要從故事模式的結局抵達。接下來收集雪道印章');}
}
