// The first thing the page runs: can the game be played here at all? If not, it says so before the large files are fetched.
import {Tr} from './i18n.js';
const $=s=>document.querySelector(s),q=s=>matchMedia(s).matches;
// a finger only, no mouse: phones and tablets. The game has no touch controls yet
const touch=q('(pointer:coarse)')&&!q('(any-pointer:fine)');
const gl2=()=>{try{const g=document.createElement('canvas').getContext('webgl2');g?.getExtension('WEBGL_lose_context')?.loseContext();return !!g;}catch{return false;}};
function note(head,text,label,f){const d=document.createElement('div');d.id='lost';d.innerHTML=`<div><h2>${head}</h2><p>${text}</p>${label?`<button>${label}</button>`:''}</div>`;if(label)d.querySelector('button').onclick=()=>{d.remove();f();};document.body.append(d);}
const run=()=>{if(!gl2()){note(Tr('這裡無法顯示 3D 畫面'),Tr('遊戲需要 WebGL 2。請更新瀏覽器(建議 Chrome 或 Edge),並在瀏覽器設定裡開啟「使用圖形加速」,再重新開啟這個網頁。'),Tr('重新載入'),()=>location.reload());return;}
  import('./main.js').catch(e=>{console.error(e);note(Tr('載入失敗'),Tr('遊戲檔案沒有全部下載完成。請檢查網路連線,再試一次。'),Tr('重新載入'),()=>location.reload());});};
if(touch)note(Tr('請用電腦開啟'),Tr('這個遊戲目前需要鍵盤和滑鼠,手機和平板還不能操作。如果已經接上鍵盤,可以繼續。'),Tr('繼續'),run);else run();
