// The expert difficulty: the player sets the forces, the snow and the technique. Every value is a percentage of the usual one, so 100 everywhere skis exactly
// like the difficulty High. Holds in Explore mode and on the daily run only; records are kept apart from the other difficulties.
import {Tr} from './i18n.js';
import {obj,num} from './keep.js';
// [name, least, most, title, what it does]; the names are those that physics.js multiplies by (Physics.tn)
export const GROUPS=[
  [Tr('滑雪物理'),[
    ['grav',60,150,Tr('重力'),Tr('調高:下坡加速快、落地重。調低:滯空久。')],
    ['glide',0,250,Tr('雪面摩擦'),Tr('調低滑得遠,調高容易停。')],
    ['air',0,250,Tr('空氣阻力'),Tr('決定長直線能衝到多快。')],
    ['grip',60,160,Tr('抓雪力'),Tr('立刃能撐住多大的離心力。')],
    ['rad',60,200,Tr('刻滑半徑'),Tr('愈小彎愈急,愈大愈像競速板。')],
    ['vtop',70,250,Tr('能穩住的速度'),Tr('超過這個速度才開始失去平衡。')],
    ['bal',0,200,Tr('失去平衡的快慢'),Tr('0% 不會因為失去平衡摔倒,撞擊仍會摔。')]]],
  [Tr('雪面反饋'),[
    ['deep',0,200,Tr('深雪阻力'),Tr('粉雪下沉和拖慢的程度。')],
    ['ice',0,200,Tr('冰面滑度'),Tr('愈高愈難咬住冰面。')],
    ['bump',0,200,Tr('雪包與亂雪的衝擊'),Tr('饅頭、雪丘和滑亂的雪把你彈開的力道。')],
    ['shake',0,200,Tr('畫面震動'),Tr('落地、碰撞和快失衡時的鏡頭晃動。')],
    ['spray',0,150,Tr('揚起的雪花'),Tr('只影響畫面,不影響速度。')]]],
  [Tr('滑雪技巧控制'),[
    ['edge',50,180,Tr('立刃反應'),Tr('按 A D 之後多快立起刃。')],
    ['lean',70,115,Tr('最大立刃角度'),Tr('身體能倒多低。')],
    ['pivot',50,200,Tr('低速轉板'),Tr('慢速時原地帶轉板子的力量。')],
    ['smear',0,160,Tr('搓雪幅度'),Tr('不按 W 轉彎時板尾推開多少。0% 接近純刻滑。')],
    ['brake',50,200,Tr('煞車力道'),Tr('按住 S 減速多快。')],
    ['skate',50,200,Tr('蹬地推進'),Tr('平地按住 W 推進的力量。')],
    ['jump',50,200,Tr('起跳力道'),Tr('放開空白鍵時跳多高。')],
    ['spin',50,200,Tr('空中轉速'),Tr('A D 轉體和 Q E 空翻的速度。')],
    ['soft',50,250,Tr('落地容錯'),Tr('愈高愈不怕重落地。')]]]];
const ALL=GROUPS.flatMap(g=>g[1]),BY=Object.fromEntries(ALL.map(d=>[d[0],d]));
// what was saved, or nothing for whatever makes no sense; 100 is not kept
export function clean(q){const o={};if(obj(q))for(const [k,a,b] of ALL)if(num(q[k])){const v=Math.min(b,Math.max(a,Math.round(q[k]/5)*5));if(v!==100)o[k]=v;}return o;}
export const factors=t=>Object.fromEntries(ALL.map(([k])=>[k,(t[k]??100)/100]));
// the part of the settings page that unfolds below the difficulty
// C: S the settings, shown(home) is the expert difficulty chosen and in force where the page was opened, set(save) a value has changed
export class Tuner{
  constructor(C){this.C=C;this.open=true;}
  get t(){return this.C.S.tune;}
  get n(){return Object.keys(this.t).length;}
  put(page,home){this.home=home;const el=this.el=document.createElement('details');el.id='pro';el.open=this.open;el.addEventListener('toggle',()=>{this.open=el.open;});
    el.innerHTML=`<summary><b>${Tr('專家調整')}</b><span role="status"></span></summary><p>${Tr('每一項都是原本手感的百分比,100% 就是預設。邊滑邊改可以,但那一趟不列入紀錄。')}</p><div class="pg">${GROUPS.map(([t,L])=>`<section><h3>${t}</h3>${L.map(([k,a,b,n,d])=>`<div class="pr" data-p="${k}"><label for="p_${k}">${n}</label><button type="button" title="${Tr('還原成 100%')}"></button><input id="p_${k}" type="range" min="${a}" max="${b}" step="5" aria-describedby="d_${k}"><small id="d_${k}">${d}</small></div>`).join('')}</section>`).join('')}</div><div class="act"><button type="button" class="all">${Tr('全部還原成預設')}</button></div>`;
    el.addEventListener('input',e=>{const k=e.target.closest('.pr')?.dataset.p;if(k)this.set(k,+e.target.value,false);});
    el.addEventListener('change',e=>{if(e.target.closest('.pr'))this.C.set(true);});
    el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();if(b.classList.contains('all'))this.C.S.tune={};const k=b.closest('.pr')?.dataset.p;if(k)delete this.t[k];this.C.set(true);this.sync();b.blur();});
    page.querySelector('.og [data-k=flip]').closest('fieldset').after(el);this.sync();}
  set(k,v,save){if(v===100)delete this.t[k];else this.t[k]=v;this.C.set(save);this.row(k);this.sum();}
  // the difficulty was changed on the page: unfold, or go away
  turn(){if(!this.el?.isConnected)return;if(this.C.shown(this.home))this.el.open=true;this.sync();}
  sync(){if(!this.el?.isConnected)return;this.el.hidden=!this.C.shown(this.home);for(const [k] of ALL)this.row(k);this.sum();}
  row(k){const r=this.el.querySelector(`[data-p=${k}]`),v=this.t[k]??100,i=r.querySelector('input'),b=r.querySelector('button'),[,lo,hi]=BY[k];i.value=v;i.setAttribute('aria-valuetext',v+'%');i.style.setProperty('--at',(v-lo)/(hi-lo));i.style.setProperty('--mid',(100-lo)/(hi-lo));b.textContent=v+'%';b.disabled=v===100;r.classList.toggle('ch',v!==100);}
  sum(){const n=this.n;this.el.querySelector('summary span').textContent=n?Tr`已改 ${n} 項`:Tr('全部是預設');this.el.querySelector('.all').disabled=!n;}
}
