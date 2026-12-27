// Reads what the browser has kept from earlier visits. Saves of every older version stay valid: what they lack is filled in.
// Whatever cannot be read, or is not what it should be, does not stop the game: that part of the progress starts afresh. The text itself is
// never thrown away. It is put aside under <key>_old, looked at again at every start, and joined to the present progress as soon as a
// version of the game can read it (tools/check_saves.py tries the saves of all earlier versions before a new one goes out).
export const num=Number.isFinite,obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o),strs=a=>Array.isArray(a)&&a.every(k=>typeof k==='string'),/* a list of numbers by name; single entries that are no numbers are left out */sums=o=>obj(o)?Object.fromEntries(Object.entries(o).filter(([,v])=>num(v))):undefined;
// stars and times of the special descents (moments.js)
export const momentsOk=q=>obj(q)&&Object.values(q).every(d=>obj(d)&&num(d.n)&&num(d.t));
// Runs that got another name or were replaced: 'resort|old name':'resort|new name'. Records, marks, stamps, ghosts and the days of the daily run follow.
// The same pairs as in tools/plain_names.py; the old names are needed to find old records and are never shown
export const MOVED={
 'happo|オリンピック女子DH連絡':'happo|女子DH連絡','happo|オリンピックコースI':'happo|大会コースI','happo|オリンピックコースII':'happo|大会コースII',
 'avoriaz|Coupe du Monde':'avoriaz|Piste Internationale',
 'naeba|ワールドカップモーグルバーン':'naeba|国際モーグルバーン',
 'wengen|Lauberhorn Weltcup-Abfahrt':'wengen|Lauberhorn Abfahrt','wengen|Lauberhorn Weltcup-Abfahrt 2':'wengen|Lauberhorn Abfahrt 2','wengen|Lauberhorn Weltcup Slalom':'wengen|Lauberhorn Slalom',
 'shiga|ワールドカップコース':'shiga|国際コース','shiga|A4 オリンピックコース':'shiga|A4 大会コース','shiga|東館山オリンピックコース':'shiga|東館山大会コース',
 'teine|女子大回転(1972 札幌オリンピック)':'teine|女子大回転コース','teine|男女回転(1972 札幌オリンピック)':'teine|男女回転コース','teine|聖火台オーシャンダイブ':'teine|オーシャンダイブ','teine|聖火台オーシャンクルーズ':'teine|オーシャンクルーズ','teine|聖火台オーシャンストリーム':'teine|オーシャンストリーム',
 'whistler|Upper Olympic':'whistler|Upper Championship','whistler|Lower Olympic':'whistler|Lower Championship','whistler|Olympic - Upper':'whistler|Championship - Upper','whistler|Olympic - Lower':'whistler|Championship - Lower','whistler|Olympic Learning Zone':'whistler|Learning Zone','whistler|雪上技巧(奧運)':'whistler|雪上技巧(賽場)','whistler|坡面障礙技巧(奧運)':'whistler|坡面障礙技巧(賽場)','whistler|空中技巧(奧運)':'whistler|空中技巧(賽場)',
 'palisades|Olympic High':'palisades|Championship High',
 'cortina|Olympia Pocol':'cortina|Pocol','cortina|Schuss (Olimpia delle Tofane)':'cortina|Schuss (Tofane)','cortina|Stratofana (Olimpia delle Tofane)':'cortina|Stratofana (Tofane)','cortina|Stratofana Olimpica':'cortina|Stratofana','cortina|雪上技巧(奧運)':'cortina|雪上技巧(賽場)','cortina|坡面障礙技巧(奧運)':'cortina|坡面障礙技巧(賽場)','cortina|空中技巧(奧運)':'cortina|空中技巧(賽場)',
 'alpedhuez|Olympique':'alpedhuez|Compétition','alpedhuez|Olympique 2':'alpedhuez|Compétition 2',
 'chongli|雪上技巧(奧運)':'chongli|雪上技巧(賽場)','chongli|坡面障礙技巧(奧運)':'chongli|坡面障礙技巧(賽場)','chongli|空中技巧(奧運)':'chongli|空中技巧(賽場)','chongli|U 型場地(奧運)':'chongli|U 型場地(賽場)','chongli|障礙追逐道(奧運)':'chongli|障礙追逐道(賽場)',
 'pyeongchang|雪上技巧(奧運)':'pyeongchang|雪上技巧(賽場)','pyeongchang|坡面障礙技巧(奧運)':'pyeongchang|坡面障礙技巧(賽場)','pyeongchang|空中技巧(奧運)':'pyeongchang|空中技巧(賽場)',
 'courchevel|雪上技巧(奧運)':'courchevel|雪上技巧(賽場)','courchevel|坡面障礙技巧(奧運)':'courchevel|坡面障礙技巧(賽場)','courchevel|空中技巧(奧運)':'courchevel|空中技巧(賽場)'};
export const renamed=(k,n)=>MOVED[k+'|'+n]?.slice(k.length+1)??n;
// the diary of a life holds finished sentences: the great events have other names now
const SAY=[[/冬季奧運/g,'冬季世界大賽'],[/Winter Olympic team/g,'Winter World Finals team'],[/Winter Olympics/g,'Winter World Finals'],[/冬季オリンピック/g,'冬季世界大会'],[/世界盃/g,'國際巡迴賽'],[/World Cup/g,'International Tour'],[/ワールドカップ/g,'国際ツアー']];export const said=t=>typeof t==='string'?SAY.reduce((q,[a,b])=>q.replace(a,b),t):t;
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
  if(!strs(s.un)||!s.log.every(l=>Array.isArray(l)&&l.length===2)||!s.off.every(o=>obj(o)&&typeof o.k==='string'&&typeof o.r==='string')||!s.shares.every(h=>obj(h)&&num(h.v)))return null;if(s.fresh!==undefined&&!strs(s.fresh)||s.ev!==undefined&&!strs(s.ev)||s.first!==undefined&&(!obj(s.first)||typeof s.first.r!=='string'))return null;s.log=s.log.map(([y,t])=>[y,said(t)]);if(Array.isArray(s.first?.runs))s.first={...s.first,runs:s.first.runs.map(n=>renamed(s.first.r,n))};return {...q,s};}
