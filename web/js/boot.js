// The first thing the page runs: can the game be played here at all? If not, it says so before the large files are fetched.
import {Tr,LANG} from './i18n.js';
import {at} from './file.js';
const $=s=>document.querySelector(s),q=s=>matchMedia(s).matches;
// phones and tablets: the game has no touch controls yet. Some phones say they have a mouse (a pen counts as one) or, set to show "desktop pages", call themselves a
// computer; so the name, the kind of pointer and the size of the screen are all looked at
const ua=navigator.userAgent,tp=navigator.maxTouchPoints||0,small=Math.min(screen.width,screen.height)<600,
  phone=/iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua)||navigator.userAgentData?.mobile===true||small&&tp>0&&(q('(pointer:coarse)')||!/Windows|CrOS/.test(ua)),
  touch=phone||/iPad|Android/i.test(ua)||/Macintosh/.test(ua)&&tp>1||q('(pointer:coarse)')&&!q('(any-pointer:fine)');
const gl2=()=>{try{const g=document.createElement('canvas').getContext('webgl2');g?.getExtension('WEBGL_lose_context')?.loseContext();return !!g;}catch{return false;}};
function note(head,text,label,f){const d=document.createElement('div');d.id='lost';d.innerHTML=`<div><h2>${head}</h2><p>${text}</p>${label?`<button>${label}</button>`:''}</div>`;if(label)d.querySelector('button').onclick=()=>{d.remove();f();};document.body.append(d);}
const run=()=>{if(!gl2()){note(Tr('這裡無法顯示 3D 畫面'),Tr('遊戲需要 WebGL 2。請更新瀏覽器(建議 Chrome 或 Edge),並在瀏覽器設定裡開啟「使用圖形加速」,再重新開啟這個網頁。'),Tr('重新載入'),()=>location.reload());return;}
  import('./main.js').catch(e=>{console.error(e);note(Tr('載入失敗'),Tr('遊戲檔案沒有全部下載完成。請檢查網路連線,再試一次。'),Tr('重新載入'),()=>window.mend?mend():location.reload());});};
// what a phone shows instead of the game: a page of its own, nothing of the game is fetched. A tablet can go on once a key of a real keyboard is pressed
function away(){
  const d=document.createElement('div'),pic=[['race',Tr('雙人對戰')],['zao',Tr('藏王的樹冰與地藏尊')],['jump',Tr('跳台與特技')],['dusk',Tr('溫根的傍晚')]],url=/^https/.test(location.href)?location.origin+'/':location.href.split(/[?#]/)[0];d.id='away';
  d.innerHTML=`<div class="top"><div class="seg lang" lang="mul" aria-label="Language">${[['zh','中文'],['en','English'],['ja','日本語']].map(([k,t])=>`<button data-l="${k}"${k===LANG?' class="on" aria-pressed="true"':''}>${t}</button>`).join('')}</div>
  <h1>${Tr('雪稜')}</h1><svg viewBox="0 0 640 60" aria-hidden="true"><path d="M0 52 46 47 78 31 104 37 150 9 176 25 201 19 236 41 272 35 306 46 352 28 380 36 420 22 452 40 498 45 548 39 640 50"/></svg><p>${Tr('真實地形的世界雪場')}</p></div>
  <section><h2>${Tr('請用電腦開啟')}</h2><p>${Tr('遊戲要用鍵盤和滑鼠操作,手機和平板還不能玩。把網址傳到電腦,用 Chrome 或 Edge 打開就能開始,免費,不用安裝。')}</p>
  <b class="ad">${url.replace(/^https?:\/\/|\/$/g,'')}</b><div class="bt"><button class="p">${navigator.share?Tr('把網址傳到電腦'):Tr('複製網址')}</button><button class="go" hidden>${Tr('繼續')}</button></div><p class="kb" role="status">${phone?'':Tr('平板已經接上鍵盤的話,按任何一個鍵就可以繼續。')}</p></section>
  <div class="ps">${pic.map(([f,t])=>`<figure><img src="${at(`data/phone/${f}.webp`)}" alt="" width="800" height="600" loading="lazy"><figcaption>${t}</figcaption></figure>`).join('')}</div>
  <footer><a href="data/LICENSE.txt">${Tr('資料來源與授權')}</a><a href="LICENSE.txt">${Tr('© 2026 雪稜,保留所有權利')}</a></footer>`;
  d.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{let s={};try{s=JSON.parse(localStorage.getItem('ski2')||'{}');}catch{}try{localStorage.setItem('ski2',JSON.stringify({...s,lang:b.dataset.l}));}catch{}location.reload();});
  const p=d.querySelector('.p'),kb=d.querySelector('.kb');p.onclick=async()=>{try{if(navigator.share)await navigator.share({title:Tr('雪稜'),url});else{await navigator.clipboard.writeText(url);kb.textContent=Tr('網址已複製');}}catch(e){if(e.name!=='AbortError')kb.textContent=Tr('沒有複製成功,請長按上面的網址複製。');}};
  if(!phone){const key=e=>{if(!e.code||e.code==='Unidentified')return;removeEventListener('keydown',key);const g=d.querySelector('.go');g.hidden=false;kb.textContent='';g.onclick=()=>{d.remove();run();};};addEventListener('keydown',key);}
  document.documentElement.lang={zh:'zh-Hant',en:'en',ja:'ja'}[LANG];document.title=Tr('雪稜 — 世界雪場');document.body.append(d);document.querySelector('#load')?.classList.add('off');}
if(touch)away();else run();
