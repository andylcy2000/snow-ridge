// The numbers of a resort: reads its pictures (height, masks) and shapes the ground for skiing. Only plain arrays, no three.js and nothing of the page,
// so that it can run in a worker (ground-worker.js). world.js makes the textures from the result.
import {blob} from './file.js';
async function px(url){
  const b=await blob(url),bm=await createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  const c=new OffscreenCanvas(bm.width,bm.height),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(bm,0,0);const d=x.getImageData(0,0,bm.width,bm.height);bm.close();return {w:d.width,h:d.height,d:d.data};
}
const h16=(p,h0,s)=>{const n=p.w*p.h,o=new Float32Array(n),d=p.d;for(let i=0,k=0;i<n;i++,k+=4)o[i]=h0+(d[k]*256+d[k+1])*s;return o;};
// 16-bit floats, rounded the same way as three.js does it
const f32=new Float32Array(1),u32=new Uint32Array(f32.buffer),HB=new Uint32Array(512),HS=new Uint32Array(512);
for(let i=0;i<256;i++){const e=i-127;let b=0x7c00,s=24;if(e<-27)b=0;else if(e<-14){b=0x400>>(-e-14);s=-e-1;}else if(e<=15){b=(e+15)<<10;s=13;}else if(e>=128)s=13;HB[i]=b;HB[i|256]=b|0x8000;HS[i]=HS[i|256]=s;}
const half=v=>{f32[0]=v>65504?65504:v<-65504?-65504:v;const f=u32[0],e=f>>>23&0x1ff;return HB[e]+((f&0x7fffff)>>HS[e]);};
// slope in x and z; with `sd` also that number per point (distance to the edge of the run)
export function slopes(h,nx,nz,cell,sd=null){
  const m=sd?4:2,o=new Uint16Array(nx*nz*m);
  for(let j=0;j<nz;j++){const a=Math.max(0,j-1)*nx,b=Math.min(nz-1,j+1)*nx,r=j*nx;for(let i=0;i<nx;i++){const l=i?i-1:0,q=i<nx-1?i+1:i,k=(r+i)*m;o[k]=half((h[r+q]-h[r+l])/(2*cell));o[k+1]=half((h[b+i]-h[a+i])/(2*cell));if(sd)o[k+2]=sd[r+i];}}
  return {o,m};
}
class Ground{
  // lakes are level ground (drawn as ice) with their banks just above it; the bed of the sulphur pond lies right under its water
  shore(){const {nx,nz,cell}=this,H=this.h;for(const l of this.meta.lakes){const P=l.pts,n=P.length;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const [x,z] of P){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
    for(let j=Math.max(0,Math.floor((z0-14+this.hz)/cell));j<=Math.min(nz-1,Math.ceil((z1+14+this.hz)/cell));j++)for(let k=Math.max(0,Math.floor((x0-14+this.hx)/cell));k<=Math.min(nx-1,Math.ceil((x1+14+this.hx)/cell));k++){
      const x=k*cell-this.hx,z=j*cell-this.hz;let d=1e9,ins=false;for(let i=0,q=n-1;i<n;q=i++){const [ax,az]=P[q],[bx,bz]=P[i],ux=bx-ax,uz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz||1)));d=Math.min(d,Math.hypot(x-ax-t*ux,z-az-t*uz));if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)ins=!ins;}
      const i=j*nx+k;const wet=ins||d<1.5;if(wet)H[i]=l.y+(l.k?.05:0);else if(d<13)H[i]=Math.max(H[i],l.y+.32);if(d<13||wet)this.m2[i*4+1]=wet?l.k?150:255:0;/* around the warm sulphur water lies snow, not ice; its bed is as level as a built-up place */if(wet&&l.k)this.m2[i*4+2]=255;}}}
  // the height a run has at each of its points: that of the bridge where it crosses one, not that of the river below
  under(x,z,m=6){for(const [x0,z0,y0,x1,z1,y1] of this.meta.decks||[]){const L=Math.hypot(x1-x0,z1-z0),u=(x1-x0)/L,v=(z1-z0)/L,s=(x-x0)*u+(z-z0)*v;if(s>-m&&s<L+m&&Math.abs((z-z0)*u-(x-x0)*v)<16)return y0+(y1-y0)*Math.min(1,Math.max(0,s/L));}return null;}
  heights(c,P=c.pts){const D=this.meta.decks?.length&&/^(台|雪季)/.test(c.name);return P.map(p=>(D?this.under(p[0],p[1],2):null)??this.H0(p[0],p[1]));}
  // the ground meets both ends of a bridge at the height of its deck
  abut(){const {nx,nz,cell}=this,ss=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};for(const [x0,z0,y0,x1,z1,y1] of this.meta.decks||[]){const L=Math.hypot(x1-x0,z1-z0),u=(x1-x0)/L,v=(z1-z0)/L;for(const [x,z,y,o] of[[x0,z0,y0,-1],[x1,z1,y1,1]]){const ci=Math.round((x+this.hx)/cell),cj=Math.round((z+this.hz)/cell);for(let j=Math.max(0,cj-8);j<=Math.min(nz-1,cj+8);j++)for(let i=Math.max(0,ci-8);i<=Math.min(nx-1,ci+8);i++){const a=i*cell-this.hx-x,b=j*cell-this.hz-z,s=(a*u+b*v)*o,q=Math.abs(b*u-a*v),w=(1-ss(9,34,s))*(1-ss(8,18,q))*ss(-7,-1,s),k=j*nx+i;this.h[k]+=(y-this.h[k])*w;}}}}
  // mapped ways sometimes run past the low point and climb again: end the run at its bottom
  trim(){for(const c of this.meta.courses){let P=c.pts;for(let i=0;i<P.length-3;i++)for(let j=Math.min(P.length-1,i+14);j>i+2;j--)if(Math.hypot(P[j][0]-P[i][0],P[j][1]-P[i][1])<10){P=[...P.slice(0,i+1),...P.slice(j+1)];break;}for(let i=0;i<P.length-16;i++)for(let j=Math.min(P.length-1,i+70);j>i+14;j--)if(Math.hypot(P[j][0]-P[i][0],P[j][1]-P[i][1])<8&&Math.abs(this.H0(...P[i])-this.H0(...P[j]))<4){P=[...P.slice(0,i+1),...P.slice(j+1)];break;}c.pts=P;const h=this.heights(c,P),n=P.length;let lo=0,hi=0;for(let i=1;i<n;i++){if(h[i]<h[lo])lo=i;if(h[i]>h[hi])hi=i;}let a=0,b=n;if(h[n-1]-h[lo]>7&&lo>n*.4)b=lo+1;if(h[hi]-h[0]>7&&hi<n*.5)a=hi;if(a||b<n)c.pts=P.slice(a,b);}}
  lengths(){for(const c of this.meta.courses){let L=0;c.s=[0];for(let i=1;i<c.pts.length;i++)c.s.push(L+=Math.hypot(c.pts[i][0]-c.pts[i-1][0],c.pts[i][1]-c.pts[i-1][1]));c.L=L;}}
  // Groom the runs: a 5 m DEM leaves cat-tracks tilted sideways and dotted with false climbs.
  grade(pass){const {nx,nz}=this,H=this.h,D=new Float32Array(H.length);for(const c of this.meta.courses){const n=c.pts.length,h=this.heights(c),drop=(h[0]-h[n-1])/c.L,k=Math.max(.004,Math.min(.045,drop*.6)),g=h.map((v,i)=>v+k*c.s[i]),a=g.slice(),b=g.slice();for(let i=1;i<n;i++)a[i]=Math.min(a[i],a[i-1]);for(let i=n-2;i>=0;i--)b[i]=Math.max(b[i],b[i+1]);c.gh=g.map((v,i)=>(a[i]+b[i])/2-k*c.s[i]);
      c.w=c.pts.map(p=>Math.max(2.5,this.SD(p[0],p[1])));c.w=c.w.map((v,i)=>Math.min(v,((c.w[i-1]??v)+v+(c.w[i+1]??v))/3));}
    const cs=this.meta.courses,at=(A,c,s)=>{let i=Math.min(c.s.length-2,Math.max(0,Math.floor(s/c.L*(c.s.length-1))));while(i>0&&c.s[i]>s)i--;while(i<c.s.length-2&&c.s[i+1]<s)i++;const f=(s-c.s[i])/(c.s[i+1]-c.s[i]||1);return A[i]+(A[i+1]-A[i])*f;},ss=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
    for(const c of cs){const h=this.heights(c);c.dh=c.gh.map((v,i)=>Math.max(-3,Math.min(3,v-h[i])));}const decks=!!this.meta.decks?.length;
    for(let q=0;q<H.length;q++){const id=this.cid[q];if(id<0)continue;const d=this.cd[q];if(d>40||decks&&this.under((q%nx)*this.cell-this.hx,Math.floor(q/nx)*this.cell-this.hz)!==null)continue;const c=cs[id],s=this.cs[q],w=at(c.w,c,s),nf=1-ss(8,15,w),bw=Math.max(5,Math.min(w+1.5,9)),y=at(c.gh,c,s),dh=at(c.dh,c,s);let v=H[q]+dh*(1-ss(12,40,d));v+=(y-v)*nf*(1-ss(bw,bw+11,d));D[q]=Math.max(-9,Math.min(9,v-H[q]));}
    // where runs cross, neighbouring cells follow different runs: blur the correction so no ledge is left
    for(let p=0;p<(pass<3?3:1);p++){const B=D.slice();for(let j=1;j<nz-1;j++)for(let i=1,q=j*nx+1;i<nx-1;i++,q++)D[q]=(B[q]*4+(B[q-1]+B[q+1]+B[q-nx]+B[q+nx])*2+B[q-nx-1]+B[q-nx+1]+B[q+nx-1]+B[q+nx+1])/16;}
    const out=H.slice();for(let q=0;q<H.length;q++)out[q]+=D[q];this.h=out;}
  // Real pistes are cut into the hillside: hardly any slope across, whatever the mountain does there. The survey (30 m in most places) shows only the mountain, so a run that
  // traverses it leaned by up to 37 degrees and threw everybody off. Here each run is turned level about its centre line as far as its kind asks for, the difference to the
  // hillside is spread over the banks beside it (a membrane: held on the runs and 45 m out, relaxed in between, also where two runs meet).
  bench(){const {nx,nz,cell,hx,hz,h:H,cd,cid,cs:CS,latA,sd,m2}=this,N=H.length,cs=this.meta.courses,Q=16,ss=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);},decks=!!this.meta.decks?.length;
    const X=cs.map(c=>{const n=Math.max(2,Math.ceil(c.L/5)+1),st=c.L/(n-1),e=new Float32Array(n),wd=new Float32Array(n),x=new Float32Array(n),z=new Float32Array(n);let i=1;for(let k=0;k<n;k++){const s=k*st;while(i<c.s.length-1&&c.s[i]<s)i++;const f=Math.min(1,(s-c.s[i-1])/(c.s[i]-c.s[i-1]||1)),p=c.pts[i-1],q=c.pts[i];x[k]=p[0]+(q[0]-p[0])*f;z[k]=p[1]+(q[1]-p[1])*f;}
      const lim=Math.tan(((c.surf==='g'?[3,5,7,9]:[5,8,11,15])[c.level-1]??7)/57.3);if(c.park)return {e,wd,st};
      for(let k=0;k<n;k++){const a=Math.max(0,k-2),b=Math.min(n-1,k+2),l=Math.hypot(x[b]-x[a],z[b]-z[a])||1,ux=(x[b]-x[a])/l,uz=(z[b]-z[a])/l,w=Math.max(2.5,this.SD(x[k],z[k])),r=Math.max(5,Math.min(w,Q)*.8);wd[k]=w;
        const g=(this.H0(x[k]-uz*r,z[k]+ux*r)-this.H0(x[k]+uz*r,z[k]-ux*r))/(2*r);/* wide open slopes keep more of theirs: there is room */const m=lim*(1+ss(24,44,w));e[k]=Math.sign(g)*Math.max(0,Math.abs(g)-m)*ss(30,75,Math.min(hx-Math.abs(x[k]),hz-Math.abs(z[k])));/* at the border the ground has to meet the mountains around */}
      for(let p=0;p<6;p++){const o=e.slice();for(let k=0;k<n;k++)e[k]=(o[Math.max(0,k-1)]+2*o[k]+o[Math.min(n-1,k+1)])/4;}return {e,wd,st};});
    // 1 = held on a run, 2 = free (banks, and where neighbours belong to other runs or another part of the same one)
    const K=new Uint8Array(N),D=new Float32Array(N),L=[];
    for(let q=0;q<N;q++){const id=cid[q];if(id<0||cd[q]>45)continue;const i=q%nx,j=(q-i)/nx;if(!i||!j||i===nx-1||j===nz-1||decks&&this.under(i*cell-hx,j*cell-hz)!==null)continue;/* houses keep the ground they were built on */if(m2[q*4+2]>120&&sd[q]<-1)continue;const o=X[id],k=Math.min(o.e.length-1,Math.round(CS[q]/o.st)),w=Math.max(4,Math.min(Q,o.wd[k]+1));K[q]=2;
      if(cd[q]<=w){let odd=false;const u=cd[q]<9?1:2;/* beside another run at least the middle of each stays level */for(const r of[q-u,q+u,q-u*nx,q+u*nx])if(r>=0&&r<N&&cid[r]>=0&&(cid[r]!==id&&cd[r]<w||cid[r]===id&&Math.abs(CS[r]-CS[q])>45)){odd=true;break;}D[q]=Math.max(-10,Math.min(10,-o.e[k]*latA[q]));if(!odd)K[q]=1;}}
    for(let q=0;q<N;q++)if(K[q]===2)L.push(q);const I=Int32Array.from(L);for(let p=0;p<46;p++)for(let a=0;a<I.length;a++){const q=p&1?I[I.length-1-a]:I[a];D[q]+=1.35*((D[q-1]+D[q+1]+D[q-nx]+D[q+nx])/4-D[q]);}
    for(let q=0;q<N;q++)if(D[q])H[q]+=D[q];}
  // a winch cat irons out the metre-scale lumps the elevation model leaves on a wide piste; the big rolls stay
  roll(){const {nx,nz}=this,W=new Float32Array(this.h.length);for(let q=0;q<W.length;q++){const t=Math.min(1,Math.max(0,(this.sd[q]-4)/8));W[q]=t*t*(3-2*t);}let H=this.h;for(let p=0;p<7;p++){const O=H.slice();for(let j=1;j<nz-1;j++)for(let i=1,q=j*nx+1;i<nx-1;i++,q++){if(!W[q])continue;const b=(H[q]*4+(H[q-1]+H[q+1]+H[q-nx]+H[q+nx])*2+H[q-nx-1]+H[q-nx+1]+H[q+nx-1]+H[q+nx+1])/16;O[q]+=(b-H[q])*W[q];}H=O;}this.h=H;}
  // nearest run centreline: distance (obstacle clearance) and signed lateral offset (groomer direction)
  index(){const {nx,nz,cell,hx,hz}=this,N=nx*nz,D=this.cd=new Float32Array(N).fill(1e3),L=this.latA=new Float32Array(N),I=this.cid=new Int16Array(N).fill(-1),S=this.cs=new Float32Array(N),R=95;this.meta.courses.forEach((c,ci)=>{for(let k=1;k<c.pts.length;k++){const [ax,az]=c.pts[k-1],[bx,bz]=c.pts[k],dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1,l=Math.sqrt(l2),i0=Math.max(0,Math.floor((Math.min(ax,bx)-R+hx)/cell)),i1=Math.min(nx-1,Math.ceil((Math.max(ax,bx)+R+hx)/cell)),j0=Math.max(0,Math.floor((Math.min(az,bz)-R+hz)/cell)),j1=Math.min(nz-1,Math.ceil((Math.max(az,bz)+R+hz)/cell));
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const X=i*cell-hx-ax,Z=j*cell-hz-az,t=Math.max(0,Math.min(1,(X*dx+Z*dz)/l2)),u=X-dx*t,v=Z-dz*t,d=Math.sqrt(u*u+v*v),q=j*nx+i;if(d<D[q]){D[q]=d;I[q]=ci;S[q]=c.s[k-1]+l*t;L[q]=(Z*dx-X*dz)<0?-d:d;}}}});}
  lin(A,ch,st,x,z){const s=Math.min(this.nx-1.001,Math.max(0,(x+this.hx)/this.cell)),t=Math.min(this.nz-1.001,Math.max(0,(z+this.hz)/this.cell)),i=s|0,j=t|0,f=s-i,e=t-j,k=(j*this.nx+i)*st+ch,r=this.nx*st;return (A[k]*(1-f)+A[k+st]*f)*(1-e)+(A[k+r]*(1-f)+A[k+r+st]*f)*e;}
  H0(x,z){return this.lin(this.h,0,1,x,z);}
  SD(x,z){return this.lin(this.sd,0,1,x,z);}
}
// placed from the map: the summit station of Zao with its shop, and the statue 90 m east of its door, which looks at it
const ZAO={zao:[{k:'zao_st',x:1190.8,z:585.9,a:.1856,w:45.5,d:22.9},{k:'zao_jizo',x:1303.2,z:565.2,a:-1.30,w:5,d:4}]};
// the ski area itself
export async function core(F,m,step){
  const w=new Ground();w.meta=m;wings(m);if(ZAO[m.key])m.landmarks=ZAO[m.key];const [H,m1,m2,m3]=await Promise.all(['height.png','mask1.png','mask2.png','mask3.png'].map(u=>px(F[u]).then(r=>(step?.(),r))));
    const nx=w.nx=m.nx,nz=w.nz=m.nz,N=nx*nz; w.cell=m.cell; w.hx=(nx-1)*m.cell/2; w.hz=(nz-1)*m.cell/2; w.h=h16(H,m.h0,m.hs);
    // signed distance to the piste edge (m), blurred to hide 8-bit steps
    let sd=new Float32Array(N);for(let i=0;i<N;i++)sd[i]=(m1.d[i*4]-128)/2;
    const tmp=new Float32Array(N);for(let p=0;p<2;p++){for(let j=0;j<nz;j++)for(let i=0,r=j*nx;i<nx;i++)tmp[r+i]=.25*(sd[r+Math.max(0,i-1)]+sd[r+Math.min(nx-1,i+1)])+.5*sd[r+i];for(let j=0;j<nz;j++){const r=j*nx,a=Math.max(0,j-1)*nx,c=Math.min(nz-1,j+1)*nx;for(let i=0;i<nx;i++)sd[r+i]=.25*(tmp[a+i]+tmp[c+i])+.5*tmp[r+i];}}
    w.sd=sd; const M1=w.m1=new Uint8Array(N*4),M2=w.m2=new Uint8Array(N*4);
    for(let j=0,i=0;j<nz;j++)for(let k=0;k<nx;k++,i++){const a=i*4,q=(Math.min(m3.h-1,j>>1)*m3.w+Math.min(m3.w-1,k>>1))*4;M1[a]=m1.d[a+1];M1[a+1]=m1.d[a+2];M1[a+2]=m2.d[a];M1[a+3]=m2.d[a+1];M2[a]=m2.d[a+2];/* where a run crosses a lake the ice lies under its snow */{const s=sd[i];M2[a+1]=s>-4?m3.d[q]*Math.min(1,Math.max(0,-s/4)):m3.d[q];}M2[a+2]=m3.d[q+1];M2[a+3]=m3.d[q+2];}
    w.trim();w.lengths();w.index();for(let k=0;k<3;k++)w.grade(k);w.bench();w.grade(3);w.bench();w.roll();w.abut();
    const hf=new Uint16Array(N);for(let i=0;i<N;i++)hf[i]=half(sd[i]);
    swells(w);if(m.lakes)w.shore();else calm(w);step?.();
    let lo=1e9,hi=-1e9;for(let i=0;i<N;i+=7){const v=w.h[i];if(v<lo)lo=v;if(v>hi)hi=v;}w.lo=lo;w.hi=hi;
    // with a jumping hill the ground still changes (ruyi.js), its slopes come after that
    const q=m.hills?null:slopes(w.h,nx,nz,w.cell,hf);step?.();return {...w,hf,sl:q?.o,slm:q?.m};
}
// the mountains around it: every point lower by the curve of the earth
export async function rings(F,m,step){
  const [mid,mc,far]=await Promise.all(['mid.png','midcover.png','far.png'].map(u=>px(F[u]).then(r=>(step?.(),r))));
  const ring=(p,i)=>{const h=h16(p,i.h0,i.hs),c=i.size/(i.n-1),o=i.size/2;for(let z=0,k=0;z<i.n;z++)for(let x=0;x<i.n;x++,k++){const X=x*c-o,Z=z*c-o;h[k]-=(X*X+Z*Z)/14.8e6;}return {h,n:i.n,size:i.size,cell:c,sl:slopes(h,i.n,i.n,c)};};
  return {mid:ring(mid,m.mid),far:ring(far,m.far),cover:{d:new Uint8Array(mc.d.buffer),w:mc.w,h:mc.h}};
}
// Off the runs the snow lies over gullies, buried logs and drifts the 5 m survey smooths away: add rolls 15-45 m long to the terrain itself,
// fading in away from the runs, so trees, lifts, shadows and the skier all share them.
// very large outlines are hotels built around a courtyard: show them as wings instead of one solid block
function wings(m){const o=[];for(const b of m.buildings){const [x,z,W,D,a,h,n]=b;if(W>400&&D>400||Math.max(W,D)>400&&Math.min(W,D)<60)continue;/* whole blocks and avalanche dams are not buildings */if(Math.min(W,D)<76||/[Ss]port|Patin|Gare|Trock|体育|會議|会议|会展|会堂|リフト/.test(n||'')){o.push(b);continue;}const c=Math.cos(a),s=Math.sin(a),T=17,put=(u,v,w,d,H,nm)=>{const L=Math.max(w,d),k=Math.ceil(L/62);for(let i=0;i<k;i++){const t=((i+.5)/k-.5)*L,U=u+(w>d?t:0),V=v+(w>d?0:t);o.push([x+U*c+V*s,z-U*s+V*c,w>d?w/k:w,w>d?d:d/k,a,H-(i%2)*3,...(nm&&i===0?[nm]:[])]);}};put(0,-D/2+T/2,W,T,Math.min(h,22),n);for(const g of[-1,1])put(g*(W/2-T/2),T/2,T,D-T,Math.min(h,19));}m.buildings=o;}
// Lakes are level and rivers smooth: the height models carry noise there, or tilt a reservoir by some metres. The banks follow over a few cells; runs keep the height they have
export function calm(w){
  const {h,sd,m2,nx,nz,cell}=w,N=nx*nz,id=new Int32Array(N),wet=i=>m2[i*4+1]>110,st=[];let c=0;const C=new Float32Array(N),ring=[];
  for(let s=0;s<N;s++){if(id[s]||!wet(s))continue;c++;const L=[];id[s]=c;st.push(s);while(st.length){const i=st.pop(),x=i%nx;L.push(i);for(const q of[x?i-1:-1,x<nx-1?i+1:-1,i-nx,i+nx])if(q>=0&&q<N&&!id[q]&&wet(q)){id[q]=c;st.push(q);}}
    if(L.length*cell*cell<400)continue;const v=Float32Array.from(L,i=>h[i]).sort(),P=t=>v[Math.floor(t*(v.length-1))],mid=P(.5);
    if(P(.8)-P(.2)<5){for(const i of L){const e=mid-h[i];C[i]=Math.abs(e)<9?e:0;}}
    else{/* a river: average along it, a few times over */let a=new Float32Array(L.length),b=new Float32Array(L.length);const at=new Map();L.forEach((i,k)=>{at.set(i,k);a[k]=h[i];});for(let r=0;r<24;r++){L.forEach((i,k)=>{let s=a[k],n=1;for(const q of[i-1,i+1,i-nx,i+nx]){const j=at.get(q);if(j!==undefined){s+=a[j];n++;}}b[k]=s/n;});[a,b]=[b,a];}L.forEach((i,k)=>{C[i]=a[k]-h[i];});}
    for(const i of L)ring.push(i);}
  const own=i=>Math.min(1,Math.max(0,(-sd[i]-2)/12)),done=new Uint8Array(N);let R=ring;for(const i of R)done[i]=1;const all=[...[R]];
  for(let k=1;k<=6;k++){const M=[];for(const i of R){const x=i%nx;for(const q of[x?i-1:-1,x<nx-1?i+1:-1,i-nx,i+nx])if(q>=0&&q<N&&!done[q]){done[q]=1;M.push(q);}}for(const i of M){let s=0,n=0;const x=i%nx;for(const q of[x?i-1:i,x<nx-1?i+1:i,i-nx,i+nx])if(q>=0&&q<N&&done[q]&&C[q]){s+=C[q];n++;}C[i]=n?s/n*(1-k/7)/(1-(k-1)/7):0;}all.push(M);R=M;}
  for(const M of all)for(const i of M)h[i]+=C[i]*own(i);
}
function swells(w){const {h,sd,m2,nx,nz,cell}=w,G=256,g=new Float32Array(G*G);let s=90731;for(let i=0;i<g.length;i++){s=(s*1103515245+12345)&0x7fffffff;g[i]=(s>>8&0xffff)/32768-1;}
  const no=(x,z)=>{const i=Math.floor(x),j=Math.floor(z);let u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=i&255,b=i+1&255,c=(j&255)*G,d=(j+1&255)*G;return (g[c+a]*(1-u)+g[c+b]*u)*(1-v)+(g[d+a]*(1-u)+g[d+b]*u)*v;};
  for(let j=0,q=0;j<nz;j++)for(let i=0;i<nx;i++,q++){const e=-sd[q];if(e<4)continue;let k=Math.min(1,(e-4)/20);k*=k*(3-2*k);k*=1-Math.max(m2[q*4],m2[q*4+1],m2[q*4+2])/255;if(k<.02)continue;const x=i*cell,z=j*cell,wx=x+7*no(z/31,x/37),wz=z+7*no(x/29+40,z/33);
    const a=no(wx*.8/24+wz*.6/24,wz*.8/24-wx*.6/24),b=no(wx/13+90,wz/13+17),r=1-Math.abs(no(wx/34+11,wz/34+60))*2;h[q]+=k*(1.85*a+.95*b+1.0*Math.max(0,r)*r-.2);}}
