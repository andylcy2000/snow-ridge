// Hand-built landmarks of 太魯閣峽谷 and the 中橫公路: the gate, shrines and temples, bridges, rock galleries, villages, stations and the giant fir.
// Called once per landmark with the local helpers of landmarks(): +x along the building, +z out of its front, y up from the levelled pad (bridge decks at y=0).
import * as THREE from 'three';
export const TNAMES={tg_gate:'東西橫貫公路牌樓',tg_visitor:'太魯閣遊客中心',tg_changchun:'長春祠',tg_xiangde:'祥德寺',tg_pagoda:'天峰塔',tg_footbridge:'普渡橋',tg_church:'天祥天主堂',tg_youth:'天祥青年活動中心',tg_tianxiang:'天祥遊憩區',tg_cimu:'慈母橋',tg_pavilion:'慈母亭',tg_moonbridge:'山月吊橋',tg_bulowan:'布洛灣山月村',tg_shenmu:'碧綠神木',tg_portal:'公路隧道',tg_monument:'中橫公路開路紀念碑',tg_dayuling:'大禹嶺',tg_gas:'關原加油站',tg_guanyun:'觀雲山莊',tg_luoshao:'洛韶山莊',tg_school:'西寶國小',tg_shakadang:'砂卡礑橋',tg_halftunnel:'燕子口步道'};
const GLASS=[.10,.13,.17],CONC=[.46,.45,.42],STONE=[.30,.28,.26],WOOD=[.25,.11,.055],DWOOD=[.11,.055,.035],WHITE=[.68,.67,.63],MARBLE=[.55,.55,.53],CREAM=[.60,.52,.36],
  RED=[.40,.038,.025],DRED=[.22,.025,.02],GOLD=[.62,.36,.035],ORANGE=[.56,.22,.025],GREEN=[.045,.21,.15],ROOFG=[.17,.19,.20],ROOFR=[.30,.075,.05],STEEL=[.24,.26,.28],BLACK=[.025,.025,.03],GILT=[.70,.45,.07],JADE=[.08,.30,.24],
  ICE=[.50,.66,.76],FOAM=[.76,.82,.86],WATER=[.22,.42,.52];
const hash=(a,b=0,c=0)=>{const s=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return s-Math.floor(s);},mul=(c,k)=>c.map(v=>Math.min(1,v*k));
export function taroko(m,h){
  const {b,P,box,rod,quad,solid,sign,V,w,g,FT,GO}=h,PI=Math.PI;
  const tri=(p,q,r,col,s=0,e=0)=>b.tri(P(...p),P(...q),P(...r),col,e,s);
  const Q=(p,q,r,t,col,s=0,e=0)=>b.quad(P(...p),P(...q),P(...r),P(...t),col,e,s);
  // round member without end caps (ribs, balusters, cables)
  const stick=(p,q,r0,col,k=4,s=0,r1=r0,cap=false)=>b.cyl(P(...p),P(...q),r0,r1,col,k,0,s,cap);
  // box turned about the vertical
  const tbox=(x,y,z,W,H,D,ry,col,s=0,e=0)=>{const c=Math.cos(ry),n=Math.sin(ry),p=(u,v,t)=>[x+c*u+n*t,y+v,z-n*u+c*t],X=W/2,Y=H/2,Z=D/2,q=[p(-X,-Y,-Z),p(X,-Y,-Z),p(X,Y,-Z),p(-X,Y,-Z),p(-X,-Y,Z),p(X,-Y,Z),p(X,Y,Z),p(-X,Y,Z)];
    for(const [a,b_,c_,d] of[[4,5,6,7],[1,0,3,2],[5,1,2,6],[0,4,7,3],[7,6,2,3],[0,1,5,4]])Q(q[a],q[b_],q[c_],q[d],col,s,e);};
  // upright k-sided frustum, closed; its corners turn with the building
  const prism=(x,z,y0,y1,r0,r1,col,k=8,rot=0,s=0,e=0,cap=true)=>{const at=(i,y,r)=>{const a=rot+i/k*2*PI;return [x+Math.sin(a)*r,y,z+Math.cos(a)*r];};for(let i=0;i<k;i++){Q(at(i,y0,r0),at(i+1,y0,r0),at(i+1,y1,r1),at(i,y1,r1),col,s,e);if(cap){if(r1>.01)tri([x,y1,z],at(i,y1,r1),at(i+1,y1,r1),col,s,e);if(r0>.01)tri([x,y0,z],at(i+1,y0,r0),at(i,y0,r0),col,0,e);}}};
  // stack of rings [y, radius] – statues, vases, finials, domes
  const turn=(x,z,prof,col,k=8,s=0,e=0,sq=1)=>{const at=(i,y,r)=>{const a=i/k*2*PI;return [x+Math.sin(a)*r,y,z+Math.cos(a)*r*sq];};for(let j=0;j+1<prof.length;j++){const [y0,r0]=prof[j],[y1,r1]=prof[j+1];for(let i=0;i<k;i++)Q(at(i,y0,r0),at(i+1,y0,r0),at(i+1,y1,r1),at(i,y1,r1),col,s,e);}const [ya,ra]=prof[0],[yb,rb]=prof[prof.length-1];for(let i=0;i<k;i++){if(ra>.01)tri([x,ya,z],at(i+1,ya,ra),at(i,ya,ra),col,0,e);if(rb>.01)tri([x,yb,z],at(i,yb,rb),at(i+1,yb,rb),col,s,e);}};
  const ball=(x,y,z,r,col,k=8,s=0,e=0)=>turn(x,z,[[y-r,r*.15],[y-r*.7,r*.72],[y,r],[y+r*.7,r*.72],[y+r,r*.12]],col,k,s,e);
  /* Chinese hip roof: eaves at y, plan W x D plus overhang, corners swept up, round tiles as ribs, heavy ridge with end finials; ry turns the ridge */
  const croof=(x,y,z,W,D,rh,col,{over=.9,lift=.45,sn=.3,ry=0,ridge=null,rib=.55,gable=0,orn=true}={})=>{const c=Math.cos(ry),n=Math.sin(ry),p=(u,v,t)=>[x+c*u+n*t,v,z-n*u+c*t],X=W/2+over,Z=D/2+over,R=Math.max(.15,X-Z*(gable?.15:.85)),t=.22,
      up=u=>y+lift*Math.pow(Math.abs(u),4),K=Math.max(6,Math.round(W/1.6)),J=3,dark=mul(col,.6),rc=ridge||mul(col,.8),
      // f: 0 at the eaves, 1 at the ridge; concave slope
      main=(u,f,q)=>p(u*(X+(R-X)*f),up(u)*(1-f)+(y+rh)*f-rh*.16*Math.sin(f*PI),q*Z*(1-f)),
      end=(u,f,q)=>p(q*(X+(R-X)*f),up(u)*(1-f)+(y+rh)*f-rh*.16*Math.sin(f*PI),u*Z*(1-f));
    for(const q of[-1,1])for(const [F,kk] of[[main,K],[end,Math.max(4,Math.round(D/1.6))]]){const isEnd=F===end,cc=isEnd&&gable?CREAM:col;
      for(let i=0;i<kk;i++){const u0=i/kk*2-1,u1=(i+1)/kk*2-1;for(let j=0;j<J;j++){const f0=j/J,f1=(j+1)/J;if(j===J-1&&isEnd)tri(F(u0,f0,q),F(u1,f0,q),F(u1,1,q),cc,sn);else Q(F(u0,f0,q),F(u1,f0,q),F(u1,f1,q),F(u0,f1,q),cc,sn);}
          // fascia and soffit
          const a=F(u0,0,q),e=F(u1,0,q),al=[a[0],y-t,a[2]],el=[e[0],y-t,e[2]];Q(al,el,e,a,dark,0);tri(al,el,[x,y-t,z],DWOOD,0);}
      const L=isEnd?2*Z:2*X,nr=Math.max(3,Math.round(L/rib));if(!(isEnd&&gable))for(let i=1;i<nr;i++){const u=i/nr*2-1,T=isEnd?R/X:1;
        // stop each rib where the hip cuts it
        const top=isEnd?Math.min(1,(1-Math.abs(u))/.04+0):Math.min(1,(1-Math.abs(u))*X/Math.max(.01,X-R)),ff=isEnd?.92*(1-Math.abs(u)*.9):Math.max(.05,top),sx=isEnd?[end,u,q]:[main,u,q];
        let last=null;for(let j=0;j<=2;j++){const f=ff*j/2,v=isEnd?sx[0](u*(1-0),f,q):(()=>{const xx=u*X,w_=Math.abs(xx)>R?(X-Math.abs(xx))/(X-R):1,g_=Math.min(f,w_),r=main(u,g_,q);return p(xx,r[1],q*Z*(1-g_));})();const vv=[v[0],v[1]+.05,v[2]];if(last)stick(last,vv,.065,mul(col,1.18),3,sn+.05);last=vv;}}
    }
    // hip ridges and the main ridge
    for(const a of[-1,1])for(const q of[-1,1]){let l=null;for(let j=0;j<=J;j++){const v=main(a,j/J,q),vv=[v[0],v[1]+.07,v[2]];if(l)stick(l,vv,.13,rc,5,.55);l=vv;}const e=main(a,0,q),o=main(a*1.06,0,q*1.04);stick([e[0],e[1]+.05,e[2]],[o[0],e[1]+.34,o[2]],.11,rc,5,.3,.03,true);}
    stick(p(-R,y+rh+.12,0),p(R,y+rh+.12,0),.2,rc,6,.6,.2,true);stick(p(-R,y+rh+.34,0),p(R,y+rh+.34,0),.07,GILT,5,.5,.07,true);
    if(orn)for(const a of[-1,1]){stick(p(a*R,y+rh+.1,0),p(a*(R+.12),y+rh+.62,0),.19,rc,6,.4,.1,true);stick(p(a*(R+.12),y+rh+.6,0),p(a*(R-.28),y+rh+.95,0),.1,rc,5,.3,.02,true);}};
  // balustrade from p to q (ground positions at height y): posts with round heads, two rails, pierced panels
  const rail=(p,q,y,col=WHITE,H=1.05,gap=1.6,knob=true)=>{const dx=q[0]-p[0],dz=q[1]-p[1],L=Math.hypot(dx,dz),n=Math.max(1,Math.round(L/gap)),ry=Math.atan2(-dz,dx),at=i=>[p[0]+dx*i/n,p[1]+dz*i/n];
    for(let i=0;i<=n;i++){const [x,z]=at(i);tbox(x,y+H/2+.03,z,.17,H+.06,.17,ry,col,.5);if(knob)ball(x,y+H+.16,z,.11,col,6,.5);}
    const mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2;tbox(mx,y+H*.9,mz,L,.12,.13,ry,col,.7);tbox(mx,y+.14,mz,L,.2,.14,ry,col,.2);tbox(mx,y+H*.55,mz,L,.09,.09,ry,col);for(let i=0;i<n;i++){const [x,z]=at(i+.5);tbox(x,y+H*.45,z,L/n*.34,H*.72,.08,ry,col);}};
  // broad steps going down from height y1 at z towards +z
  const steps=(x,z,W,y1,n,col=CONC,run=.36,y0=0)=>{const rise=(y1-y0)/n;for(let i=0;i<n;i++){const top=y1-rise*(i+1);box(x,(top+y0-.3)/2,z+run*(i+.5),W,top-y0+.3,run,col,0,.45);}};
  // one window with frame, mullion, sill and lintel on a wall facing +z (f=1) or -z
  const win=(x,y,z,W,H,f=1,fr=WHITE,e=.6)=>{box(x,y,z+f*.03,W,H,.08,GLASS,e*hash(x,y,z),0);if(f<0){/* backs get a plain frame */box(x,y+H/2,z-.08,W+.14,.09,.12,fr);box(x,y,z-.08,.07,H,.08,fr);box(x,y-H/2-.09,z-.13,W+.26,.08,.24,fr,0,.9);return;}for(const q of[-1,1]){box(x,y+q*H/2,z+f*.08,W+.14,.09,.12,fr);box(x+q*W/2,y,z+f*.08,.09,H,.12,fr);}box(x,y,z+f*.08,.055,H,.08,fr);box(x,y+H*.18,z+f*.08,W,.05,.08,fr);box(x,y-H/2-.09,z+f*.13,W+.26,.08,.24,fr,0,.9);};
  const wins=(x0,x1,n,y,z,W,H,f=1,fr=WHITE,e=.6,skip=null)=>{for(let i=0;i<n;i++){const x=x0+(x1-x0)*(n>1?i/(n-1):.5);if(!skip||!skip(x))win(x,y,z,W,H,f,fr,e);}};
  // windows on an end wall facing +x (f=1) or -x
  const swin=(x,y,z,W,H,f,fr=WHITE)=>{box(x+f*.03,y,z,.08,H,W,GLASS,.3,0);for(const q of[-1,1]){box(x+f*.08,y+q*H/2,z,.12,.09,W+.14,fr);box(x+f*.08,y,z+q*W/2,.12,H,.09,fr);}box(x+f*.08,y,z,.08,H,.055,fr);box(x+f*.13,y-H/2-.09,z,.24,.08,W+.26,fr,0,.9);};
  const lantern=(x,y,z,r=.28)=>{stick([x,y+r+.3,z],[x,y+r,z],.02,BLACK,3);turn(x,z,[[y-r,r*.45],[y-r*.5,r],[y+r*.5,r],[y+r,r*.45]],[.55,.05,.02],8,0,.8);box(x,y+r+.04,z,r*.9,.09,r*.9,GILT);box(x,y-r-.04,z,r*.9,.09,r*.9,GILT);stick([x,y-r,z],[x,y-r-.3,z],.04,GILT,4);};
  const lamp=(x,y,z)=>{stick([x,y,z],[x,y+2.3,z],.06,BLACK,6);box(x,y+2.5,z,.34,.4,.34,[.9,.78,.45],.9);box(x,y+2.76,z,.5,.1,.5,BLACK,0,.8);};
  // marble lion sitting on a post, facing along ry
  const lion=(x,y,z,ry,k=1,col=MARBLE)=>{const c=Math.cos(ry),n=Math.sin(ry),at=(u,v,t)=>[x+(c*u+n*t)*k,y+v*k,z+(-n*u+c*t)*k],bx=(u,v,t,W,H,D,s=0,cl=col)=>{const p=at(u,v,t);tbox(p[0],p[1],p[2],W*k,H*k,D*k,ry,cl,s);};
    bx(0,.04,0,.34,.08,.46,.3);bx(0,.2,-.09,.3,.24,.24,.3);bx(0,.33,.03,.24,.3,.2);for(const q of[-.09,.09])bx(q,.2,.15,.08,.26,.09);bx(0,.55,.07,.3,.24,.23,.5,mul(col,.86));bx(0,.54,.17,.18,.17,.12);bx(0,.51,.24,.1,.07,.06,0,mul(col,.7));for(const q of[-.1,.1])bx(q,.69,.07,.07,.08,.06);};
  // white standing and golden seated figures
  const lotus=(x,y,z,r,col)=>{turn(x,z,[[y,r*.9],[y+r*.12,r],[y+r*.2,r*.72],[y+r*.3,r*.7]],col,12,.3);for(let i=0;i<14;i++){const a=i/14*2*PI,px=Math.sin(a),pz=Math.cos(a),o=(s,R,v)=>[x+Math.sin(a+s)*R,y+r*v,z+Math.cos(a+s)*R];tri(o(-.2,r*.78,.25),o(.2,r*.78,.25),[x+px*r*1.16,y+r*.56,z+pz*r*1.16],col,.3);}};
  /* rock: nu x nv quads over a surface fn(u,v)->[x,y,z], corners jittered (shared, so it stays closed), marble with dark bands, snow on what faces up */
  const rockCol=(p,seed)=>{const t=p[1]*1.05+p[0]*.14+p[2]*.1+Math.sin(p[0]*.31+p[2]*.47)*1.1,band=Math.sin(t*1.5)+.6*Math.sin(t*.61+2);
    const base=band>.75?[.095,.10,.115]:band<-.9?[.66,.65,.62]:band>.25?[.25,.255,.27]:band<-.35?[.52,.50,.455]:[.39,.39,.39];return mul(base,.94+.12*hash(seed,9.7));};
  const rtri=(a,c,d,seed)=>{const u=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1,mid=a.map((q,i)=>(q+c[i]+d[i])/3);tri(a,c,d,rockCol(mid,seed),Math.abs(n[1])/l>.62&&mid[1]>7?.75:-.38);};
  const rock=(nu,nv,fn,seed=0,amp=0)=>{let G=[];for(let i=0;i<=nu;i++){G.push([]);for(let j=0;j<=nv;j++)G[i].push(fn(i/nu,j/nv,i,j));}
    if(amp){const C=G,mid=(a,c)=>a.map((v,q)=>(v+c[q])/2);G=[];for(let i=0;i<=2*nu;i++){G.push([]);for(let j=0;j<=2*nv;j++){const p=mid(mid(C[i>>1][j>>1],C[(i+1)>>1][j>>1]),mid(C[i>>1][(j+1)>>1],C[(i+1)>>1][(j+1)>>1]));if(i&1||j&1){const k=p.map(v=>Math.round(v*50));for(let q=0;q<3;q++)p[q]+=(hash(k[q],k[(q+1)%3],k[(q+2)%3]+q)-.5)*amp;}G[i].push(p);}}nu*=2;nv*=2;}for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=G[i][j],c=G[i+1][j],d=G[i+1][j+1],e=G[i][j+1],s=seed+i*31+j;if(hash(i,j,seed)<.5){rtri(a,c,d,s);rtri(a,d,e,s+.5);}else{rtri(a,c,e,s+.25);rtri(c,d,e,s+.75);}}return G;};
  // a craggy outcrop: irregular stacked rings
  const crag=(x,z,y0,H,rx,rz,seed,k=9,n=4)=>{const G=rock(k,n,(u,v,i,j)=>{const a=(i%k)/k*2*PI,q=(1-.55*v*v)*(.78+.44*hash(i%k,j,seed));return [x+Math.sin(a)*rx*q,y0+H*v+(j&&j<n?(hash(j,i%k,seed)-.5)*H/n*.7:0),z+Math.cos(a)*rz*q];},seed);for(let i=0;i<k;i++)rtri(G[i][n],G[i+1][n],[x,y0+H*1.04,z],seed+i);};
  const plate=(x,y,z,W,H,txt,{bg='#15130f',fg='#e9c25a',font=FT,ry=0,px=0}={})=>{const art=(c,cw,ch)=>{c.fillStyle=bg;c.fillRect(0,0,cw,ch);c.strokeStyle=fg;c.lineWidth=Math.max(2,ch*.035);c.strokeRect(ch*.07,ch*.07,cw-ch*.14,ch*.86);c.fillStyle=fg;const L=Array.isArray(txt)?txt:[txt];L.forEach((t,i)=>{let s=px||ch*(L.length>1?(i?.24:.46):.66);do{c.font=`700 ${s}px ${font}`;s-=2;}while(c.measureText(t).width>cw*.88&&s>8);c.fillText(t,cw/2,L.length>1?ch*(i?.77:.37):ch*.54);});};sign(x,y,z,W,H,art,ry);};
  const vplate=(x,y,z,W,H,txt,{bg='#7c1712',fg='#f0cf66',ry=0}={})=>sign(x,y,z,W,H,(c,cw,ch)=>{c.fillStyle=bg;c.fillRect(0,0,cw,ch);c.fillStyle=fg;const t=[...txt],s=Math.min(cw*.72,ch*.9/t.length);c.font=`700 ${s}px ${FT}`;t.forEach((q,i)=>c.fillText(q,cw/2,ch/2+(i-(t.length-1)/2)*s*1.06));},ry);
  // icicle hanging from p
  const icicle=(x,y,z,len,r=.09)=>stick([x,y,z],[x,y-len,z],r,ICE,4,.1,.005);
  // open pavilion of k columns under one or two tiers
  const kiosk=(x,y,z,r,col,{k=6,tiers=1,H=3,colc=RED}={})=>{prism(x,z,y-.25,y+.18,r+.55,r+.45,STONE,k,PI/k,.6);const at=(i,rr,v)=>[x+Math.sin(i/k*2*PI+PI/k)*rr,v,z+Math.cos(i/k*2*PI+PI/k)*rr];
    for(let i=0;i<k;i++){stick(at(i,r,y),at(i,r,y+H),.14,colc,8);prism(at(i,r,0)[0],at(i,r,0)[2],y+.18,y+.34,.22,.19,MARBLE,8);stick(at(i,r,y+H-.12),at(i+1,r,y+H-.12),.09,DRED,4);stick(at(i,r,y+H-.5),at(i+1,r,y+H-.5),.05,GREEN,4);if(i!==0&&i!==k-1){stick(at(i,r,y+.65),at(i+1,r,y+.65),.09,colc,4,.6);stick(at(i,r*.99,y+.35),at(i+1,r*.99,y+.35),.04,colc,4);}}
    // polygonal roof with swept corners
    const hip=(ya,ro,ri,rh)=>{for(let i=0;i<k;i++){const c0=at(i,ro,ya+.34),c1=at(i+1,ro,ya+.34),md=[(c0[0]+c1[0])/2,ya,(c0[2]+c1[2])/2],t0=at(i,ri,ya+rh),t1=at(i+1,ri,ya+rh),tm=[(t0[0]+t1[0])/2,ya+rh,(t0[2]+t1[2])/2];
        Q(c0,md,tm,t0,col,.35);Q(md,c1,t1,tm,col,.35);const low=v=>[v[0],ya-.16,v[2]];Q(low(c0),low(md),md,c0,mul(col,.6));Q(low(md),low(c1),c1,md,mul(col,.6));for(const [a,bb] of[[c0,md],[md,c1]])tri(low(a),low(bb),[x,ya-.16,z],DWOOD);
        for(const f of[.25,.5,.75]){const e=c0.map((v,j)=>v+(c1[j]-v)*f),t=t0.map((v,j)=>v+(t1[j]-v)*f),dip=(1-Math.abs(f-.5)*2)*.34;stick([e[0],e[1]-dip+.05,e[2]],[t[0],t[1]+.05,t[2]],.055,mul(col,1.2),3,.4);}
        stick([c0[0],c0[1]+.06,c0[2]],[t0[0],t0[1]+.06,t0[2]],.11,mul(col,.75),5,.55,.11,true);const o=at(i,ro+.25,ya+.62);stick([c0[0],c0[1]+.05,c0[2]],o,.1,mul(col,.75),5,.3,.02,true);}};
    if(tiers===2){hip(y+H,r+1.15,r*.62,.95);prism(x,z,y+H+.8,y+H+1.7,r*.62,r*.6,DRED,k,PI/k);hip(y+H+1.7,r*.62+.9,.1,1.4);}else hip(y+H,r+1.15,.1,1.8);
    const top=y+H+(tiers===2?3.05:1.75);turn(x,z,[[top,.28],[top+.2,.34],[top+.38,.18],[top+.55,.26],[top+.78,.14],[top+1.25,.02]],GILT,8,.2);};
  const WD=m.w||20,DD=m.d||6;

  if(m.k==='tg_gate'){
    // three bays, four red columns on white marble drums, golden glazed roofs; the middle bay is left wholly open (9.9 m x 6.2 m)
    const C=[-10.4,-5.45,5.45,10.4],GR=[.07,.2,.24],BL=[.03,.09,.2];
    for(const x of C){const main=Math.abs(x)<6,H=main?8.3:6.4,r=main?.46:.38;
      box(x,.25,0,1.5,.8,2.1,MARBLE,0,.6);box(x,.82,0,1.2,.34,1.7,MARBLE,0,.5);stick([x,.9,0],[x,H,0],r,RED,14,0,r*.92,true);prism(x,0,.98,1.25,r+.16,r+.07,MARBLE,12);
      // clamping stones front and back, with drum
      for(const q of[-1,1]){box(x,1.2,q*(r+.3),.42,1.5,.5,MARBLE,0,.5);ball(x,2.2,q*(r+.3),.27,MARBLE,8,.4);}solid(x,0,r+.3,1.1);}
    // painted beams with gilt fittings
    const beam=(x0,x1,y,H,D,col)=>{const x=(x0+x1)/2,L=x1-x0;box(x,y,0,L,H,D,col,0,.4);for(const q of[-H/2,H/2])box(x,y+q,0,L,.1,D+.1,GILT);const n=Math.round(L/1.2);for(let i=0;i<n;i++){const u=x0+L*(i+.5)/n;box(u,y,0,.55,H*.55,D+.06,i&1?JADE:BL);box(u,y,0,.2,H*.2,D+.12,GILT);}};
    beam(-5.2,5.2,6.55,.66,.55,GR);beam(-5.6,5.6,8.55,.5,.66,RED);beam(-10.6,-5.6,5.0,.55,.45,GR);beam(5.6,10.6,5.0,.55,.45,GR);beam(-10.7,-5.6,6.3,.34,.6,RED);beam(5.6,10.7,6.3,.34,.6,RED);
    // name board between the two central beams
    box(0,7.62,0,7.3,1.56,.34,DRED);for(const q of[-1,1]){box(q*4.35,7.62,0,1.55,1.3,.2,JADE);box(q*4.35,7.62,0,.8,.7,.3,GILT);box(q*3.72,7.62,0,.14,1.5,.4,GILT);}
    for(const [z,ry] of[[.185,0],[-.185,PI]]){sign(0,7.62,z,6.9,1.34,(c,cw,ch)=>{c.fillStyle='#14100c';c.fillRect(0,0,cw,ch);c.strokeStyle='#d8aa3c';c.lineWidth=8;c.strokeRect(8,8,cw-16,ch-16);c.fillStyle='#efc75b';c.font=`700 ${ch*.68}px ${FT}`;[...'路公貫橫西東'].forEach((t,i)=>c.fillText(t,cw*(.09+.164*i),ch*.54));},ry);}
    for(const q of[-1,1])box(q*8,5.66,0,3.9,.78,.24,JADE);
    // corbel brackets under each roof
    const dg=(x0,x1,y,D)=>{const n=Math.round((x1-x0)/.62);for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;box(x,y,0,.18,.18,D*.7,i&1?JADE:BL);box(x,y+.18,0,.34,.16,D,i&1?BL:JADE);box(x,y+.33,0,.44,.13,D+.3,GILT);}box((x0+x1)/2,y+.45,0,x1-x0+.5,.16,D+.4,DRED);};
    dg(-5.2,5.2,8.86,1.0);dg(-10.5,-5.9,6.54,.9);dg(5.9,10.5,6.54,.9);
    croof(0,9.52,0,11.2,1.7,2.25,GOLD,{over:1.15,lift:.75,sn:.22,rib:.5});for(const q of[-1,1])croof(q*8.35,7.18,0,4.4,1.3,1.55,GOLD,{over:.95,lift:.55,sn:.22,rib:.5});
    ball(0,12.3,0,.3,GILT,10);stick([0,12.4,0],[0,13,0],.08,GILT,6,0,.01);
    // guardian lions on plinths
    for(const q of[-1,1]){box(q*7.2,.35,3.2,1.2,1.1,1.6,MARBLE,0,.6);lion(q*7.2,.9,3.2,0,2.1);solid(q*7.2,3.2,.65,.85);}
  }else if(m.k==='tg_visitor'){
    // long low halls of dark stone and timber under broad slate roofs, a glazed entrance gable and a deck with a colonnade
    const SL=[.15,.165,.18];
    for(const s of[-1,1]){const x=s*13.5;box(x,.45,0,17,1.9,11,STONE,0,-.38);box(x,2.9,0,16.8,3,10.8,CREAM);box(x,4.55,0,17.1,.3,11.1,DWOOD,0,.2);box(x,6,0,16.4,2.6,9.4,WOOD,0,-.3);
      wins(x-6.8,x+6.8,6,2.7,5.4,1.75,1.9,1,DWOOD,.8);wins(x-6.8,x+6.8,6,2.7,-5.4,1.6,1.6,-1,DWOOD,.4);wins(x-6.6,x+6.6,7,6,4.7,1.35,1.35,1,DWOOD,.7);wins(x-6.6,x+6.6,7,6,-4.7,1.35,1.35,-1,DWOOD,.4);
      croof(x,7.45,0,16.4,9.4,2.9,SL,{over:1.2,lift:.12,sn:.55,rib:.8,gable:1,orn:false,ridge:ROOFG});
      for(const z of[-2,2]){swin(s*21.9,2.8,z,1.6,1.6,s,DWOOD);swin(s*21.7,6,z,1.3,1.3,s,DWOOD);}}
    // central hall
    box(0,.45,-.6,10.2,1.9,11,STONE,0,-.38);box(0,3.8,-1,10,5,9.6,CREAM);for(let i=-4;i<=4;i++){const x=i*1.05;box(x,3.75,3.86,.98,4.6,.1,GLASS,.55+.3*hash(i));box(x+.52,3.75,3.94,.09,4.7,.12,DWOOD);}box(-4.7,3.75,3.94,.09,4.7,.12,DWOOD);for(const y of[1.45,3.7,6.1])box(0,y,3.96,9.6,.12,.13,DWOOD);
    for(const q of[-5.1,5.1])box(q,3.8,2.2,.9,5.2,4.4,STONE,0,-.38);
    const Y=6.35,T=9.6;tri([-5.2,Y,3.9],[5.2,Y,3.9],[0,T,3.9],WOOD,-.3);tri([-5.2,Y,-5.9],[5.2,Y,-5.9],[0,T,-5.9],WOOD,-.3);for(const q of[-1,1]){Q([q*6.6,Y-.55,6.2],[0,T+.45,6.2],[0,T+.45,-6.4],[q*6.6,Y-.55,-6.4],SL,.55);Q([q*6.6,Y-.77,6.2],[0,T+.23,6.2],[0,T+.23,-6.4],[q*6.6,Y-.77,-6.4],DWOOD);Q([q*6.6,Y-.77,6.2],[0,T+.23,6.2],[0,T+.45,6.2],[q*6.6,Y-.55,6.2],DWOOD);for(let i=0;i<13;i++){const z=-6.3+i*1.04;stick([q*6.6,Y-.5,z],[0,T+.5,z],.06,ROOFG,3,.6);}stick([q*4.4,.2,5.6],[q*4.4,7.1,5.6],.17,WOOD,8);solid(q*4.4,5.6,.25,.25);}
    stick([0,T+.55,6.3],[0,T+.55,-6.5],.17,ROOFG,6,.6,.17,true);stick([-4.6,Y+.1,5.6],[4.6,Y+.1,5.6],.14,WOOD,6,0,.14,true);stick([0,Y+.1,5.6],[0,T+.2,5.6],.1,WOOD,5);
    plate(0,6.95,4.02,6.2,1.05,['太魯閣國家公園遊客中心','TAROKO NATIONAL PARK'],{bg:'#3b2416',fg:'#efe6cf'});
    box(0,1.5,4.02,2.6,2.9,.1,[.05,.06,.07],.6);for(const q of[-1.35,0,1.35])box(q,1.5,4.1,.1,2.9,.1,DWOOD);
    // timber deck, steps and pillars of the covered walk
    box(0,.55,6.9,44,.3,3,WOOD,0,.55);box(0,.15,6.9,43.6,.8,2.6,STONE,0,-.38);steps(0,8.4,7,.7,4);
    for(const s of[-1,1]){rail([s*3.8,8.3],[s*22,8.3],.7,DWOOD,.9,2,false);rail([s*22,8.3],[s*22,5.5],.7,DWOOD,.9,2,false);for(let i=0;i<5;i++){const x=s*(6.4+i*3.8);stick([x,.7,7.9],[x,4.1,7.9],.13,WOOD,6);}Q([s*5.4,4.55,5.5],[s*22.4,4.55,5.5],[s*22.4,3.95,8.5],[s*5.4,3.95,8.5],SL,.6);Q([s*5.4,4.4,5.5],[s*22.4,4.4,5.5],[s*22.4,3.8,8.5],[s*5.4,3.8,8.5],DWOOD);Q([s*5.4,3.8,8.5],[s*22.4,3.8,8.5],[s*22.4,3.95,8.5],[s*5.4,3.95,8.5],DWOOD);lamp(s*4.6,0,10.4);}
    solid(0,0,22.2,6);solid(-13.5,8.3,9,.15);solid(13.5,8.3,9,.15);
  }else if(m.k==='tg_changchun'){
    // the cliff behind, a stone terrace carried on arches over the spring, the white shrine under golden roofs, and the waterfall out of the middle arch
    const Y=6.6;
    rock(24,13,(u,v,i,j)=>{const x=-14+28*u,H=19-9*Math.pow(Math.abs(u*2-1),2.2)+2.5*hash(i,7),y=-1+(H+1)*v,z=-4.6-2.6*v-(hash(i,j,4)-.5)*1.3-(hash(i>>2,j>>2,14)-.5)*1.8+(j===0?.8:0);return [x+(i&&i<24?(hash(j,i,2)-.5)*.8:0),y+(j&&j<13?(hash(i,j,8)-.5)*.8:0),z];},11);
    {const Hu=i=>19-9*Math.pow(Math.abs(i/12-1),2.2)+2.5*hash(i,7);/* back of the cliff, sharing the crest with the face */rock(24,3,(u,v,i,j)=>{const x=-14+28*u,H=-1+(Hu(i)+1),xx=x+(i&&i<24?(hash(13,i,2)-.5)*.8:0),z0=-7.2-(hash(i,13,4)-.5)*1.3-(hash(i>>2,13>>2,14)-.5)*1.8;return j===0?[xx,H,z0]:[j<3?xx:x,H-j*(H+1)/3,z0-1.8*Math.sin(v*PI*.8)-(j===3?1.2:0)];},23);}
    for(const x of[-12.5,12.5])crag(x,-4.5,-1,11+x*.1,3.6,3.4,x);
    // piers and arches
    const arch=(x0,x1,spr,z0,z1)=>{const cx=(x0+x1)/2,r=(x1-x0)/2,n=10,top=Y-.3;for(let i=0;i<n;i++){const a=PI*i/n,c=PI*(i+1)/n,p=(t,rr)=>[cx-Math.cos(t)*rr,spr+Math.sin(t)*rr];const [ax,ay]=p(a,r),[bx,by]=p(c,r);
          Q([ax,ay,z1],[bx,by,z1],[bx,top,z1],[ax,top,z1],STONE,-.38);Q([ax,ay,z0],[bx,by,z0],[bx,by,z1],[ax,ay,z1],STONE,-.38);
          const [ox,oy]=p(a,r+.42),[qx,qy]=p(c,r+.42);Q([ax,ay,z1+.08],[bx,by,z1+.08],[qx,qy,z1+.08],[ox,oy,z1+.08],i&1?WHITE:MARBLE);}
      Q([x0,-.6,z0+.05],[x1,-.6,z0+.05],[x1,top,z0+.05],[x0,top,z0+.05],[.06,.065,.07]);};
    for(const [x0,x1] of[[-8.6,-4.4],[-2.6,2.6],[4.4,8.6]])arch(x0,x1,3.1,-4.6,2);
    for(const [x,W] of[[-9.5,1.8],[-3.5,1.8],[3.5,1.8],[9.5,1.8]]){box(x,(Y-.3-.8)/2,-1.3,W,Y+.5,6.6,STONE,0,-.38);box(x,.1,2.2,W+.3,1.2,.6,STONE,0,-.38);}
    box(0,Y-.15,-1.6,21.4,.42,7.8,MARBLE,0,.6);box(0,Y-.5,-1.6,21,.3,7.3,STONE,0,-.38);
    rail([-10.6,2.15],[10.6,2.15],Y+.06,WHITE,.95,1.5);for(const s of[-1,1])rail([s*10.6,2.15],[s*10.6,-4.4],Y+.06,WHITE,.95,1.5);
    // main hall: white walls, red columns, double eaves
    box(0,Y+2.0,-2.5,7.4,3.9,3.6,WHITE);box(0,Y+1.45,-.66,1.5,2.7,.1,DRED,.2);for(const q of[-.38,.38])box(q,Y+1.35,-.6,.66,2.3,.06,RED);
    for(const s of[-1,1]){const x=s*2.35;box(x,Y+1.9,-.66,1.3,1.5,.08,GLASS,.8);for(let i=-2;i<=2;i++)box(x+i*.26,Y+1.9,-.6,.06,1.6,.05,DRED);for(const q of[-.78,.78])box(x,Y+1.9+q,-.6,1.45,.1,.08,DRED);lantern(s*1.15,Y+2.75,.35);}
    for(const x of[-3.9,-1.45,1.45,3.9]){stick([x,Y,.1],[x,Y+3.55,.1],.2,RED,10);prism(x,.1,Y,Y+.25,.3,.26,MARBLE,8);box(x,Y+3.6,-.3,.26,.24,1.1,JADE);}
    box(0,Y+3.82,.1,8.3,.3,.3,GREEN);box(0,Y+4.02,.1,8.4,.12,.36,GILT);
    croof(0,Y+4.3,-1.55,8.2,3.8,1.45,GOLD,{over:1.05,lift:.55,sn:.2,orn:false});
    box(0,Y+5.75,-2,5.2,1.3,2.4,WHITE);for(const x of[-1.7,0,1.7])box(x,Y+5.8,-.76,.9,.7,.08,DRED,.3);
    croof(0,Y+6.55,-2,5.6,2.6,1.9,ORANGE,{over:.95,lift:.55,sn:.2});
    plate(0,Y+5.45,-.62,2.3,.72,'長春祠',{bg:'#12233f'});
    // side pavilions
    for(const s of[-1,1]){const x=s*7.6;box(x,Y+1.6,-2.6,3.4,3.1,2.8,WHITE);win(x,Y+1.7,-1.2,1.3,1.3,1,DRED,.8);for(const q of[-1.55,1.55]){stick([x+q,Y,-.3],[x+q,Y+3,-.3],.14,RED,8);}box(x,Y+3.1,-.3,3.6,.24,.22,GREEN);croof(x,Y+3.45,-1.8,3.4,3.2,1.5,GOLD,{over:.75,lift:.45,sn:.2,orn:false});
      box(s*4.9,Y+1.2,-3.2,2.2,2.3,.3,WHITE);box(s*4.9,Y+1.2,-3.03,1,1.4,.06,[.08,.04,.02]);croof(s*4.9,Y+2.55,-3,1.8,.9,.7,GOLD,{over:.45,lift:.2,sn:.2,orn:false,rib:.4});}
    // the fall: from a rock mouth under the terrace to the frozen pool, ragged sheets with icicles along the edges
    for(const q of[-1,1])crag(q*2.35,1.4,-.8,2.4+q*.3,1.2,1.3,5+q,8,3);
    const sheet=(x0,x1,z0,col,seed,s)=>{const n=10;for(let i=0;i<n;i++){const f=t=>{const y=4.6*(1-t*t)+.1,z=z0+3.1*t,sp=1+.55*t;return [y,z,sp];},[ya,za,sa]=f(i/n),[yb,zb,sb]=f((i+1)/n),j=(k,side)=>(hash(k,side,seed)-.5)*.3;
        Q([x0*sa+j(i,0),ya,za],[x1*sa+j(i,1),ya,za],[x1*sb+j(i+1,1),yb,zb],[x0*sb+j(i+1,0),yb,zb],col,s);}};
    box(0,4.75,-.9,4.4,.5,2.4,STONE,0,-.38);
    sheet(-.95,.95,.2,WATER,1,0);sheet(-.75,-.2,.28,FOAM,2,.15);sheet(.15,.62,.3,FOAM,3,.15);sheet(-.05,.08,.34,ICE,4,.1);sheet(-1.05,-.88,.25,ICE,5,.2);sheet(.9,1.1,.25,ICE,6,.2);
    for(let i=0;i<16;i++){const x=-2.2+i*.29+hash(i)*.12;icicle(x,4.55+.1*hash(i,2),.32+.1*hash(i,4),.4+1.5*hash(i,3)*(Math.abs(x)>.9?1:.4));}
    turn(0,4.3,[[-.3,3.4],[.1,3.3],[.14,3]],[.36,.52,.62],14,.45,0,.62);for(let i=0;i<12;i++){const a=i/12*2*PI;crag(Math.sin(a)*3.7,4.3+Math.cos(a)*2.2,-.5,.8+.6*hash(i),.7,.6,i*3,6,2);}for(let i=0;i<9;i++)ball((hash(i,6)-.5)*2.6,.25+.15*hash(i,7),3+hash(i,8)*.9,.25+.3*hash(i),FOAM,7,.6);
    // stone stairs up to the terrace at the left
    for(let i=0;i<20;i++){const t=(i+.5)/20;box(-11.6,(Y*(1-t))/2-.2,2.4-5.4*(1-t)+5.4*t*1-0,1.6,Y*(1-t)+.4,.34,CONC,0,.4);}
    for(let i=0;i<=5;i++){const t=i/5,z=2.4-5.4*(1-t)+5.4*t,y=Y*(1-t);stick([-12.35,y,z],[-12.35,y+1,z],.07,WHITE,6);if(i<5)stick([-12.35,y+1,z],[-12.35,Y*(1-(i+1)/5)+1,z+1.08],.06,WHITE,5,.5);}
    solid(0,-2.5,11,4.8);solid(-11.6,2.4,.9,5.4);solid(12.3,-4.5,2.6,3);solid(0,4.3,3.9,2.3);
  }else if(m.k==='tg_xiangde'){
    // temple hall on its platform, the white Guanyin to the right and the golden Ksitigarbha to the left
    box(0,.3,-3,17,1.8,11,STONE,0,-.38);box(0,1.3,-3,17.2,.2,11.2,MARBLE,0,.55);steps(0,2.6,6,1.35,6);rail([-8.5,2.4],[-3.2,2.4],1.4);rail([3.2,2.4],[8.5,2.4],1.4);for(const s of[-1,1])rail([s*8.5,2.4],[s*8.5,-8.3],1.4,WHITE,1,2);
    box(0,3.6,-4.3,13,4.4,6.4,CREAM);box(0,3,-1.06,2.2,3.2,.1,DRED,.5);for(const q of[-.55,.55])box(q,2.85,-1,1,2.8,.06,RED);for(const x of[-4.6,-2.6,2.6,4.6]){box(x,3.3,-1.06,1.3,1.8,.08,GLASS,.8);for(let i=-2;i<=2;i++)box(x+i*.26,3.3,-1,.06,1.9,.05,DRED);for(const q of[-.92,.92])box(x,3.3+q,-1,1.45,.1,.08,DRED);}
    for(const x of[-6.4,-3.6,-1.4,1.4,3.6,6.4]){stick([x,1.4,.5],[x,5.5,.5],.22,RED,10);prism(x,.5,1.4,1.68,.34,.28,MARBLE,8);box(x,5.6,-.2,.28,.26,1.7,JADE);solid(x,.5,.25,.25);}
    box(0,5.85,.5,13.4,.34,.34,GREEN);box(0,6.08,.5,13.5,.12,.4,GILT);croof(0,6.45,-3.3,13.4,7.8,2,GOLD,{over:1.2,lift:.65,sn:.2,orn:false});
    box(0,8.3,-3.8,8.6,1.7,4,CREAM);for(const x of[-3,-1.5,0,1.5,3])win(x,8.35,-1.8,.8,.8,1,DRED,.7);croof(0,9.35,-3.8,8.8,4.2,2.5,ORANGE,{over:1.05,lift:.65,sn:.2});ball(0,12.6,-3.8,.3,GILT,10);
    plate(0,5.1,.72,2.6,.75,'祥德寺');plate(0,8.35,-1.62,3,.78,'大雄寶殿',{bg:'#7a1610'});for(const q of[-2.5,2.5])lantern(q,4.8,.8,.34);
    // incense burner in front
    for(const q of[-.4,.4])for(const t of[-.3,.3])stick([q,0,6+t],[q,.7,6+t],.1,[.16,.12,.06],6);turn(0,6,[[.6,.5],[.85,.72],[1.4,.62],[1.5,.74]],[.22,.16,.06],12,.4);solid(0,6,.75,.75);
    // Guanyin: white, about 10 m, hooded, a vase in one hand
    {const x=13,z=-3;prism(x,z,-.3,1.1,3,2.8,STONE,8,PI/8,.6);prism(x,z,1.1,1.6,2.3,2.2,MARBLE,8,PI/8,.6);lotus(x,1.6,z,1.9,WHITE);
      turn(x,z,[[2.1,1.45],[2.9,1.2],[4.6,.95],[6,.88],[6.9,1.0],[8,1.12],[8.5,.8],[8.75,.34],[9.0,.3]],WHITE,14,.15,0,.72);ball(x,9.55,z,.6,WHITE,12,.1);
      turn(x,z-.18,[[7.9,1.0],[9.0,.82],[9.7,.72],[10.15,.5],[10.35,.12]],[.74,.73,.70],12,.3,0,.72);box(x,10.05,z+.42,.5,.4,.14,GILT);ball(x,10.34,z+.42,.14,GILT,8);
      for(const s of[-1,1]){stick([x+s*1,8.1,z],[x+s*1.25,6.6,z+.25],.34,WHITE,8,0,.42,true);stick([x+s*1.25,6.6,z+.25],[x+s*.3,7.1,z+.85],.36,WHITE,8,0,.18,true);stick([x+s*1.25,6.6,z+.25],[x+s*1.3,4.6,z+.15],.28,WHITE,6,0,.04,true);}
      turn(x+.25,z+.95,[[7.1,.14],[7.3,.24],[7.55,.09],[7.8,.07],[7.9,.13]],[.5,.62,.7],8);for(let i=0;i<4;i++)stick([x-.3+i*.2,2.2,z+1.1-Math.abs(i-1.5)*.12],[x-.2+i*.13,6.2,z+.66],.05,[.55,.55,.53],3);
      for(let i=0;i<24;i++){const a=i/24*2*PI,c=(i+1)/24*2*PI;stick([x+Math.cos(a)*1.25,9.7+Math.sin(a)*1.25,z-.5],[x+Math.cos(c)*1.25,9.7+Math.sin(c)*1.25,z-.5],.07,GILT,4);}rail([x-3.4,.6],[x+3.4,.6],0,WHITE,.8,1.4);solid(x,z,3,3);}
    // Ksitigarbha: golden, seated on a lotus, crowned, with staff and pearl
    {const x=-13,z=-3,GD=[.72,.43,.045],D=[.52,.27,.02];prism(x,z,-.3,1.3,3,2.8,STONE,8,PI/8,.6);prism(x,z,1.3,2,2.5,2.4,DRED,8,PI/8,.5);box(x,1.65,z+2.3,1.5,.4,.1,GILT);lotus(x,2,z,2.3,GD);
      turn(x,z,[[2.7,1.9],[3.0,2.05],[3.5,1.5],[3.7,.95]],GD,14,.1,0,.8);for(const s of[-1,1])ball(x+s*1.45,3.2,z+.55,.62,GD,10,.1);
      turn(x,z-.2,[[3.5,1.05],[4.3,.82],[5.2,1.05],[5.75,.92],[6.0,.36],[6.25,.33]],GD,14,.1,0,.72);for(let i=0;i<5;i++)stick([x-.75+i*.14,5.8,z+.45],[x+.5+i*.08,3.9,z+.72-i*.02],.07,D,4);
      ball(x,6.85,z-.1,.66,GD,12,.1);for(const s of[-1,1])box(x+s*.64,6.7,z-.1,.14,.5,.2,GD);for(let i=-2;i<=2;i++){const a=i*.55;tri([x+Math.sin(a-.27)*.68,7.2,z-.1+Math.cos(a-.27)*.68],[x+Math.sin(a+.27)*.68,7.2,z-.1+Math.cos(a+.27)*.68],[x+Math.sin(a)*.82,8.05-Math.abs(i)*.14,z-.1+Math.cos(a)*.82],RED,.1);box(x+Math.sin(a)*.7,7.3,z-.1+Math.cos(a)*.7,.2,.2,.2,GILT);}turn(x,z-.1,[[7.25,.66],[7.6,.5],[7.9,.2]],D,12,.2);
      for(const s of[-1,1]){stick([x+s*.95,5.5,z-.1],[x+s*1.3,4.4,z+.3],.3,GD,8,0,.34,true);stick([x+s*1.3,4.4,z+.3],[x+s*.55,4.4,z+1.05],.3,GD,8,0,.17,true);}
      stick([x+.75,3.4,z+1.15],[x+1.35,8.1,z+.7],.08,D,6);for(let i=0;i<12;i++){const a=i/12*2*PI,c=(i+1)/12*2*PI;stick([x+1.4+Math.cos(a)*.4,8.55+Math.sin(a)*.45,z+.68],[x+1.4+Math.cos(c)*.4,8.55+Math.sin(c)*.45,z+.68],.06,GILT,4);}ball(x-.55,4.65,z+1.15,.24,[.8,.85,.9],10,0,.7);
      for(let i=0;i<30;i++){const a=i/30*2*PI,c=(i+1)/30*2*PI,p=(t,r)=>[x+Math.cos(t)*r,6.9+Math.sin(t)*r,z-.85];Q(p(a,1.15),p(c,1.15),p(c,1.45),p(a,1.45),i&1?GILT:RED,.1);}solid(x,z,3,3);}
    solid(0,-3,8.7,5.6);
  }else if(m.k==='tg_pagoda'){
    // 天峰塔: seven hexagonal storeys, white walls, red posts, a gallery and a golden eave each
    const rot=PI/6,at=(i,r,y)=>[Math.sin(rot+i*PI/3)*r,y,Math.cos(rot+i*PI/3)*r];
    prism(0,0,-.6,.7,7.2,7,STONE,6,rot,0);prism(0,0,.7,1.0,6.6,6.5,MARBLE,6,rot,.6);for(let i=0;i<6;i++){const a=at(i,6.3,0),c=at(i+1,6.3,0);if(i===5){const t=(f)=>[a[0]+(c[0]-a[0])*f,a[2]+(c[2]-a[2])*f];rail([a[0],a[2]],t(.25),1,WHITE,.9,1.2);rail(t(.75),[c[0],c[2]],1,WHITE,.9,1.2);}else rail([a[0],a[2]],[c[0],c[2]],1,WHITE,.9,1.6);}
    steps(0,5.5,3,1,5);
    let y=1;for(let n=0;n<7;n++){const R=4.2-n*.3,H=n?3.0:3.6,a0=R*.866;
      prism(0,0,y,y+H,R,R-.06,WHITE,6,rot);
      for(let i=0;i<6;i++){stick(at(i,R+.04,y),at(i,R-.02,y+H),.17,RED,7);const ry=(i+1)*PI/3,c=Math.sin(ry),s=Math.cos(ry),f=(u,v,o)=>[c*(a0+o)+Math.cos(ry)*u,v,s*(a0+o)-Math.sin(ry)*u],W=R*.42,hb=y+.35,ht=y+H*.6;
        // arched door or window on each face
        tbox(f(0,0,0)[0],(hb+ht)/2,f(0,0,0)[2],W,ht-hb,.12,ry,i===5&&!n?DRED:GLASS,0,.45*hash(i,n));for(let k=0;k<5;k++){const p=PI*k/5,q=PI*(k+1)/5,A=f(-Math.cos(p)*W/2,ht+Math.sin(p)*W/2,.07),B=f(-Math.cos(q)*W/2,ht+Math.sin(q)*W/2,.07);tri(f(0,ht,.07),A,B,GLASS,0,.3);stick(A,B,.07,RED,4);}
        for(const q of[-W/2,0,W/2])stick(f(q,hb,.1),f(q,ht+(q?0:W/2),.1),q?.07:.035,RED,4);stick(f(-W/2,ht,.1),f(W/2,ht,.1),.05,RED,4);stick(f(-W*.65,hb,.12),f(W*.65,hb,.12),.08,MARBLE,4,.8);
        stick(at(i,R+.06,y+H-.28),at(i+1,R+.06,y+H-.28),.13,JADE,4);stick(at(i,R+.1,y+H-.08),at(i+1,R+.1,y+H-.08),.09,GILT,4);}
      // eave
      const ro=R+1.25,ri=R-.55,ye=y+H+.05,yt=y+H+.75;for(let i=0;i<6;i++){const c0=at(i,ro,ye+.32),c1=at(i+1,ro,ye+.32),md=at(i+.5,ro*.866,ye),t0=at(i,ri,yt),t1=at(i+1,ri,yt),tm=at(i+.5,ri*.866,yt);
        Q(c0,md,tm,t0,GOLD,.22);Q(md,c1,t1,tm,GOLD,.22);const L=v=>[v[0],ye-.18,v[2]];Q(L(c0),L(md),md,c0,ORANGE);Q(L(md),L(c1),c1,md,ORANGE);tri(L(c0),L(md),[0,ye-.18,0],DWOOD);tri(L(md),L(c1),[0,ye-.18,0],DWOOD);
        for(const f of[.17,.33,.5,.67,.83]){const e=c0.map((v,j)=>v+(c1[j]-v)*f),t=t0.map((v,j)=>v+(t1[j]-v)*f),dip=(1-Math.abs(f-.5)*2)*.32;stick([e[0],e[1]-dip+.04,e[2]],[t[0],t[1]+.04,t[2]],.06,ORANGE,3,.3);}
        stick([c0[0],c0[1]+.05,c0[2]],[t0[0],t0[1]+.08,t0[2]],.12,ORANGE,5,.5,.12,true);stick([c0[0],c0[1]+.03,c0[2]],at(i,ro+.3,ye+.66),.1,ORANGE,5,.2,.02,true);
        const bl=at(i,ro-.05,ye-.05);stick(bl,[bl[0],ye-.4,bl[2]],.012,BLACK,3);stick([bl[0],ye-.38,bl[2]],[bl[0],ye-.66,bl[2]],.06,GILT,6,0,.11,true);}
      y=yt;if(n<6){prism(0,0,y-.05,y+.22,R+.35,R+.35,MARBLE,6,rot,.6);for(let i=0;i<6;i++){const rr=R+.22,a=at(i,rr,y+.22),c=at(i+1,rr,y+.22);stick(a,[a[0],a[1]+.75,a[2]],.07,RED,5);stick([a[0],a[1]+.7,a[2]],[c[0],c[1]+.7,c[2]],.055,RED,4,.6);stick([a[0],a[1]+.3,a[2]],[c[0],c[1]+.3,c[2]],.035,RED,4);for(const f of[.25,.5,.75]){const x=a[0]+(c[0]-a[0])*f,z=a[2]+(c[2]-a[2])*f;stick([x,y+.22,z],[x,y+.9,z],.03,RED,4);}}y+=.22;}}
    // crown and finial
    prism(0,0,y,y+1.2,1.9,.2,GOLD,6,rot,.3);for(let i=0;i<6;i++)stick(at(i,1.95,y),at(i,.2,y+1.22),.1,ORANGE,5,.5);turn(0,0,[[y+1,.45],[y+1.5,.6],[y+1.9,.22],[y+2.3,.48],[y+2.65,.2],[y+2.95,.36],[y+3.25,.14],[y+3.5,.28],[y+3.8,.08],[y+5,.02]],GILT,10,.1);
    plate(0,3.45,4.2*.866+.16,1.9,.55,'天峰塔');solid(0,0,4.6,4.6);
  }else if(m.k==='tg_footbridge'){
    // 普渡橋: red steel portals, sagging main cables, hangers, plank deck
    const X=WD/2,HW=1.25,H=Math.max(6.5,Math.min(13,WD*.11)),RD=[.46,.05,.03];
    for(const e of[-1,1]){const x=e*X;box(x,-1.2,0,2.4,2.3,4.6,STONE,0,-.38);for(const s of[-1,1]){box(x,H/2-.1,s*(HW+.3),.55,H+.2,.55,RD,0,.1);box(x,.25,s*(HW+.3),.85,.7,.85,CONC,0,.6);solid(x,s*(HW+.3),.35,.35);stick([x,H,s*(HW+.3)],[x+e*6.5,-.2,s*(HW+.6)],.07,BLACK,5);box(x+e*6.5,-1.4,s*(HW+.6),.9,3,.9,CONC,0,.6);}
      for(const y of[4.7,H-.25])box(x,y,0,.45,.4,2*HW+1,RD,0,.7);for(const s of[-1,1])stick([x,4.85,s*(HW+.1)],[x,H-.4,-s*(HW+.1)],.07,RD,5);croof(x,H+.35,0,.7,2*HW+.6,.7,GREEN,{over:.4,lift:.2,sn:.35,ry:0,orn:false,rib:.35});
      plate(x+e*.3,5.35,0,2.4,.7,'普渡橋',{bg:'#7a130e',ry:e*PI/2});}
    const N=Math.max(14,Math.round(WD/3)),cab=t=>[-X+2*X*t,H-.35-(H-1.9)*4*t*(1-t)];
    for(const s of[-1,1]){for(let i=0;i<N;i++){const [a,ya]=cab(i/N),[c,yc]=cab((i+1)/N);stick([a,ya,s*(HW+.3)],[c,yc,s*(HW+.3)],.075,BLACK,5);if(i)stick([a,ya,s*(HW+.3)],[a,-.1,s*(HW+.08)],.028,STEEL,3);
        stick([a,0,s*HW],[a,1.25,s*HW],.05,RD,4);for(const y of[1.25,.75,.35])stick([a,y,s*HW],[c,y,s*HW],y>1?.055:.028,y>1?RD:STEEL,4,y>1?.4:0);}
      box(0,-.26,s*(HW+.04),2*X,.34,.18,RD,0,.3);solid(0,s*(HW+.05),X,.1);}
    const M_=Math.round(WD/.62);for(let i=0;i<M_;i++){const x=-X+2*X*(i+.5)/M_;box(x,-.08,0,2*X/M_-.05,.12,2*HW,hash(i)<.5?WOOD:mul(WOOD,1.25),0,.35);if(i%5===0)box(x,-.27,0,.14,.2,2*HW+.2,STEEL);}
  }else if(m.k==='tg_church'){
    // 天祥天主堂: a small whitewashed church with a square tower and cross
    box(0,.0,-1,9.6,1.1,14.6,STONE,0,-.38);box(0,3.0,-1.5,8,5,11,WHITE);
    const Y=5.5,T=8.6;for(const z of[4,-7])tri([-4,Y,z],[4,Y,z],[0,T,z],WHITE);
    for(const q of[-1,1]){Q([q*4.7,Y-.45,4.5],[0,T+.1,4.5],[0,T+.1,-7.5],[q*4.7,Y-.45,-7.5],ROOFR,.45);Q([q*4.7,Y-.63,4.5],[0,T-.08,4.5],[0,T-.08,-7.5],[q*4.7,Y-.63,-7.5],DWOOD);for(const z of[4.5,-7.5])Q([q*4.7,Y-.63,z],[0,T-.08,z],[0,T+.1,z],[q*4.7,Y-.45,z],WHITE);for(let i=0;i<22;i++){const z=-7.4+i*.56;stick([q*4.7,Y-.41,z],[0,T+.14,z],.05,mul(ROOFR,1.2),3,.45);}
      for(let i=0;i<4;i++){const z=-5.4+i*2.6;box(q*4.02,3.1,z,.08,2.4,.85,GLASS,.8);box(q*4.02,4.3,z,.08,.6,.6,GLASS,.8);for(const u of[-.45,.45])box(q*4.07,3.1,z+u,.1,2.5,.09,JADE);box(q*4.07,3.1,z,.1,.08,.9,JADE);box(q*4.1,1.82,z,.24,.1,1.1,MARBLE,0,.8);box(q*4.2,2.6,z+1.3,.45,4.2,.4,WHITE,0,.6);}}
    stick([0,T+.15,4.55],[0,T+.15,-7.55],.14,ROOFR,6,.6,.14,true);
    // tower at the front
    box(0,5.3,4.6,3,9.6,2.4,WHITE);box(0,10.2,4.6,3.3,.25,2.7,MARBLE,0,.8);for(const [x,z,W,D] of[[0,5.82,1.1,.08],[1.52,4.6,.08,.9],[-1.52,4.6,.08,.9]]){box(x,9,z,W,1.4,D,[.04,.04,.05]);for(let i=0;i<5;i++)box(x*1.02,8.45+i*.26,z+(x?0:.04),W?Math.max(W,.12):.12,.07,D>.2?D:.12,WOOD);}
    prism(0,4.6,10.3,13,2.2,.08,ROOFR,4,PI/4,.45);stick([0,12.9,4.6],[0,14.9,4.6],.09,WHITE,6,0,.09,true);box(0,14.35,4.6,.95,.16,.16,WHITE);
    ball(0,7.1,5.84,.55,GLASS,10,0,.8);for(let i=0;i<12;i++){const a=i/12*2*PI,c=(i+1)/12*2*PI;stick([Math.cos(a)*.6,7.1+Math.sin(a)*.6,5.9],[Math.cos(c)*.6,7.1+Math.sin(c)*.6,5.9],.08,MARBLE,4);}box(0,7.1,6.2,.06,1.1,.06,MARBLE);box(0,7.1,6.2,1.1,.06,.06,MARBLE);
    box(0,2.0,5.83,1.6,2.9,.08,DWOOD);for(let k=0;k<6;k++){const p=PI*k/6,q=PI*(k+1)/6,A=[-Math.cos(p)*.8,3.4+Math.sin(p)*.8,5.86],B=[-Math.cos(q)*.8,3.4+Math.sin(q)*.8,5.86];tri([0,3.4,5.86],A,B,DWOOD);stick(A,B,.11,MARBLE,5,.5);}for(const q of[-.88,.88])box(q,2,5.86,.16,2.9,.14,MARBLE);box(0,2,5.88,.05,2.8,.04,BLACK);
    steps(0,5.8,3.4,.55,3,MARBLE);for(const q of[-2.8,2.8]){box(q,3,4.05,.9,1.9,.08,GLASS,.7);box(q,3,4.1,.08,2,.08,JADE);box(q,3,4.1,1,.08,.08,JADE);box(q,1.95,4.12,1.2,.1,.24,MARBLE,0,.8);}
    plate(0,4.75,5.86,2.3,.48,'天祥天主堂',{bg:'#e8e4d8',fg:'#3a2a1a'});lamp(-3.6,0,7);solid(0,-1.2,5,7.4);
  }else if(m.k==='tg_youth'){
    // 天祥青年活動中心: a three-storey hostel of white walls, open galleries and red-brown roofs, a taller entrance block in the middle
    box(0,-.3,0,36,1.6,12,STONE,0,-.38);
    for(const s of[-1,1]){const x=s*11.5;box(x,5.2,-1,13,9.6,8.4,WHITE);box(x,.9,3.25,13.1,.8,.2,STONE,0,-.38);
      for(let f=0;f<3;f++){const y=1.9+f*3.1;wins(x-4.9,x+4.9,4,y+.1,3.2,1.5,1.8,1,DWOOD,.9);wins(x-4.9,x+4.9,4,y+.1,-5.2,1.3,1.4,-1,DWOOD,.5);
        if(f){box(x,y-1.42,4,13,.24,1.8,CONC,0,.6);rail([x-6.4,4.8],[x+6.4,4.8],y-1.3,WHITE,.95,4.2,false);}for(const z of[-2.6,.8])swin(s*18,y+.1,z,1.2,1.4,s,DWOOD);}
      for(let i=0;i<=3;i++){const u=x-6.3+i*4.2;box(u,4.9,4.75,.3,9,.3,CREAM);}box(x,9.3,4,13.2,.25,1.9,CONC,0,.6);croof(x,10.35,-.2,13.4,10,3,ROOFR,{over:.9,lift:.15,sn:.5,rib:.75,orn:false});box(x,10.1,-.2,12.8,.45,9.6,CREAM);solid(s*4.95+s*6.55,4.75,6.5,.2);}
    box(0,6.2,0,10.6,11.6,11,CREAM);for(const y of[4.9,8,11]){box(0,y-1.45,5.6,10.8,.25,.4,ROOFR,0,.5);wins(-3.6,3.6,4,y,5.5,1.3,1.8,1,DWOOD,.9);wins(-3.6,3.6,4,y,-5.5,1.3,1.5,-1,DWOOD,.4);}
    croof(0,12.55,0,11,11.4,3.6,ROOFR,{over:1,lift:.35,sn:.45,rib:.75});
    box(0,3.5,7.2,8,.35,3.6,CONC,0,.3);croof(0,4,7.1,8,3.2,1.1,ROOFR,{over:.5,lift:.25,sn:.4,orn:false,rib:.45});for(const q of[-3.6,3.6]){stick([q,.4,8.6],[q,3.5,8.6],.24,RED,10);box(q,.55,8.6,.7,.4,.7,MARBLE,0,.6);solid(q,8.6,.35,.35);}
    box(0,1.9,5.56,4,2.8,.1,[.06,.07,.08],.8);for(const q of[-2,-.66,.66,2])box(q,1.9,5.64,.1,2.8,.1,DWOOD);box(0,3.3,5.64,4.1,.12,.1,DWOOD);steps(0,6,8,.5,3,CONC,.45);
    plate(0,3.45,9.05,6.2,.66,'天祥青年活動中心',{bg:'#4a1f14',fg:'#f3e6c4'});for(const q of[-6.5,6.5])lamp(q,0,8);solid(0,0,18.2,6);
  }else if(m.k==='tg_tianxiang'){
    // 天祥遊憩區: the station house with its bus bay, shop row with awnings, signs, benches and a stone marker
    box(0,-.45,-1,26,1.3,9.4,STONE,0,-.38);box(-.2,2.1,-2,24,3.8,6.6,CREAM);box(-.2,5.4,-2.3,23.8,2.9,6,WHITE);box(-.2,4.1,1.3,24.4,.28,.8,CONC,0,.5);
    wins(-10.6,10.6,9,5.5,.7,1.55,1.5,1,DWOOD,.8);wins(-10.6,10.6,8,5.5,-5.3,1.4,1.3,-1,DWOOD,.4);wins(-10.6,10.6,8,2.2,-5.3,1.4,1.4,-1,DWOOD,.4);
    croof(-.2,7.1,-2.3,23.8,6,2.6,GREEN,{over:1.1,lift:.3,sn:.4,rib:.7});
    const names=['天祥站','特產名產','山產小吃','咖啡簡餐'],sc=['#1d4f86','#8a2318','#2c5b2a','#6a3d12'];
    for(let i=0;i<4;i++){const x=-9.2+i*6;box(x,1.7,1.34,4.4,2.7,.08,[.055,.05,.045],.45);for(const q of[-2.2,-.75,.75,2.2])box(x+q,1.7,1.42,.11,2.7,.12,DWOOD);box(x,2.75,1.42,4.5,.1,.12,DWOOD);box(x-1.45,1.2,1.4,1.3,1.6,.06,GLASS,.7);box(x+1.45,1.2,1.4,1.3,1.6,.06,GLASS,.7);
      const AW=[[.12,.22,.45],[.45,.07,.05],[.07,.26,.12],[.55,.28,.05]][i];for(let k=0;k<8;k++){const u=x-2.4+k*.6,c=k&1?WHITE:AW;Q([u,3.45,1.35],[u+.6,3.45,1.35],[u+.6,2.95,2.7],[u,2.95,2.7],c,.45);Q([u,2.95,2.7],[u+.6,2.95,2.7],[u+.6,2.7,2.72],[u,2.7,2.72],c);}
      plate(x,3.9,1.73,3.8,.52,names[i],{bg:sc[i],fg:'#fff3d8',font:GO});if(i)for(let k=0;k<3;k++){box(x-1.2+k*1.2,.45,2.1,.9,.5,.6,WOOD,0,.4);for(let n=0;n<3;n++)ball(x-1.45+k*1.2+n*.26,.82,2.1,.13,[[.6,.25,.03],[.45,.05,.03],[.3,.35,.05]][k],6,.3);}}
    for(const x of[-12.2,-6.2,-.2,5.8,11.8]){stick([x,.2,3.3],[x,4.05,3.3],.13,DRED,8);}box(-.2,.15,2.6,25,.25,2.6,CONC,0,.55);box(-.2,4.25,2.5,25,.22,2.4,CONC,0,.6);rail([-12.6,3.6],[12.2,3.6],4.3,WHITE,.8,2.4,false);
    // stop pole, benches and marker stone
    stick([10,0,6],[10,2.7,6],.07,STEEL,8);plate(10,2.5,6.05,1,.75,['天祥','公路客運站'],{bg:'#e9e6da',fg:'#14356a',font:GO});plate(10,2.5,5.95,1,.75,['天祥','公路客運站'],{bg:'#e9e6da',fg:'#14356a',font:GO,ry:PI});
    for(const x of[-9,-4]){box(x,.55,5.6,2,.1,.55,WOOD,0,.6);box(x,.9,5.3,2,.45,.08,WOOD,0,.5);for(const q of[-.8,.8])box(x+q,.25,5.55,.12,.6,.5,STEEL);solid(x,5.5,1.05,.35);}
    crag(14.6,4,-.3,2.6,1.2,.8,31,8,3);vplate(14.6,1.35,4.9,.6,1.9,'天祥',{bg:'#6d6a62',fg:'#7a1008'});lamp(-13.8,0,5);solid(-.2,-1.6,13,4.6);solid(14.6,4,1.2,.9);solid(10,6,.1,.1);
  }else if(m.k==='tg_cimu'){
    // 慈母橋: red steel girder and arch, cable-stayed pylons at both ends, white marble parapet with lions
    const X=WD/2,HW=DD/2,H=Math.max(8,Math.min(16,WD*.2)),RD=[.50,.055,.028];
    box(0,-.16,0,2*X,.28,DD+.5,[.11,.11,.12],0,.55);box(0,-.3,0,2*X,.16,DD+.6,CONC);
    for(const s of[-1,1]){box(0,-.85,s*(HW+.05),2*X,1.0,.34,RD,0,.3);for(const y of[-.38,-1.34])box(0,y,s*(HW+.08),2*X,.1,.5,RD,0,.5);
      // marble parapet
      const n=Math.max(4,Math.round(WD/2.5));for(let i=0;i<=n;i++){const x=-X+.25+(2*X-.5)*i/n,z=s*(HW+.04);box(x,.62,z,.34,1.3,.34,MARBLE,0,.6);box(x,1.3,z,.44,.1,.44,WHITE,0,.6);lion(x,1.34,z,s>0?PI:0,.82,WHITE);
        if(i<n){const L=(2*X-.5)/n,c=x+L/2;box(c,1.0,z,L-.34,.14,.2,WHITE,0,.7);box(c,.12,z,L-.34,.24,.2,MARBLE);for(let k=1;k<4;k++)box(x+L*k/4,.55,z,.14,.8,.12,MARBLE);box(c,.55,z,L-.4,.12,.08,MARBLE);}}
      solid(0,s*(HW+.04),X,.18);
      const N=14,f=t=>[-X+2*X*t,-1.3-Math.max(3,WD*.11)*(1-4*t*(1-t))];for(let i=0;i<N;i++){const [a,ya]=f(i/N),[c,yc]=f((i+1)/N),arch=(u)=>-1.35-Math.max(3,WD*.11)*Math.pow(u*2-1,2);stick([a,arch(i/N),s*(HW-.4)],[c,arch((i+1)/N),s*(HW-.4)],.28,RD,6,.3,.28,true);if(i)stick([a,arch(i/N),s*(HW-.4)],[a,-1.3,s*(HW-.4)],.1,RD,5);stick([a,i?arch(i/N):-1.3,s*(HW-.4)],[c,-1.3,s*(HW-.4)],.06,RD,4);}
      for(const e of[-1,1]){const x=e*(X-1.2),z=s*(HW+.75);box(x,H/2-.8,z,.7,H+1.6,.7,RD,0,.1);box(x,H+.1,z,.95,.3,.95,RD,0,.8);box(x,-1.6,s*(HW+.3),1.4,.6,1.4,CONC);
        for(let k=1;k<=5;k++){const y=H-.3-(k-1)*H*.09;stick([x,y,z],[x-e*k*Math.min(WD*.072,H*.42),-.3,s*(HW+.32)],.045,RD,4);if(k>3)stick([x,y,z],[e*(X+.9),-.3,s*(HW+.75)],.05,RD,4);}solid(x,z,.45,.45);}}
    for(const e of[-1,1]){const x=e*(X-1.2);box(x,H*.82,0,.45,.45,DD+1.5,RD,0,.7);box(x,6.4,0,.35,.35,DD+1.5,RD,0,.5);box(e*(X+.6),-(Math.max(3,WD*.11)+2.4)/2,0,1.9,Math.max(3,WD*.11)+2.1,DD+2.6,STONE,0,-.38);for(const q of[-1,1])for(let k=0;k<2;k++)stick([x,6.55+k*(H*.82-6.8),q*(HW+.5)],[x,H*.82-.25-k*(H*.82-6.8),-q*(HW+.5)],.06,RD,4);plate(x+e*.24,6.95,0,2.6,.75,'慈母橋',{bg:'#e6e2d6',fg:'#8a1408',ry:e*PI/2});}
  }else if(m.k==='tg_pavilion'){
    // hexagonal two-tier pavilion, green tiles, orange knob
    kiosk(0,.3,0,2.5,GREEN,{tiers:2,H:3.1});steps(0,2.6,2,.45,3,STONE,.34);box(0,.95,0,1.1,.12,1.1,MARBLE,0,.3);stick([0,.4,0],[0,.9,0],.22,MARBLE,10);for(let i=0;i<4;i++){const a=i*PI/2+PI/4;prism(Math.sin(a)*1,Math.cos(a)*1,.45,.95,.2,.24,MARBLE,8);}
    plate(0,2.98,2.3,1.5,.5,m.t?.[0]||'慈母亭',{bg:'#12233f'});for(let i=0;i<6;i++){const a=i*PI/3+PI/6;solid(Math.sin(a)*2.5,Math.cos(a)*2.5,.2,.2);}
  }else if(m.k==='tg_moonbridge'){
    // 山月吊橋: a slender suspension bridge; the one tower, shaped like the character 月, at the -x end; wind guys below
    const X=WD/2,HW=1.25,H=Math.max(9,Math.min(17,WD*.085)),ST=[.40,.41,.42],CB=[.10,.11,.12],TW=[.55,.53,.48];
    const N=Math.max(24,Math.round(WD/3.4)),cab=t=>[-X+2*X*t,H*(1-t)+1.55*t-(H*.5+.2)*4*t*(1-t)*(1-.35*t)],cy=t=>Math.max(1.3,cab(t)[1]);
    // tower: two tapered legs, the left one swept like the stroke of 月, three cross strokes
    {const x=-X,n=8;for(const s of[-1,1])for(let i=0;i<n;i++){const f=t=>[x,t*(H+1)-1,s*(HW+.45+(s<0?.9*Math.pow(1-t,3):0))];stick(f(i/n),f((i+1)/n),.34-.1*i/n,TW,8,.1,.34-.1*(i+1)/n,true);}
      box(x,H,0,.5,.55,2*HW+1.6,TW,0,.8);box(x,H*.76,0,.36,.34,2*HW+1.2,TW,0,.6);box(x,Math.max(4.4,H*.52),0,.36,.34,2*HW+1.2,TW,0,.6);for(const s of[-1,1]){solid(x,s*(HW+.45),.4,.4);stick([x,H,s*(HW+.45)],[x-7,-.2,s*(HW+1)],.08,CB,5);box(x-7,-1.5,s*(HW+1),1.2,3.3,1.2,CONC,0,.6);}
      plate(x-.3,Math.max(4.4,H*.52)+.75,0,2.8,.75,'山月吊橋',{bg:'#efe9da',fg:'#23382c',ry:-PI/2});}
    for(const s of[-1,1]){for(let i=0;i<N;i++){const [a]=cab(i/N),[c]=cab((i+1)/N),z=s*(HW+.42);stick([a,cy(i/N),z],[c,cy((i+1)/N),z],.08,CB,5,.1);if(i)stick([a,cy(i/N),z],[a,-.12,s*(HW+.08)],.022,ST,3);
          // posts, handrails and wire mesh
          stick([a,0,s*HW],[a,1.3,s*HW],.045,ST,4);stick([(a+c)/2,0,s*HW],[(a+c)/2,1.25,s*HW],.025,ST,3);for(const y of[1.3,.85,.55,.28])stick([a,y,s*HW],[c,y,s*HW],y>1?.05:.016,y>1?WOOD:ST,y>1?5:3,y>1?.4:0);
          // wind cable bowed outward under the deck
          const o=t=>[-X+2*X*t,-.4-Math.max(2,WD*.035)*4*t*(1-t),s*(HW+.5+WD*.03*4*t*(1-t))],p=o(i/N),q=o((i+1)/N);stick(p,q,.045,CB,4);if(i&&!(i%2))stick(p,[p[0],-.2,s*HW],.018,CB,3);}
      box(0,-.2,s*(HW+.02),2*X,.26,.14,ST,0,.3);solid(0,s*(HW+.02),X,.1);
      box(X+.3,.6,s*(HW+.45),1.4,2.2,.8,CONC,0,.7);solid(X+.3,s*(HW+.45),.75,.45);}
    for(const s of[-1,1])box(0,-.06,s*.82,2*X,.1,.82,[.30,.17,.085],0,.3);
    // open grating down the middle, cross bearers
    const M_=Math.round(WD/.45);for(let i=0;i<M_;i++){const x=-X+2*X*(i+.5)/M_;box(x,-.07,0,.07,.06,.8,STEEL);if(i%7===3)box(x,-.2,0,.16,.2,2*HW+.2,ST);}for(const z of[-.38,0,.38])box(0,-.1,z,2*X,.05,.05,STEEL);
    for(const e of[-1,1])box(e*(X+.9),-1.1,0,2.2,2.1,4.4,CONC,0,.6);
  }else if(m.k==='tg_bulowan'){
    // three Truku cabins of bamboo and timber with thick shingle-thatch roofs, a raised granary, woven-pattern bands
    const BAM=[.42,.28,.10],TH=[.19,.13,.065];
    const band=(x,y,z,W,f=1)=>{box(x,y,z,W,.42,.05,WHITE);const n=Math.round(W/.42);for(let i=0;i<n;i++){const u=x-W/2+W*(i+.5)/n;for(const [w_,h_,o,c] of[[.36,.12,.02,RED],[.2,.24,.035,RED],[.08,.36,.05,BLACK]])box(u,y,z+f*o,w_,h_,.03,c);}};
    const hut=(x,z,W,D,ry)=>{const c=Math.cos(ry),s=Math.sin(ry),p=(u,v,t)=>[x+c*u+s*t,v,z-s*u+c*t],bx=(u,v,t,A,B,C,col,sn=0,e=0)=>{const q=p(u,v,t);tbox(q[0],q[1],q[2],A,B,C,ry,col,sn,e);};
      bx(0,.05,0,W+.6,.9,D+.6,STONE,-.38);bx(0,1.8,0,W-.2,2.7,D-.2,DWOOD);
      // upright bamboo poles all round
      for(const q of[-1,1]){const n=Math.round(W/.27);for(let i=0;i<=n;i++){const u=-W/2+W*i/n;if(q>0&&Math.abs(u)<.75)continue;stick(p(u,.4,q*D/2),p(u,3.2,q*D/2),.11,mul(BAM,.8+.4*hash(i,q,x)),5);}const k=Math.round(D/.27);for(let i=1;i<k;i++){const t=-D/2+D*i/k;stick(p(q*W/2,.4,t),p(q*W/2,3.2,t),.11,mul(BAM,.8+.4*hash(i,q,z)),5);}
        for(const y of[1.1,2.5])stick(p(-W/2,y,q*(D/2+.12)),p(-.75,y,q*(D/2+.12)),.04,DWOOD,4),stick(p(.75,y,q*(D/2+.12)),p(W/2,y,q*(D/2+.12)),.04,DWOOD,4);}
      bx(0,1.5,D/2,1.35,2.3,.1,[.10,.045,.02],0,.25);for(const u of[-.74,.74])bx(u,1.55,D/2+.1,.14,2.4,.14,DWOOD);bx(0,2.75,D/2+.1,1.62,.16,.16,DWOOD);for(const u of[-W/2+1.2,W/2-1.2]){bx(u,1.95,D/2+.14,1,.8,.06,GLASS,0,.8);for(const v of[1.5,2.4])bx(u,v,D/2+.18,1.15,.1,.08,DWOOD);for(const o of[-.53,0,.53])bx(u+o,1.95,D/2+.18,.08,.9,.08,DWOOD);}
      // roof: gable, layered courses
      const Y=3.2,T=Y+D*.45,X=W/2+.8,Z=D/2+.95;for(const q of[-1,1]){tri(p(q*W/2,Y,-D/2),p(q*W/2,Y,D/2),p(q*W/2,T-.25,0),WOOD,-.3);
        const n=6;for(let i=0;i<n;i++){const f=i/n,g_=(i+1.12)/n,a=Y-.35+(T-Y+.35)*f,c_=Y-.35+(T-Y+.35)*Math.min(1,g_),za=q*Z*(1-f),zc=q*Z*Math.max(0,1-g_),col=mul(TH,.8+.35*(i&1));Q(p(-X,a+.14,za),p(X,a+.14,za),p(X,c_+.02,zc),p(-X,c_+.02,zc),col,.5);Q(p(-X,a-.02,za),p(X,a-.02,za),p(X,a+.14,za),p(-X,a+.14,za),mul(col,.7));}
        Q(p(-X,Y-.37,q*Z),p(X,Y-.37,q*Z),p(X,T-.2,0),p(-X,T-.2,0),DWOOD);for(const e of[-X,X])stick(p(e,Y-.3,q*Z),p(e,T+.28,-q*.3),.09,WOOD,5,.3,.09,true);}
      stick(p(-X-.15,T+.1,0),p(X+.15,T+.1,0),.2,TH,7,.7,.2,true);const bq=p(0,0,D/2+.19);if(Math.abs(ry)<.01)band(x,3.0,bq[2],W-.3);else{bx(0,3,D/2+.19,W-.3,.4,.06,WHITE);for(let i=0;i<14;i++){const u=-W/2+.5+i*(W-1)/13;bx(u,3,D/2+.23,.3,.14,.03,RED);bx(u,3,D/2+.25,.1,.32,.03,i&1?BLACK:RED);}}};
    hut(0,-4,7,5,0);hut(-9.5,0,5.5,4.4,.6);hut(9.5,0,5.5,4.4,-.6);
    // granary on posts with rat guards
    for(const x of[-1.1,1.1])for(const z of[3.6,5.2]){stick([6+x-5.4,0,z],[6+x-5.4,1.2,z],.12,WOOD,6);prism(6+x-5.4,z,1.1,1.22,.3,.3,WOOD,8);}box(.6,1.33,4.4,2.8,.2,2.2,WOOD,0,.4);for(let i=0;i<=9;i++){const x=-.65+i*.28;for(const z of[3.45,5.35])stick([x,1.4,z],[x,2.6,z],.11,BAM,5);}box(.6,2,4.4,2.45,1.25,1.75,DWOOD);for(const q of[-1,1]){Q([-.9,2.45,4.4+q*1.55],[2.1,2.45,4.4+q*1.55],[2.1,3.6,4.4],[-.9,3.6,4.4],TH,.55);Q([-.9,2.35,4.4+q*1.55],[2.1,2.35,4.4+q*1.55],[2.1,3.45,4.4],[-.9,3.45,4.4],DWOOD);tri([.6+q*1.25,2.55,3.55],[.6+q*1.25,2.55,5.25],[.6+q*1.25,3.42,4.4],BAM);}stick([-1,3.62,4.4],[2.2,3.62,4.4],.13,TH,6,.7,.13,true);
    // carved posts and sign
    for(const x of[-4.4,-2.4]){box(x,1.2,6.5,.32,2.5,.32,WOOD,0,.4);for(const y of[1.2,1.6,2])box(x,y,6.5,.4,.14,.4,y===1.6?WHITE:RED);}box(-3.4,2.05,6.5,2,.6,.08,WOOD,0,.4);plate(-3.4,2.05,6.56,1.9,.5,'布洛灣',{bg:'#5a2a12',fg:'#f4ead2'});
    solid(0,-4,3.9,2.9);solid(-9.5,0,3.2,3);solid(9.5,0,3.2,3);solid(.6,4.4,1.5,1.2);solid(-3.4,6.5,1.2,.2);
  }else if(m.k==='tg_shenmu'){
    // 碧綠神木: a giant Luanta fir, fluted flaky trunk, a few great limbs, layered crown with snow on the needles
    const BK=[.115,.062,.04],K=18,NV=22,H=46,rad=v=>1.78*(1-v*.72)+1.05*Math.pow(Math.max(0,1-v*11),2),
      pt=(i,j)=>{const v=j/NV,a=(i%K)/K*2*PI+v*.9,r=rad(v)*(1+.16*Math.sin(a*5+v*2)*(1-v)+.14*(hash(i%K,j)-.5));return [Math.sin(a)*r+Math.sin(v*4)*.35,-1+H*v,Math.cos(a)*r];};
    for(let i=0;i<K;i++)for(let j=0;j<NV;j++){const col=mul(BK,.6+.9*hash(i,j,3));Q(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),col,-.3);
      // peeling strips of bark
      if(hash(i,j,5)<.55&&j<NV-3){const a=pt(i,j),c=pt(i+1,j),d=pt(i,j+1),o=(p,f)=>[p[0]*f,p[1],p[2]*f],mid=a.map((v,n)=>v*.55+c[n]*.45),top=d.map((v,n)=>v*.6+pt(i+1,j+1)[n]*.4);Q(o(a,1.02),o(mid,1.09),o(top,1.03),o(d,1.01),mul(BK,1.15+.9*hash(i,j,6)));}}
    // buttress roots
    for(let i=0;i<8;i++){const a=i/8*2*PI+.3;stick([Math.sin(a)*1.6,2.2,Math.cos(a)*1.6],[Math.sin(a)*(3.6+hash(i)),-.5,Math.cos(a)*(3.6+hash(i))],.85,mul(BK,.9),7,0,.12,true);}
    const tuft=(x,y,z,r,seed)=>{const n=9,col=mul([.035,.085,.045],.8+.6*hash(seed)),rim=[];for(let i=0;i<n;i++){const a=i/n*2*PI+hash(seed,i),q=r*(i&1?1:.62)*(.85+.3*hash(i,seed));rim.push([x+Math.sin(a)*q,y-r*.16*hash(seed,i,2),z+Math.cos(a)*q]);}
      for(let i=0;i<n;i++){const a=rim[i],c=rim[(i+1)%n];tri([x,y+r*.55,z],a,c,col,.75);tri([x,y+r*.05,z],c,a,mul(col,.6),0);}};
    // great limbs
    const limb=(y,a,len,rise,r,seed)=>{const d=[Math.sin(a),Math.cos(a)],p=t=>[d[0]*(rad(y/H)*.7+len*t)+(hash(seed,t)-.5)*.6,y+rise*Math.pow(t,1.6)+(hash(seed,t,4)-.5)*.5,d[1]*(rad(y/H)*.7+len*t)+(hash(seed,t,8)-.5)*.6];
      for(let i=0;i<4;i++)stick(p(i/4),p((i+1)/4),r*(1-i*.2),BK,7,.25,r*(1-(i+1)*.2),i===3);
      for(let k=0;k<6;k++){const t=.42+.11*k,q=p(Math.min(1,t)),side=(k&1?1:-1)*(k<5?1:0),o=[q[0]+d[1]*side*len*.24,q[1]+.3,q[2]-d[0]*side*len*.24];stick(q,o,r*.18,BK,4,.3,.04);tuft(o[0],o[1],o[2],1.2+len*.16,seed*9+k);tuft(o[0]+d[0]*.8,o[1]+1,o[2]+d[1]*.8,.8+len*.09,seed*13+k);if(k<5)tuft(q[0],q[1]+.7,q[2],.9+len*.13,seed*17+k);}};
    for(let i=0;i<22;i++){const f=i/21,y=17+27*f,a=i*2.39996,len=(1-f*.7)*9+1.5*hash(i);limb(y,a,len,len*(i<5?.55:.22),.55*(1-f*.65),i+1);}
    // two broken, bare old boughs
    for(const [y,a,l] of[[12,1.2,4],[14.5,4.1,3]]){const d=[Math.sin(a),Math.cos(a)],e=[d[0]*(1.5+l),y+1.6,d[1]*(1.5+l)];stick([d[0],y,d[1]],e,.42,mul(BK,1.3),7,.6,.16,true);stick(e,[e[0]*1.1,e[1]+1.6,e[2]*1.1],.12,mul(BK,1.4),5,.3,.02,true);}
    for(let i=0;i<9;i++){const y=42+i*.75,a=i*2.4,r=2.6*(1-i/10);tuft(Math.sin(a)*r*.45+.3,y,Math.cos(a)*r*.45,r+.5,i+77);}tuft(Math.sin(4)*.35,49,0,1,5);stick([.1,44,0],[Math.sin(4)*.35,49.4,0],.3,BK,6,0,.05);
    // low fence and name board
    for(let i=0;i<20;i++){const a=i/20*2*PI,c=(i+1)/20*2*PI,R=5.4,p=[Math.sin(a)*R,Math.cos(a)*R],q=[Math.sin(c)*R,Math.cos(c)*R];stick([p[0],-.4,p[1]],[p[0],.95,p[1]],.09,WOOD,6,.4,.09,true);if(i)for(const y of[.45,.8])stick([p[0],y,p[1]],[q[0],y,q[1]],.055,WOOD,5,.6);}
    for(const x of[-1.15,1.15])box(x,1,6.3,.16,2,.16,WOOD,0,.3);box(0,1.6,6.3,2.7,1.15,.1,WOOD,0,.3);box(0,2.3,6.3,3,.14,.34,DWOOD,0,.9);plate(0,1.6,6.37,2.55,1.02,['碧綠神木','巒大杉　樹齡約三千年'],{bg:'#4a2a14',fg:'#f2e8cc'});
    solid(0,0,2.6,2.6);solid(0,6.3,1.4,.12);
  }else if(m.k==='tg_portal'){
    // road tunnel mouth: stone-faced arch in a rock slope, dark and closed 3 m in
    const HW=4,SP=2.6,R=4,N=14,prof=[];/* inner outline, left foot over the crown to right foot */
    prof.push([-HW,-.4],[-HW,1.2]);for(let i=0;i<=N;i++){const a=PI*i/N;prof.push([-Math.cos(a)*R,SP+Math.sin(a)*R*.86]);}prof.push([HW,1.2],[HW,-.4]);
    const n=prof.length,outer=i=>{const [x,y]=prof[i],t=i/(n-1),a=PI*t;return [-Math.cos(a)*(8.6+1.4*hash(i,3)),-.8+Math.pow(Math.sin(a),.6)*(11.2+1.5*hash(i,5))];};
    for(let i=0;i<n-1;i++){const [ax,ay]=prof[i],[bx,by]=prof[i+1],s=(x,y,k)=>[x*k,y>0?SP+(y-SP)*k:y,0],o=(x,y)=>s(x,y,1.2);
      // lining, ring of dressed stones and the dark back
      Q([ax,ay,.25],[bx,by,.25],[bx,by,-3],[ax,ay,-3],mul(CONC,.45),-.38);const A=o(ax,ay),B=o(bx,by),c=i&1?MARBLE:mul(CONC,.95);Q([ax,ay,.35],[bx,by,.35],[B[0],B[1],.35],[A[0],A[1],.35],c);Q([A[0],A[1],.35],[B[0],B[1],.35],[B[0],B[1],-.3],[A[0],A[1],-.3],c,.6);Q([ax,ay,.35],[bx,by,.35],[bx,by,.25],[ax,ay,.25],c);
      tri([ax,ay,-3],[bx,by,-3],[0,1.5,-3],[.008,.008,.01]);}
    tri([-HW,-.4,-3],[HW,-.4,-3],[0,1.5,-3],[.008,.008,.01]);
    // rock face around the arch and the slope behind it
    rock(n-1,3,(u,v,i,j)=>{const [x,y]=prof[i],ix=x*1.17,iy=y>0?SP+(y-SP)*1.17:y,[ox,oy]=outer(i),z=j===0?0:-.3+(hash(i,j,6)-.35)*1.5;return [ix+(ox-ix)*v,iy+(oy-iy)*v+(j&&j<3&&i&&i<n-1?(hash(i,j,1)-.5)*.6:0),z];},41,.55);
    rock(n-1,4,(u,v,i,j)=>{const [ox,oy]=outer(i),k=1-.55*v*v;return [ox*(j?k*(.9+.2*hash(i,j,11)):1),j===0?oy:-.8+(oy+.8)*(1-.6*v),j===0?-.3+(hash(i,3,6)-.35)*1.5:-7*v];},57,.6);
    {const last=i=>{const [ox,oy]=outer(i);return [ox*.45*(.9+.2*hash(i,4,11)),-.8+(oy+.8)*.4,-7];};for(let i=0;i<n-1;i++)rtri(last(i),last(i+1),[0,-.8,-7.3],i+90);}
    box(0,SP+R*.86+1.22,.3,5.4,1.25,.45,MARBLE,0,.7);plate(0,SP+R*.86+1.22,.54,4.9,.98,m.t?.[0]||'九曲洞隧道',{bg:'#c9c6ba',fg:'#7a1208'});
    for(const s of[-1,1]){box(s*(HW+.55),.4,.55,1.2,1.6,.5,STONE,0,-.38);for(let i=0;i<4;i++)box(s*(HW+.02),1.0+i*.02,.4-i*1,.05,.18,.3,[.9,.6,.1],.8);box(s*(HW-.06),3.1,-.6,.12,.25,.5,[1,.75,.35],1);solid(s*(HW+2.4),-2.5,2.35,3.2);}solid(0,-3.3,HW+.2,.35);
  }else if(m.k==='tg_monument'){
    // 中橫公路開路紀念碑: stepped terrace, tall marble stele under a small tiled cap, marble rails
    for(let i=0;i<3;i++)box(0,.15+i*.34-.15,0,9-i*1.5,.34+(i?0:.3),7-i*1.3,i===2?MARBLE:STONE,0,i===2?.6:-.38);
    box(0,1.45,0,3.4,1.2,1.8,MARBLE,0,.3);box(0,2.15,0,3.7,.22,2.1,WHITE,0,.7);
    box(0,5.2,0,2.1,5.9,.9,WHITE);for(const s of[-1,1]){box(s*1.3,4.2,0,.45,3.9,.7,MARBLE,0,.6);box(s*1.3,6.25,0,.6,.22,.85,WHITE,0,.8);}
    box(0,8.25,0,2.5,.28,1.25,MARBLE,0,.5);croof(0,8.7,0,2.2,1.1,.95,GREEN,{over:.55,lift:.3,sn:.45,rib:.32});
    for(const [z,ry] of[[.47,0],[-.47,PI]]){vplate(0,6.55,z,1.5,2.7,'中橫公路開',{bg:'#2d2b27',ry});vplate(0,3.85,z,1.5,2.7,'路紀念碑　',{bg:'#2d2b27',ry});}plate(0,1.45,.92,2.7,.8,['大禹嶺','海拔二五六五公尺'],{bg:'#3a3833',fg:'#e8dfc4'});
    for(const s of[-1,1]){rail([s*3.9,3],[s*3.9,-3],.3,WHITE,.9,1.5);rail([s*3.9,3],[s*1.7,3],.3,WHITE,.9,1.2);}rail([-3.9,-3],[3.9,-3],.3,WHITE,.9,1.5);steps(0,3.45,2.8,.32,2);
    solid(0,0,1.9,1.1);solid(0,-3,4,.15);for(const s of[-1,1])solid(s*3.9,0,.15,3);
  }else if(m.k==='tg_dayuling'){
    // 大禹嶺: a little waiting shelter and a plank shop with a tin roof
    box(-4,-.3,0,7.4,.9,5.4,STONE,0,-.38);box(-4,1.8,-.3,6.6,3.3,4.2,WOOD,0,-.3);const RT=[.30,.09,.05];
    for(const q of[-1,1]){Q([-8,3.35,-.3+q*2.9],[0,3.35,-.3+q*2.9],[0,5,-.3],[-8,5,-.3],RT,.6);Q([-8,3.2,-.3+q*2.9],[0,3.2,-.3+q*2.9],[0,4.85,-.3],[-8,4.85,-.3],DWOOD);Q([-8,3.2,-.3+q*2.9],[0,3.2,-.3+q*2.9],[0,3.35,-.3+q*2.9],[-8,3.35,-.3+q*2.9],RT);for(let i=0;i<17;i++)stick([-7.9+i*.49,3.38,-.3+q*2.9],[-7.9+i*.49,5.03,-.3],.045,mul(RT,1.25),3,.6);}
    stick([-8.05,5.03,-.3],[.05,5.03,-.3],.14,RT,6,.7,.14,true);for(const x of[-7.3,-.7])tri([x,3.35,-2.4],[x,3.35,1.8],[x,4.75,-.3],WOOD,-.3);
    box(-5.4,1.65,1.86,2.6,1.7,.08,[.05,.04,.03],.9);for(const q of[-1.35,0,1.35])box(-5.4+q,1.65,1.92,.09,1.75,.09,DWOOD);box(-5.4,.75,2.15,2.9,.12,.6,WOOD,0,.6);for(let i=0;i<7;i++)ball(-6.5+i*.37,.96,2.15,.15,i%3?[.55,.22,.02]:[.45,.04,.03],7);
    box(-2.2,1.5,1.84,1.1,2.5,.08,DWOOD);box(-2.2,1.9,1.9,.7,.8,.04,GLASS,.8);lantern(-3.4,2.7,2.2,.22);plate(-4.6,3.05,1.9,3.8,.55,'大禹嶺商店　熱食・高山蔬果',{bg:'#8a2016',fg:'#fff0cc',font:GO});
    stick([-7.4,3.2,-1.5],[-7.4,6,-1.5],.14,STEEL,8,.2,.14,true);
    // shelter
    box(4,.02,0,4.8,.26,3,CONC,0,.6);for(const x of[1.9,6.1])for(const z of[-1.2,1.2])stick([x,0,z],[x,2.6,z],.08,STEEL,8);box(4,1.5,-1.25,4.2,1.8,.1,WOOD,0,-.3);box(4,.6,-.8,3.4,.1,.6,WOOD,0,.5);for(const q of[-1.5,1.5])box(4+q,.3,-.8,.1,.55,.5,STEEL);
    croof(4,2.75,0,4.4,2.6,.8,GREEN,{over:.45,lift:.1,sn:.65,rib:.4,orn:false,gable:1});plate(4,2.2,-1.18,2.2,.5,'大禹嶺站',{bg:'#e9e6da',fg:'#14356a',font:GO});
    stick([7.6,0,1.6],[7.6,2.6,1.6],.06,STEEL,8);plate(7.6,2.35,1.64,.8,.9,['大禹嶺','台8線'],{bg:'#14356a',fg:'#fff',font:GO});plate(7.6,2.35,1.56,.8,.9,['大禹嶺','台8線'],{bg:'#14356a',fg:'#fff',font:GO,ry:PI});
    solid(-4,-.3,3.7,2.7);solid(4,-1.25,2.2,.15);for(const x of[1.9,6.1])solid(x,1.2,.12,.12);solid(7.6,1.6,.1,.1);
  }else if(m.k==='tg_gas'){
    // 關原加油站: flat canopy with the red-blue-white fascia over two pump islands, a kiosk and the price board
    const BL=[.03,.12,.42],RD=[.48,.04,.03],AS=[.16,.16,.17];
    box(0,-.35,1.5,18,.75,10,CONC,0,.35);
    for(const x of[-4,4]){box(x,.12,2,1.2,.24,4,CONC,0,.5);for(const z of[.8,3.2]){box(x,.98,z,.7,1.5,.5,WHITE,0,.4);box(x,1.42,z,.62,.42,.54,[.05,.06,.07],.6);box(x,1.83,z,.76,.2,.56,RD,0,.7);box(x,.55,z,.72,.3,.52,BL);for(const q of[-1,1]){stick([x+q*.36,1.35,z],[x+q*.55,.6,z+.2],.03,BLACK,4);stick([x+q*.55,.6,z+.2],[x+q*.4,1.15,z+.1],.03,BLACK,4);box(x+q*.42,1.2,z+.1,.08,.14,.18,q>0?[.55,.45,.05]:[.08,.3,.1]);}}
      stick([x,.2,2],[x,4.7,2],.24,WHITE,10);for(const z of[.15,3.85])stick([x,.2,z],[x,1.0,z],.1,[.65,.45,.02],8,.4,.1,true);solid(x,2,.65,2.05);}
    box(0,4.95,2,13.6,.55,7.2,WHITE,0,.9);for(const [z,f] of[[5.62,1],[-1.62,-1]]){box(0,5.0,z,13.7,.34,.08,BL);box(0,4.76,z,13.7,.14,.09,RD);}for(const x of[-6.83,6.83]){box(x,5.0,2,.08,.34,7.3,BL);box(x,4.76,2,.09,.14,7.3,RD);}
    for(const x of[-4,0,4])for(const z of[0,4])box(x,4.66,z,1.1,.08,.45,[.95,.93,.82],1);
    plate(0,5.62,5.72,7.6,.85,'台灣中油　關原加油站',{bg:'#f2f0ea',fg:'#0d2c78',font:GO});
    box(0,1.8,-4.9,10,3.6,3.6,WHITE);box(0,3.72,-4.9,10.4,.28,4,CONC,0,.9);box(0,3.45,-3.06,10.1,.3,.06,BL);box(0,3.2,-3.06,10.1,.12,.07,RD);for(const x of[-3.2,1]){win(x,1.75,-3.1,2.8,1.8,1,STEEL,.9);}box(3.8,1.3,-3.06,1.2,2.4,.08,[.07,.09,.11],.6);plate(3.8,2.75,-2.98,1.4,.4,'加油站',{bg:'#0d2c78',fg:'#fff',font:GO});
    for(const x of[-5.01,5.01])swin(x,1.9,-4.9,1.4,1.2,Math.sign(x),STEEL);
    stick([8.2,0,5],[8.2,3.4,5],.1,STEEL,8);box(8.2,3.9,5,2,2.2,.18,WHITE,0,.8);for(const [z,ry] of[[5.1,0],[4.9,PI]]){sign(8.2,3.9,z,1.9,2.1,(c,cw,ch)=>{c.fillStyle='#f4f2ec';c.fillRect(0,0,cw,ch);c.fillStyle='#0d2c78';c.fillRect(0,0,cw,ch*.3);c.fillStyle='#fff';c.font=`700 34px ${GO}`;c.fillText('中油 CPC',cw/2,ch*.16);c.fillStyle='#b11a12';c.font=`700 30px ${GO}`;c.fillText('關原站',cw/2,ch*.45);c.fillStyle='#17181c';c.font=`700 21px ${GO}`;c.fillText('全台最高加油站',cw/2,ch*.66);c.fillText('海拔 2374 公尺',cw/2,ch*.83);},ry);}
    solid(0,-4.9,5.2,2);solid(8.2,5,.2,.2);
  }else if(m.k==='tg_guanyun'){
    // 觀雲山莊: a three-storey mountain hostel, stone ground floor, cream walls, timber balcony, steep red roof with dormers
    const W=22,D=9;box(0,1.0,0,W,2.9,D,STONE,0,-.38);box(0,5.0,0,W-.2,5.2,D-.2,CREAM);box(0,2.5,0,W+.2,.24,D+.2,DWOOD,0,.3);box(0,5,0,W,.2,D,DWOOD);
    wins(-9,9,7,1.45,D/2,1.6,1.4,1,DWOOD,.9,x=>Math.abs(x)<2);wins(-9,9,7,3.85,D/2-.1,1.5,1.5,1,WHITE,.8);wins(-9,9,7,6.35,D/2-.1,1.5,1.4,1,WHITE,.7);for(const [y,z] of[[1.45,-D/2],[3.85,-D/2+.1],[6.35,-D/2+.1]])wins(-9,9,6,y,z,1.3,1.3,-1,DWOOD,.4);for(const s of[-1,1])for(const y of[3.85,6.35])for(const z of[-2,2])swin(s*(W/2-.1),y,z,1.2,1.3,s,WHITE);
    box(0,5.05,D/2+.75,W,.2,1.6,WOOD,0,.55);rail([-W/2+.1,D/2+1.45],[W/2-.1,D/2+1.45],5.15,WOOD,.9,1.8,false);for(const x of[-10.6,-6.4,-2.2,2.2,6.4,10.6]){stick([x,-.2,D/2+1.4],[x,5,D/2+1.4],.13,WOOD,6);solid(x,D/2+1.4,.16,.16);}
    croof(0,7.85,0,W,D,4,ROOFR,{over:1.1,lift:.1,sn:.5,rib:.65,gable:1,orn:false});
    for(const x of[-6,0,6]){const z=D/2-.3;box(x,9.15,z,1.9,1.5,1.6,CREAM);win(x,9.15,z+.8,1,.95,1,DWOOD,.8);for(const q of[-1,1]){Q([x+q*1.3,9.7,z+1.3],[x,10.6,z+1.3],[x,10.6,z-2],[x+q*1.3,9.7,z-2],ROOFR,.55);Q([x+q*1.3,9.55,z+1.3],[x,10.45,z+1.3],[x,10.6,z+1.3],[x+q*1.3,9.7,z+1.3],DWOOD);}tri([x-.95,9.9,z+.8],[x+.95,9.9,z+.8],[x,10.5,z+.8],CREAM);}
    box(8,11,-1.4,.9,3,.9,STONE,0,-.38);box(8,12.6,-1.4,1.15,.22,1.15,CONC,0,.9);
    box(0,1.35,D/2+.05,2.4,2.6,.1,[.07,.05,.035],.8);for(const q of[-1.25,0,1.25])box(q,1.35,D/2+.12,.12,2.6,.08,DWOOD);steps(0,D/2+.1,3.4,.3,2);
    plate(0,3.0,D/2+1.57,4.2,.78,'觀雲山莊',{bg:'#4a2517',fg:'#f1ead6'});lamp(-12.4,0,6);solid(0,0,W/2+.3,D/2+.3);
  }else if(m.k==='tg_luoshao'){
    // 洛韶山莊: two low wings at right angles with red roofs, a veranda, a timber name post and a woodpile
    box(-2,-.35,-2,16,1.1,7.4,STONE,0,-.38);box(-2,2.1,-2,15.4,3.8,6.8,WHITE);box(-2,.75,-2,15.5,1.1,6.9,STONE,0,-.38);
    wins(-8.4,4.4,6,2.35,1.4,1.4,1.4,1,DWOOD,.9,x=>Math.abs(x+2)<1.3);wins(-8.4,4.4,5,2.35,-5.4,1.3,1.3,-1,DWOOD,.4);
    croof(-2,4.25,-2,15.4,6.8,2.6,ROOFR,{over:1,lift:.1,sn:.5,rib:.6,gable:1,orn:false});
    box(8.3,-.35,0,5.8,1.1,11,STONE,0,-.38);box(8.3,2.1,0,5.2,3.8,10.4,CREAM);croof(8.3,4.2,0,10.4,5.2,2.3,ROOFR,{ry:PI/2,over:.9,lift:.1,sn:.5,rib:.6,gable:1,orn:false});
    for(const z of[-3,0,3]){swin(10.9,2.35,z,1.3,1.4,1,DWOOD);}for(const z of[.2,2.8])swin(5.7,2.35,z,1.3,1.4,-1,DWOOD);win(8.3,2.35,5.2,1.8,1.5,1,DWOOD,.8);
    box(-2,.3,2.4,15.4,.2,2.2,WOOD,0,.55);for(const x of[-9.4,-5.7,-2,1.7,5.2])stick([x,.3,3.3],[x,3.4,3.3],.12,WOOD,6);Q([-10,4.0,1.2],[5.7,4.0,1.2],[5.7,3.45,3.8],[-10,3.45,3.8],ROOFR,.55);Q([-10,3.85,1.2],[5.7,3.85,1.2],[5.7,3.3,3.8],[-10,3.3,3.8],DWOOD);Q([-10,3.3,3.8],[5.7,3.3,3.8],[5.7,3.45,3.8],[-10,3.45,3.8],DWOOD);
    box(-2,1.55,1.44,1.5,2.5,.1,DRED,.2);box(-2,2.1,1.52,.9,.9,.04,GLASS,.9);lantern(-3.3,3.0,2.6,.24);steps(-2,3.5,2.4,.35,2);
    for(let r=0;r<4;r++)for(let i=0;i<9-r;i++)stick([-11.3,.17+r*.28,-4+i*.32+r*.16],[-10.2,.17+r*.28,-4+i*.32+r*.16],.15,i%3?WOOD:[.34,.2,.1],6,.6,.15,true);
    for(const x of[-9,-6.6])box(x,1.1,5.6,.2,2.2,.2,WOOD,0,.3);plate(-7.8,1.65,5.68,2.5,.75,'洛韶山莊',{bg:'#53331f',fg:'#f4f0e2'});box(-7.8,2.3,5.62,2.9,.14,.34,DWOOD,0,.9);
    stick([6.4,4.6,-3],[6.4,7.4,-3],.18,STONE,8,.2,.18,true);solid(-2,-2,8,3.7);solid(8.3,0,3,5.5);solid(-10.8,-2.7,.7,1.6);
  }else if(m.k==='tg_school'){
    // 西寶國小: stone footings, warm timber walls, sweeping grey-green roofs stepped like the hills, a little bell tower and a play yard
    const RG=[.085,.23,.18],TW=[.42,.22,.085];
    const house=(x,z,W,D,H,ry)=>{const c=Math.cos(ry),s=Math.sin(ry),p=(u,v,t)=>[x+c*u+s*t,v,z-s*u+c*t],bx=(u,v,t,A,B,C,col,sn=0,e=0)=>{const q=p(u,v,t);tbox(q[0],q[1],q[2],A,B,C,ry,col,sn,e);};
      bx(0,.25,0,W+.3,1.5,D+.3,STONE,-.38);bx(0,1+H/2,0,W,H,D,TW,-.3);const n=Math.max(2,Math.round(W/2.5));
      for(let i=0;i<=n;i++){const u=-W/2+W*i/n;for(const q of[-1,1])bx(u,1+H/2,q*(D/2+.06),.2,H,.2,DWOOD);}
      for(let i=0;i<n;i++){const u=-W/2+W*(i+.5)/n;for(const q of[-1,1]){bx(u,2.2,q*(D/2+.04),W/n*.7,1.3,.06,GLASS,0,.7*hash(i,q,x));for(const v of[1.52,2.88,2.45])bx(u,v,q*(D/2+.08),W/n*.76,.09,.08,WHITE,v<1.6?.8:0);for(const o of[-.35,0,.35])bx(u+o*W/n,2.2,q*(D/2+.08),.07,1.36,.08,WHITE);}}
      // asymmetric sweeping roof: long slope to the front with a kick at the eave
      const X=W/2+.9,Y=1+H,T=Y+D*.42,prof=[[D/2+1.6,Y-.15],[D/2+.7,Y-.05],[D*.2,Y+(T-Y)*.55],[-D*.15,T],[-D/2-.9,Y+.1]];
      for(let k=0;k<prof.length-1;k++){const [z0,y0]=prof[k],[z1,y1]=prof[k+1];Q(p(-X,y0,z0),p(X,y0,z0),p(X,y1,z1),p(-X,y1,z1),RG,.3);Q(p(-X,y0-.16,z0),p(X,y0-.16,z0),p(X,y1-.16,z1),p(-X,y1-.16,z1),DWOOD);for(const e of[-X,X])Q(p(e,y0-.16,z0),p(e,y1-.16,z1),p(e,y1,z1),p(e,y0,z0),WHITE);const nr=Math.round(2*X/.6);for(let i=0;i<=nr;i++){const u=-X+2*X*i/nr;stick(p(u,y0+.04,z0),p(u,y1+.04,z1),.045,mul(RG,1.25),3,.35);}}
      Q(p(-X,prof[0][1]-.16,prof[0][0]),p(X,prof[0][1]-.16,prof[0][0]),p(X,prof[0][1],prof[0][0]),p(-X,prof[0][1],prof[0][0]),DWOOD);Q(p(-X,prof[4][1]-.16,prof[4][0]),p(X,prof[4][1]-.16,prof[4][0]),p(X,prof[4][1],prof[4][0]),p(-X,prof[4][1],prof[4][0]),DWOOD);
      stick(p(-X,T+.05,-D*.15),p(X,T+.05,-D*.15),.15,mul(RG,.8),6,.7,.15,true);
      for(const e of[-W/2,W/2]){const G=[[D/2,Y],[D*.2,Y+(T-Y)*.55-.15],[-D*.15,T-.15],[-D/2,Y+.35]];tri(p(e,Y,D/2),p(e,G[1][1],G[1][0]),p(e,Y,G[1][0]),TW,-.3);tri(p(e,Y,G[1][0]),p(e,G[1][1],G[1][0]),p(e,G[2][1],G[2][0]),TW,-.3);tri(p(e,Y,G[1][0]),p(e,G[2][1],G[2][0]),p(e,Y,G[2][0]),TW,-.3);tri(p(e,Y,G[2][0]),p(e,G[2][1],G[2][0]),p(e,G[3][1],G[3][0]),TW,-.3);tri(p(e,Y,G[2][0]),p(e,G[3][1],G[3][0]),p(e,Y,-D/2),TW,-.3);}
      for(let i=0;i<=n;i++){const u=-W/2+W*i/n;stick(p(u,.3,D/2+1.35),p(u,Y-.05,D/2+1.35),.1,DWOOD,6);}bx(0,.55,D/2+.8,W,.2,1.5,WOOD,.55);
      solid(x,z,Math.abs(c)*W/2+Math.abs(s)*D/2,Math.abs(s)*W/2+Math.abs(c)*D/2);};
    house(0,-7,14,6,3.4,0);house(-12.5,-1,9,5,3,.75);house(12.5,-1,9,5,3,-.75);
    // bell tower
    box(7.4,.6,-7,2.4,2.2,2.4,STONE,0,-.38);box(7.4,4,-7,1.9,5,1.9,TW,0,-.3);for(const a of[-.9,.9])for(const c of[-.9,.9])stick([7.4+a,6.4,-7+c],[7.4+a,8,-7+c],.11,DWOOD,6);box(7.4,6.5,-7,2.3,.16,2.3,DWOOD,0,.6);turn(7.4,-7,[[6.95,.45],[7.1,.36],[7.45,.27],[7.62,.1]],GILT,10);stick([7.4,7.6,-7],[7.4,8,-7],.04,BLACK,4);prism(7.4,-7,8,9.9,2,.05,RG,4,PI/4,.4);box(7.4,7.98,-7,2.4,.12,2.4,DWOOD);ball(7.4,10,-7,.16,GILT,8);
    box(7.4,4.6,-6.02,.8,.8,.06,WHITE);box(7.4,4.73,-5.97,.05,.32,.03,BLACK);box(7.51,4.6,-5.97,.25,.05,.03,BLACK);
    plate(0,4.15,-3.76+1.0,3.6,.6,'西寶國民小學',{bg:'#f0ebdc',fg:'#24402e'});
    // yard: flag pole, stone name wall, swing
    stick([-4,0,3],[-4,8,3],.08,WHITE,8,0,.05,true);ball(-4,8.1,3,.12,GILT,8);box(-4,.2,3,1,.6,1,MARBLE,0,.6);
    box(3,.55,6,4.4,1.5,.6,STONE,0,-.38);box(3,1.38,6,4.7,.18,.8,MARBLE,0,.8);plate(3,.68,6.32,3.4,.85,'西寶國小',{bg:'#2e3a30',fg:'#f0e2b0'});
    for(const x of[-10,-6.6]){for(const q of[-.8,.8])stick([x,0,5+q],[x,2.6,5],.07,[.45,.3,.03],6,0,.07,true);}stick([-10,2.6,5],[-6.6,2.6,5],.08,RED,8,.5,.08,true);for(const x of[-9.1,-7.6]){for(const q of[-.25,.25])stick([x+q,2.6,5],[x+q,.65,5],.018,STEEL,3);box(x,.62,5,.62,.08,.28,RED,0,.6);}
    solid(7.4,-7,1.2,1.2);solid(3,6,2.3,.4);solid(-4,3,.5,.5);solid(-8.3,5,1.9,.2);
  }else if(m.k==='tg_shakadang'){
    // 砂卡礑橋: white bridge over a shallow arch, a hundred little marble lions along its parapets
    const X=WD/2,HW=(m.d||7)/2,rise=Math.max(3,WD*.13),arch=x=>-1.1-rise*Math.pow(x/X,2);
    box(0,-.16,0,2*X,.3,2*HW+.4,[.12,.12,.13],0,.55);
    for(const s of[-1,1]){box(0,-.55,s*(HW+.1),2*X,.7,.3,WHITE,0,.3);box(0,-.17,s*(HW+.2),2*X,.12,.45,WHITE,0,.6);
      const N=16;for(let i=0;i<N;i++){const a=-X+2*X*i/N,c=a+2*X/N,z=s*(HW-.4);Q([a,arch(a),s*(HW+.1)],[c,arch(c),s*(HW+.1)],[c,arch(c)-.6,s*(HW+.1)],[a,arch(a)-.6,s*(HW+.1)],WHITE);if(s>0){Q([a,arch(a)-.6,-HW-.1],[c,arch(c)-.6,-HW-.1],[c,arch(c)-.6,HW+.1],[a,arch(a)-.6,HW+.1],CONC);Q([a,arch(a),-HW-.1],[c,arch(c),-HW-.1],[c,arch(c),HW+.1],[a,arch(a),HW+.1],CONC,.6);}
          Q([a,arch(a),z-s*.3],[c,arch(c),z-s*.3],[c,arch(c)-.6,z-s*.3],[a,arch(a)-.6,z-s*.3],MARBLE);if(i)stick([a,arch(a),s*(HW-.1)],[a,-.8,s*(HW-.1)],.18,WHITE,6);}
      // fifty lions a side would not fit a short span: one every 1.3 m, at most fifty
      const n=Math.min(50,Math.max(8,Math.round(WD/1.3)));for(let i=0;i<=n;i++){const x=-X+.2+(2*X-.4)*i/n,z=s*HW;box(x,.5,z,.24,1.06,.24,WHITE,0,.5);box(x,1.06,z,.32,.08,.32,MARBLE,0,.6);
        if(n<=34)lion(x,1.1,z,s>0?PI:0,.62,WHITE);else{const f=-s;box(x,1.22,z,.2,.22,.24,WHITE,0,.4);box(x,1.42,z+f*.06,.2,.18,.18,MARBLE,0,.5);box(x,1.38,z+f*.17,.1,.08,.06,WHITE);}
        if(i<n){const L=(2*X-.4)/n,c=x+L/2;box(c,.84,z,L-.24,.12,.16,WHITE,0,.7);box(c,.1,z,L-.24,.2,.16,WHITE);box(c,.46,z,.12,.66,.1,MARBLE);box(c,.46,z,L-.3,.1,.07,MARBLE);}}
      solid(0,s*HW,X,.16);}
    for(const e of[-1,1]){box(e*(X+.6),-.5-rise/2-.8,0,1.8,rise+1.5,2*HW+1.6,STONE,0,-.38);for(const s of[-1,1]){box(e*(X+.4),.9,s*(HW+.15),.7,2.2,.7,WHITE,0,.5);box(e*(X+.4),2.1,s*(HW+.15),.9,.2,.9,MARBLE,0,.8);lion(e*(X+.4),2.2,s*(HW+.15),e*PI/2,1.3,WHITE);vplate(e*(X+.77),.95,s*(HW+.15),.42,1.6,'砂卡礑橋',{bg:'#d9d6cb',fg:'#8a1408',ry:e*PI/2});solid(e*(X+.4),s*(HW+.15),.4,.4);}}
  }else if(m.k==='tg_halftunnel'){
    // gallery cut into the marble, as at 燕子口 and 九曲洞: clear 7 m x 5.5 m, open to +z over a low stone parapet
    const X=WD/2,n=Math.max(6,Math.round(WD/1.7)),nf=n*2,
      // cross-section [z, y, jitter z, jitter y]: inner face from the road up the wall and out along the ceiling to the lip, and the matching outer side
      IN=[[-3.8,-.5],[-3.95,.9],[-4.15,2.3],[-4.1,3.7],[-3.9,5.0],[-3.25,5.95],[-1.9,6.25],[-.3,6.3],[1.3,6.15],[2.7,5.95],[3.8,5.8],[4.35,5.95]],
      OUT=[[-7.4,-1],[-8.0,1.2],[-8.4,3.2],[-8.3,5.4],[-7.9,7.5],[-7,9.2],[-5,10.3],[-2.6,10.7],[-.2,10.3],[1.9,9.4],[3.6,8.2],[4.7,7.1]],K=IN.length;
    const jit=(i,k,out)=>{const [z,y]=(out?OUT:IN)[k],a=hash(i,k,out+1)-.5,c=hash(k,i,out+7)-.5,end=i===0||i===n;let zz=z,yy=y;
      if(!out){const wall=k<5;if(wall)zz=z-Math.abs(a)*.85+.18;else{yy=y+c*.75+.1;zz=z+a*.5;}if(k===0)yy=y;if(k===4){yy=y+c*.5;zz=Math.min(z,zz);}yy=k>4?Math.max(5.55,yy):yy;zz=wall?Math.min(-3.55,zz):zz;}else{zz=z+a*(k<6?1.3:.9);yy=y+(k?c*1.2:0)+(k>4?(hash(Math.floor(i/2),3)-.5)*1.6:0);}
      return [-X+WD*i/n+(end?0:(hash(i,k,out+3)-.5)*WD/n*.75),yy,zz];};
    const lerp=(a,c,t)=>a.map((v,q)=>v+(c[q]-v)*t),
      // twice as fine: points in between the coarse ones, pushed a little further into the rock or out of it
      fine=(i,k,out)=>{const i0=i>>1,i1=(i+1)>>1,k0=k>>1,k1=(k+1)>>1,p=lerp(lerp(jit(i0,k0,out),jit(i1,k0,out),.5),lerp(jit(i0,k1,out),jit(i1,k1,out),.5),.5);if(!(i&1)&&!(k&1))return p;const d=hash(i,k,out+21)-.5,d2=hash(k,i,out+23)-.5;
        if(!out&&k0<5){p[2]=Math.min(-3.55,p[2]+d*.45);}else if(!out){p[1]=Math.max(5.55,p[1]+d*.45);}else{p[2]+=d*.7;p[1]+=d2*.6;}if(i>0&&i<nf)p[0]+=d2*.3;return p;},KF=2*K-2;
    rock(nf,KF,(u,v,i,k)=>fine(i,k,0),3);rock(nf,KF,(u,v,i,k)=>fine(i,k,1),19);
    // lip and foot join the two skins; the two ends are closed
    for(const k of[0,KF])for(let i=0;i<nf;i++){const a=fine(i,k,0),c=fine(i+1,k,0),d=fine(i+1,k,1),e=fine(i,k,1);rtri(a,c,d,i*7+k);rtri(a,d,e,i*7+k+.5);}
    for(const i of[0,nf]){const mid=k=>{const p=lerp(fine(i,k,0),fine(i,k,1),.5);p[0]+=(i?1:-1)*(.2+.7*hash(i,k,13));return p;};for(let k=0;k<KF;k++){const A=fine(i,k,0),B=fine(i,k+1,0),C=mid(k),D=mid(k+1),E=fine(i,k,1),F=fine(i,k+1,1);for(const [p,q,r,t] of[[A,B,D,C],[C,D,F,E]]){rtri(p,q,r,i+k*3+p[2]);rtri(p,r,t,i+k*5+r[2]);}}}
    // overhanging knobs under the lip
    for(let i=1;i<n;i++){const x=-X+WD*i/n;if(hash(i,77)<.6){const y=6.2+.4*hash(i,8),z=3.9+.3*hash(i,9),r=.35+.3*hash(i,10),a=[x-r,y+.35,z-r],c=[x+r,y+.3,z-.1],d=[x,y+.4,z+r*.8],t=[x+.1,Math.max(5.6,y-r*.9),z];rtri(a,c,t,i);rtri(c,d,t,i+1);rtri(d,a,t,i+2);}}
    // buttresses of rock at both mouths, outside the road
    for(const e of[-1,1]){crag(e*(X-.6),5.0,-1.2,8.4,1.2,1.0,e+40,9,6);solid(e*(X-.6),5,1.1,1);crag(e*(X-.2),-6,-1.2,8.5,2,2.2,e+60,9,5);}
    // parapet of squared stones with a coping, gaps for drainage
    const np=Math.max(3,Math.round(WD/2.2));for(let i=0;i<np;i++){const x=-X+WD*(i+.5)/np,L=WD/np;box(x,.3,4.05,L-.18,.9,.55,i&1?STONE:mul(STONE,1.2),0,-.38);box(x,.83,4.05,L-.1,.18,.68,MARBLE,0,.75);}box(0,-.6,4.05,WD,1,.7,STONE,0,-.38);
    // icicles along the lip and at the wall seeps, each hung from an edge of the rock itself
    for(let i=0;i<n*3;i++){const c=Math.floor(hash(i,1,2)*nf),p=lerp(fine(c,KF-2,0),fine(c+1,KF-2,0),hash(i,3));icicle(p[0],p[1]+.05,p[2],.25+.9*hash(i,5)*hash(i,6),.07);}
    for(let i=0;i<Math.round(WD/12)+1;i++){const c=Math.floor(nf*(.15+.65*hash(i,4)));for(let k=0;k<6;k++){const p=lerp(fine(c+(k>>1),6,0),fine(c+(k>>1)+1,6,0),(k&1)*.5);icicle(p[0],p[1]+.05,p[2]+.05,.8+1.8*hash(k,i,2),.13);}}
    solid(0,-5.6,X,2);solid(0,4.05,X,.34);
  }
}
