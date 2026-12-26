// Loads one resort's data; CPU-side terrain sampling shared by physics, trees and props.
import * as THREE from 'three';
import {U} from './glsl.js';
import {moguls,pillow,wild,heap,FEEL,WILD,HEAP} from './micro.js';
import {Park} from './park.js';
import {Ruyi} from './ruyi.js';
import {Oly} from './oly.js';
import {slopes} from './ground.js';
import {json,bytes,list} from './file.js';
function slopeTex({o,m},nx,nz,aniso=8){const t=new THREE.DataTexture(o,nx,nz,m===4?THREE.RGBAFormat:THREE.RGFormat,THREE.HalfFloatType);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;t.needsUpdate=true;return t;}
function heightTex(h,nx,nz){const t=new THREE.DataTexture(h,nx,nz,THREE.RedFormat,THREE.FloatType);t.magFilter=t.minFilter=THREE.NearestFilter;t.needsUpdate=true;return t;}
function rgba(d,w,h,aniso=8){const t=new THREE.DataTexture(d,w,h);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;t.needsUpdate=true;return t;}
// the numbers are worked out beside the page (ground-worker.js): the page keeps moving, and the ground and the mountains around it are done at the same time
function aside(fn,args,prog){return new Promise((ok,no)=>{let k;try{k=new Worker(new URL('./ground-worker.js',import.meta.url),{type:'module'});}catch(e){no(e);return;}k.onmessage=({data:d})=>{if(d.p)return prog?.();k.terminate();d.err?no(new Error(d.err)):ok(d.ok);};k.onerror=e=>{e.preventDefault?.();k.terminate();no(new Error(e.message||'worker'));};k.postMessage([fn,args]);});}
const work=async(fn,args,prog)=>{if(self.Worker)try{return await aside(fn,args,prog);}catch(e){console.warn('worker',e.message);}return (await import('./ground.js'))[fn](...args,prog);};
export class World{
  static async load(key,prog){
    const w=new World(),b=new URL(`data/${key}/`,document.baseURI).href,m=await json(b+'meta.json');prog?.(.1);let n=0;const step=()=>prog?.(.1+.75*(++n/9));
    const [c,r,city]=await Promise.all([work('core',[list(b,['height.png','mask1.png','mask2.png','mask3.png']),m],step),work('rings',[list(b,['mid.png','midcover.png','far.png']),m],step),m.city?bytes(b+m.city):null]);w.cityBuf=city||undefined;
    const {hf,sl,slm,...rest}=c;Object.assign(w,rest);if(w.meta.part)w.meta.key=key.replace(/\d+$/,'');const M=w.meta,nx=w.nx,nz=w.nz,N=nx*nz;let sd=slm&&{o:sl,m:slm};
    if(M.hills){w.jump=new Ruyi(w);w.feat=new Oly(w);for(let i=0;i<N;i++)hf[i]=THREE.DataUtils.toHalfFloat(w.sd[i]);sd=slopes(w.h,nx,nz,w.cell,hf);w.span();}
    w.tex={height:heightTex(w.h,nx,nz),slope:slopeTex(sd,nx,nz,16),m1:rgba(w.m1,nx,nz),m2:rgba(w.m2,nx,nz)};
    const ts=w.tex.sd=new THREE.DataTexture(hf,nx,nz,THREE.RedFormat,THREE.HalfFloatType);ts.magFilter=THREE.LinearFilter;ts.minFilter=THREE.LinearMipmapLinearFilter;ts.generateMipmaps=true;ts.anisotropy=16;ts.needsUpdate=true;
    for(const k of ['mid','far']){const g=w[k]=r[k];g.height=heightTex(g.h,g.n,g.n);g.slope=slopeTex(g.sl,g.n,g.n,8);delete g.sl;}w.mid.cover=rgba(r.cover.d,r.cover.w,r.cover.h);prog?.(.95);
    w.part=key;w.over=null;w.decks=(M.decks||[]).map(([x0,z0,y0,x1,z1,y1,b])=>{const L=Math.hypot(x1-x0,z1-z0);return {x0,z0,y0,L,b:b/2,ux:(x1-x0)/L,uz:(z1-z0)/L,k:(y1-y0)/L};});w.latTex();const pk=w.meta.courses.find(c=>c.park);if(pk)w.park=new Park(w,pk);return w;
  }
  span(){let lo=1e9,hi=-1e9;for(let i=0,N=this.nx*this.nz;i<N;i+=7){const v=this.h[i];if(v<lo)lo=v;if(v>hi)hi=v;}this.lo=lo;this.hi=hi;}
  latTex(){const {nx,nz,latA:L}=this;
    const t=this.tex.lat=new THREE.DataTexture(L,nx,nz,THREE.RedFormat,THREE.FloatType);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;}
  CD(x,z){return this.lin(this.cd,0,1,x,z);}
  bind(){U.uPkL.value.z=0;U.uFxN.value=0;this.feat?.bind();this.park?.bind(true);U.tLat.value=this.tex.lat;U.tHeight.value=this.tex.height;U.tSlope.value=this.tex.slope;U.tSd.value=this.tex.sd;U.tM1.value=this.tex.m1;U.tM2.value=this.tex.m2;U.uHalf.value.set(this.hx,this.hz);U.uGrid.value.set(this.nx,this.nz);U.uCell.value=this.cell;}
  dispose(){this.park?.dispose();this.feat?.dispose();for(const t of [...Object.values(this.tex),this.mid.height,this.mid.slope,this.mid.cover,this.far.height,this.far.slope])t.dispose();
    // hand the memory (some 300 MB) back at once instead of whenever the browser gets round to it: the next resort is already there
    for(const o of [this,this.mid,this.far])for(const k in o)if(ArrayBuffer.isView(o[k])&&o[k].length>1e5)o[k].buffer.transfer?.(0);for(const t of [...Object.values(this.tex),this.mid.slope,this.mid.cover,this.far.slope]){const b=t.image?.data?.buffer;if(b?.byteLength)b.transfer?.(0);}}
  // cubic B-spline height + gradient; g=[h,dh/dx,dh/dz]
  // bridges: the snow on the deck counts for whoever is up there (`over`: the decks that apply), the ground below for everybody else
  deck(x,z){for(const d of this.over){const a=x-d.x0,b=z-d.z0,s=a*d.ux+b*d.uz;if(s>-2.5&&s<d.L+2.5&&Math.abs(b*d.ux-a*d.uz)<d.b+.6)return d;}return null;}
  up(d,x,z){return d.y0+Math.min(d.L,Math.max(0,(x-d.x0)*d.ux+(z-d.z0)*d.uz))*d.k;}
  // p: position of the feet, v: velocity. Finds the deck underfoot; its railings keep the rider on it
  bridge(p,v){this.over=null;for(const d of this.decks){const a=p[0]-d.x0,b=p[2]-d.z0,s=a*d.ux+b*d.uz,q=b*d.ux-a*d.uz;if(s<-2.5||s>d.L+2.5||Math.abs(q)>d.b+3||p[1]<d.y0+s*d.k-2.2)continue;this.over=[d];const m=d.b-.45,e=Math.abs(q)-m;if(e>0&&s>0&&s<d.L&&p[1]<d.y0+s*d.k+1.3){const n=Math.sign(q),nx=-d.uz*n,nz=d.ux*n;p[0]-=nx*e;p[2]-=nz*e;const k=v?v[0]*nx+v[2]*nz:0;if(k>0){v[0]-=nx*k*1.2;v[2]-=nz*k*1.2;return k;}}return 0;}return 0;}
  sample(x,z,g){const d=this.over&&this.deck(x,z);if(d){g[0]=this.up(d,x,z);g[1]=d.ux*d.k;g[2]=d.uz*d.k;return g;}this.base(x,z,g);if(this.park)this.park.add(x,z,g);if(this.jump)this.jump.add(x,z,g);if(this.feat)this.feat.add(x,z,g);return g;}
  base(x,z,g){
    const s=(x+this.hx)/this.cell,t=(z+this.hz)/this.cell,i=Math.floor(s),j=Math.floor(t),f=s-i,e=t-j,nx=this.nx,nz=this.nz,H=this.h;
    const a=1-f,b=1-e,w0=a*a*a/6,w1=(3*f*f*f-6*f*f+4)/6,w2=(3*a*a*a-6*a*a+4)/6,w3=f*f*f/6,d0=-a*a/2,d1=(3*f*f-4*f)/2,d2=-(3*a*a-4*a)/2,d3=f*f/2;
    const V=[b*b*b/6,(3*e*e*e-6*e*e+4)/6,(3*b*b*b-6*b*b+4)/6,e*e*e/6],D=[-b*b/2,(3*e*e-4*e)/2,-(3*b*b-4*b)/2,e*e/2];
    const c=v=>v<0?0:v>=nx?nx-1:v,i0=c(i-1),i1=c(i),i2=c(i+1),i3=c(i+2);let h=0,gx=0,gz=0;
    for(let k=0;k<4;k++){let r=j-1+k;r=(r<0?0:r>=nz?nz-1:r)*nx;const p=H[r+i0],q=H[r+i1],u=H[r+i2],v=H[r+i3],m=w0*p+w1*q+w2*u+w3*v;h+=V[k]*m;gx+=V[k]*(d0*p+d1*q+d2*u+d3*v);gz+=D[k]*m;}
    g[0]=h;g[1]=gx/this.cell;g[2]=gz/this.cell;return g;
  }
  lin(A,ch,st,x,z){const s=Math.min(this.nx-1.001,Math.max(0,(x+this.hx)/this.cell)),t=Math.min(this.nz-1.001,Math.max(0,(z+this.hz)/this.cell)),i=s|0,j=t|0,f=s-i,e=t-j,k=(j*this.nx+i)*st+ch,r=this.nx*st;return (A[k]*(1-f)+A[k+st]*f)*(1-e)+(A[k+r]*(1-f)+A[k+r+st]*f)*e;}
  H0(x,z){return this.lin(this.h,0,1,x,z);}
  SD(x,z){return this.lin(this.sd,0,1,x,z);}
  M(ch,x,z){return this.lin(this.m1,ch,4,x,z)/255;} // 0 tree 1 conifer 2 mogul 3 ungroomed
  R(ch,x,z){return this.lin(this.m2,ch,4,x,z)/255;} // 0 road 1 water 2 built 3 canopy
  micro(x,z){const f=this.fl?this.fl(x,z):0;return f>.99?0:this.micro0(x,z)*(1-f);}
  micro0(x,z){
    const m=this.M(2,x,z),sd=this.SD(x,z);let r=0,un=Math.max(this.M(3,x,z),sd<0?Math.min(1,-sd/6):0);
    if(m>.01)r+=m*moguls(x,z);if(un>.01){/* ice is level */const t=Math.min(1,Math.max(0,(this.R(1,x,z)-.1)/.5));un*=1-t*t*(3-2*t);}if(un>.01)r+=un*pillow(x,z);
    return r;
  }
  // how much of the off-piste relief applies here: none on a run, all of it a dozen metres outside
  wildK(x,z){const t=Math.min(1,Math.max(0,(-this.SD(x,z)-1)/11));return Math.max(t*t*(3-2*t),.30*this.M(3,x,z))*(1-Math.max(this.R(1,x,z),this.R(2,x,z)))*(this.fl?1-this.fl(x,z):1);}
  wild(x,z){const k=this.wildK(x,z);return k>.01?k*wild(x,z):0;}
  // what the skier feels is a softened version of the relief you see (FEEL is mirrored in terrain.js around the rider)
  ground(x,z){const d=this.over&&this.deck(x,z);if(d)return this.up(d,x,z);const g=this._g||(this._g=[0,0,0]),h=this.sample(x,z,g)[0];return h+this.micro(x,z)*FEEL+this.wild(x,z)*WILD+(this.wear>.02?this.heap(x,z,g)*HEAP:0);}
  seen(x,z){const d=this.over&&this.deck(x,z);if(d)return this.up(d,x,z);const g=this._g||(this._g=[0,0,0]),h=this.sample(x,z,g)[0];return h+this.micro(x,z)+this.wild(x,z)+(this.wear>.02?this.heap(x,z,g):0);}
  // heaps on worn groomed snow (wear is set by the engine from the time of day)
  heap(x,z,g){const t=Math.min(1,Math.max(0,(this.SD(x,z)+.5)/5));if(t<=0)return 0;const k=this.wear*t*t*(3-2*t)*(1-this.M(2,x,z))*(1-this.M(3,x,z))*(this.fl?1-this.fl(x,z):1);return k>.01?heap(x,z,k,Math.hypot(g[1],g[2])):0;}
  inside(x,z,m=30){return Math.abs(x)<this.hx-m&&Math.abs(z)<this.hz-m;}
  nearestCourse(x,z){let b=null,bd=1e9;for(const c of this.meta.courses)for(let i=0;i<c.pts.length;i++){const d=Math.hypot(c.pts[i][0]-x,c.pts[i][1]-z);if(d<bd){bd=d;b=c;}}return bd<45?b:null;}
}
