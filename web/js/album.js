// The album: every resort with the stamps collected there, five chosen runs with a remark, and the title earned so far.
import {metaOf} from './parts.js';
import {Tr,Nm} from './i18n.js';
import {PICKS} from './picks.js';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const stamp=(day,cls='')=>`<i class="stamp ${cls}" aria-label="${Tr('已蓋章')}"><b>${Tr('滑')}</b>${day?`<small>${day}</small>`:''}</i>`;
export class Album{
  // T draws the pages (tale.js), F keeps the stamps (explore.js), go(resort,run name) starts a run
  constructor({T,F,names,go,back}){Object.assign(this,{T,F,names,go,back});this.meta={};}
  show(k){this.T.seq++;k?this.place(k):this.all();}
  all(){const {T,F}=this,L=this.names().filter(([k])=>F.open(k)||F.album(k).n),t=F.total(),r=F.rank(),hid=this.names().length-L.length;T.clear();
    T.page('slot album',`<div class="sheet wide"><header><div><h2>${Tr('雪道圖鑑')}</h2><p>${Tr('滑完一條雪道就蓋一個章。每座雪場都挑了 5 條最值得滑的。')}</p></div><p class="rk1"><b>${r.t}</b><span>${r.next?Tr`${r.n} 個章,再 ${r.next[0]-r.n} 個成為「${r.next[1]}」`:Tr`${r.n} 個章`}</span></p></header>
      <p class="sum">${Tr`精選 ${t.p} 條,五條精選都滑過的雪場 ${t.five} 座,全制霸 ${t.all} 座`}</p>
      <ul class="cards">${L.map(([k,n])=>{const a=F.album(k);return `<li>${T.b(`<b>${esc(n)}</b><span class="dots">${PICKS[k].map(p=>`<i class="${F.has(k,p[0])?'on':''}"></i>`).join('')}</span><em>${a.n} / ${a.N}</em><span class="bar"><u style="width:${(a.n/a.N*100).toFixed(1)}%"></u></span>`,()=>this.place(k),a.n>=a.N?'all':a.p===5?'five':'')}</li>`;}).join('')}</ul>${hid?`<p>${Tr`還有 ${hid} 座雪場沒有解鎖。`}</p>`:''}
      <div class="act">${T.b(Tr('回世界地圖'),()=>this.back(),'p')}</div></div>`);}
  async place(k){const {T,F}=this,n=this.names().find(q=>q[0]===k)?.[1]||k,a=F.album(k),un=F.open(k),q=T.seq;if(!this.meta[k])try{this.meta[k]=(await metaOf(k)).courses;}catch{this.meta[k]=[];}if(T.seq!==q)return;
    const C=new Map(this.meta[k].map(c=>[c.name,c])),done=[...C.values()].filter(c=>F.has(k,c.name)&&!PICKS[k].some(p=>p[0]===c.name));T.clear();
    T.page('slot album',`<div class="sheet wide"><header><div><h2>${esc(n)}</h2><p>${Tr`蓋章 ${a.n} / ${a.N},精選 ${a.p} / 5`}</p></div>${a.n>=a.N?`<p class="rk1"><b>${Tr('全制霸')}</b></p>`:a.p===5?`<p class="rk1"><b>${Tr('精選達成')}</b></p>`:''}</header>
      <ol class="picks">${PICKS[k].map(([m,t])=>{const c=C.get(m),h=F.has(k,m);return `<li class="${h?'done':''}"><div class="sp">${h?stamp(F.day(k,m)):''}</div><div><b><i class="lv l${c?.level||1}"></i>${esc(Nm(m))}</b><p>${esc(t)}</p>${this.T.lines?`<span class="ss">${[1,2,3].map(i=>`<i class="${i<=this.T.lines.stars(k,m)?'on':''}"></i>`).join('')}</span>`:''}<small>${c?Tr`${c.len} m,落差 ${c.top-c.bot} m,最大 ${c.max}°`:''}</small></div>${un?T.b(h?Tr('再滑一次'):Tr('去滑'),()=>this.go(k,m)):''}</li>`;}).join('')}</ol>
      ${done.length?`<h3>${Tr`其他滑過的雪道 ${done.length} 條`}</h3><p class="more">${done.map(c=>`<span><i class="lv l${c.level}"></i>${esc(Nm(c.name))}</span>`).join('')}</p>`:''}
      <div class="act">${T.b(Tr('回圖鑑'),()=>this.all(),'p')}${T.b(Tr('回世界地圖'),()=>this.back())}</div></div>`);}
}
