// Saves as a file: everything the player has achieved goes into one JSON file and comes back from it.
import {store,sound} from './ghost.js';
import {Tr} from './i18n.js';
import {left,aside,momentsOk} from './keep.js';
const KEYS=['skistory','skistory_b','skifree','skibest','skidone','skitut','skirate','skiday','skiduel','skimom','skiline'],num=Number.isFinite,obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s);},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
// names in a file from somebody else must not be able to carry markup; keys that touch the prototype are left out
const clean=(o,d=0)=>{if(d>12)return null;if(typeof o==='string')return o.replace(/[<>]/g,'').slice(0,400);if(Array.isArray(o))return o.slice(0,20000).map(v=>clean(v,d+1));if(o&&typeof o==='object'){const r={};for(const k of Object.keys(o).slice(0,20000))if(!/^(__proto__|constructor|prototype)$/.test(k))r[k.replace(/[<>]/g,'').slice(0,200)]=clean(o[k],d+1);return r;}return o;};
const table=o=>obj(o)&&Object.values(o).every(num);
const OK={skistory:q=>obj(q)&&obj(q.s)&&q.s.v===1&&num(q.s.year)&&num(q.s.money)&&typeof q.s.step==='string'&&Array.isArray(q.s.un)&&Array.isArray(q.s.log),skifree:q=>obj(q)&&num(q.km)&&num(q.pts)&&num(q.bar)&&num(q.runs)&&table(q.seen)&&(q.on===undefined||table(q.on))&&[q.un,q.st].every(a=>Array.isArray(a)&&a.every(k=>typeof k==='string')),skibest:table,skirate:table,skiday:obj,skimom:momentsOk,skiline:table,skidone:num,skitut:num,skiduel:q=>obj(q)&&/^[0-9a-f]{32}$/.test(q.k)};OK.skistory_b=OK.skistory;
const now=()=>{const d={};for(const k of KEYS){const v=localStorage.getItem(k);if(v!==null)try{d[k]=JSON.parse(v);}catch{}}return d;};
// progress put aside because this version cannot read it (keep.js). A life that can be read but is not the present one is offered on the page itself
const ASIDE=KEYS.filter(k=>k!=='skistory_b'),kept=()=>{const d={};for(const k of ASIDE){const L=left(k);if(L.length)d[k]=L;}return d;};
export const waiting=()=>ASIDE.some(k=>left(k).some(o=>{try{return k!=='skistory'||!OK.skistory(JSON.parse(o.t));}catch{return true;}}));
export async function pack(){let G=[];try{G=(await store.all()).filter(([,g])=>sound(g));}catch{}return {app:'snow-ridge',v:1,at:Date.now(),data:now(),left:kept(),ghosts:G.map(([k,g])=>[k,{...g,d:b64(g.d)}])};}
// text of a file -> a checked save, or an error that can be shown
export function unpack(text){let q;try{q=JSON.parse(text);}catch{throw new Error(Tr('這不是雪稜的存檔檔案'));}if(!obj(q)||q.app!=='snow-ridge'||!obj(q.data))throw new Error(Tr('這不是雪稜的存檔檔案'));if(q.v!==1)throw new Error(Tr('這個存檔來自更新的版本,請先更新遊戲'));
  const data={},bad=[];for(const k of KEYS)if(q.data[k]!==undefined){const v=clean(q.data[k]);OK[k](v)?data[k]=v:bad.push(k);}if(bad.some(k=>k!=='skistory_b'))throw new Error(Tr('存檔內容已損壞,沒有匯入任何資料'));if(!Object.keys(data).length)throw new Error(Tr('這個檔案裡沒有任何進度'));
  const old={};if(obj(q.left))for(const k of ASIDE)for(const o of Array.isArray(q.left[k])?q.left[k].slice(0,3):[])try{(old[k]||=[]).push(JSON.stringify(clean(JSON.parse(o.t))));}catch{}
  const ghosts=[];for(const e of Array.isArray(q.ghosts)?q.ghosts.slice(0,8000):[])try{const [k,g]=e,t={v:g.v,t:g.t,L:g.L,at:+g.at||0,x:g.x,y:g.y,z:g.z,d:un64(g.d)};if(typeof k==='string'&&sound(t))ghosts.push([k.slice(0,200),t]);}catch{}
  return {at:+q.at||0,data,ghosts,old};}
// put a checked save in place of the present one
export async function apply(q){const old=now(),put=d=>{for(const k of KEYS){if(d[k]===undefined)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(d[k]));}};try{put(q.data);}catch(e){put(old);throw new Error(Tr('瀏覽器的儲存空間不足,已保留原本的進度'));}for(const k in q.old||{})for(const t of q.old[k])aside(k,t);try{await store.fill(q.ghosts);}catch{}}
export const name=()=>{const d=new Date(),p=v=>String(v).padStart(2,'0');return `snow-ridge-${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`;};
export const last=()=>{try{return +localStorage.getItem('skikept')||0;}catch{return 0;}};
// ask the browser not to throw the progress away when the disk runs full
let asked=false;export function keep(){if(asked)return;asked=true;navigator.storage?.persist?.().catch(()=>{});}
export function download(q){try{localStorage.setItem('skikept',Date.now());}catch{}const u=URL.createObjectURL(new Blob([JSON.stringify(q)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name();document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),20000);}
