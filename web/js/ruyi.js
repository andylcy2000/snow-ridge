// 雪如意 National Ski Jumping Centre: hill geometry, the building, and the jump itself (in-run, take-off, flight, telemark).
// Run coordinates: s = metres down the axis, q = metres to the rider's right.
import {Tr,Nm} from './i18n.js';
import * as THREE from 'three';
import {MB,objMat,objShadow,slim,cells} from './props.js';
import {mat,COMMON,SURF,LIGHT} from './glsl.js';
const G=9.81,rad=Math.PI/180,cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);},ap=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt));
const TRK=.155,SUNK=.062;/* half gauge and depth of the in-run tracks */
const MID=14.5,half=s=>s<230?30+(s-100)/130*10:s<300?40+34*ss(230,300,s):74;
export const BARS=[{n:Tr('HS140 大跳台'),d:Tr('K 點 125 m,標準出發檔'),h:0,b:0},{n:Tr('HS140 大跳台(低檔)'),d:Tr('助滑道較短,速度慢,較容易站穩'),h:0,b:6},{n:Tr('HS106 標準跳台'),d:Tr('K 點 95 m,標準出發檔'),h:1,b:8},{n:Tr('HS106 標準跳台(低檔)'),d:Tr('助滑道較短,適合練習起跳時機'),h:1,b:13}];
export class Ruyi{
  constructor(w){this.w=w;const m=w.meta.hills;this.o=m.o;this.u=m.u;this.n=[-m.u[1],m.u[0]];this.yaw=Math.atan2(m.u[0],m.u[1]);this.floor=m.floor;this.plain=!!m.plain;
    this.hills=m.list.map(h=>{const P=[[h.s,h.y,h.al*rad,0]];let x=h.s,y=h.y,a=h.al*rad,L=0;while(L<h.e+3){const d=.5;if(L>=h.t)a=Math.min(h.gam*rad,a+d/h.r1);x-=Math.cos(a)*d;y+=Math.sin(a)*d;L+=d;P.push([x,y,a,L]);}return {...h,P,top:x,len:L};});
    this.mask();this.courses();}
  xz(s,q){return [this.o[0]+this.u[0]*s+this.n[0]*q,this.o[1]+this.u[1]*s+this.n[1]*q];}
  uv(x,z){const X=x-this.o[0],Z=z-this.o[1];return [X*this.u[0]+Z*this.u[1],X*this.n[0]+Z*this.n[1]];}
  prof(h,d){const i=cl(d/2,0,h.prof.length-1.001),k=i|0;return h.y-(h.prof[k]+(h.prof[k+1]-h.prof[k])*(i-k));}
  // in-run at distance L (along the track) above the take-off edge: [s,y,angle]
  run(h,L){const i=cl(L/.5,0,h.P.length-1.001),k=i|0,f=i-k,a=h.P[k],b=h.P[k+1];return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];}
  // groomed landing slopes and stadium floor; no trees or rocks around the venue
  mask(){const w=this.w,{nx,nz,cell,hx,hz}=w;for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=i*cell-hx,z=j*cell-hz,[s,q]=this.uv(x,z);if(s<-110||s>470||Math.abs(q-MID)>130)continue;const k=j*nx+i,a=Math.abs(q-MID),hf=half(Math.max(100,s)),inn=s>96&&s<430?Math.min(hf-a,(s-96),430-s):-9;
      if(a<hf+(s<100?18:34)){w.m1[k*4]=0;w.m1[k*4+1]=0;w.cd[k]=0;w.m2[k*4]=0;w.m2[k*4+2]=0;}if(inn>-6){w.sd[k]=Math.max(w.sd[k],inn);w.latA[k]=q;w.m1[k*4+3]=w.m1[k*4+2]=0;w.m2[k*4+1]=0;}
      if(s>100&&s<400&&a<hf){const [A,B]=this.hills,t=ss(12,20,q),y=this.prof(A,s-A.s)*(1-t)+this.prof(B,Math.max(0,s-B.s))*t,e=ss(0,14,hf-a)*(1-ss(385,400,s));if(s>A.s+4&&(t<.01||s>B.s+4))w.h[k]+=(y-w.h[k])*e;}}
    w.meta.buildings=w.meta.buildings.filter(b=>{const [s,q]=this.uv(b[0],b[1]);return !(s>-110&&s<470&&Math.abs(q-MID)<118);});
    w.meta.lifts=w.meta.lifts.filter(l=>!l.pts.some(p=>{const [s,q]=this.uv(p[0],p[1]);return s>-80&&s<440&&Math.abs(q-MID)<90;}));}
  courses(){this.list=this.hills.map((h,i)=>{const pts=[];for(let s=h.top;s<390;s+=8)pts.push(this.xz(s,h.q));const c={name:h.n,level:4,len:Math.round(h.len+h.flat+90),max:Math.round(h.bp),top:Math.round(h.P[h.P.length-1][1]),bot:Math.round(this.floor),surf:'g',zone:this.plain?Tr('冬奧跳台場地'):Tr('雪如意 國家跳台滑雪中心'),jump:i+1,pts,s:[0],obs:[]};let L=0;for(let k=1;k<pts.length;k++)c.s.push(L+=8);c.L=L;c.w=pts.map(()=>12);return c;});this.w.meta.courses.push(...this.list);}
  // the raised in-run replaces the ground for whoever stands on it
  add(x,z,g){const [s,q]=this.uv(x,z);if(s>120||s<0)return g;for(const h of this.hills)if(s<=h.s&&s>h.top&&Math.abs(q-h.q)<1.2){let a=0,b=h.P.length-1;while(b-a>1){const m=(a+b)>>1;h.P[m][0]>s?a=m:b=m;}const A=h.P[a],B=h.P[b],f=(A[0]-s)/(A[0]-B[0]||1),t=-Math.tan(A[2]+(B[2]-A[2])*f);g[0]=A[1]+(B[1]-A[1])*f;g[1]=t*this.u[0];g[2]=t*this.u[1];return g;}return g;}
  // ---------- building
  // the other Olympic hills: two free-standing in-runs on raking legs, a start tower with a lift, timber boards along the landing slope
  tower(b,V,gy,WH,MT,GL,DK,SN){const WD=[.40,.29,.19];for(const h of this.hills){const E=(L,d,dy)=>{const [s,y]=this.run(h,L);return V(s,h.q+d,y+dy);};
      // lattice girders under the deck
      for(let L=10;L<h.len-4;L+=5){for(const g of[-1,1]){b.cyl(E(L,g*1.1,-1.5),E(L+5,g*1.1,-1.5),.11,.11,MT,5,0,0,false);b.cyl(E(L,g*.7,-3.6),E(L+5,g*.7,-3.6),.10,.10,MT,5,0,0,false);b.cyl(E(L,g*1.1,-1.5),E(L+2.5,g*.7,-3.6),.06,.06,MT,4,0,0,false);b.cyl(E(L+2.5,g*.7,-3.6),E(L+5,g*1.1,-1.5),.06,.06,MT,4,0,0,false);}}
      // start house, and the shaft that carries it
      const [s,y]=this.run(h,h.len),y0=gy(s-5,h.q);b.box(...V(s-4.6,h.q,y+1.5).toArray(),6.4,5.2,6.4,WH,0,1,new THREE.Matrix4());b.box(...V(s-1.55,h.q,y+1.9).toArray(),4.6,2.2,.5,GL,.35,0);b.box(...V(s-6,h.q,(y+y0)/2-1).toArray(),3.4,Math.max(2,y-y0+2),3.4,[.62,.64,.67],0,0);for(const g of[-1,1])b.cyl(V(s-2,h.q+g*4.2,gy(s-2,h.q+g*4.2)-1),V(s-4,h.q+g*2.2,y-1.2),.34,.30,WH,8);}
    for(const g of[-1,1])for(let s=112;s<300;s+=6){const f=k=>MID+g*(half(k)+.8);b.quad(V(s,f(s),gy(s,f(s))-.3),V(s+6,f(s+6),gy(s+6,f(s+6))-.3),V(s+6,f(s+6),gy(s+6,f(s+6))+1.1),V(s,f(s),gy(s,f(s))+1.1),WD);b.quad(V(s+6,f(s+6),gy(s+6,f(s+6))-.3),V(s,f(s),gy(s,f(s))-.3),V(s,f(s),gy(s,f(s))+1.1),V(s+6,f(s+6),gy(s+6,f(s+6))+1.1),WD);}}
  build(w,bld){const b=new MB(),V=(s,q,y)=>{const [x,z]=this.xz(s,q);return new THREE.Vector3(x,y,z);},SN=[.86,.89,.94],WH=[.78,.80,.83],DK=[.075,.085,.10],MT=[.30,.33,.37],BL=[.06,.20,.52],GL=[.06,.09,.13],gy=(s,q)=>{const [x,z]=this.xz(s,q);return w.H0(x,z);};
    const strip=(f,g,a,z,n,c,e,sn)=>{for(let i=0;i<n;i++){const u=a+(z-a)*i/n,v=a+(z-a)*(i+1)/n;b.quad(f(u),g(u),g(v),f(v),c,e,sn);}};
    const [A,B]=this.hills;
    for(const h of this.hills){const n=70,W=.86,at=L=>this.run(h,L),E=(d,dy)=>L=>{const [s,y]=at(L);return V(s,h.q+d,y+dy);};
      // two ice tracks sunk into the deck: the skis run in them until the edge
      const a0=TRK-.085,a1=TRK+.085,ICE=[.50,.66,.82],SD=[.20,.34,.52],LP=[.93,.95,.98];strip(E(-a0,0),E(a0,0),0,h.len,n,SN,0,0);
      for(const g of[-1,1]){strip(E(g*a1,0),E(g*W,0),0,h.len,n,SN,0,0);strip(E(g*TRK-.085,-SUNK),E(g*TRK+.085,-SUNK),0,h.len,n,ICE,0,0);for(const q of[a0,a1]){strip(E(g*q,-SUNK),E(g*q,0),0,h.len,n,SD,0,0);const o=q===a0?-.018:.018;strip(E(g*q,.006),E(g*(q+o),.006),0,h.len,n,LP,0,0);}strip(E(g*W,0),E(g*W,.62),0,h.len,n,WH,0,0);strip(E(g*W,.62),E(g*(W+.16),.62),0,h.len,n,SN,0,0);strip(E(g*(W+.16),.62),E(g*(W+.55),-1.5),0,h.len,n,DK,0,0);}
      strip(E(-W-.55,-1.5),E(W+.55,-1.5),0,h.len,n,DK,0,0);{const [s,y]=at(0);b.quad(V(s,h.q-W-.5,y-1.5),V(s,h.q+W+.5,y-1.5),V(s,h.q+W,y),V(s,h.q-W,y),WH);b.quad(V(s,h.q-W-1.2,y-4.5),V(s,h.q+W+1.2,y-4.5),V(s,h.q+W+.5,y-1.5),V(s,h.q-W-.5,y-1.5),DK);}
      // green guide twigs on both edges of the table
      for(let L=1;L<9;L+=1){const [s,y]=at(L);for(const g of[-1,1])b.cyl(V(s,h.q+g*(W-.14),y),V(s,h.q+g*(W-.14),y+.24),.05,.01,[.05,.16,.07],5);}
      for(let L=12;L<h.len;L+=13){const [s,y]=at(L);for(const g of[-1,1]){const q=h.q+g*.95,y0=gy(s,q);if(y-y0>1.8)b.cyl(V(s,q,y0-1),V(s,q,y-1.4),.42,.34,MT,10);}}
      // start bars
      for(let L=h.len-34;L<h.len-3;L+=2.6){const [s,y]=at(L);for(const g of[-1,1])b.box(...V(s,h.q+g*(W+.17),y+.55).toArray(),.18,.30,.18,BL);}}
    if(this.plain)this.tower(b,V,gy,WH,MT,GL,DK,SN);
    // dark roof between and beside the two in-runs, stepping down the hill
    if(!this.plain){const lo=2.2,hi=88,qs=[-9,A.q-1.6],qm=[A.q+1.6,B.q-1.6],qe=[B.q+1.6,B.q+9];const hA=L=>this.run(A,L);for(const [q0,q1] of[qs,qm,qe]){strip(L=>{const [s,y]=hA(L);return V(s,q0,y-1.1);},L=>{const [s,y]=hA(L);return V(s,q1,y-1.1);},16,hi,24,DK,0,.25);strip(L=>{const [s,y]=hA(L);return V(s,q0,y-1.1);},L=>{const [s,y]=hA(L);return V(s,q0,Math.min(y-3,gy(s,q0)-1));},16,hi,24,[.13,.15,.18],0,0);strip(L=>{const [s,y]=hA(L);return V(s,q1,y-1.1);},L=>{const [s,y]=hA(L);return V(s,q1,Math.min(y-3,gy(s,q1)-1));},16,hi,24,[.13,.15,.18],0,0);const [s,y]=hA(16);b.quad(V(s,q0,y-1.1),V(s,q1,y-1.1),V(s,q1,gy(s,q1)-1),V(s,q0,gy(s,q0)-1),GL,.35);for(let L=20;L<hi;L+=6){const [s2,y2]=hA(L);b.cyl(V(s2,q0,y2-.98),V(s2,q1,y2-.98),.10,.10,MT,6,0,0,false);}}}
    // top club: a flat ring carried by a glazed drum
    if(!this.plain){const c=-32,yb=A.P[A.P.length-1][1]+13,Ro=40,Ri=21,N=72,R=(r,a,y)=>V(c+Math.cos(a)*r,MID+Math.sin(a)*r,y);const ring=(r0,y0,r1,y1,col,e,sn)=>{for(let i=0;i<N;i++){const a=i/N*6.28319,d=(i+1)/N*6.28319;b.quad(R(r0,a,y0),R(r0,d,y0),R(r1,d,y1),R(r1,a,y1),col,e,sn);}};
      ring(Ro-4,yb,Ro,yb+1.1,WH);ring(Ro,yb+1.1,Ro+.1,yb+1.7,WH);ring(Ro-.5,yb+1.7,Ro-.5,yb+4.6,GL,.55);ring(Ro-.5,yb+4.6,Ro+.7,yb+4.75,WH);ring(Ro+.7,yb+4.75,Ro+.5,yb+5.6,WH);ring(Ro+.5,yb+5.6,Ri-.4,yb+5.9,SN,0,1);ring(Ri-.4,yb+5.9,Ri-.4,yb+4.8,WH);ring(Ri,yb+4.8,Ri,yb+1.4,GL,.55);ring(Ri,yb+1.4,Ri+3,yb,WH);ring(Ri+3,yb,Ro-4,yb,[.42,.45,.49]);
      for(let i=0;i<N;i++){const a=i/N*6.28319;b.cyl(R(Ro-.42,a,yb+1.6),R(Ro-.42,a,yb+4.7),.07,.07,WH,5,0,0,false);}
      // carrying structure: raking walls down to the ridge
      for(let i=0;i<14;i++){const a=(i+.5)/14*6.28319,r=(Ro+Ri)/2,x=c+Math.cos(a)*r*.55,y0=gy(x,MID+Math.sin(a)*r*.55);b.cyl(R(r*.55,a,y0-2),R(r,a,yb+.1),.75,.55,WH,10);}
      const M=10;for(let i=0;i<M*2;i++){const a=i/M/2*6.28319,d=(i+1)/M/2*6.28319;b.quad(R(11,a,gy(c,MID)-14),R(11,d,gy(c,MID)-14),R(11,d,yb+5.2),R(11,a,yb+5.2),i%2?GL:[.12,.14,.17],i%2?.4:0);}for(let i=0;i<M*2;i++)b.tri(R(0,0,yb+5.3),R(11,i/M/2*6.28319,yb+5.2),R(11,(i+1)/M/2*6.28319,yb+5.2),SN,0,1);for(let i=0;i<4;i++){const a=i*1.5708+.785;b.cyl(R(10.5,a,yb+2.6),R(Ri+.3,a,yb+2.6),1.3,1.3,WH,10);}
      // lift shaft and link down to the start gates
      b.box(...V(8,MID,yb-9).toArray(),7,20,7,[.14,.16,.19],0,1,null);}
    // white flowing side walls: along both slopes, opening round the stadium
    {const S0=350,R=77,wall=(P)=>{for(let i=0;i<P.length-1;i++){const p=P[i],n=P[i+1];{const A=this.xz(p[0],p[1]),Z=this.xz(n[0],n[1]),L=Math.hypot(Z[0]-A[0],Z[1]-A[1]);if(p[0]>98)bld.obb.push([(A[0]+Z[0])/2,(A[1]+Z[1])/2,L/2+.2,.45,(Z[0]-A[0])/L,-(Z[1]-A[1])/L]);}const y=(o,k)=>gy(o[0],o[1])+k,h=o=>o[2];const t=[n[0]-p[0],n[1]-p[1]],l=Math.hypot(...t)||1,ox=-t[1]/l*.55,oq=t[0]/l*.55;const a=[p[0]+ox,p[1]+oq],d=[n[0]+ox,n[1]+oq];b.quad(V(p[0],p[1],y(p,-1.5)),V(n[0],n[1],y(n,-1.5)),V(n[0],n[1],y(n,h(n))),V(p[0],p[1],y(p,h(p))),WH);b.quad(V(a[0],a[1],y(p,-1.5)),V(d[0],d[1],y(n,-1.5)),V(d[0],d[1],y(n,h(n))),V(a[0],a[1],y(p,h(p))),WH);b.quad(V(p[0],p[1],y(p,h(p))),V(n[0],n[1],y(n,h(n))),V(d[0],d[1],y(n,h(n))),V(a[0],a[1],y(p,h(p))),SN,0,1);}};
      if(!this.plain)for(const g of[-1,1]){const P=[];for(let s=60;s<=S0;s+=5){const hf=s<100?30-6*ss(100,60,s):half(s)+3*ss(200,300,s);P.push([s,MID+g*hf,2.2+2.2*Math.sin((s-60)/290*Math.PI)**2]);}for(let a=0;a<=1.12;a+=.07)P.push([S0+Math.sin(a)*R,MID+g*Math.cos(a)*R,2.2]);wall(P);}
      // stands round the far end of the stadium
      for(let a=-1.08;a<1.08;a+=.09){const A=this.xz(S0+Math.cos(a)*(R+3),MID+Math.sin(a)*(R+3)),Z=this.xz(S0+Math.cos(a+.09)*(R+3),MID+Math.sin(a+.09)*(R+3)),L=Math.hypot(Z[0]-A[0],Z[1]-A[1]);bld.obb.push([(A[0]+Z[0])/2,(A[1]+Z[1])/2,L/2+.3,.5,(Z[0]-A[0])/L,-(Z[1]-A[1])/L]);}
      const rows=13,N=54,a0=-1.05,a1=1.05,Q=(r,a,y)=>V(S0+Math.cos(a)*r,MID+Math.sin(a)*r,y),F=this.floor,SE=[[.10,.28,.62],[.16,.42,.74],[.80,.82,.86],[.62,.10,.10]],PE=[[.70,.10,.09],[.09,.20,.52],[.85,.70,.12],[.10,.34,.22],[.86,.86,.84],[.10,.10,.12],[.80,.38,.10]];let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
      for(let r=0;r<rows;r++){const R0=R+3+r*.95,y=F+1.4+r*.62;for(let i=0;i<N;i++){if(i%9===4)continue;const a=a0+(a1-a0)*i/N,d=a0+(a1-a0)*(i+1)/N,c=SE[(i/9|0)%2?1:0];b.quad(Q(R0,a,y),Q(R0,d,y),Q(R0+.95,d,y),Q(R0+.95,a,y),[.50,.52,.55]);b.quad(Q(R0,a,y-.62),Q(R0,d,y-.62),Q(R0,d,y),Q(R0,a,y),[.40,.42,.45]);b.quad(Q(R0+.5,a,y+.42),Q(R0+.5,d,y+.42),Q(R0+.6,d,y+.8),Q(R0+.6,a,y+.8),c);
          for(let k=0;k<4;k++)if(rn()<.42){const e=a+(d-a)*(k+.5)/4,p=Q(R0+.35,e,y),cc=PE[rn()*7|0];b.box(p.x,p.y+.62,p.z,.42,.62,.36,cc);b.box(p.x,p.y+1.08,p.z,.22,.26,.22,rn()<.6?cc:[.55,.38,.30]);}}}
      {const Rb=R+3+rows*.95,yt=F+1.4+rows*.62;for(let i=0;i<N;i++){const a=a0+(a1-a0)*i/N,d=a0+(a1-a0)*(i+1)/N;b.quad(Q(Rb,a,F-3),Q(Rb,d,F-3),Q(Rb,d,yt+1),Q(Rb,a,yt+1),WH);if(i%6===0)b.cyl(Q(Rb,a,yt),Q(Rb,a,yt+6.2),.16,.14,WH,8);b.quad(Q(Rb+1.6,a,yt+6.6),Q(Rb+1.6,d,yt+6.6),Q(Rb-9,d,yt+5.6),Q(Rb-9,a,yt+5.6),SN,0,1);b.quad(Q(Rb+1.6,a,yt+6.3),Q(Rb+1.6,d,yt+6.3),Q(Rb-9,d,yt+5.3),Q(Rb-9,a,yt+5.3),[.60,.63,.67]);}}
      // score board and judges' tower
      {const y=gy(215,MID-52);b.box(...V(214,MID-50,y+5).toArray(),6,12,9,WH);b.box(...V(214,MID-46.8,y+8.4).toArray(),5.4,4,3.2,GL,.6);const p=V(395,MID-58,F+9);b.box(p.x,p.y,p.z,.8,8,15,[.03,.035,.05],.5,0,null);for(const k of[-5,5]){const q=V(395,MID-58+k,F);b.cyl(q,q.clone().setY(F+6),.3,.3,MT,8);}}
      // floodlight masts
      for(const [s,q] of[[128,-40],[196,-46],[268,-66],[128,69],[196,75],[268,95]]){const y=gy(s,q),p=V(s,q,y);b.cyl(p.clone().setY(y-1),p.clone().setY(y+42),.62,.34,WH,10);for(let k=0;k<4;k++)for(const g of[-1,0,1]){const t=V(s+g*1.3,q-Math.sign(q-MID)*.6,y+37+k*1.45);b.box(t.x,t.y,t.z,1.15,1.1,.8,[.94,.95,.97],1);}bld.obb.push([p.x,p.z,.7,.7,1,0]);}
      // distance marks beside each landing hill
      for(const h of this.hills)for(let d=h.K-45;d<=h.HS+5;d+=5){const s=this.sAt(h,d);for(const g of[-1,1]){const q=h.q+g*(h.wk/2-1.2);if(h===A&&q>12||h===B&&q<18)continue;const y=gy(s,q),k=d===h.K||d===h.HS;b.box(...V(s,q,y+.25).toArray(),.5,.5,.12,k?[.72,.08,.07]:BL);}}}
    this.om=objMat(.45);{const s=objShadow();for(const g of cells(slim(b.geo()),120)){bld.group.add(new THREE.Mesh(g,this.om));bld.shadow.add(new THREE.Mesh(g,s));}}
    // boards: name on the ring side, live distance on the score board
    this.board=document.createElement('canvas');this.board.width=768;this.board.height=384;this.tex=new THREE.CanvasTexture(this.board);this.tex.colorSpace=THREE.SRGBColorSpace;const p=new THREE.Mesh(new THREE.PlaneGeometry(14.4,7.2),mat({uniforms:{tT:{value:this.tex}},vertexShader:'varying vec2 vU;varying vec3 vP;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`${COMMON}varying vec2 vU;varying vec3 vP;uniform sampler2D tT;void main(){gl_FragColor=vec4(fog(texture2D(tT,vU).rgb*1.25+.01,vP),1.);}`,side:THREE.DoubleSide}));
    {const [x,z]=this.xz(394.3,MID-58);p.position.set(x,this.floor+9,z);p.rotation.y=this.yaw+Math.PI;bld.group.add(p);}this.show(Tr('雪如意'),'HS140  K125');}
  show(a,b){const x=this.board?.getContext('2d');if(!x)return;x.fillStyle='#05070c';x.fillRect(0,0,768,384);x.textAlign='center';x.fillStyle='#ffd23a';x.font='700 150px "Microsoft JhengHei",sans-serif';x.fillText(a,384,190);x.fillStyle='#e8eef6';x.font='600 70px "Microsoft JhengHei",sans-serif';x.fillText(b,384,320);this.tex.needsUpdate=true;}
  // jump length is measured from the take-off edge in a straight line to the landing point
  dist(h,s,y){return Math.hypot(s-h.s,h.y-y);}
  sAt(h,d){let a=0,b=h.flat;for(let i=0;i<30;i++){const m=(a+b)/2;this.dist(h,h.s+m,this.prof(h,m))<d?a=m:b=m;}return h.s+a;}
  // dyed lines: every 10 m, K point and hill size
  paint(T){for(const h of this.hills){const w0=h.wk/2-2;for(let d=h.K-45;d<=h.HS+.1;d+=5){const s=this.sAt(h,d),k=d===h.K,e=d===h.HS;if(e)continue;T.line([this.xz(s,h.q-w0),this.xz(s,h.q+w0)],k?.5:.16,k?-1:.8);}T.line([this.xz(this.sAt(h,h.HS),h.q-w0),this.xz(this.sAt(h,h.HS),h.q+w0)],.6,-1);
      for(const g of[-1,1]){const L=[];for(let s=h.s+30;s<this.sAt(h,h.HS)+30;s+=4)L.push(this.xz(s,h.q+g*w0));T.line(L,.22,.9);}}
    T.line([this.xz(330,MID-40),this.xz(330,MID+40)],.35,-1);}
}
// One jump, stepped at 120 Hz. phase: bar → run → fly → out (normal skiing takes over)
export class Jump{
  constructor(R,h,bar,ph){Object.assign(this,{R,h,ph,phase:'bar',L:h.len-6-bar,v:0,lean:0,lv:0,roll:0,rv:0,J:0,press:null,t:0,d:0,q:0,vq:0,tm:0,tmT:null,un:0,seed:Math.random()*99,was:false,wind:0,quiet:0});this.place();}
  ev(e){this.ph.ev.push(e);}
  place(){const p=this.ph,R=this.R,[s,y,a]=R.run(this.h,this.L),[x,z]=R.xz(s,this.h.q);p.p=[x,y-SUNK*ss(0,1.2,this.L)+.004,z];p.yaw=R.yaw;const c=Math.cos(a),k=-Math.sin(a);p.n=[-R.u[0]*k,c,-R.u[1]*k];p.frame();p.v=[R.u[0]*c*this.v,k*this.v,R.u[1]*c*this.v];p.speed=this.v;p.slope=a;p.grounded=true;p.surf='g';p.un=0;p.edge=p.slip=p.skid=p.brk=0;p.gait=0;p.tuck=this.phase==='run'?ap(p.tuck,1,7,1/60):0;p.comp=0;p.charge=0;p.bal=1;}
  step(dt,i){const n=Math.max(1,Math.ceil(dt*120-.02));for(let k=0;k<n&&this.phase!=='out';k++)this.tick(dt/n,i);}
  tick(dt,i){const h=this.h,p=this.ph,R=this.R,dn=i.jump&&!this.was;this.was=!!i.jump;
    if(this.phase==='bar'){p.stD=0;if(dn||i.tuck){this.phase='run';this.ev({t:'step'});}this.place();return;}
    if(this.phase==='run'){const a=R.run(h,this.L)[2],cd=i.brake?.006:i.tuck?.00165:.0024;this.v+=(G*Math.sin(a)-.022*G*Math.cos(a)-cd*this.v*this.v)*dt;this.L-=this.v*dt;if(dn&&this.press===null)this.press=this.L;this.place();if(this.press!==null){p.tuck=ap(p.tuck,0,18,dt);}
      if(this.L<=0){const d=this.press,q=d===null?0:Math.exp(-(((d-3.2)/(d>3.2?6.5:3.4))**2));this.J=2.55*q;this.q0=q;const al=h.al*rad,c=Math.cos(al),k=-Math.sin(al),[x,z]=R.xz(h.s+.02,h.q);p.p=[x,h.y,z];const vs=this.v*c+this.J*Math.sin(al),vy=this.v*k+this.J*c;p.v=[R.u[0]*vs,vy,R.u[1]*vs];p.maxV=Math.max(p.maxV,this.v);this.v0=this.v;this.phase='fly';this.t=0;this.tg=9;this.H=undefined;this.lean=.30;this.lv=.75;p.grounded=false;p.air=0;this.ev({t:'jump'});this.ev({t:'take',q,early:d!==null&&d>8,none:d===null});}return;}
    // flight
    this.t+=dt;const t=this.t,v=p.v,sp=Math.hypot(...v),gust=(Math.sin(t*2.3+this.seed)*.6+Math.sin(t*4.1+this.seed*2.7)*.4)*ss(.4,1.6,t);
    if(!i.tuck||t>.28)this.rel=true;const pr=(i.tuck&&this.rel?1:0)-(i.brake?1:0),st=cl(i.steer||0,-1,1);this.lv+=((this.tmT!==null?(.12-this.lean)*14:pr*2.1+(this.lean-.70)*.55+gust*.34)-this.lv*(this.tmT!==null?6:2.6))*dt;this.lean+=this.lv*dt;if(this.lean<0){this.lean=0;this.lv=0;}
    this.rv+=(this.roll*1.35+gust*.95+st*4.6-this.rv*2.3)*dt;this.roll+=this.rv*dt;this.un+=(Math.abs(this.roll)*1.2+Math.abs(this.lean-.80)*.35*ss(.7,1.2,t)*(this.tmT===null?1:0))*dt;
    const f=cl(1-((this.lean-.82)/.66)**2,0,1)*(1-.55*Math.min(1,this.roll**2)),kL=.0067*f,kD=.0040*(1+.95*Math.pow(cl(1-this.lean,0,1),1.4)+Math.max(0,this.lean-.95)*2),vs=v[0]*R.u[0]+v[2]*R.u[1];
    // lift stands square to the flight path, in the vertical plane of the axis
    const hs=Math.hypot(v[0],v[2])||1,lx=-v[1]/sp,ly=hs/sp,Lf=kL*sp*sp,Df=kD*sp;v[0]+=(R.u[0]*lx*Lf-v[0]*Df)*dt;v[2]+=(R.u[1]*lx*Lf-v[2]*Df)*dt;v[1]+=(ly*Lf-v[1]*Df-G)*dt;this.vq=ap(this.vq,this.roll*3.2,1.6,dt);
    for(let k=0;k<3;k++)p.p[k]+=v[k]*dt;p.p[0]+=R.n[0]*this.vq*dt;p.p[2]+=R.n[1]*this.vq*dt;p.speed=sp;p.maxV=Math.max(p.maxV,sp);p.yaw=R.yaw-this.roll*.10;p.air=t;p.dist+=sp*dt;
    const g=R.w.ground(p.p[0],p.p[2]),H=p.p[1]-g;this.H=H;if((this.ck=(this.ck||0)+1)%8===1){/* time to touchdown at the present lift and drag */this.tg=9;const A=[(R.u[0]*lx*Lf-v[0]*Df)/2,(ly*Lf-v[1]*Df-G)/2,(R.u[1]*lx*Lf-v[2]*Df)/2];for(let q=.1;q<1.35;q+=.12)if(p.p[1]+v[1]*q+A[1]*q*q<R.w.ground(p.p[0]+v[0]*q+A[0]*q*q,p.p[2]+v[2]*q+A[2]*q*q)){this.tg=q;break;}}const [s,q]=R.uv(p.p[0],p.p[2]);this.d=R.dist(h,s,p.p[1]-Math.max(0,H));
    if(dn&&t>.5&&this.tmT===null){this.tmT=t;this.tmH=H;}this.tm=this.tmT===null?0:ss(0,.38,t-this.tmT);
    if(this.lean>1.13){this.out(Tr('前傾過頭,翻了過去'));return;}if(Math.abs(this.roll)>1.05){this.out(Tr('空中失去平衡'));return;}
    if(H<=0){this.d=Math.round(R.dist(h,s,g)*2)/2;p.norm(p.p[0],p.p[2]);const n=p.n,vn=-(v[0]*n[0]+v[1]*n[1]+v[2]*n[2]);this.imp=vn;this.tele=this.tm>.55&&this.tmH<13;const bad=this.lean>.93?Tr('重心太前,落地前撲'):Math.abs(this.roll)>.62?Tr('落地時身體歪了'):vn>(this.tele?9.2:7.6)?Tr('飛太遠,落在緩坡上撐不住'):null;this.out(bad);}}
  out(bad){const p=this.ph,R=this.R;this.phase='out';this.bad=bad;if(p.p[1]-R.w.ground(p.p[0],p.p[2])>.3){const [s]=R.uv(p.p[0],p.p[2]);this.d=Math.round(R.dist(this.h,s,R.w.ground(p.p[0],p.p[2]))*2)/2;}p.grounded=!bad||p.p[1]-R.w.ground(p.p[0],p.p[2])<.3;if(p.grounded)p.p[1]=p.norm(p.p[0],p.p[2]);p.frame();const n=p.n,vn=p.v[0]*n[0]+p.v[1]*n[1]+p.v[2]*n[2];if(vn<0&&p.grounded)for(let k=0;k<3;k++)p.v[k]-=n[k]*vn;p.edge=p.slip=0;p.omS=0;p.compV+=(this.imp||3)*1.4;p.air=0;p.flip=0;this.ev({t:'land',imp:this.imp||4,air:Math.max(.3,this.t),bad:!!bad});this.score();if(bad)p.fall(bad);}
  // distance points plus five style marks with the best and worst dropped, as in competition
  score(){const h=this.h,D=Math.max(0,60+(this.d-h.K)*(h.K>100?1.8:2)),m=[0,1,2,3,4].map(k=>{let s=19.6-Math.min(4,this.un*1.35)-(this.tele?0:2.2)-(this.bad?8:0)-Math.abs(this.roll)*1.4+(Math.sin(this.seed*(k+3))*.5);return Math.round(cl(s,0,20)*2)/2;}),z=[...m].sort((a,b)=>a-b),st=z[1]+z[2]+z[3];this.marks=m;this.pts=Math.round((D+st)*10)/10;return this.pts;}
}
