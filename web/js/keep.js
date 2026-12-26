// Reads what the browser has kept from earlier visits. Saves of every older version stay valid: what they lack is filled in.
// Whatever cannot be read, or is not what it should be, does not stop the game: that part of the progress starts afresh. The text itself is
// never thrown away. It is put aside under <key>_old, looked at again at every start, and joined to the present progress as soon as a
// version of the game can read it (tools/check_saves.py tries the saves of all earlier versions before a new one goes out).
export const num=Number.isFinite,obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o),strs=a=>Array.isArray(a)&&a.every(k=>typeof k==='string'),/* a list of numbers by name; single entries that are no numbers are left out */sums=o=>obj(o)?Object.fromEntries(Object.entries(o).filter(([,v])=>num(v))):undefined;
// Runs that got another name or were replaced: 'resort|old name':'resort|new name'. Records, marks, stamps and ghosts follow
export const MOVED={};
export const moved=o=>{for(const [a,b] of Object.entries(MOVED))for(const k of Object.keys(o)){const n=`|${k}|`.replace(`|${a}|`,`|${b}|`).replace(`|@${a}|`,`|@${b}|`).slice(1,-1);if(n!==k){o[n]??=o[k];delete o[k];}}return o;};
const OLD='_old',raw=k=>{try{return localStorage.getItem(k);}catch{return null;}},put=(k,v)=>{try{localStorage.setItem(k,v);return true;}catch{return false;}},cut=k=>{try{localStorage.removeItem(k);}catch{}};
// what lies aside for this key: [{at,t}], t is the text as it was found
export const left=key=>{try{const L=JSON.parse(raw(key+OLD)||'[]');return Array.isArray(L)?L.filter(o=>obj(o)&&typeof o.t==='string'):[];}catch{return [];}};
// the five longest are kept; true when the text is safe
export function aside(key,t){const L=left(key);if(L.some(o=>o.t===t))return true;const N=[...L,{at:Date.now(),t}].sort((a,b)=>b.t.length-a.t.length).slice(0,5);console.warn('unreadable save put aside:',key);return put(key+OLD,JSON.stringify(N));}
export function taken(key,L){const N=left(key).filter(o=>!L.some(q=>q.t===o.t));N.length?put(key+OLD,JSON.stringify(N)):cut(key+OLD);}
// is everything that was in the save also in what was made of it?
const whole=(q,r)=>!obj(q)||obj(r)&&Object.keys(q).every(k=>q[k]===null||k in r&&whole(q[k],r[k]));
// `fix` gets the value that was kept (undefined when there is none) and gives back what is to be used, or undefined when the value is broken.
// `join` puts progress that can be read again together with the present one; without it (settings) nothing is put aside
export function keep(key,fix,join){const read=t=>{try{const q=JSON.parse(t),r=q===undefined||q===null?undefined:fix(q);return r===undefined?null:{r,all:whole(q,r)};}catch{return null;}},t=raw(key),c=t===null?null:read(t);let r=c?.r;
  const safe=t===null||c?.all||!join||aside(key,t);if(t!==null&&!c&&safe)cut(key);
  if(join){const B=[];for(const o of left(key)){const q=read(o.t);if(q?.all){r=r===undefined?q.r:join(r,q.r);B.push(o);}}if(B.length&&put(key,JSON.stringify(r)))taken(key,B);}
  return r===undefined?fix(undefined):r;}
// two tables of numbers: the better one of each; `low` says for which names less is better
export const better=(a,b,low=()=>false)=>{const o={...a};for(const k in b)o[k]=o[k]===undefined?b[k]:low(k)?Math.min(o[k],b[k]):Math.max(o[k],b[k]);return o;};
// a life in story mode: `F` is a fresh one, which says what every field has to look like
const kind=v=>Array.isArray(v)?'array':v===null?'null':typeof v;
export function life(q,F){if(!obj(q)||!obj(q.s)||q.s.v!==1||!q.s.step||typeof q.s.step!=='string'||!num(q.s.year)||q.s.year<1990||q.s.year>2300)return null;const s={...F,...q.s};for(const k in F)if(kind(s[k])!==kind(F[k])||typeof s[k]==='number'&&!num(s[k]))return null;
  if(!strs(s.un)||!s.log.every(l=>Array.isArray(l)&&l.length===2)||!s.off.every(o=>obj(o)&&typeof o.k==='string'&&typeof o.r==='string')||!s.shares.every(h=>obj(h)&&num(h.v)))return null;if(s.fresh!==undefined&&!strs(s.fresh)||s.ev!==undefined&&!strs(s.ev)||s.first!==undefined&&(!obj(s.first)||typeof s.first.r!=='string'))return null;return {...q,s};}
