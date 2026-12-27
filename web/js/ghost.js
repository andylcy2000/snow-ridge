// The best run of a player, kept as a track and skied again beside the next attempt. Tracks live in IndexedDB; keys are the
// same as those of the best times: resort|run|gear.
import * as THREE from 'three';
import {Rider} from './rider.js';
import {MOVED} from './keep.js';
const HZ=5,B=18,cl=(x,a,b)=>x<a?a:x>b?b:x,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// ---------- storage
let db=null;const open=()=>db||=new Promise((ok,no)=>{const q=indexedDB.open('snowridge',1);q.onupgradeneeded=()=>q.result.createObjectStore('ghosts');q.onsuccess=()=>ok(q.result);q.onerror=()=>{db=null;no(q.error);};q.onblocked=()=>{db=null;no(new Error('blocked'));};});
const run=async(m,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction('ghosts',m),q=f(t.objectStore('ghosts'));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error);});};
export const store={get:k=>run('readonly',s=>s.get(k)),put:(k,v)=>run('readwrite',s=>s.put(v,k)),clear:()=>run('readwrite',s=>s.clear()),
  async all(){const K=await run('readonly',s=>s.getAllKeys()),V=await run('readonly',s=>s.getAll());return K.map((k,i)=>[k,V[i]]);},
  fill:L=>run('readwrite',s=>{s.clear();for(const [k,v] of L)s.put(v,k);})};
// a stored track: {v,t,L,at,x,y,z,d}; v is the version of the ski physics it was made with. d holds B bytes per sample: steps in cm, then the pose
export const sound=g=>!!g&&(g.v===1||g.v===2)&&[g.t,g.L,g.x,g.y,g.z].every(Number.isFinite)&&g.t>0&&g.d instanceof Uint8Array&&g.d.length%B===0&&g.d.length>=B*3&&g.d.length<B*HZ*3600;
class Track{ // read
  constructor(g){this.g=g;const n=this.n=g.d.length/B,V=new DataView(g.d.buffer,g.d.byteOffset,g.d.length);this.S=[];let x=Math.round(g.x*100),y=Math.round(g.y*100),z=Math.round(g.z*100),s0=0;for(let i=0;i<n;i++){const o=i*B;x+=V.getInt16(o,true);y+=V.getInt16(o+2,true);z+=V.getInt16(o+4,true);const f=V.getUint8(o+13);s0=Math.max(s0,V.getUint16(o+14,true)/4);this.S.push({x:x/100,y:y/100,z:z/100,ya:V.getInt16(o+6,true)/1e4,ed:V.getInt8(o+8)/80,sl:V.getInt8(o+9)/80,tk:V.getUint8(o+10)/255,br:V.getUint8(o+11)/255,fl:V.getInt8(o+12)/10,gr:f&1,cr:f>>1&1,side:f&4?-1:1,gb:f>>3&1,gt:f>>4&7,gP:V.getUint8(o+16)/255,gV:V.getUint8(o+17)/8,s:s0});}}
  // time at which this run had come s metres far
  at(s){const S=this.S;if(s>=S[S.length-1].s)return this.g.t;let a=0,b=S.length-1;while(b-a>1){const m=(a+b)>>1;S[m].s<=s?a=m:b=m;}const d=S[b].s-S[a].s;return Math.min(this.g.t,(a+(d>0?cl((s-S[a].s)/d,0,1):0))/HZ);}
}
export class Ghost{
  constructor(E){this.E=E;this.r=null;this.tr=null;this.rec=null;this.k='';this.a=0;}
  // a fresh attempt: k names run and gear, L is the length of the run (a rebuilt run makes old tracks useless)
  async begin(k,L,gear,show){this.end();this.k=k;this.rec={L,gear,n:0,D:[],p:null};this.w=this.E.w;let g=null;try{g=await store.get(k);/* the run had another name once */if(!g)for(const a in MOVED)if(k.startsWith(MOVED[a]+'|'))g||=await store.get(a+k.slice(MOVED[a].length));}catch{}if(g?.v===1){/* skied with the older physics: put aside */store.put('v1|'+k,g).catch(()=>{});g=null;}if(this.k!==k||!this.rec)return;this.old=sound(g)&&Math.abs(g.L-L)<2?g.t:0;if(!this.old||!show)return;this.tr=new Track(g);this.gear=gear;}
  end(){this.k='';this.tr=null;this.rec=null;this.old=0;this.hide();}
  hide(){if(this.r)this.r.root.visible=false;}
  // seconds behind (+) or ahead (−) of the ghost at s metres
  gap(t,s){return this.tr?t-this.tr.at(s):null;}
  get where(){return this.tr&&this.q?this.q.s:0;}
  // one frame of the run: t is the race clock, s the distance made good
  note(ph,t,s){const R=this.rec;if(!R||t<R.n/HZ)return;const p=ph.p.map(v=>Math.round(v*100)),o=R.p||(R.x0=[...ph.p],p),d=p.map((v,i)=>cl(v-o[i],-32767,32767)),b=new DataView(new ArrayBuffer(B)),i8=v=>cl(Math.round(v),-127,127);
    if(!R.p)d[0]=d[1]=d[2]=0;d.forEach((v,i)=>b.setInt16(i*2,v,true));R.p=o.map((v,i)=>v+d[i]);b.setInt16(6,Math.round(wrap(ph.yaw)*1e4),true);b.setInt8(8,i8(ph.edge*80));b.setInt8(9,i8(ph.slip*80));b.setUint8(10,cl(ph.tuck,0,1)*255);b.setUint8(11,cl(ph.brk,0,1)*255);b.setInt8(12,i8(ph.flip*10));b.setUint8(13,(ph.grounded?1:0)|(ph.crash>0?2:0)|(ph.side<0?4:0)|(ph.grab>.5?8:0)|(ph.gait&7)<<4);b.setUint16(14,cl(Math.round(s*4),0,65535),true);b.setUint8(16,(ph.gP%1+1)%1*255);b.setUint8(17,cl(ph.gV*8,0,255));
    R.D.push(b);R.n++;if(R.n>HZ*3599)this.rec=null;}
  // the run is over in t seconds: keep it when it is the fastest one on record
  async keep(g){this.rec=null;if(!g||this.old&&g.t>=this.old)return false;try{await store.put(this.k,g);return true;}catch{return false;}}
  // the track of the run that has just ended, the best one or not
  take(t){const R=this.rec;if(!R||R.D.length<3)return null;const L=R.D,d=new Uint8Array(L.length*B);L.forEach((b,i)=>d.set(new Uint8Array(b.buffer),i*B));return {v:2,t,L:R.L,at:Date.now(),x:R.x0[0],y:R.x0[1],z:R.x0[2],d};}
  // somebody else's run in place of the own best one
  rival(g){this.tr=new Track(g);this.gear=this.rec?.gear||this.gear;}
  body(){if(this.r&&this.r.gear===this.gear)return this.r;if(!this.r){const r=this.r=new Rider(this.gear,1,2),A=this.u={value:0},V={value:new THREE.Vector3(...[1.,.35,1.])};
      // violet and see-through, denser at the outline
      const soft=m=>{m.fragmentShader=m.fragmentShader.replace(/void main\(\)\{/,'uniform float uGA;uniform vec3 uGC;void main(){').replaceAll('gl_FragColor=vec4(fog(c,vP),1.);','float gr=pow(1.-abs(dot(normalize(vN),normalize(uCam-vP))),1.5);gl_FragColor=vec4(fog(vec3(.50,.01,.62)*(.22+min(dot(c,vec3(.3,.5,.2)),1.)*.9)+uGC*gr*.7,vP),uGA*(.80+.20*gr)*smoothstep(1.6,5.,length(uCam-vP)));');m.uniforms.uGA=A;m.uniforms.uGC=V;m.transparent=true;m.depthWrite=true;m.needsUpdate=true;};soft(r.bm);soft(r.mat);this.E.near.add(r.root);}else this.r.build(this.gear,1);return this.r;}
  // draw the ghost where it was t seconds into its run
  step(dt,t,ph){const T=this.tr;if(!T||this.w!==this.E.w){this.hide();return;}const S=T.S,f=cl(t*HZ,0,S.length-1),i=Math.min(S.length-2,f|0),A=S[i],Z=S[i+1];let u=f-i;const jump=Math.hypot(Z.x-A.x,Z.z-A.z)>14;if(jump)u=0;const m=(a,b)=>a+(b-a)*u,W=this.E.w,r=this.body();
    const x=m(A.x,Z.x),z=m(A.z,Z.z),ya=A.ya+wrap(Z.ya-A.ya)*u,air=!A.gr,y=air?m(A.y,Z.y):W.seen(x,z),v=jump?0:Math.hypot(Z.x-A.x,Z.y-A.y,Z.z-A.z)*HZ;this.q={x,y,z,s:m(A.s,Z.s)};
    const over=t>T.g.t+1.2,d=Math.hypot(x-ph.p[0],z-ph.p[2]),want=over||d>420?0:.85*cl((d-.8)/5,.12,1);this.a+=(want-this.a)*(1-Math.exp(-6*dt));this.u.value=this.a;r.root.visible=this.a>.02;if(!r.root.visible)return;
    const g=W.sample(x,z,[0,0,0]),nl=1/Math.hypot(g[1],1,g[2]),sx=Math.sin(ya),cz=Math.cos(ya),fv=air?0:g[1]*sx+g[2]*cz,fl=1/Math.hypot(1,fv);this.tum=A.cr?(this.tum||0)+dt*5:0;const yb=wrap(Z.ya-A.ya)*HZ;this.lat=(this.lat||0)+((air?0:cl(-yb*v/9.81,-1.3,1.3))-(this.lat||0))*(1-Math.exp(-7*dt));
    r.pose({pos:[x,y,z],f:[sx*fl,fv*fl,cz*fl],n:[-g[1]*nl,nl,-g[2]*nl],edge:m(A.ed,Z.ed),latG:this.lat,tuck:m(A.tk,Z.tk),slip:m(A.sl,Z.sl),brk:m(A.br,Z.br),side:A.side,comp:0,grounded:!air,flip:Math.abs(Z.fl-A.fl)>3?A.fl:m(A.fl,Z.fl),grab:A.gb,charge:0,speed:v,crash:A.cr,tum:this.tum,gait:A.gt,gP:A.gt?(A.gP+((Z.gP-A.gP+1.5)%1-.5)*u+1)%1:0,gV:A.gV,time:this.E.time},Math.max(dt,.001));}
}
