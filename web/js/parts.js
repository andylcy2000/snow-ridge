// 合歡山 is larger than one map: three more follow it down the central cross-island highway to the gorge of 太魯閣.
// The next one is read while the skier is still on the way to it, and takes over in a gust of snow, with place, direction and speed kept.
import {Tr} from './i18n.js';
export const PARTS={hehuan:['hehuan','hehuan2','hehuan3','hehuan4']};
const NAME={hehuan:Tr('合歡山'),hehuan2:Tr('大禹嶺・關原'),hehuan3:Tr('碧綠・洛韶'),hehuan4:Tr('太魯閣峽谷')},got={};
// every run of such a resort: {parts:{key:{lat,lon,hx,hz}},courses:[…with `part`]}; null for all the others
export const runsOf=async k=>PARTS[k]?got[k]||=fetch(`data/${k}/runs.json`).then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).catch(e=>{got[k]=null;throw e;}):null;
export async function metaOf(k){const [m,R]=await Promise.all([fetch(`data/${k}/meta.json`).then(r=>r.json()),runsOf(k)]);return R?{...m,courses:R.courses,lifts:Array(R.lifts).fill(0)}:m;}
const MX=a=>{const p=a*Math.PI/180;return 111412.84*Math.cos(p)-93.5*Math.cos(3*p);},MY=a=>{const p=a*Math.PI/180;return 111132.95-559.85*Math.cos(2*p)+1.175*Math.cos(4*p);};
export const across=(A,B,x,z)=>[(A.lon+x/MX(A.lat)-B.lon)*MX(B.lat),-(A.lat-z/MY(A.lat)-B.lat)*MY(B.lat)];
const room=(B,x,z)=>Math.min(B.hx-Math.abs(x),B.hz-Math.abs(z));
export class Trek{
  // C: {W, ph, free() may the map change now, load(part) → World, swap(World,x,z), tip, pop}
  constructor(C){this.C=C;this.t=0;this.next=null;this.busy=false;this.from=null;const v=this.v=document.createElement('div');v.id='drift';v.innerHTML='<span></span>';document.body.append(v);}
  drop(){const n=this.next;this.next=null;n?.w.then(w=>w.dispose(),()=>{});}
  reset(R){this.R=R;this.from=this.prev=null;this.seen=false;this.drop();}
  step(dt){if(!this.R||this.busy||(this.t+=dt)<.2)return;this.t=0;const {C,R}=this,W=C.W,[x,,z]=C.ph.p,A=R.parts[W.part];if(!A)return;const m=room(A,x,z);
    if(W.part===PARTS.hehuan[3]&&!this.seen){const g=W.meta.landmarks.find(l=>l.k==='tg_gate');if(g&&Math.hypot(g.x-x,g.z-z)<34){this.seen=true;const f=this.from;C.pop(Tr('抵達太魯閣!'),f?Tr`從合歡山一路滑下來,${((C.ph.dist-f.d)/1000).toFixed(1)} km,${Math.max(1,Math.round((C.time()-f.t)/60))} 分鐘`:Tr('東西橫貫公路牌樓'));}}
    if(m>1500){if(m>2300)this.drop();return;}let b=null,bm=-700;for(const k in R.parts){if(k===W.part)continue;const q=room(R.parts[k],...across(A,R.parts[k],x,z));if(q>bm){bm=q;b=k;}}if(!b)return;
    if(this.next?.k!==b){this.drop();const w=C.load(b);w.catch(()=>{if(this.next?.w===w)this.next=null;});this.next={k:b,w};}
    // past the middle of the strip that both maps show, or at the place where a run of the next map begins; straight back again only at the very edge
    const [u,v]=across(A,R.parts[b],x,z),back=b===this.prev&&Math.hypot(x-this.px,z-this.pz)<900;if(back?m<150&&bm>330:m<620&&bm>m+60||bm>190&&R.courses.some(c=>c.part===b&&Math.hypot(c.s[0]-u,c.s[1]-v)<70))if(C.free())this.go(b);}
  async go(k){this.busy=true;const {C,v}=this,n=this.next;v.firstChild.textContent=NAME[k];v.className='on';try{const [w]=await Promise.all([n.w,new Promise(r=>setTimeout(r,420))]);if(this.next!==n||!C.free())return;this.next=null;if(C.W.part==='hehuan')this.from={d:C.ph.dist,t:C.time()};const o=C.W.part,q=across(this.R.parts[o],this.R.parts[k],C.ph.p[0],C.ph.p[2]);this.prev=o;[this.px,this.pz]=q;await C.swap(w,...q);}catch(e){console.error(e);C.tip(Tr('下一段地圖沒有讀到,往回滑一點再試一次'),5);this.next=null;}finally{this.busy=false;v.className='';}}
}
