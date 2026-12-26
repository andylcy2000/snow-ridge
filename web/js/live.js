// The line to the other player: one WebSocket to the room service, which belongs to the site itself (address /live), and a clock both sides share.
import {keep,obj} from './keep.js';
const KEY='skiduel',PROTO=2,url=()=>(location.protocol==='https:'?'wss://':'ws://')+location.host+'/live';
export const mine=keep(KEY,q=>{const F={k:[...crypto.getRandomValues(new Uint8Array(16))].map(v=>v.toString(16).padStart(2,'0')).join(''),n:''};if(q===undefined)return F;return obj(q)&&/^[0-9a-f]{32}$/.test(q.k)?{k:q.k,n:typeof q.n==='string'?q.n.slice(0,12):''}:undefined;},/* the older key is the one that the points hang on */(a,b)=>({k:b.k,n:a.n||b.n}));
export const keepMine=()=>{try{localStorage.setItem(KEY,JSON.stringify(mine));}catch{}};
export const known=()=>seen&&Date.now()<seen.till?seen:null;
// is there still something left of today's allowance? {ok} or {ok:false, why:'quota'|'down', again: when it starts afresh}. Asked at most every five minutes,
// and only by somebody about to play: every question counts against the allowance
let seen=null;export async function open(fresh){if(!fresh&&seen&&Date.now()<seen.till)return seen;const again=(Math.floor(Date.now()/864e5)+1)*864e5;let q;
  try{const r=await fetch('/live',{cache:'no-store',signal:AbortSignal.timeout?.(8000)});if((r.headers.get('content-type')||'').includes('json')){q=await r.json();q=q.ok?{ok:true}:{ok:false,why:q.why||'quota',again:q.again||again};}else q={ok:false,why:r.status===429?'quota':'down',again};}catch{q={ok:false,why:'down',again};}
  q.till=Date.now()+(q.why==='down'?30000:3e5);if(q.again)q.till=Math.min(q.till,q.again);return seen=q;}
export const shut=again=>{seen={ok:false,why:'quota',again,till:Math.min(again,Date.now()+3e5)};};
export class Live{
  // on(message) gets everything the service says, and {t:'down'} when the line is lost for good
  constructor(on){this.on=on;this.ws=null;this.off=0;this.rtt=1e9;this.room=null;this.n=0;this.dead=false;}
  // milliseconds on the clock of the service
  now(){return performance.now()+this.off;}
  start(hi){this.hi=hi;this.dead=false;this.dial();}
  dial(){const W=globalThis.__Socket||WebSocket;let ws;try{ws=this.ws=new W(url());}catch{this.lost();return;}const o=setTimeout(()=>ws.close(),9000);
    ws.onopen=()=>{clearTimeout(o);this.n=0;ws.send(JSON.stringify({t:'hi',v:PROTO,k:mine.k,n:mine.n,...this.hi(),rm:this.room}));};
    ws.onmessage=e=>{if(this.ws!==ws||typeof e.data!=='string')return;if(e.data[0]==='p'){this.on({t:'p',s:e.data});return;}let m;try{m=JSON.parse(e.data);}catch{return;}if(m.t==='k'){const t=performance.now(),r=t-m.c;if(r<this.rtt){this.rtt=r;this.off=m.s+r/2-t;}return;}this.on(m);};
    ws.onclose=e=>{clearTimeout(o);if(this.ws!==ws)return;this.ws=null;e.code===4000?this.on({t:'down',why:e.reason}):this.lost();};}
  // five short questions for the time, when there is somebody to race with; the quickest answer is the truest
  sync(){const t=performance.now();if(t-(this.ts??-1e9)<6e5)return;this.ts=t;this.rtt=1e9;for(let i=0;i<5;i++)setTimeout(()=>this.say({t:'k',c:performance.now()}),i*350);}
  // while racing it is worth trying again; the service keeps the place for twenty seconds
  lost(){if(this.dead)return;if(this.room&&this.n++<9)setTimeout(()=>!this.dead&&!this.ws&&this.dial(),500+this.n*250);else this.on({t:'down'});}
  say(m){if(this.ws?.readyState===1)this.ws.send(typeof m==='string'?m:JSON.stringify(m));}
  end(){this.dead=true;const w=this.ws;this.ws=null;this.room=null;try{w?.close();}catch{}}
}
