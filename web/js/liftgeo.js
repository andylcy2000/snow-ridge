// Detailed lift hardware: chairs, cabins, towers, terminals. Local frame: z = travel direction, x = side, y = up, rope at the origin.
import * as THREE from 'three';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const STEEL=[.40,.43,.46],DARK=[.055,.06,.07],WHITE=[.80,.82,.84],RUB=[.035,.035,.04],SNOW=[.90,.92,.95],CONC=[.46,.46,.45];
const xf=(M,v)=>M?v.applyMatrix4(M):v;
// rounded-rectangle outline with exact normals; sx/sz = break points (0..1) along the straight sides
function outline(a,b,r,sx,sz,nc=4){const P=[],side=(id,x0,z0,x1,z1,nx,nz,br)=>br.forEach((f,k)=>P.push([x0+(x1-x0)*f,z0+(z1-z0)*f,nx,nz,id,k<br.length-1?k:-1])),arc=(cx,cz,h0)=>{for(let k=1;k<nc;k++){const h=h0+k/nc*Math.PI/2;P.push([cx+Math.cos(h)*r,cz+Math.sin(h)*r,Math.cos(h),Math.sin(h),-1,-1]);}};
  const A=a-r,B=b-r;side(0,A,b,-A,b,0,1,sx);arc(-A,B,Math.PI/2);side(1,-a,B,-a,-B,-1,0,sz);arc(-A,-B,Math.PI);side(2,-A,-b,A,-b,0,-1,sx);arc(A,-B,Math.PI*1.5);side(3,a,-B,a,B,1,0,sz);arc(A,B,0);return P;}
// skin a stack of outlines. rows: [y, inset, colour, emissive, snow]; cell(side,k,row) may return 'glass', a colour, or nothing
export function loft(b,G,M,a,d,r,rows,o={}){const sx=o.sx||[0,1],sz=o.sz||[0,1],R=rows.map(q=>outline(a-q[1],d-q[1],Math.max(.012,Math.min(r-q[1]*.6,a-q[1]-.01,d-q[1]-.01)),sx,sz,o.nc)),n=R[0].length;
  const sl=[];for(let j=0;j<rows.length-1;j++){const dy=rows[j+1][0]-rows[j][0],di=rows[j+1][1]-rows[j][1],l=Math.hypot(dy,di)||1;sl.push([dy/l,di/l]);}
  const nr=(j,e)=>{const s=sl[j],t=sl[j+e];if(!t||s[0]*t[0]+s[1]*t[1]<.72)return s;const x=s[0]+t[0],y=s[1]+t[1],l=Math.hypot(x,y);return [x/l,y/l];},N=M&&new THREE.Matrix3().setFromMatrix4(M);
  for(let j=0;j<rows.length-1;j++){const n0=nr(j,-1),n1=nr(j,1),q=rows[j];for(let i=0;i<n;i++){const k=(i+1)%n,A=R[j][i],B=R[j][k],C=R[j+1][k],D=R[j+1][i],w=o.cell&&o.cell(A[4],A[5],j);const T=w==='glass'?G:b;if(!T)continue;const c=w&&w!=='glass'?w:q[2],g=w==='glass'?.022:0,s=T.p.length/3;
      for(const [p,y,m] of[[A,q[0],n0],[B,q[0],n0],[C,rows[j+1][0],n1],[D,rows[j+1][0],n1]]){const v=xf(M,V(p[0]-p[2]*g,y,p[1]-p[3]*g)),u=V(p[2]*m[0],m[1],p[3]*m[0]);if(N)u.applyMatrix3(N).normalize();T.p.push(v.x,v.y,v.z);T.n.push(u.x,u.y,u.z);T.c.push(...c);T.u.push(q[3]||0,q[4]||0);}T.i.push(s,s+1,s+2,s,s+2,s+3);}}
  for(const [j,sg] of[[0,-1],[rows.length-1,1]]){if(o.open)break;const q=rows[Math.min(j,rows.length-1)],s=b.p.length/3,u=V(0,sg,0);if(N)u.applyMatrix3(N).normalize();for(const p of R[j]){const v=xf(M,V(p[0],q[0],p[1]));b.p.push(v.x,v.y,v.z);b.n.push(u.x,u.y,u.z);b.c.push(...q[2]);b.u.push(0,q[4]||0);}for(let i=1;i<n-1;i++)b.i.push(s,s+i,s+i+1);}}
export function tube(b,P,r,col,k=6,M=null,s=0){for(let i=1;i<P.length;i++)b.cyl(xf(M,V(...P[i-1])),xf(M,V(...P[i])),r,r,col,k,0,s,i===1||i===P.length-1);}
// rounded pad: soft-edged box
export function pad(b,M,cx,cy,cz,w,h,d,col,tilt=0){const m=new THREE.Matrix4().makeRotationX(tilt).setPosition(cx,cy,cz);if(M)m.premultiply(M);const e=Math.min(h,w,d)*.34;loft(b,null,m,w/2,d/2,Math.min(w,d)*.2,[[-h/2,e,col],[-h/2+e*.4,e*.25,col],[-h/2+e,0,col],[h/2-e,0,col],[h/2-e*.4,e*.25,col],[h/2,e,col]],{nc:3});}
const curve=(P,n)=>{const c=new THREE.CatmullRomCurve3(P.map(p=>V(...p)),false,'centripetal');return c.getPoints(n).map(p=>[p.x,p.y,p.z]);};
const grip=(b)=>{b.box(0,.04,0,.13,.17,.46,DARK,0,0);b.box(0,.13,0,.09,.07,.26,STEEL,0,0);for(const z of[-.17,.17])b.cyl(V(.05,.0,z),V(.15,.0,z),.055,.055,RUB,8);};

export function chairHi(b,G,n,bubble,hue){const w=.55*n+.12,h=w/2,PAD=hue.map(v=>v*.55+.02),y=-2.62;grip(b);
  tube(b,curve([[0,.02,0],[0,-.34,-.01],[0,-.86,-.10],[0,-1.30,-.36],[0,-1.60,-.60]],12),.042,STEEL,8);
  // bail: one bent tube from shoulder bar down to the seat pan, both sides
  const T=curve([[-h*.55,-1.60,-.60],[-h*.92,-1.63,-.60],[-h-.02,-1.76,-.60],[-h-.02,-2.2,-.55],[-h-.02,-2.60,-.47],[-h-.01,-2.70,-.36],[-h-.01,-2.70,.08]],16);tube(b,T,.028,STEEL,7);tube(b,T.map(p=>[-p[0],p[1],p[2]]),.028,STEEL,7);tube(b,[[-h*.56,-1.60,-.60],[h*.56,-1.60,-.60]],.030,STEEL,7);
  for(const s of[-1,1]){b.box(s*h*.16,-1.60,-.60,.05,.12,.09,STEEL,0,0);tube(b,curve([[s*h,-2.08,-.57],[s*h,-2.30,-.38],[s*h,-2.32,-.05],[s*h,-2.42,.08],[s*h,-2.70,.09]],10),.020,STEEL,6);pad(b,null,s*h,-2.295,-.20,.055,.04,.34,DARK);}
  tube(b,[[-h,-2.70,-.34],[h,-2.70,-.34]],.022,STEEL,6);tube(b,[[-h,-2.70,.02],[h,-2.70,.02]],.022,STEEL,6);tube(b,[[-h,-2.10,-.60],[h,-2.10,-.60]],.018,STEEL,6);
  for(let i=0;i<n;i++){const x=-h+.06+.55*(i+.5);pad(b,null,x,y+.005,-.16,.515,.085,.52,PAD);pad(b,null,x,-2.26,-.50,.50,.46,.075,PAD,-.13);b.box(x,-2.26,-.553,.42,.36,.02,hue,0,0,null);for(const s of[-1,1])b.box(x+s*.15,-2.46,-.53,.03,.36,.03,STEEL,0,0);}
  // safety bar parked overhead, with foot rests
  const a=-1.90,X=h-.07;for(const s of[-1,1])tube(b,curve([[s*(h-.01),a,-.58],[s*X,-1.62,-.30],[s*X,-1.42,.12],[s*X*.94,-1.38,.36]],8),.017,STEEL,6);tube(b,[[-X*.95,-1.38,.36],[X*.95,-1.38,.36]],.021,hue,7);for(let i=0;i<Math.max(1,n>>1);i++){const x=-h+w*(i+.5)/Math.max(1,n>>1);tube(b,[[x,-1.38,.36],[x,-1.20,.66]],.015,STEEL,6);tube(b,[[x-.19,-1.20,.66],[x+.19,-1.20,.66]],.017,DARK,6);}
  if(bubble){const R=1.0,m=14,f=t=>[-2.28+Math.cos(t)*R,-.30+Math.sin(t)*R],H=h+.10,tint=[.16,.30,.40];for(let i=0;i<m;i++){const t0=-.42+i*2.02/m,t1=t0+2.02/m,[y0,z0]=f(t0),[y1,z1]=f(t1);const s=G.p.length/3;for(const [x,yy,zz,t] of[[-H,y0,z0,t0],[H,y0,z0,t0],[H,y1,z1,t1],[-H,y1,z1,t1]]){G.p.push(x,yy,zz);G.n.push(0,Math.cos(t),Math.sin(t));G.c.push(...tint);G.u.push(0,0);}G.i.push(s,s+1,s+2,s,s+2,s+3);}
    const e=[];for(let i=0;i<=m;i++){const [yy,zz]=f(-.42+i*2.02/m);e.push([H,yy,zz]);}tube(b,e,.018,DARK,5);tube(b,e.map(p=>[-p[0],p[1],p[2]]),.018,DARK,5);for(const q of[e[0],e[m]])tube(b,[[-H,q[1],q[2]],[H,q[1],q[2]]],.018,DARK,5);}}
export function chairLo(b,n,bubble,hue){const w=.55*n+.12,P=hue.map(v=>v*.55+.02),T=(p,q,r)=>b.cyl(V(...p),V(...q),r,r,STEEL,4,0,0,false);T([0,0,0],[0,-.9,-.1],.045);T([0,-.9,-.1],[0,-1.6,-.6],.045);T([-w/2,-1.62,-.6],[w/2,-1.62,-.6],.03);for(const s of[-1,1]){T([s*w/2,-1.62,-.6],[s*w/2,-2.68,-.46],.03);T([s*w/2,-2.68,-.46],[s*w/2,-2.68,.1],.03);T([s*w/2,-1.9,-.58],[s*w/2*.94,-1.38,.36],.02);}T([-w*.45,-1.38,.36],[w*.45,-1.38,.36],.022);b.box(0,-2.62,-.16,w-.1,.085,.52,P,0,.6);b.box(0,-2.26,-.51,w-.1,.46,.09,hue,0,0);
  if(bubble)for(let i=0;i<4;i++){const f=t=>[-2.28+Math.cos(t),-.30+Math.sin(t)],[y0,z0]=f(-.42+i*.505),[y1,z1]=f(-.42+(i+1)*.505);b.quad(V(-w/2,y0,z0),V(w/2,y0,z0),V(w/2,y1,z1),V(-w/2,y1,z1),[.13,.22,.28],0,.5);}}

export function cabinHi(b,G,big,hue){const w=big?1.62:.98,d=big?2.75:1.10,y0=big?-6.25:-4.18,h=big?2.65:2.22,r=big?.42:.34,W=WHITE,H=hue,D=DARK,Y=f=>y0+h*f;
  // break points: pane / pillar / pane, with a door seam in the middle of the long side
  const sx=big?[0,.03,.32,.35,.65,.68,.97,1]:[0,.05,.95,1],sz=big?[0,.02,.18,.20,.36,.38,.485,.495,.505,.515,.62,.64,.80,.82,.98,1]:[0,.04,.44,.475,.495,.505,.525,.56,.96,1];
  const paneX=big?[1,3,5]:[1],paneZ=big?[1,3,5,9,11,13]:[1,7],seam=big?7:4;
  loft(b,G,null,w,d,r,[[Y(0),.16,D],[Y(.03),.05,D],[Y(.06),.02,H],[Y(.20),0,H],[Y(.37),0,H],[Y(.385),0,D],[Y(.40),0,D],[Y(.60),.012,D],[Y(.80),.035,D],[Y(.815),.04,W],[Y(.88),.07,W],[Y(.94),.15,W,0,.7],[Y(.98),.30,W,0,1],[Y(1),.52,SNOW,0,1]],
    {sx,sz,nc:5,cell:(s,k,j)=>{if(j>=6&&j<=7){if(((s===0||s===2)&&paneX.includes(k))||((s===1||s===3)&&paneZ.includes(k)))return 'glass';return s<0?H:null;}if((s===1||s===3)&&k===seam&&j>1&&j<9)return RUB;}});
  // corner pillars take the body colour; benches, poles and ceiling show through the glass
  b.box(0,Y(.055),0,w*1.7,.05,d*1.7,[.16,.16,.17],0,0);b.box(0,Y(.85),0,w*1.6,.04,d*1.6,[.5,.5,.5],.25,0);
  if(big){for(const s of[-1,1])tube(b,[[s*w*.86,Y(.42),-d*.8],[s*w*.86,Y(.42),d*.8]],.022,STEEL,6);for(const z of[-1.5,0,1.5])tube(b,[[0,Y(.05),z],[0,Y(.85),z]],.02,[.75,.6,.12],6);}
  else for(const s of[-1,1]){pad(b,null,0,Y(.23),s*d*.62,w*1.55,.10,.42,[.10,.11,.13]);pad(b,null,0,Y(.40),s*d*.83,w*1.55,.42,.08,[.10,.11,.13]);}
  if(!big){ // ski racks on the door leaves, bumper rail
    for(const s of[-1,1])for(const z of[-.42,.42]){b.box(s*(w+.07),Y(.30),z,.12,.05,.44,DARK,0,0);b.box(s*(w+.07),Y(.13),z,.12,.09,.44,DARK,0,0);for(const q of[-.14,0,.14])tube(b,[[s*(w+.13),Y(.14),z+q],[s*(w+.13),Y(.31),z+q]],.012,STEEL,4);}
    const T=Y(1);b.box(0,T-.02,0,.5,.10,.9,DARK,0,0);tube(b,curve([[0,T,-.02],[0,T+.35,-.20],[0,T+.95,-.24],[0,T+1.5,-.12],[0,.02,0]],16),.060,STEEL,8);for(const s of[-1,1])tube(b,[[0,T+.02,s*.4],[0,T+.45,-.21]],.026,STEEL,6);grip(b);for(const z of[-.30,.30])b.cyl(V(-.12,.08,z),V(.12,.08,z),.085,.085,RUB,10);
  }else{const T=Y(1);for(const s of[-1,1]){tube(b,[[s*.62,T-.05,-1.25],[s*.16,-.55,-.10]],.075,STEEL,8);tube(b,[[s*.62,T-.05,1.25],[s*.16,-.55,.10]],.075,STEEL,8);for(const f of[.30,.62]){const z=1.25*(1-f)+.1*f,x=.62*(1-f)+.16*f,y=T-.05+(-.5-T)*f;tube(b,[[s*x,y,-z],[s*x,y,z]],.04,STEEL,6);tube(b,[[-x,y,s*z],[x,y,s*z]],.04,STEEL,6);}}
    b.box(0,T,0,1.5,.14,2.9,DARK,0,0);b.cyl(V(-.34,-.42,0),V(.34,-.42,0),.17,.17,STEEL,12);for(const s of[-.26,.26]){b.box(s,-.06,0,.05,.30,3.3,hue,0,0);for(let k=0;k<8;k++){const z=-1.46+k*.417;b.cyl(V(s-.07,.0,z),V(s+.07,.0,z),.17,.17,RUB,12);b.cyl(V(s-.085,.0,z),V(s+.085,.0,z),.07,.07,STEEL,8);}}}}
export function cabinLo(b,big,hue){const w=big?1.62:.98,d=big?2.75:1.10,y0=big?-6.25:-4.18,h=big?2.65:2.22,Y=f=>y0+h*f;loft(b,null,null,w,d,.3,[[Y(0),.12,DARK],[Y(.05),0,hue],[Y(.39),0,hue],[Y(.395),.01,[.05,.075,.095],.35],[Y(.80),.03,[.05,.075,.095],.35],[Y(.805),.03,WHITE],[Y(.92),.10,WHITE,0,1],[Y(1),.45,SNOW,0,1]],{nc:2,cell:(s,k,j)=>j===3&&s<0?hue:null});
  if(big){for(const s of[-1,1])b.cyl(V(0,Y(1),s*1.2),V(0,-.4,0),.10,.09,STEEL,5);b.box(0,0,0,.6,.4,3.3,DARK,0,0);}else b.cyl(V(0,Y(1),-.1),V(0,0,0),.07,.06,STEEL,5);}

const ring=(b,M,y,z,R,r,col,n=28)=>{const P=[];for(let i=0;i<=n;i++){const h=i/n*6.2832;P.push([Math.cos(h)*R,y,z+Math.sin(h)*R]);}tube(b,P,r,col,6,M);};
export function bullwheel(b,M,y,R,hue){ring(b,M,y,0,R-.05,.07,RUB);ring(b,M,y,0,R-.20,.06,hue);for(let i=0;i<8;i++){const h=i*.7854;tube(b,[[Math.cos(h)*.2,y,Math.sin(h)*.2],[Math.cos(h)*(R-.18),y,Math.sin(h)*(R-.18)]],.045,hue,5,M);}b.cyl(xf(M,V(0,y-.18,0)),xf(M,V(0,y+.30,0)),.30,.26,STEEL,12);}

// ---- tower: slim parts are always drawn, the rest only near the camera
export function towerLo(b,M,H,half,big){const X=half*1.12;if(big){const B=1.15,T=.78,P=(f,sx,sz)=>{const q=B+(T-B)*f;return [sx*q,-3+(H+3)*f,sz*q];};for(const sx of[-1,1])for(const sz of[-1,1])tube(b,[P(0,sx,sz),P(1,sx,sz)],.13,STEEL,6,M);const n=Math.max(4,Math.round(H/2.6));for(let i=0;i<n;i++)for(const [p,q] of[[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]]){tube(b,[P(i/n,...p),P((i+1)/n,...q)],.045,STEEL,4,M);tube(b,[P(i/n,...q),P((i+1)/n,...p)],.045,STEEL,4,M);tube(b,[P((i+1)/n,...p),P((i+1)/n,...q)],.05,STEEL,4,M);}
    b.box(0,H+.85,0,X*2,.34,.8,STEEL,0,1,M);b.box(0,H+.15,0,1.7,1.5,1.7,STEEL,0,0,M);return;}
  b.cyl(xf(M,V(0,-3,0)),xf(M,V(0,H+.95,0)),.38,.23,STEEL,12,0,0);for(const s of[-1,1]){const p=[[.12,.34],[X,.16]];const q=(u,v,z)=>xf(M,V(s*u,H+.80+v,z));const [a,c]=p;b.quad(q(a[0],a[1]/2,.15),q(c[0],c[1]/2,.11),q(c[0],c[1]/2,-.11),q(a[0],a[1]/2,-.15),STEEL,0,1);b.quad(q(a[0],-a[1]/2-.1,.15),q(c[0],-c[1]/2,.11),q(c[0],-c[1]/2,-.11),q(a[0],-a[1]/2-.1,-.15),STEEL);for(const z of[-1,1])b.quad(q(a[0],-a[1]/2-.1,z*.15),q(c[0],-c[1]/2,z*.11),q(c[0],c[1]/2,z*.11),q(a[0],a[1]/2,z*.15),STEEL);b.box(s*half,H+.56,0,.10,.14,2.6,STEEL,0,0,M);}}
export function towerHi(b,M,H,half,big,hue,wheels=6){const L=big?3.6:2.6;
  if(!big){const rad=y=>.38+(.23-.38)*(y+3)/(H+3.95);b.cyl(xf(M,V(0,-2.6,0)),xf(M,V(0,.42,0)),.86,.74,CONC,16);b.cyl(xf(M,V(0,.42,0)),xf(M,V(0,.56,0)),.72,.40,SNOW,16,0,1);for(let y=.60;y<H;y+=4.6){b.cyl(xf(M,V(0,y,0)),xf(M,V(0,y+.10,0)),rad(y)+.075,rad(y)+.075,STEEL,14);}
    const zl=-.62;for(const s of[-.19,.19])tube(b,[[s,1.6,zl],[s,H+1.3,zl]],.018,STEEL,5,M);for(let y=1.75;y<H+1.2;y+=.36)tube(b,[[-.19,y,zl],[.19,y,zl]],.012,STEEL,4,M);for(let y=2.2;y<H;y+=3)for(const s of[-.19,.19])tube(b,[[s,y,zl],[s*.7,y,-rad(y)*.8]],.014,STEEL,4,M);
    b.box(0,2.45,.42,.42,.55,.04,[.86,.66,.08],0,0,M);b.box(0,2.45,.446,.30,.10,.01,DARK,0,0,M);}
  // lifting frame on top
  for(const s of[-1,1]){tube(b,[[s*.55,H+.95,0],[s*.30,H+2.05,0]],.045,STEEL,6,M);tube(b,[[s*.55,H+.95,0],[s*half*.75,H+.92,0]],.03,STEEL,5,M);}tube(b,[[-.95,H+2.05,0],[.95,H+2.05,0]],.055,STEEL,6,M);
  for(const s of[-1,1]){const x=s*half,y=H+.34;for(const q of[-.075,.075]){b.box(x+q,y+.13,0,.025,.13,L,hue,0,0,M);}for(let k=0;k<wheels;k++){const z=(k/(wheels-1)-.5)*(L-.34);b.cyl(xf(M,V(x-.05,y,z)),xf(M,V(x+.05,y,z)),.20,.20,RUB,14);b.cyl(xf(M,V(x-.062,y,z)),xf(M,V(x+.062,y,z)),.125,.125,WHITE,10);b.cyl(xf(M,V(x-.09,y,z)),xf(M,V(x+.09,y,z)),.035,.035,STEEL,6);}
    b.box(x,H+.62,0,.13,.20,.30,STEEL,0,0,M);
    // catwalk with rails
    const cx=x+s*.62;b.box(cx,H+.42,0,.52,.04,L+.5,[.30,.32,.34],0,.8,M);for(const z of[-1,0,1])tube(b,[[cx+s*.25,H+.42,z*(L/2+.2)],[cx+s*.25,H+1.42,z*(L/2+.2)]],.018,STEEL,5,M);for(const h of[.55,1.0])tube(b,[[cx+s*.25,H+.42+h,-(L/2+.2)],[cx+s*.25,H+.42+h,L/2+.2]],.018,STEEL,5,M);for(const z of[-.35,.35])b.box(x+s*.35,H+.50,z,.75,.05,.05,STEEL,0,0,M);}}

// ---- terminals. e = +1 when the line leaves toward +z (bottom), -1 at the top. y = rope height. Returns obstacles in local coordinates.
function hut(b,G,M,x,z,hue,gy=0){const m=new THREE.Matrix4().setPosition(x,gy,z).premultiply(M),w=1.25,W=[.50,.40,.30];loft(b,G,m,w,w,.10,[[-2.2,0,W,0,-.3],[1.05,0,W,0,-.3],[1.08,-.03,WHITE],[1.14,-.03,WHITE],[1.17,0,W],[2.05,0,W],[2.08,0,W,0,-.3],[2.45,0,W,0,-.3]],{sx:[0,.06,.47,.53,.94,1],sz:[0,.06,.47,.53,.94,1],nc:3,cell:(s,k,j)=>j===4?(s>=0&&(k===1||k===3)?'glass':WHITE):null});b.box(0,1.12,0,1.6,.05,1.6,[.30,.24,.18],.9,0,m);b.box(0,2.38,0,2.3,.05,2.3,[1,.86,.6],.5,0,m);
  const R=1.72,y=2.40,P=(a,c,d)=>V(a,c,d).applyMatrix4(m);for(const s of[-1,1]){b.quad(P(-R,y,s*R),P(R,y,s*R),P(R,y+.75,0),P(-R,y+.75,0),hue);b.quad(P(-R,y+.30,s*R),P(R,y+.30,s*R),P(R,y+1.08,0),P(-R,y+1.08,0),SNOW,0,1);b.quad(P(-R,y,s*R),P(R,y,s*R),P(R,y+.30,s*R),P(-R,y+.30,s*R),SNOW);for(const l of[-1,1])b.quad(P(l*R,y,s*R),P(l*R,y+.30,s*R),P(l*R,y+1.08,0),P(l*R,y+.75,0),SNOW);}for(const l of[-1,1])b.tri(P(l*w,y,-w),P(l*w,y,w),P(l*w,y+.56,0),W);}
function shell(b,G,M,y,z0,z1,a,h,hue){const m=new THREE.Matrix4().setPosition(0,y,(z0+z1)/2).premultiply(M),d=Math.abs(z1-z0)/2,sz=[0];const n=Math.max(2,Math.round(d/1.1));for(let i=0;i<n;i++)sz.push((i+.06)/n,(i+.94)/n);sz.push(1);loft(b,G,m,a,d,Math.min(a,d)*.72,[[0,.34,DARK],[.03,.12,[.22,.23,.25]],[h*.10,.03,WHITE],[h*.26,0,WHITE],[h*.27,0,hue],[h*.36,0,hue],[h*.37,0,WHITE],[h*.42,.0,DARK,.10],[h*.70,.05,DARK,.10],[h*.72,.055,WHITE],[h*.84,.16,WHITE,0,.6],[h*.94,.42,WHITE,0,1],[h,.80,SNOW,0,1]],{sx:[0,.03,.97,1],sz,nc:8,cell:(s,k,j)=>j===7?((s===1||s===3)&&k%2===1||(s===0||s===2)&&k===1?[.055,.085,.11]:s<0?[.055,.085,.11]:WHITE):null});
  // snow lying on the roof
  loft(b,null,m,a-.42,d-.42,Math.min(a,d)*.55,[[h*.93,0,SNOW,0,1],[h+.10,.05,SNOW,0,1],[h+.22,.22,SNOW,0,1],[h+.28,.60,SNOW,0,1]],{nc:6});}
export function terminal(b,G,M,o){const {y,half,e,kind,occ,hue}=o,obs=[];
  if(kind===0){const fast=occ>=4,a=half+(fast?.85:-.35),zb=-e*(fast?half+.9:1.5),zf=e*(fast?6.6:3.0);
    shell(b,G,M,y+.42,Math.min(zb,zf),Math.max(zb,zf),Math.max(1.0,a),fast?1.75:1.25,hue);bullwheel(b,M,y+.12,half,hue);
    for(const z of fast?[0,e*4.8]:[e*1.6]){b.cyl(V(0,-3.5,z).applyMatrix4(M),V(0,y-.10,z).applyMatrix4(M),fast?.42:.36,fast?.34:.30,STEEL,16);b.cyl(V(0,-3,z).applyMatrix4(M),V(0,.35,z).applyMatrix4(M),.80,.70,CONC,16);b.box(0,y+.33,z,1.5,.30,.6,STEEL,0,0,M);obs.push([0,z,.75]);}
    if(!fast)b.cyl(V(0,y-.1,0).applyMatrix4(M),V(0,y+.5,0).applyMatrix4(M),.18,.18,STEEL,10);else for(const s of[-1,1]){tube(b,[[s*half,y+.30,0],[s*half,y+.30,e*6.2]],.035,STEEL,5,M);for(let k=0;k<13;k++){const z=e*(.35+k*.45);b.cyl(V(s*half-.06,y+.24,z).applyMatrix4(M),V(s*half+.06,y+.24,z).applyMatrix4(M),.17,.17,RUB,10);}}
    const hx=half+3.0;hut(b,G,M,hx,-e*1.9,hue,o.gy?o.gy(hx,-e*1.9):0);obs.push([hx,-e*1.9,1.75]);
  }else{const big=kind===2,S=big?1.6:1.35,W=8*S,D=big?17:15,H=big?10.2:7.4,wx=W*.52,T=[.42,.35,.28];
    if(!o.own)for(const s of[-1,1]){const m=new THREE.Matrix4().setPosition(s*wx,0,0).premultiply(M),sz=[0];const n=big?7:6;for(let i=0;i<n;i++)sz.push((i+.05)/n,(i+.95)/n);sz.push(1);loft(b,G,m,.18,D/2,.05,[[-3.5,0,CONC],[.5,0,T,0,-.3],[1.35,0,T,0,-.3],[1.4,0,WHITE],[H*.80,0,T,0,-.3],[H*.92,0,T,0,-.3]],{sz,nc:2,cell:(q,k,j)=>j===3?((q===1||q===3)&&k%2===1?'glass':WHITE):null});}
    const zb=-e*D/2,mb=new THREE.Matrix4().setPosition(0,0,zb).premultiply(M),sx=[0];for(let i=0;i<6;i++)sx.push((i+.05)/6,(i+.95)/6);sx.push(1);if(!o.own)loft(b,G,mb,wx,.18,.05,[[-3.5,0,CONC],[.5,0,T,0,-.3],[1.2,0,T,0,-.3],[1.25,0,WHITE],[H*.62,0,T,0,-.3],[H*.92,0,T,0,-.3]],{sx,nc:2,cell:(q,k,j)=>j===3?((q===0||q===2)&&k%2===1?'glass':WHITE):null});
    b.box(0,.02,0,W*1.0,.24,D*.96,CONC,0,0,M);b.box(0,H*.90,0,W*1.02,.08,D*.98,[1,.88,.66],1.22,0,M);
    // shallow gable roof with a thick snow blanket and coloured fascia
    const L=D/2+1.1,Q=W*.52+1.2,rh=big?2.2:1.7,yy=H*.90,P=(x,Y,z)=>V(x,Y,z).applyMatrix4(M);if(!o.own)for(const s of[-1,1]){b.quad(P(s*Q,yy,-L),P(s*Q,yy,L),P(0,yy+rh,L),P(0,yy+rh,-L),[.2,.2,.22]);b.quad(P(s*Q,yy+.72,-L),P(s*Q,yy+.72,L),P(0,yy+rh+.62,L),P(0,yy+rh+.62,-L),SNOW,0,1);b.quad(P(s*Q,yy,-L),P(s*Q,yy,L),P(s*Q,yy+.34,L),P(s*Q,yy+.34,-L),hue);b.quad(P(s*Q,yy+.34,-L),P(s*Q,yy+.34,L),P(s*Q,yy+.72,L),P(s*Q,yy+.72,-L),SNOW);for(const l of[-1,1]){b.quad(P(s*Q,yy,l*L),P(s*Q,yy+.34,l*L),P(0,yy+rh+.30,l*L),P(0,yy+rh,l*L),hue);b.quad(P(s*Q,yy+.34,l*L),P(s*Q,yy+.72,l*L),P(0,yy+rh+.62,l*L),P(0,yy+rh+.30,l*L),SNOW);}}
    if(!o.own)for(const l of[-1,1])b.tri(P(-wx,yy,l*(D/2-.1)),P(wx,yy,l*(D/2-.1)),P(0,yy+rh*.95,l*(D/2-.1)),T,0,-.3);
    if(!big){shell(b,G,M,y+.42,Math.min(-e*(half+.8),e*7.0),Math.max(-e*(half+.8),e*7.0),half+.7,1.5,hue);bullwheel(b,M,y+.12,half,hue);}else for(const s of[-1,1]){b.box(s*half,y+.45,0,.5,.5,D*.8,STEEL,0,0,M);}
    for(const s of[-1,1])for(let k=-3;k<=3;k++)obs.push([s*wx,D/6.3*k,1.3]);for(let k=-2;k<=2;k++)obs.push([W/5*k,zb,1.2]);}
  return obs;}
