// One continuous clothed body: sculpted as a signed distance field in a bind pose, meshed once, then skinned to 17 bones.
// Bind space: ankle joints at y=0, metres, +x = the rider's left, +z = forward.
import * as THREE from 'three';
import {wear} from './wear.js';
export const J={hipX:.092,hipY:.83,knee:.43,pelvis:.865,spine:.965,chest:1.135,neck:1.50,shX:.182,shY:1.392,ua:.285,fa:.25,arm:[.77,-.638],spl:.16};
const out=y=>J.spl*Math.max(0,J.hipY-y);export const footX=J.hipX+J.spl*J.hipY,kneeX=J.hipX+J.spl*(J.hipY-J.knee); // legs stand apart in the bind pose
export const BONES=['pelvis','spine','chest','head','thL','shL','ftL','thR','shR','ftR','uaL','faL','haL','uaR','faR','haR'];
export const BI=Object.fromEntries(BONES.map((b,i)=>[b,i]));
const h3=(x,y,z)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);n=Math.imul(n^n>>>13,1103515245);return ((n^n>>>16)>>>0)/4294967295*2-1;};
const noise=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let f=x-i,g=y-j,h=z-k;f=f*f*(3-2*f);g=g*g*(3-2*g);h=h*h*(3-2*h);const L=(a,b,t)=>a+(b-a)*t;return L(L(L(h3(i,j,k),h3(i+1,j,k),f),L(h3(i,j+1,k),h3(i+1,j+1,k),f),g),L(L(h3(i,j,k+1),h3(i+1,j,k+1),f),L(h3(i,j+1,k+1),h3(i+1,j+1,k+1),f),g),h);};
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;},cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const cone=(x,y,z,ax,ay,az,bx,by,bz,r0,r1)=>{const dx=bx-ax,dy=by-ay,dz=bz-az,t=cl(((x-ax)*dx+(y-ay)*dy+(z-az)*dz)/(dx*dx+dy*dy+dz*dz),0,1);return Math.hypot(x-ax-dx*t,y-ay-dy*t,z-az-dz*t)-(r0+(r1-r0)*t);};
const ell=(x,y,z,a,b,c)=>{const k0=Math.hypot(x/a,y/b,z/c),k1=Math.hypot(x/a/a,y/b/b,z/c/c);return k1<1e-6?-Math.min(a,b,c):k0*(k0-1)/k1;};
const box=(x,y,z,a,b,c,r)=>{const u=Math.abs(x)-a+r,v=Math.abs(y)-b+r,w=Math.abs(z)-c+r;return Math.hypot(Math.max(u,0),Math.max(v,0),Math.max(w,0))+Math.min(Math.max(u,v,w),0)-r;};
const prof=(T,y)=>{let i=0;while(i<T.length-2&&y>T[i+1][0])i++;const a=T[i],b=T[i+1],t=ss(a[0],b[0],y);return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t];};
// jacket cross-sections: height, half width, half depth, forward offset
const TORSO=[[.715,.212,.176,-.014],[.80,.208,.176,-.014],[.88,.194,.162,-.008],[.99,.172,.138,.000],[1.10,.172,.134,.006],[1.25,.184,.142,.006],[1.36,.174,.128,-.004],[1.43,.140,.108,-.010],[1.49,.088,.088,-.006],[1.56,.080,.084,.002]];
function pants(x,y,z){const X=Math.abs(x)-out(y),n=noise(x*11,y*9,z*11);let d=cone(X,y,z,J.hipX,J.hipY,0,.094,J.knee,.004,.108,.092);
  d=smin(d,cone(X,y,z,.094,J.knee,.004,.093,.05,-.008,.092,.098),.05);d=smin(d,ell(X-.094,y-J.knee-.005,z-.034,.060,.080,.056),.05); // knee
  d=smin(d,ell(X-.092,y-.245,z+.030,.062,.13,.062),.05); // calf
  const yb=.035-y;d=Math.max(d,yb); // cuff
  let e=ell(x,y-.885,z+.004,.166,.120,.126);e=smin(e,ell(Math.abs(x)-.068,y-.850,z+.046,.088,.092,.080),.06);d=smin(d,e,.055);
  // cloth: stacked folds above the boot, drag lines round the knee and crotch
  const an=ss(.30,.07,y),kn=Math.exp(-(((y-J.knee)/.10)**2)),cr=Math.exp(-(((y-.80)/.09)**2)),bk=ss(.03,-.05,z);d-=an*.0075*Math.sin(y*92+n*3.2+x*16+z*12)+kn*(.3+.7*bk)*.0075*Math.sin(y*78+n*3+X*20)+cr*.005*Math.sin((y*.75+X*1.1-z*.5)*62+n*3)+n*.0045;return d;}
function jacket(x,y,z){const X=Math.abs(x),n=noise(x*10+7,y*10,z*10),[a,b,o]=prof(TORSO,cl(y,.715,1.56)),q=Math.hypot(x/a,(z-o)/b);
  let d=(q-1)*Math.min(a,b)*.94;d=Math.max(d,.735-.018*ss(.0,-.12,z)-y,y-1.575);const sx=J.shX,sy=J.shY,[ax,ay]=J.arm,ex=sx+ax*J.ua,ey=sy+ay*J.ua,wx=ex+ax*J.fa,wy=ey+ay*J.fa;
  d=smin(d,ell(X-.150,y-1.405,z+.006,.105,.062,.078),.05);let r=cone(X,y,z,sx,sy,-.002,ex,ey,-.004,.074,.062);r=smin(r,cone(X,y,z,ex,ey,-.004,wx,wy,0,.062,.052),.04);
  const t=((X-sx)*ax+(y-sy)*ay),tw=t-(J.ua+J.fa)+.006;r=Math.max(r,tw);const el=Math.exp(-(((t-J.ua)/.085)**2)),cu=ss(J.ua+.10,J.ua+J.fa-.02,t);
  r-=(el*.0070+cu*.0035)*Math.sin(t*88+n*3+z*22)+Math.exp(-(((t-.05)/.07)**2))*.004*Math.sin(t*70+n*3)+n*.003;d=smin(d,r,.055);
  const w=Math.exp(-(((y-.95)/.09)**2)),arm=ss(.21,.26,X);d-=(1-arm)*(w*.0070*Math.sin(y*66+n*3.4+x*9)+n*.0055+.0045*Math.sin((y*.8+X*.9)*48+n*2.5)*ss(.10,.17,X)*ss(1.0,1.2,y))+ .005*ss(.765,.75,y);
  // straps pressing over the shoulders, hood bundled at the nape
  const st=Math.exp(-(((X-.098)/.019)**4))*ss(1.02,1.07,y)*(1-arm);d-=st*.009;
  d=smin(d,ell(x,y-1.475,z+.098,.112,.052,.060),.030)-.0;d=smin(d,ell(x,y-1.515,z+.078,.092,.030,.045),.02);return d;}
const pack=(x,y,z)=>{const n=noise(x*14,y*14,z*14);let d=box(x,y-1.195,z+.186,.120-.02*ss(1.25,1.40,y),.180,.062,.050);d=smin(d,box(x,y-1.095,z+.246,.086,.076,.026,.025),.012);d=smin(d,box(x,y-1.345,z+.194,.102,.040,.066,.036),.014);const g=Math.min(Math.abs(y-1.300),Math.abs(y-1.185));return d-n*.004+.004*Math.exp(-((g/.006)**2));};
// ---- head, centred on the skull
const HEAD=[[(x,y,z)=>{let d=ell(x,y,z,.075,.100,.090);d=smin(d,ell(x,y+.062,z-.030,.052,.045,.055),.04);d=smin(d,ell(x,y+.018,z-.092,.014,.024,.020),.022);d=smin(d,cone(x,y,z,0,-.07,-.012,0,-.17,-.030,.062,.070),.04);return d-.003*noise(x*30,y*42,z*30)*ss(-.02,-.05,y);},6],
 [(x,y,z)=>{const X=Math.abs(x);let d=ell(x,y-.038,z+.008,.118,.112,.140);const cut=-.004+.056*ss(.03,.10,z)-.050*ss(-.02,-.09,z);d=Math.max(d,cut-y);d=smin(d,ell(X-.092,y+.022,z+.012,.020,.052,.046),.018);const v=Math.max(Math.abs(X-.040)-.007,Math.abs(z-.015)-.055,.105-y);d+=.007*ss(.006,-.002,v);d+=.0035*Math.exp(-(((X-.074)/.005)**2))*ss(.05,.09,y);d=smin(d,box(x,y-.078,z-.122,.068,.007,.022,.007),.022);return d;},3],
 [(x,y,z)=>Math.max(ell(x,y-.006,z-.004,.103,.060,.123),.050-z,Math.abs(x)-.088),4],[(x,y,z)=>Math.max(ell(x,y-.008,z-.004,.099,.054,.1295),.058-z,Math.abs(x)-.083,Math.abs(y-.008)-.043),5]];
// ---- boots (bind space, one side) and gloves (local: y = pole axis, z = forearm forward)
const bootSki=(x,y,z)=>{let d=cone(x,y,z,0,-.055,-.050,0,-.062,.140,.050,.043);d=smin(d,ell(x,y+.045,z-.150,.046,.040,.050),.02);d=smin(d,cone(x,y,z,0,-.02,-.012,0,.205,-.012,.064,.072),.035);d=Math.max(d,y-.205);d=Math.min(d,box(x,y+.100,z-.045,.036,.015,.158,.008));for(const [by,bz,w] of[[.150,.055,.052],[.085,.058,.050],[-.010,.085,.046],[-.030,.128,.040]])d=Math.min(d,box(x+.006,y-by,z-bz,w,.0085,.010,.004));d+=.003*Math.exp(-(((y-.022+z*.25)/.005)**2));return Math.max(d,-.115-y);};
const bootBoard=(x,y,z)=>{const n=noise(x*20,y*16,z*20);let d=cone(x,y,z,0,-.045,-.045,0,-.052,.115,.060,.054);d=smin(d,cone(x,y,z,0,-.02,-.010,0,.20,-.010,.068,.078),.05);d=Math.max(d,y-.20);d=smin(d,box(x,y+.092,z-.035,.050,.016,.150,.014),.012);d-=.0035*Math.sin((y+z*.55)*95)*ss(.035,.012,Math.abs(x))*ss(.0,.04,z+y*.2)+n*.003;return Math.max(d,-.110-y);};
const glove=(x,y,z)=>{const n=noise(x*30,y*30,z*30);let d=box(x,y,z+.002,.031,.046,.040,.026);for(let i=0;i<4;i++){const fy=.034-i*.0225,r=.0135-.0008*i;d=smin(d,cone(x,y,z,.022,fy,.030,.004,fy-.002,.052,r,r),.008);d=smin(d,cone(x,y,z,.004,fy-.002,.052,-.026,fy-.004,.036,r,r*.95),.006);}d=smin(d,cone(x,y,z,-.020,.030,-.020,-.034,.046,.022,.0165,.0145),.014);d=smin(d,cone(x,y,z,0,0,-.045,0,-.004,-.125,.040,.056),.022);d=Math.max(d,-.125-z);return d+.003*Math.exp(-(((z+.052)/.006)**2))-n*.0022;};
// surface nets with block culling
function nets(f,lo,hi,c,out,paint){const nx=Math.ceil((hi[0]-lo[0])/c)+1,ny=Math.ceil((hi[1]-lo[1])/c)+1,nz=Math.ceil((hi[2]-lo[2])/c)+1,B=6,F=new Float32Array(nx*ny*nz).fill(1),I=(i,j,k)=>(k*ny+j)*nx+i,hd=B*c*.87*1.75;
  for(let k=0;k<nz;k+=B)for(let j=0;j<ny;j+=B)for(let i=0;i<nx;i+=B){const m=f(lo[0]+(i+B/2)*c,lo[1]+(j+B/2)*c,lo[2]+(k+B/2)*c);if(Math.abs(m)>hd+.012){if(m<0)for(let z=k;z<Math.min(nz,k+B);z++)for(let y=j;y<Math.min(ny,j+B);y++)for(let x=i;x<Math.min(nx,i+B);x++)F[I(x,y,z)]=-1;continue;}for(let z=k;z<Math.min(nz,k+B);z++)for(let y=j;y<Math.min(ny,j+B);y++)for(let x=i;x<Math.min(nx,i+B);x++)F[I(x,y,z)]=f(lo[0]+x*c,lo[1]+y*c,lo[2]+z*c);}
  const id=new Int32Array(nx*ny*nz).fill(-1),o=[0,1,nx,nx+1,nx*ny,nx*ny+1,nx*ny+nx,nx*ny+nx+1],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],e=c*.35;
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const b=I(i,j,k);let m=0;for(let q=0;q<8;q++)if(F[b+o[q]]<0)m|=1<<q;if(m===0||m===255)continue;let x=0,y=0,z=0,n=0;for(const [p,q] of E){if((m>>p&1)===(m>>q&1))continue;const a=F[b+o[p]],t=a/(a-F[b+o[q]]);x+=(p&1)+((q&1)-(p&1))*t;y+=(p>>1&1)+((q>>1&1)-(p>>1&1))*t;z+=(p>>2)+((q>>2)-(p>>2))*t;n++;}
    x=lo[0]+(i+x/n)*c;y=lo[1]+(j+y/n)*c;z=lo[2]+(k+z/n)*c;let gx=f(x+e,y,z)-f(x-e,y,z),gy=f(x,y+e,z)-f(x,y-e,z),gz=f(x,y,z+e)-f(x,y,z-e);const l=Math.hypot(gx,gy,gz)||1;id[b]=out.p.length/3;out.p.push(x,y,z);out.n.push(gx/l,gy/l,gz/l);paint(x,y,z);}
  const quad=(a,b,c2,d,fl)=>{if(a<0||b<0||c2<0||d<0)return;fl?out.i.push(a,c2,b,a,d,c2):out.i.push(a,b,c2,a,c2,d);};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const b=I(i,j,k),s=F[b]<0;if(s!==F[b+1]<0)quad(id[b-nx-nx*ny],id[b-nx*ny],id[b],id[b-nx],!s);if(s!==F[b+nx]<0)quad(id[b-1-nx*ny],id[b-1],id[b],id[b-nx*ny],!s);if(s!==F[b+nx*ny]<0)quad(id[b-1-nx],id[b-nx],id[b],id[b-1],!s);}}
const seg=(x,y,z,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],t=cl(((x-a[0])*dx+(y-a[1])*dy+(z-a[2])*dz)/(dx*dx+dy*dy+dz*dz),0,1);return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t,z-a[2]-dz*t);};
const cache={};
// how much every bone moves a point of the clothes (jk: jacket, else trousers)
const [ax,ay]=J.arm,sh=[J.shX,J.shY,0];
export const wt=(x,y,z,jk)=>{const s=x>=0?'L':'R',X=Math.abs(x),L=[],add=(b,d,k)=>{const w=Math.exp(-d/k);if(w>1e-4)L.push([BI[b],w]);};
    if(jk){const t=(X-sh[0])*ax+(y-sh[1])*ay,u=(X-sh[0])*-ay+(y-sh[1])*ax,arm=ss(-.075,.070,t)*ss(-.135,-.085,u);const f=ss(J.ua-.055,J.ua+.055,t);if(arm>0){L.push([BI['ua'+s],arm*(1-f)],[BI['fa'+s],arm*f]);}const q=1-arm;if(q>0){const c=ss(1.02,1.20,y),p=1-ss(.88,1.03,y);const h=ss(.70,.91,y+.02*ss(.02,-.06,z)),m=ss(-.075,.075,x),own=s==='L'?m:1-m,o=s==='L'?'R':'L';L.push([BI.chest,q*c*(1-p)],[BI.spine,q*(1-c)*(1-p)],[BI.pelvis,q*p*h],[BI['th'+s],q*p*(1-h)*own],[BI['th'+o],q*p*(1-h)*(1-own)]);}}
    // trousers: above the crotch exactly as the jacket over them, so that neither slips through the other
    else{const up=ss(.70,.79,y),k=ss(J.knee-.075,J.knee+.075,y),h=ss(.70,.91,y+.02*ss(.02,-.06,z))*up,m=ss(-.075,.075,x),c=ss(1.02,1.20,y),p=1-ss(.88,1.03,y),a=m*up+(x>=0?1:0)*(1-up),q=p*(1-h)*k;L.push([BI['sh'+s],1-k],[BI.thL,q*a],[BI.thR,q*(1-a)],[BI.pelvis,p*h],[BI.spine,(1-c)*(1-p)],[BI.chest,c*(1-p)]);}
    return L.filter(q=>q[1]>1e-4);};
export function bodyGeo(gear,lod=1,slim=false){const key=gear+lod+slim;if(cache[key])return cache[key];const nw=wear(gear,lod,slim);if(nw)return cache[key]=nw;const out={p:[],n:[],i:[],r:[],b:[],w:[]},T=new Float32Array(16),push=(r,L)=>{L.sort((a,b)=>b[1]-a[1]);let s=0;for(let k=0;k<4;k++)s+=L[k]?.[1]||0;for(let k=0;k<4;k++){out.b.push(L[k]?.[0]||0);out.w.push((L[k]?.[1]||0)/s);}out.r.push(r);};
  const c=Math.max(1,lod);let g=(f,lo,hi,s,pt)=>nets(f,lo,hi,s*(s<.0125?Math.min(c,3.3):c),out,pt);/* small parts keep their shape in the coarse bodies */
  g(pants,[-.36,.02,-.20],[.36,1.03,.18],.0125,(x,y,z)=>push(0,wt(x,y,z,false)));g(jacket,[-.68,.70,-.24],[.68,1.60,.20],.0125,(x,y,z)=>push(1,wt(x,y,z,true)));
  if(!slim)g(pack,[-.16,.98,-.34],[.16,1.45,-.11],.011,(x,y,z)=>{const c=ss(1.0,1.25,y);push(2,[[BI.chest,c],[BI.spine,1-c]].filter(q=>q[1]>1e-4));});for(const [f,r] of HEAD)g(f,[-.15,-.20,-.17],[.15,.17,.17],r===5||r===4?.006:.0075,()=>push(r,[[BI.head,1]]));
  const b0=gear==='ski'?bootSki:bootBoard,bt=(x,y,z)=>b0(x+J.spl*Math.max(0,y),y,z);for(const s of['L','R']){const m=s==='L'?1:-1;g((x,y,z)=>bt((x-m*footX)*m,y,z),[m*footX-.13,-.125,-.13],[m*footX+.13,.215,.22],.0085,(x,y,z)=>{const k=ss(-.01,.05,y);push(7,[[BI['ft'+s],1-k],[BI['sh'+s],k]].filter(q=>q[1]>1e-4));});
    g((x,y,z)=>glove(x*m,y,z),[-.075,-.075,-.14],[.075,.085,.085],.0065,()=>push(8,[[BI['ha'+s],1]]));}
  const q=new THREE.BufferGeometry(),A=(n,a,s,Ty=Float32Array)=>q.setAttribute(n,new THREE.BufferAttribute(new Ty(a),s));A('position',out.p,3);A('normal',out.n,3);A('aR',out.r,1);A('aB',out.b,4);A('aW',out.w,4);q.setIndex(out.i);return cache[key]=q;}
