// A challenge in a link: the whole run, squeezed into the part of the address after the "#". Browsers keep that part to themselves, so it costs no request and
// is stored nowhere. Whatever a link holds is checked before it is used: it may come from anybody.
import {Tr,Nm} from './i18n.js';
import {sound} from './ghost.js';
import {clockText,SEP} from './daily.js';
import {mine} from './live.js';
const B=18,HZ=5,VER=1,MAX=1340,Q=.3,W_=['clear','cloud','snow','storm'],G_=['ski','board'];
const cl=(x,a,b)=>x<a?a:x>b?b:x,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),fmt=t=>`${t/60|0}:${(t%60).toFixed(1).padStart(4,'0')}`,esc=t=>String(t).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const b64=u=>btoa(String.fromCharCode(...u)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,''),un64=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
async function flow(u,T,cap){const r=new Blob([u]).stream().pipeThrough(T).getReader(),L=[];let n=0;for(;;){const {done,value}=await r.read();if(done)break;n+=value.length;if(n>cap){r.cancel().catch(()=>{});throw new Error('too long');}L.push(value);}const o=new Uint8Array(n);n=0;for(const p of L){o.set(p,n);n+=p.length;}return o;}
// ---------- track -> bytes. g: a track of ghost.js; h(x,z): height of the snow
function thin(g,h,hz){const V=new DataView(g.d.buffer,g.d.byteOffset,g.d.length),n=g.d.length/B,P=[];let x=0,y=0,z=0;for(let i=0;i<n;i++){const o=i*B;x+=V.getInt16(o,true)/100;y+=V.getInt16(o+2,true)/100;z+=V.getInt16(o+4,true)/100;P.push([g.x+x,g.y+y,g.z+z,V.getInt16(o+6,true)/1e4,V.getUint8(o+10),V.getUint8(o+11),V.getInt8(o+12)/10,V.getUint8(o+13)]);}
  const m=Math.max(3,Math.ceil((n-1)/HZ*hz)+1),o=new Uint8Array((m-1)*7+7);let X=0,Z=0;for(let k=0;k<m;k++){const i=Math.min(n-1,Math.round(k*HZ/hz)),q=P[i],dx=cl(Math.round((q[0]-g.x)/Q)-X,-127,127),dz=cl(Math.round((q[2]-g.z)/Q)-Z,-127,127);X+=dx;Z+=dz;const f=q[7],air=!(f&1);
    // columns instead of rows: equal things side by side pack better
    o[k]=dx&255;o[m+k]=dz&255;o[2*m+k]=Math.round(wrap(q[3])/Math.PI*127)&255;o[3*m+k]=(q[4]>>4)<<4|q[5]>>4;o[4*m+k]=air?cl(Math.round((q[1]-h(q[0],q[2]))*5),0,255):0;o[5*m+k]=air?Math.round(q[6]*8)&255:0;o[6*m+k]=f&15;}
  return [o,m];}
export async function pack(g,c){for(const hz of[2.5,2,1.6,1.3,1,.8,.6,.45]){const [d,m]=thin(g,c.h,hz),H=JSON.stringify([VER,c.k,c.n,G_.indexOf(c.gear),Math.round(g.t*100),Math.round(g.L*10),Math.round(g.x*10),Math.round(g.z*10),Math.round(c.hour*100),W_.indexOf(c.weather),+!!c.fresh,c.who.slice(0,12),hz,m]),u=new TextEncoder().encode(H),a=new Uint8Array(2+u.length+d.length);a[0]=u.length>>8;a[1]=u.length&255;a.set(u,2);a.set(d,2+u.length);const z=await flow(a,new CompressionStream('deflate-raw'),1e5);if(z.length<=MAX||hz===.45)return b64(z);}}
export async function unpack(s){if(!/^[\w-]{40,6000}$/.test(s))throw new Error('link');const a=await flow(un64(s),new DecompressionStream('deflate-raw'),4e4),l=a[0]<<8|a[1];if(l>600||l+2>a.length)throw new Error('link');
  const q=JSON.parse(new TextDecoder().decode(a.subarray(2,2+l)));if(!Array.isArray(q)||q.length!==14||q[0]!==VER)throw new Error('version');const [,k,n,ge,t,L,x,z,ho,we,fr,who,hz,m]=q,num=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
  if(!/^[a-z0-9]{2,20}$/.test(k)||typeof n!=='string'||n.length>90||typeof who!=='string'||who.length>12||!G_[ge]||!W_[we]||!num(t,300,36e4)||!num(L,1000,3e5)||!num(x,-3e5,3e5)||!num(z,-3e5,3e5)||!num(ho,600,2100)||!num(hz,.4,3)||!Number.isInteger(m)||m<3||a.length!==2+l+m*7)throw new Error('link');
  return {k,n,gear:G_[ge],t:t/100,L:L/10,x:x/10,z:z/10,hour:ho/100,weather:W_[we],fresh:!!fr,who:who.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,''),hz,m,d:a.slice(2+l)};}
// ---------- bytes -> a track of ghost.js again, smooth between the points that were kept
export function track(q,W,c){const {d,m,hz}=q,i8=v=>v<<24>>24,P=[];let X=0,Z=0;for(let k=0;k<m;k++){X+=i8(d[k]);Z+=i8(d[m+k]);const x=q.x+X*Q,z=q.z+Z*Q;if(!W.inside(x,z,4))throw new Error('outside');P.push({x,z,ya:i8(d[2*m+k])/127*Math.PI,tk:(d[3*m+k]>>4)*17,br:(d[3*m+k]&15)*17,h:d[4*m+k]/5,fl:i8(d[5*m+k])/8,f:d[6*m+k]&15});}
  const N=Math.max(3,Math.floor(q.t*HZ)+1),L=[],C=(a,b,c,d,u)=>.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u*u*u);for(let i=0;i<N;i++){const f=Math.min(m-1.001,i/HZ*hz),k=f|0,u=f-k,A=P[Math.max(0,k-1)],B_=P[k],D=P[k+1],E=P[Math.min(m-1,k+2)],x=C(A.x,B_.x,D.x,E.x,u),z=C(A.z,B_.z,D.z,E.z,u),n=u<.5?B_:D,air=!(n.f&1);L.push({x,z,y:W.H0(x,z)+(air?B_.h+(D.h-B_.h)*u:0),ya:B_.ya+wrap(D.ya-B_.ya)*u,tk:n.tk,br:n.br,fl:air?Math.abs(D.fl-B_.fl)>3?B_.fl:B_.fl+(D.fl-B_.fl)*u:0,f:n.f});}
  const b=new Uint8Array(N*B),V=new DataView(b.buffer),g={v:2,t:q.t,L:q.L,at:0,x:L[0].x,y:L[0].y,z:L[0].z,d:b},cm=v=>Math.round(v*100);let px=cm(g.x),py=cm(g.y),pz=cm(g.z),s=0,j=1;const S=c.s,R=c.pts;
  for(let i=0;i<N;i++){const e=L[i],o=i*B,w=(k,v,p)=>{const D=cl(cm(v)-p,-32767,32767);V.setInt16(o+k,D,true);return p+D;};px=w(0,e.x,px);py=w(2,e.y,py);pz=w(4,e.z,pz);V.setInt16(o+6,Math.round(wrap(e.ya)*1e4),true);
    // how much the skis stand on edge follows from the bend and the speed
    const a=L[Math.max(0,i-2)],n=L[Math.min(N-1,i+2)],v=Math.hypot(n.x-a.x,n.z-a.z)/(4/HZ),t1=Math.atan2(e.x-a.x,e.z-a.z),t2=Math.atan2(n.x-e.x,n.z-e.z),om=v>1.5&&e.f&1?wrap(t2-t1)/(2/HZ):0;V.setInt8(o+8,cl(Math.round(cl(Math.atan(-om*v/9.81),-1.1,1.1)*80),-127,127));V.setInt8(o+9,0);V.setUint8(o+10,e.tk);V.setUint8(o+11,e.br);V.setInt8(o+12,cl(Math.round(e.fl*10),-127,127));V.setUint8(o+13,e.f);
    let bd=60,bs=s;for(let q=Math.max(1,j-2);q<Math.min(R.length,j+7);q++){const A=R[q-1],D=R[q],dx=D[0]-A[0],dz=D[1]-A[1],u=cl(((e.x-A[0])*dx+(e.z-A[1])*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(e.x-A[0]-dx*u,e.z-A[1]-dz*u);if(d<bd){bd=d;bs=S[q-1]+(S[q]-S[q-1])*u;}}s=Math.max(s,bs);while(j<R.length-1&&S[j]<s)j++;V.setUint16(o+14,cl(Math.round(s*4),0,65535),true);}
  if(!sound(g))throw new Error('track');return g;}
// ---------- the pages. C: T the pages, name(k) of a resort, go(q) loads and starts
export class Dare{
  constructor(C){this.C=C;this.on=null;addEventListener('hashchange',()=>this.look());}
  get waiting(){return /^#d=/.test(location.hash);}
  async look(){if(!this.waiting||this.C.busy())return false;const s=location.hash.slice(3);history.replaceState(null,'',location.pathname+location.search);const T=this.C.T;let q;try{q=await unpack(s);if(!this.C.known(q.k))throw new Error('resort');}catch(e){console.warn(e);T.clear();T.page('slot daily',`<div class="sheet"><h2>${Tr('這封戰帖讀不出來')}</h2><p>${Tr('連結可能沒有複製完整,或是對方用的版本不同。請對方再傳一次。')}</p><div class="act">${T.b(Tr('回首頁'),()=>T.home(),'p')}</div></div>`);return true;}this.show(q);return true;}
  who(q){return q.who||Tr('一位朋友');}
  show(q){const T=this.C.T;T.clear();T.page('slot daily',`<div class="sheet wide"><p class="dd">${Tr('戰帖')}</p><h2>${esc(Tr`${this.who(q)} 向你下戰帖`)}</h2><p class="pl">${esc(this.C.name(q.k))}${SEP}${esc(Nm(q.n))}</p><div class="big">${fmt(q.t)}</div><p>${Tr('對方的幽靈會和你一起出發。天氣和時間都和對方滑的時候一樣,先到終點的贏。')}</p><p class="note">${clockText(q.hour)}${SEP}${{clear:Tr('晴'),cloud:Tr('多雲'),snow:Tr('降雪'),storm:Tr('大雪')}[q.weather]}${SEP}${q.gear==='ski'?Tr('雙板'):Tr('單板')}</p><div class="act">${T.b(Tr('接受挑戰'),()=>this.C.go(q),'p')}${T.b(Tr('先不要'),()=>T.home())}</div></div>`);}
  // the panel at the end of a run: a name if the player wants one, then the link
  async offer(el,g,c){const box=document.createElement('div');box.className='dare';box.innerHTML=`<label>${Tr('署名(可以空白)')}<input maxlength="12" autocomplete="off" spellcheck="false"></label><button class="p">${Tr('複製連結')}</button><p role="status"></p>`;const i=box.querySelector('input'),p=box.querySelector('p');i.value=mine.n||'';i.addEventListener('keydown',e=>e.stopPropagation());i.addEventListener('keyup',e=>e.stopPropagation());
    box.querySelector('button').addEventListener('click',async e=>{e.stopPropagation();try{const u=this.last=location.origin+location.pathname+'#d='+await pack(g,{...c,who:i.value.trim()});try{await navigator.clipboard.writeText(u);p.textContent=Tr('已複製。貼給朋友,對方打開就能和你的幽靈比。');}catch{p.textContent=Tr('瀏覽器不讓網頁複製,請選取下面的連結自己複製:');const a=document.createElement('textarea');a.readOnly=true;a.value=u;p.append(a);a.focus();a.select();}}catch(x){console.error(x);p.textContent=Tr('連結沒有做成功,請再滑一次。');}});el.after(box);el.remove();i.focus();}
  // against the one who sent it
  rows(T){const q=this.on,d=T-q.t;return [[Tr`${this.who(q)} 的時間`,fmt(q.t)],[Tr('結果'),d<-.05?Tr`你贏了 ${(-d).toFixed(1)} 秒`:d>.05?Tr`慢了 ${d.toFixed(1)} 秒`:Tr('平手')]].map(r=>r.map(esc));}
}
