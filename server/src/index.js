// Cloudflare side of the two-player races: one Durable Object holds the players, the rooms and all the connections.
import {DurableObject} from 'cloudflare:workers';
import {Arena} from './arena.js';
const hex=b=>[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,'0')).join('');
export class Hall extends DurableObject{
  constructor(ctx,env){super(ctx,env);const q=this.q=ctx.storage.sql;q.exec('CREATE TABLE IF NOT EXISTS players(p TEXT PRIMARY KEY,j TEXT NOT NULL) WITHOUT ROWID');q.exec('CREATE TABLE IF NOT EXISTS rooms(c TEXT PRIMARY KEY,j TEXT NOT NULL) WITHOUT ROWID');
    this.S=new Map();const L=[];for(const ws of ctx.getWebSockets()){const a=ws.deserializeAttachment();if(!a)continue;this.S.set(a.id,ws);if(a.c)L.push([a.id,a.c]);}
    const one=(s,...a)=>{const r=q.exec(s,...a).toArray()[0];return r?JSON.parse(r.j):null;};
    this.a=new Arena({now:()=>Date.now(),rand:()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296,
      send:(id,t)=>{try{this.S.get(id)?.send(t);}catch{}},shut:(id,why)=>{try{this.S.get(id)?.close(4000,why);}catch{}},mark:(id,c)=>{try{this.S.get(id)?.serializeAttachment({id,c});}catch{}},
      
      // a timer does the work: it is free and keeps the service awake (the free time of a day is enough for that). The alarm in the store costs a row each time it is
      // set, so one is set only for the races in the store, only if none rings early enough, and a little late, so that it normally finds nothing left to do
      alarm:(t,h)=>{clearTimeout(this.tm);if(t!==null)this.tm=setTimeout(()=>this.a.tick(),Math.min(6e5,Math.max(0,t-Date.now())));if(h===null||this.al&&this.al<=h+3e4)return false;this.al=h+15e3;ctx.waitUntil(ctx.storage.setAlarm(this.al));return true;},get:p=>one('SELECT j FROM players WHERE p=?',p),put:(p,r)=>{q.exec('INSERT OR REPLACE INTO players VALUES(?,?)',p,JSON.stringify(r));},
      keep:(c,r)=>{r?q.exec('INSERT OR REPLACE INTO rooms VALUES(?,?)',c,JSON.stringify(r)):q.exec('DELETE FROM rooms WHERE c=?',c);}},q.exec('SELECT j FROM rooms').toArray().map(r=>JSON.parse(r.j)),L);}
  async fetch(q){if(q.method==='POST')return this.admin(q);if(q.headers.get('Upgrade')!=='websocket')return Response.json(this.a.state());const [a,b]=Object.values(new WebSocketPair()),id=crypto.randomUUID();this.ctx.acceptWebSocket(b);b.serializeAttachment({id});this.S.set(id,b);return new Response(null,{status:101,webSocket:a});}
  // the page of the owner (web/admin.html). The password is the secret ADMIN of this Worker, set in the dashboard of Cloudflare and nowhere else
  async admin(q){const no=(why,status)=>Response.json({ok:false,why},{status,headers:{'cache-control':'no-store'}}),key=this.env.ADMIN;if(typeof key!=='string'||key.length<12)return no('unset',503);
    const ip=q.headers.get('CF-Connecting-IP')||'',t=Date.now(),W=this.W||=new Map();for(const [k,v] of W)if(t-v.t>6e5)W.delete(k);const x=W.get(ip);if(x?.n>=6||W.size>500)return no('slow',429);
    let m;try{const s=await q.text();if(s.length>600)return no('bad',400);m=JSON.parse(s);}catch{return no('bad',400);}
    const D=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(s)))),[a,b]=await Promise.all([D(m?.key),D(key)]);let d=0;for(let i=0;i<32;i++)d|=a[i]^b[i];
    if(d){W.set(ip,{n:(W.get(ip)?.n||0)+1,t});return no('key',403);}W.delete(ip);
    return Response.json(m.do==='reset'?this.a.reset():this.a.info(),{headers:{'cache-control':'no-store'}});}
  async webSocketMessage(ws,s){const a=ws.deserializeAttachment();if(!a||typeof s!=='string')return;
    // the first message says who it is. The secret of the browser is never kept, only its fingerprint
    if(!a.c&&s.length<400&&s.includes('"hi"')){let m;try{m=JSON.parse(s);}catch{return;}if(m?.t!=='hi'||!/^[0-9a-f]{32}$/.test(m.k))return;const p=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('snow-ridge|'+m.k))).slice(0,32);this.a.hello(a.id,p,m);return;}
    this.a.text(a.id,s);}
  webSocketClose(ws){this.bye(ws);}
  webSocketError(ws){this.bye(ws);}
  bye(ws){const a=ws.deserializeAttachment();if(a){this.S.delete(a.id);this.a.gone(a.id);}try{ws.close();}catch{}}
  alarm(){this.al=null;this.a.tick(true);}
}
export default{async fetch(q,env){const ws=q.headers.get('Upgrade')==='websocket',hall=()=>env.HALL.get(env.HALL.idFromName('hall'),{locationHint:'apac'}).fetch(q);
  // the start page asks whether races are open today. A room service that is over its allowance answers with an error
  const own=()=>{const o=q.headers.get('Origin')||'';return (env.ORIGINS||'').split(' ').some(h=>{try{const u=new URL(o).host;return u===h||u.endsWith('.'+h);}catch{return false;}});};
  if(!ws){if(q.method!=='GET'&&q.method!=='POST')return new Response('',{status:405});if(q.method==='POST'&&!own())return new Response('',{status:403});try{return await hall();}catch(e){return Response.json({ok:false,again:(Math.floor(Date.now()/864e5)+1)*864e5,why:/limit|exceed|quota|free/i.test(String(e?.message))?'quota':'down'},{status:503});}}
  if(!own())return new Response('',{status:403});
  return hall();}};
