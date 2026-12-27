// Procedural winter trees, one set for every resort (flora.js): 3D near, baked impostors far.
import * as THREE from 'three';
import {U,COMMON,SURF,LIGHT,mat,mulberry} from './glsl.js';
import {lightVP} from './mb.js';
import {flora,pick} from './flora.js';
import {Ridge} from './ridge.js';
const AW=3584,AU=1024/AW; // seven cells of 512: fir bough, twigs, leaves, grass, hanging fir spray, cherry blossom, pine needles
function cardAtlas(){
  const c=document.createElement('canvas');c.width=AW;c.height=512;const x=c.getContext('2d'),r=mulberry(11);
  // left: fir bough seen from above (stem at bottom centre, tip up)
  // needles on a twig: dark ones underneath, lit ones on top, then snow that has settled in uneven clumps with needles poking out
  const nd=(X,Y,a,l,w,g)=>{x.strokeStyle=`rgb(${g*.55|0},${g*1.0|0},${g*.74|0})`;x.lineWidth=w;x.beginPath();x.moveTo(X,Y);x.lineTo(X+Math.sin(a)*l,Y-Math.cos(a)*l);x.stroke();};
  const clump=(X,Y,s)=>{for(let k=0;k<9;k++){const q=r(),a=r()*6.283,R=s*(.25+.55*r());const v=214+r()*36|0;x.fillStyle=`rgba(${v-6},${v},${Math.min(255,v+8)},${.75+.25*r()})`;x.beginPath();x.ellipse(X+Math.cos(a)*s*q*.9,Y+Math.sin(a)*s*q*.6,R,R*(.5+.35*r()),r()*3,0,6.3);x.fill();}};
  x.lineCap='round';
  const twig=(X,Y,a,L,sn)=>{const n=Math.max(5,L/5|0),dx=Math.sin(a),dy=-Math.cos(a);for(const pass of[0,1])for(let i=0;i<n;i++){const t=(i+r()*.8)/n,px=X+dx*L*t,py=Y+dy*L*t,l=(17-8*t)*(.7+.6*r());for(const g of[-1,1])nd(px,py,a+g*(.55+.5*r()),l,pass?2.1:3.4,pass?44+r()*46:16+r()*14);}nd(X+dx*L*.9,Y+dy*L*.9,a,13,2.4,60);
    if(sn>0)for(let i=0;i<n*.62;i++){const t=.05+.85*r();if(r()<sn*(1.12-t*.75))clump(X+dx*L*t+(r()-.5)*7,Y+dy*L*t+(r()-.5)*7,4+r()*8*(1.1-t*.5));}
    for(let i=0;i<n*.5;i++){const t=r();nd(X+dx*L*t,Y+dy*L*t,a+(r()<.5?-1:1)*(.5+.5*r()),13,1.7,52+r()*50);}};
  // left: fir bough seen from above (stem at bottom centre, tip up)
  {const cx=256,by=508,len=462,w=218,N=17;for(let i=0;i<N;i++){const t=(i+.3*r())/N,y=by-len*t*.93,dir=i&1?1:-1,L=w*Math.pow(1-t,.75)*(.72+r()*.45)+26,a=dir*(1.08-.42*t+(r()-.5)*.22);twig(cx,y,a,L,.72);
      for(let k=0;k<3;k++){const q=.28+.22*k+r()*.12;twig(cx+Math.sin(a)*L*q,y-Math.cos(a)*L*q,a-dir*(.55+.35*r()),L*(.42-.08*k),.62);twig(cx+Math.sin(a)*L*q,y-Math.cos(a)*L*q,a+dir*(.45+.3*r()),L*(.34-.07*k),.5);}}
    twig(cx,by,0,len*.97,.8);for(let i=0;i<26;i++){const t=r();clump(cx+(r()-.5)*30*(1-t),by-len*.85*t,7+12*r()*(1-t*.6));}}
  // far right: the same bough from the side, sprays hanging from it with snow along the top
  for(let i=0;i<30;i++){const X=2070+i*15.8+(r()-.5)*12,e=1-Math.abs(i-14.5)/15,L=(120+230*Math.pow(e,.7))*(.55+.6*r());twig(X,470+(r()-.5)*24,Math.PI+(r()-.5)*.5,L,.16);}
  for(let i=0;i<40;i++)clump(2075+r()*462,468+(r()-.5)*22,8+r()*9);
  // right: fine twig fan with rime
  const tw=(X,Y,a,L,w,d)=>{const X2=X+Math.sin(a)*L,Y2=Y-Math.cos(a)*L;x.lineCap='round';x.strokeStyle=d>3?'rgb(74,64,58)':'rgb(92,80,72)';x.lineWidth=w;x.beginPath();x.moveTo(X,Y);x.lineTo(X2,Y2);x.stroke();
    x.strokeStyle='rgba(226,232,240,.42)';x.lineWidth=Math.max(1.,w*.38);x.beginPath();x.moveTo(X-w*.3,Y-w*.35);x.lineTo(X2-w*.2,Y2-w*.3);x.stroke();
    if(d>0){const n=d>3?4:3;for(let i=0;i<n;i++){const t=.3+.7*(i+1)/n;tw(X+(X2-X)*t,Y+(Y2-Y)*t,a+(i&1?1:-1)*(.28+r()*.42)*(i===n-1?.4:1),L*(.55+r()*.2),w*.62,d-1);}}};
  tw(768,510,0,165,7,5);
  // evergreen leaf cluster (camphor / tabu family): glossy dark leaves, snow resting on the upper ones
  const leaf=(X,Y,a,l,w,c)=>{x.save();x.translate(X,Y);x.rotate(a);x.fillStyle=c;x.beginPath();x.ellipse(0,0,l,w,0,0,6.3);x.fill();x.restore();};
  for(let i=0;i<1500;i++){const a=r()*6.283,q=Math.pow(r(),.62),lob=.72+.28*Math.sin(a*5+1)*Math.cos(a*3),X=1280+Math.cos(a)*q*218*lob,Y=252+Math.sin(a)*q*212*lob,g=.55+.75*r()*(1.15-.5*(Y/512));leaf(X,Y,r()*6.283,8+r()*8,3+r()*3,`rgb(${44*g|0},${78*g|0},${36*g|0})`);}
  for(let i=0;i<20;i++){const a=r()*6.283,q=Math.sqrt(r()),X=1280+Math.cos(a)*q*175,Y=175+Math.sin(a)*q*135,m=4+r()*13|0;for(let k=0;k<m;k++)leaf(X+(r()-.5)*62,Y+(r()-.5)*22,(r()-.5)*1.1,6+r()*9,2.4+r()*3.4,`rgba(${224+r()*22|0},${232+r()*16|0},245,.95)`);}
  // silvergrass. Lower half of the cell: a mat of thin arching blades, straw and olive, ragged at the top. Upper half: a few plumes on bare stems, their fine fingers all blown to one side
  {const q=mulberry(29),X0=1792;for(let i=0;i<2915;i++)r();/* the numbers this cell used to take, so that the next ones stay as they are */x.save();x.beginPath();x.rect(1546,0,492,512);x.clip();
    const bl=(b,l,d,w,c)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(b,514);x.quadraticCurveTo(b+d*l*.18,512-l*1.02,b+d*l*.85,512-l*(1-.42*Math.abs(d)));x.stroke();};
    for(let i=0;i<440;i++){const u=(q()+q()*.5-.75)*1.3,b=X0+u*165,e=(1-.34*u*u)*(.76+.24*Math.sin(u*9+1)*Math.sin(u*23)),k=i/440,l=(140+100*q())*e*(1.04-.22*k),d=(q()-.5)*1.5+u*.3,g=(.62+.43*k)*(.8+.4*q()),t=q();bl(b,l,d,1.7+1.7*q(),t<.60?`rgb(${182*g|0},${154*g|0},${108*g|0})`:t<.86?`rgb(${112*g|0},${116*g|0},${70*g|0})`:`rgb(${158*g|0},${114*g|0},${76*g|0})`);
      if(q()<.13)bl(b+1,l*1.01,d,2.6,'rgba(232,238,246,.9)');}
    /* the feet stand in snow, which lies on the blades unevenly: so the patch has no hard lower edge */x.globalCompositeOperation='source-atop';{const G=x.createLinearGradient(0,512,0,392);G.addColorStop(0,'rgba(222,227,234,.86)');G.addColorStop(.36,'rgba(222,227,234,.74)');G.addColorStop(1,'rgba(222,229,240,0)');x.fillStyle=G;x.fillRect(1536,390,512,122);}for(let i=0;i<46;i++){const X=X0+(q()-.5)*470,Y=482-90*q()*q();for(let k=0;k<4;k++)leaf(X+(q()-.5)*26,Y+(q()-.5)*16,(q()-.5)*.9,4+q()*7,1.6+q()*2.4,'rgba(230,236,245,.88)');}x.globalCompositeOperation='source-over';
    for(let i=0;i<7;i++){const b=X0-212+i*50+(q()-.5)*34,h=50+150*q(),w=10+34*q(),X=b+w,Y=246-h;x.strokeStyle='rgb(168,142,100)';x.lineWidth=2.4;x.beginPath();x.moveTo(b,247);x.quadraticCurveTo(b+w*.2,246-h*.6,X,Y);x.stroke();
      const n=15,L=40+24*q();for(let k=0;k<n;k++){const t=k/n,px=X-w*.5*t,py=Y+t*54,a=.45+.75*t+(q()-.5)*.35,l=L*(.5+.75*q()),g=.86+.18*q();x.strokeStyle=q()<.22?'rgb(232,226,216)':`rgb(${218*g|0},${199*g|0},${170*g|0})`;x.lineWidth=1.5+q()*1.1;x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+Math.sin(a)*l*.55,py-Math.cos(a)*l*.75,px+Math.sin(a)*l*.95+6,py-Math.cos(a)*l*.55+7);x.stroke();}}
    /* straw behind it all, too thin to see: else the edges take on the black of the empty picture */x.globalCompositeOperation='destination-over';x.fillStyle='rgba(190,166,128,.035)';x.fillRect(1536,0,512,512);x.restore();}
  // cherry blossom: clusters of five-petalled flowers on dark twigs, a few of the reddish young leaves of the mountain cherry
  tw(2816,508,0,150,6,4);
  for(let i=0;i<46;i++){const a=r()*6.283,q=Math.pow(r(),.55),X=2816+Math.cos(a)*q*205,Y=250+Math.sin(a)*q*205,m=6+r()*6|0;if(r()<.35)leaf(X,Y,r()*6.283,11,4,'rgb(150,86,70)');
    for(let k=0;k<m;k++){const fx=X+(r()-.5)*66,fy=Y+(r()-.5)*58,z=r(),R=8+r()*4,b=r()*6.283,c=`rgb(${247+z*8|0},${206+z*40|0},${220+z*30|0})`;for(let j=0;j<5;j++){const e=b+j*1.2566;leaf(fx+Math.cos(e)*R*.62,fy+Math.sin(e)*R*.62,e,R*.62,R*.46,c);}leaf(fx,fy,0,2.4,2.4,'rgb(214,112,140)');}}
  // pine: a spray of twigs, each ending in starry tufts of long needles with sky between them, snow in the upper ones
  {const L=[],X0=3328,Y0=508;for(let i=0;i<15;i++){const a=(i/14-.5)*2.5+(r()-.5)*.24,l=(300+150*r())*(1-.30*Math.abs(a)),bx=X0+Math.sin(a*.55)*l*.5,by=Y0-l*.52,ex=X0+Math.sin(a)*l*.82,ey=Y0-Math.cos(a*.86)*l;x.strokeStyle='rgb(92,68,50)';x.lineWidth=5;x.beginPath();x.moveTo(X0,Y0);x.quadraticCurveTo(bx,by,ex,ey);x.stroke();
      for(let k=0;k<5;k++){const t=.42+.145*k,u=1-t,px=u*u*X0+2*u*t*bx+t*t*ex,py=u*u*Y0+2*u*t*by+t*t*ey;L.push([Math.min(3328+212,Math.max(3328-212,px+(r()-.5)*26)),Math.max(48,py+(r()-.5)*22),a]);}}
    L.sort((p,q)=>q[1]-p[1]);for(const [X,Y,o] of L){const n=38,wt=r();for(let k=0;k<n;k++){const a=o*.8+(r()+r()-1)*2.3,l=30+30*r(),dk=k<n*.35,g=(dk?28:60)+r()*52,w=r()<.14?1.3:1;x.strokeStyle=`rgb(${g*.74*w|0},${g*.96|0},${g*.72|0})`;x.lineWidth=dk?2.8:2;x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X+Math.sin(a)*l*.6,Y-Math.cos(a)*l*.6,X+Math.sin(a)*l,Y-Math.cos(a)*l+l*.08);x.stroke();}
      if(wt<.62){for(let k=0;k<8;k++){const a=o*.8+(r()-.5)*2.2,l=26+24*r();x.strokeStyle='rgba(222,230,240,.85)';x.lineWidth=2.2;x.beginPath();x.moveTo(X+Math.sin(a)*l*.2,Y-Math.cos(a)*l*.2);x.lineTo(X+Math.sin(a)*l,Y-Math.cos(a)*l);x.stroke();}for(let k=0;k<2;k++)clump(X+(r()-.5)*26,Y-10+(r()-.5)*14,5+7*r());}}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.generateMipmaps=true;return t;
}
class B{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];}
  v(p,n,u,c){this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.u.push(u[0],u[1]);this.c.push(c[0],c[1],c[2]);return this.p.length/3-1;}
  tube(a,b,r0,r1,c,k=6){const d=b.clone().sub(a).normalize(),s=new THREE.Vector3().crossVectors(d,Math.abs(d.y)<.9?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0)).normalize(),t=new THREE.Vector3().crossVectors(d,s),b0=this.p.length/3;
    for(let j=0;j<2;j++)for(let i=0;i<k;i++){const q=i/k*6.283,n=s.clone().multiplyScalar(Math.cos(q)).addScaledVector(t,Math.sin(q));this.v((j?b:a).clone().addScaledVector(n,j?r1:r0),n,[-1,0],c);}
    for(let i=0;i<k;i++){const j=(i+1)%k;this.i.push(b0+i,b0+j,b0+k+i,b0+j,b0+k+j,b0+k+i);}}
  card(o,dir,side,L,W,droop,uv,up){const s=2,b0=this.p.length/3;for(let j=0;j<=s;j++){const t=j/s,q=o.clone().addScaledVector(dir,L*t);q.y-=droop*t*t;for(const e of[-.5,.5])this.v(q.clone().addScaledVector(side,W*e),up,[(uv[0]+(e+.5)*uv[2])*AU,uv[1]+t*uv[3]],[1,1,1]);}
    for(let j=0;j<s;j++){const a=b0+j*2;this.i.push(a,a+1,a+2,a+1,a+3,a+2);}}
  // a bough: the sides hang lower than the middle, dark near the trunk, light at the tip
  bough(o,dir,side,L,W,droop,uv,out,sh){const b0=this.p.length/3;for(let j=0;j<=2;j++){const t=j/2,q=o.clone().addScaledVector(dir,L*t);q.y-=droop*t*t;const w=W*(.62+.76*t*(1-t*.55)),c=sh*(.34+.72*Math.pow(t,.8));for(const e of[-1,0,1]){const p=q.clone().addScaledVector(side,w*e*.5);p.y-=Math.abs(e)*w*.24;this.v(p,V(out.x*(.25+.55*t)+side.x*e*.62,.62+.18*(1-Math.abs(e)),out.z*(.25+.55*t)+side.z*e*.62).normalize(),[(uv[0]+(e+1)*.5*uv[2])*AU,uv[1]+t*uv[3]],[c,c,c*1.03]);}}
    for(let j=0;j<2;j++)for(let i=0;i<2;i++){const a=b0+j*3+i;this.i.push(a,a+1,a+3,a+1,a+4,a+3);}}
  // sprays that hang from the bough, seen from the side
  skirt(o,dir,L,H,droop,out,sh){const b0=this.p.length/3;for(const t of[.12,.98]){const q=o.clone().addScaledVector(dir,L*t);q.y-=droop*t*t;for(const h of[0,1]){const p=q.clone();p.y+=.05-H*(1-h);const c=sh*(.30+.55*t)*(.62+.38*h);this.v(p,V(-out.z*.55,.45,out.x*.55).normalize(),[(2.02+(t-.12)/.86*.46)*AU,.06+.88*h],[c,c,c*1.03]);}}this.i.push(b0,b0+1,b0+2,b0+1,b0+3,b0+2);}
  // lump of settled snow riding on a bough
  pad(o,dir,side,L,W,droop,r){const a0=.22+r()*.12,a1=.86+r()*.12,b0=this.p.length/3,H=Math.min(.34,W*.42)*(.7+r()*.6),n=4;for(let j=0;j<=n;j++){const t=a0+(a1-a0)*j/n,q=o.clone().addScaledVector(dir,L*t);q.y-=droop*t*t;const e=Math.sin(Math.PI*(.12+.80*j/n)),w=W*e*(.8+.4*r()),h=H*e*(.8+.5*r());for(const [u,v] of[[-1,-.35],[-.55,.62],[.05,1],[.6,.58],[1,-.35]]){const p=q.clone().addScaledVector(side,u*w*.5);p.y+=v*h+.03;this.v(p,V(side.x*u*.8+dir.x*(j-n/2)*.18,.35+v*.75,side.z*u*.8+dir.z*(j-n/2)*.18).normalize(),[-1,0],[.86,.90,.96]);}}
    for(let j=0;j<n;j++)for(let i=0;i<4;i++){const a=b0+j*5+i;this.i.push(a,a+5,a+1,a+1,a+5,a+6);}}
  geo(){const g=new THREE.BufferGeometry(),f=(n,a,s)=>g.setAttribute(n,new THREE.BufferAttribute(new Float32Array(a),s));f('position',this.p,3);f('normal',this.n,3);f('uv',this.u,2);f('color',this.c,3);g.setIndex(this.i);return g;}}
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function fir(seed,H,w,un=0){const r=mulberry(seed),b=new B();b.tube(V(0,-1,0),V(0,H*.96,0),H*.016,.02,[.15,.115,.095],7);
  const R=t=>w*Math.pow(1-t,.86)+.16,y0=.055;
  // dark heart of the crown, so that the sky does not show through between the boughs
  {const n=7,k=8,b0=b.p.length/3;for(let j=0;j<=n;j++){const t=j/n,y=H*(y0+.05+(.70-y0)*t);for(let i=0;i<=k;i++){const a=i/k*6.283,q=R(t*.86)*(.15-.05*t+.05*Math.sin(i*2.3+j*1.7));b.v(V(Math.cos(a)*q,y+(i%2)*.18,Math.sin(a)*q),V(Math.cos(a),.35,Math.sin(a)).normalize(),[-1,0],[.022,.036,.030]);}}for(let j=0;j<n;j++)for(let i=0;i<k;i++){const a=b0+j*(k+1)+i;b.i.push(a,a+k+1,a+1,a+1,a+k+1,a+k+2);}}
  // boughs wind up the trunk without rings; each differs in length, height and droop
  const n=Math.round(H*17);let a=r()*6;for(let i=0;i<n;i++){const t=1-Math.pow(1-(i+.5)/n,.96),y=H*(y0+(.985-y0)*t)+(r()-.5)*.34;a+=2.39996+(r()-.5)*.7;const L=R(t)*(.74+.46*r())*(1+un*Math.sin(y*1.9+Math.sin(a)*1.3+seed))+.10,up=-.10+.62*t*t+.16*(r()-.5),d=V(Math.cos(a),up,Math.sin(a)).normalize(),o=V(Math.cos(a),0,Math.sin(a)),s=V(-o.z,(r()-.5)*.5,o.x).normalize(),dr=L*(.30-.26*t)*(.7+.6*r()),sh=.86+.22*r();
    b.bough(V(0,y,0),d,s,L,L*(.86+.10*t)+.14,dr,[.02,.02,.46,.95],o,sh);if(t<.86&&i%2===0)b.skirt(V(0,y,0),d,L,.30+L*.36,dr,o,sh);}
  for(const q of[V(1,0,0),V(0,0,1)])b.card(V(0,H*.93,0),V(0,1,0),q,H*.085,.34,0,[.02,.02,.46,.94],V(q.z*.7,.6,q.x*.7));return b.geo();}
function broad(seed,H,pale,bark,sx=1){const r=mulberry(seed),b=new B(),col=bark||(pale?[.62,.58,.54]:[.33,.30,.28]),dk=[.27,.23,.21];
  const grow=(o,d,L,R,lv)=>{let p=o,q=d.clone();const s=lv===0?4:2;for(let i=0;i<s;i++){const e=p.clone().addScaledVector(q,L/s);const r0=R*(1-i/s*.45),r1=R*(1-(i+1)/s*.45);b.tube(p,e,r0,r1,lv<2?col:dk,lv===0?7:lv===1?5:3);
      if(lv<3&&(lv>0||i>0)){const k=lv===0?2+(r()*2|0):2;for(let j=0;j<k;j++){const a=r()*6.283,sp=.55+r()*.45,nd=q.clone().add(V(Math.cos(a)*sp,.12+r()*.25,Math.sin(a)*sp)).normalize();grow(p.clone().lerp(e,.25+r()*.75),nd,L*(lv===0?.48:.58)*(.75+r()*.4),r1*.62,lv+1);}}
      p=e;q=q.clone().add(V((r()-.5)*.28,.10,(r()-.5)*.28)).normalize();}
    if(lv>=1){for(let j=0;j<(lv===1?1:2);j++){const a=r()*3.14,s=V(Math.cos(a),0,Math.sin(a));s.addScaledVector(q,-s.dot(q)).normalize();const W=L*.80+.45;b.card(p.clone().addScaledVector(q,-L*.35),q,s,W*1.15,W*1.1,0,[.52,.01,.46,.95],V(q.x*.6,.7,q.z*.6).normalize());}}};
  grow(V(0,-1,0),V((r()-.5)*.12,1,(r()-.5)*.12).normalize(),H*.72,H*.018,0);if(sx!==1)for(let i=0;i<b.p.length;i+=3){b.p[i]*=sx;b.p[i+2]*=sx;}return b.geo();}
function juhyo(seed,H){ // rime-encased fir: a leaning core hung with overlapping windward lobes
  const r=mulberry(seed),b=new B(),rows=30,k=26,lean=.10+r()*.16,wa=r()*6.28,L=[];
  for(let i=0;i<46;i++){const t=.03+.93*Math.pow(r(),.85);L.push([t,r()*6.283,(.30+.55*r())*(1.12-t*.62),.045+.055*r(),.34+.40*r()]);}
  const pos=(t,a)=>{let base=.52*Math.pow(1-t,.72)*(1+.18*Math.sin(t*9+seed))+.055*Math.sqrt(Math.max(0,1-t)),m=0;for(const [lt,la,am,wt,wA] of L){const dt=(t-lt)/wt,da=Math.atan2(Math.sin(a-la),Math.cos(a-la))/wA,q=dt*dt*(dt<0?.55:1.7)+da*da;if(q<4)m=Math.max(m,am*Math.exp(-q*1.25)*(.55+.45*Math.cos(la-wa)*.5+.22));}
    const R=H*.235*(base+m*.62)*Math.min(1,(1-t)*9+.12),o=lean*H*t*t;return V(Math.cos(a)*R+Math.cos(wa)*o,t*H-.5-m*.10*H*.25,Math.sin(a)*R+Math.sin(wa)*o);};
  for(let j=0;j<=rows;j++)for(let i=0;i<=k;i++){const t=j/rows,a=i/k*6.283185,P=pos(t,a),A1=pos(t,a+.09).sub(pos(t,a-.09)),T1=pos(Math.min(1,t+.012),a).sub(pos(Math.max(0,t-.012),a)),n=T1.cross(A1).normalize();if(n.lengthSq()<.5)n.set(0,1,0);const rr=Math.hypot(P.x-Math.cos(wa)*lean*H*t*t,P.z-Math.sin(wa)*lean*H*t*t)/(H*.235*(.52*Math.pow(1-t,.72)+.30)+.01),c=Math.max(.62,Math.min(.95,.60+.36*rr));b.v(P,n,[-1,0],[Math.max(.71,c),Math.max(.73,c*1.015),Math.max(.78,c*1.05)]);}
  for(let j=0;j<rows;j++)for(let i=0;i<k;i++){const a=j*(k+1)+i;b.i.push(a,a+k+1,a+1,a+1,a+k+1,a+k+2);}return b.geo();}
function ever(seed,H,W){ // evergreen broadleaf of the 陽明山 forest: forking limbs that carry separate masses of leaves, with sky between them
  const r=mulberry(seed),b=new B(),col=[.27,.22,.19],lean=V((r()-.5)*.9,0,(r()-.5)*.9),fk=V(lean.x*.5,H*(.24+.08*r()),lean.z*.5);b.tube(V(0,-1,0),fk,H*.020,H*.015,col,6);
  const n=16;for(let i=0;i<n;i++){const top=i<3,a=i*2.39996+r()*.9,R=top?.12+.25*r():.42+.62*r(),h=top?.80+.10*r():(i%3?.30:.50)+.26*r()+(1-R)*.12,c=V(Math.cos(a)*W*R+lean.x,H*h,Math.sin(a)*W*R*.92+lean.z),k=fk.clone().lerp(c,.45);k.y-=H*.03;b.tube(fk,k,H*.0105,H*.007,col,4);b.tube(k,c,H*.007,H*.003,col,3);
    const q=W*(top?.40:.30+.17*r()),m=top?11:9;for(let j=0;j<m;j++){const u=1-1.7*(j+.5)/m,e=j*2.39996+r()*1.3,s=Math.sqrt(Math.max(0,1-u*u)),N=V(s*Math.cos(e),u,s*Math.sin(e)),o=V(c.x+N.x*q*.62,c.y+N.y*q*.40,c.z+N.z*q*.62),d=V(N.x*.8+(r()-.5)*1.1,.30+.5*r(),N.z*.8+(r()-.5)*1.1).normalize(),sd=new THREE.Vector3().crossVectors(d,N).normalize(),L=q*(.80+.55*r());if(sd.lengthSq()<.5)sd.set(1,0,0);const v0=b.c.length;
      b.card(o.addScaledVector(d,-L*.5),d,sd,L,L*(.85+.4*r()),L*.12,[1.02,.02,.46,.95],V(N.x*.75+(c.x-lean.x)/W*.35,.30+N.y*.8,N.z*.75+(c.z-lean.z)/W*.35).normalize());const g=(.62+.38*Math.max(0,u*.7+.3))*(.72+.36*h)*(.88+.24*r());for(let z=v0;z<b.c.length;z+=3){b.c[z]*=g*1.02;b.c[z+1]*=g;b.c[z+2]*=g*.94;}}}
  return b.geo();}
// a patch of silvergrass: low mats of blades that lean outwards, straw, olive and russet, no two of one height, and a few plumes above them. It reaches below the ground, so that it does not hang in the air on a slope
function tuft(seed){const r=mulberry(seed),b=new B(),put=(x,y,z,a,t,L,W,uv,T)=>{const lr=[.80+.36*r(),.80+.36*r()];const s=V(Math.cos(a),0,Math.sin(a)),R=Math.hypot(x,z)||1,o=V(x/R,0,z/R),n=V(o.x*.35,.9,o.z*.35).normalize(),b0=b.p.length/3;for(let j=0;j<3;j++){const f=j/2;for(const e of[-.5,.5])b.v(V(x+s.x*W*e+o.x*t*f*f,y+L*f,z+s.z*W*e+o.z*t*f*f),n,[(uv[0]+(e+.5)*uv[2])*AU,uv[1]+f*uv[3]],j?T.map(c=>c*lr[e>0?1:0]):[1,1,1]);}for(let j=0;j<2;j++){const k=b0+j*2;b.i.push(k,k+1,k+2,k+1,k+3,k+2);}};
  for(let k=0;k<12;k++){const a=k*2.4+r()*.5,R=k<3?.3:.75+.95*Math.sqrt((k-3+r())/9),L=((k<3?1.2:1.05)+.75*r())*(1+.16*Math.cos(a-.8));put(Math.cos(a)*R*1.08,-.22,Math.sin(a)*R*.78,a+1.57+(r()-.5)*1.5,k<3?.15:.45,L,2.3+.5*r(),[k&1?1.98:1.52,.004,k&1?-.46:.46,.478],[[1.20,1.14,1.08],[.82,.83,.78],[1.02,.86,.76],[1.04,.98,.93]][(r()*4)|0]);}
  for(let k=0;k<6;k++){const a=k*1.05+r(),R=.25+1.15*r();put(Math.cos(a)*R,.62,Math.sin(a)*R,a+1.57+(r()-.5)*1.6,.3,.95+.35*r(),1.9,[1.52,.525,.46,.468],[1.10,1.11,1.14]);}
  return b.geo();}
const FB=[.02,.02,.46,.95],TW=[.52,.01,.46,.95];
function larch(seed,H,w){ // a conifer without its needles: a cone of fine straw-coloured twigs
  const r=mulberry(seed),b=new B();b.tube(V(0,-1,0),V(0,H*.97,0),H*.015,.02,[.20,.15,.125],6);const n=Math.round(H*7);let a=r()*6;
  for(let i=0;i<n;i++){const t=(i+.5)/n,y=H*(.10+.87*t)+(r()-.5)*.3;a+=2.39996+(r()-.5)*.6;const L=(w*Math.pow(1-t,.80)+.25)*(.58+.62*r())*(1+.20*Math.sin(y*1.5+Math.sin(a)*1.4)),d=V(Math.cos(a),-.12+.55*t*t+.2*(r()-.5),Math.sin(a)).normalize(),h=V(-d.z,0,d.x).normalize(),g=(.78+.3*r())*(.8+.25*t);
    for(const q of[.9,-.75]){const s=h.clone().multiplyScalar(Math.cos(q)).add(V(0,Math.sin(q),0)).normalize(),v0=b.c.length;b.card(V(0,y,0),d,s,L*1.08,L*.72+.2,L*.16,TW,V(d.x*.6,.7,d.z*.6).normalize());for(let z=v0;z<b.c.length;z+=3){b.c[z]=1.48*g;b.c[z+1]=1.17*g;b.c[z+2]=.82*g;}}}
  return b.geo();}
const PN=[3.02,.02,.46,.95];
// a rounded mass of cards that all face different ways, so that no single one shows; c: middle, q: size, f: how flat
function cloud(b,r,c,q,f,m,uv,out,tint,g0){for(let j=0;j<m;j++){const u=1-1.75*(j+.5)/m,e=j*2.39996+r()*1.2,s=Math.sqrt(Math.max(0,1-u*u)),N=V(s*Math.cos(e),u,s*Math.sin(e)),o=V(c.x+N.x*q*.58,c.y+N.y*q*f,c.z+N.z*q*.58),d=V(N.x*.8+(r()-.5),.25+.55*r(),N.z*.8+(r()-.5)).normalize(),sd=new THREE.Vector3().crossVectors(d,N).normalize(),L=q*(.92+.5*r());if(sd.lengthSq()<.5)sd.set(1,0,0);const v0=b.c.length;
    b.card(o.addScaledVector(d,-L*.5),d,sd,L,L*(.9+.3*r()),L*.08,uv,V(N.x*.7+out.x*.35,.34+N.y*.75,N.z*.7+out.z*.35).normalize());const g=g0*(.74+.26*Math.max(0,u*.7+.3))*(.88+.22*r());for(let z=v0;z<b.c.length;z+=3)for(let k=0;k<3;k++)b.c[z+k]*=g*tint[k];}}
// a hand of pine sprays at the end of a limb: they start at one point and reach outwards and up
function hand(b,r,c,q,m,out,tint,g0,up=.28){for(let j=0;j<m;j++){const e=j*2.39996+r()*.9,h=up+.75*Math.pow((j+.5)/m,1.6)+.2*(r()-.5),d=V(Math.cos(e)+out.x*.55,h,Math.sin(e)+out.z*.55).normalize(),k=r()*3.14,s1=V(-d.z,0,d.x).normalize(),s2=new THREE.Vector3().crossVectors(d,s1),sd=s1.multiplyScalar(Math.cos(k)).addScaledVector(s2,Math.sin(k)*.8).normalize(),L=q*(.85+.5*r()),v0=b.c.length;
    b.card(c.clone().addScaledVector(d,-L*.12),d,sd,L,L*(.82+.3*r()),L*.10,PN,V(d.x*.65,.45+.5*h,d.z*.65).normalize());const g=g0*(.80+.30*r());for(let z=v0,i=0;z<b.c.length;z+=3,i++){const f=g*(.62+.42*((i>>1)/2));for(let k=0;k<3;k++)b.c[z+k]*=f*tint[k];}}}
function pine(seed,H,w,y0,tint,k=1){ // needles in separate clouds along crooked limbs, a bare reddish trunk below them
  const r=mulberry(seed),b=new B(),bk=[.37,.25,.18],ln=V((r()-.5)*.7,0,(r()-.5)*.7),tr=t=>V(ln.x*t*t,H*t,ln.z*t*t);b.tube(V(0,-1,0),tr(.5),H*.017,H*.012,bk,6);b.tube(tr(.5),tr(.96),H*.012,.03,bk,5);const n=17;let a=r()*6;
  for(let i=0;i<n;i++){const t=(i+.5)/n;a+=2.39996+(r()-.5)*.9;const R=w*Math.pow(Math.sin(Math.PI*(.20+.74*t)),.8)*(.55+.55*r())*k,h=y0+(.95-y0)*t+(r()-.5)*.05,o=V(Math.cos(a),0,Math.sin(a)),p=tr(h-.05),q=p.clone().addScaledVector(o,R*.5),c=tr(h).addScaledVector(o,R);q.y-=.02*R;c.y+=.06*R;b.tube(p,q,H*.0062,H*.004,bk,3);b.tube(q,c,H*.004,H*.0015,bk,3);
    const z=w*(.33-.10*t)*(.8+.45*r()),g=.84+.30*t;hand(b,r,c,z*1.28,8,o,tint,g);if(R>w*.38){const e=tr(h+.015).addScaledVector(V(Math.cos(a+.7-1.4*(i&1)),0,Math.sin(a+.7-1.4*(i&1))),R*.55);hand(b,r,e,z*1.15,6,o,tint,g*.94);}}
  hand(b,r,tr(.93),w*.34,8,V(0,0,0),tint,1.08,.55);return b.geo();}
function shrub(seed,H){ // mountain birch: several crooked stems out of one root
  const r=mulberry(seed),b=new B(),n=5;for(let i=0;i<n;i++){const a=i*1.2566+r()*.7;let p=V(Math.cos(a)*.12,-.6,Math.sin(a)*.12),d=V(Math.cos(a)*(.25+.3*r()),1,Math.sin(a)*(.25+.3*r())).normalize();const h=H*(.72+.3*r());
    for(let k=0;k<3;k++){const q=p.clone().addScaledVector(d,h/3+.2);b.tube(p,q,H*.012*(1-k*.27),H*.012*(.73-k*.24),k<2?[.60,.57,.53]:[.34,.28,.26],4);for(let j=0;j<(k?5:2);j++){const e=r()*6.283,u=d.clone().add(V(Math.cos(e)*.75,.1,Math.sin(e)*.75)).normalize(),s=new THREE.Vector3().crossVectors(u,V(Math.sin(e*3),.4,Math.cos(e*3))).normalize(),L=h*(.38+.14*r());b.card(p.clone().lerp(q,.35+.6*r()),u,s,L,L*.95,0,TW,V(u.x*.6,.7,u.z*.6).normalize());}
      p=q;d=d.clone().add(V((r()-.5)*.7,.25,(r()-.5)*.7)).normalize();}}
  return b.geo();}
function cherry(seed,H,W,pk){ // in bloom before the leaves: a low fork, a few long limbs that bend and divide, clouds of flowers with dark wood between them
  const r=mulberry(seed),b=new B(),bk=[.25,.185,.175],UV=[2.52,.02,.46,.95],T=[],y0=H*.20;b.tube(V(0,-1,0),V(.05,y0,-.04),H*.036,H*.029,bk,7);const n=6;
  for(let i=0;i<n;i++){const lead=i===n-1,a=i*1.2566+(r()-.5)*.7,o=V(Math.cos(a),0,Math.sin(a)),R=lead?W*.22:W*(.66+.26*r()),top=lead?H*.93:H*(.60+.26*r()),p=V(.05,y0-(i%3)*H*.02,-.04),m=p.clone().addScaledVector(o,R*.30),q=p.clone().addScaledVector(o,R*.66);m.y=y0+(top-y0)*.42;q.y=y0+(top-y0)*.80;m.x+=(r()-.5)*.4;m.z+=(r()-.5)*.4;const e=o.clone().multiplyScalar(R);e.y=top;
    b.tube(p,m,H*.019,H*.014,bk,5);b.tube(m,q,H*.014,H*.009,bk,4);b.tube(q,e,H*.009,H*.003,bk,3);T.push([e,.30+.07*r()]);T.push([q.clone().add(V((r()-.5)*.5,H*.05,(r()-.5)*.5)),.25]);
    for(const g of lead?[1]:[-1,1]){const c=a+g*(.55+.3*r()),l=W*(.34+.18*r()),s=g>0?m:q,t=s.clone().add(V(Math.cos(c)*l,H*(.05+.12*r())*(g>0?.5:1),Math.sin(c)*l));b.tube(s,t,H*.0085,H*.003,bk,3);T.push([t,.24+.08*r()]);}}
  for(const [c,q] of T)cloud(b,r,c,W*q,.46,8,UV,V(c.x/W,0,c.z/W),pk,1.12);return b.geo();}
// kinds of tree, one or two shapes of each. w: billboard half width, h: height, r: collision radius; d: crown that stays dense far away, f: needles, or -1 for a solid lump of rime that lets no light through
const WB=[.66,.655,.62],KIND={
  fir:[{g:()=>fir(1,15,2.7),w:3.7,h:16.4,r:.42,d:1,f:1},{g:()=>fir(2,11,2.4),w:3.3,h:12.2,r:.36,d:1,f:1}],
  spire:[{g:()=>fir(11,15,1.60,.26),r:.34,d:1,f:1},{g:()=>fir(12,11,1.35,.26),r:.30,d:1,f:1}],
  pine:[{g:()=>pine(13,14.5,3.3,.36,[1.05,1.04,.90]),r:.36,d:1,f:1},{g:()=>pine(14,11,2.6,.30,[1.02,1.03,.92]),r:.32,d:1,f:1}],
  arolla:[{g:()=>pine(15,11,2.7,.13,[.90,.98,.96],.8),r:.42,d:1,f:1}],
  larch:[{g:()=>larch(16,15,3.0),r:.38},{g:()=>larch(17,11,2.5),r:.32}],
  pale:[{g:()=>broad(3,13,1),w:5.6,h:14,r:.34},{g:()=>broad(4,11,1),w:5.2,h:12.5,r:.30}],
  oak:[{g:()=>broad(5,16,0),w:6.6,h:17,r:.42}],
  birch:[{g:()=>broad(18,13,1,WB,.64),r:.26}],
  aspen:[{g:()=>broad(19,14,1,WB,.56),r:.26},{g:()=>broad(20,10.5,1,WB,.60),r:.22}],
  mbirch:[{g:()=>shrub(21,6.6),r:.5},{g:()=>shrub(22,5.0),r:.45}],
  juhyo:[{g:()=>juhyo(6,6.2),w:3.1,h:6.8,r:1.2,f:-1},{g:()=>juhyo(7,4.6),w:2.4,h:5.1,r:.95,f:-1}],
  ever:[{g:()=>ever(8,9.5,3.5),w:5.2,h:11.6,r:.34,d:1},{g:()=>ever(9,7,3.1),w:4.6,h:8.8,r:.28,d:1}],
  grass:[{g:()=>tuft(10),w:2.9,h:2.55,r:-1}],
  cherry:[{g:()=>cherry(23,6.6,4.0,[1,1,1]),r:.30,d:1},{g:()=>cherry(24,5.6,3.3,[1,.93,.96]),r:.26,d:1}]},NM=10; // NM: shapes that one resort can have
function shape(k,i){const m=KIND[k][i];if(!m.geo){m.geo=m.g();const P=m.geo.attributes.position.array;let w=0,h=0;for(let j=0;j<P.length;j+=3){w=Math.max(w,Math.hypot(P[j],P[j+2]));h=Math.max(h,P[j+1]);}m.w??=w+.1;m.h??=h+.65;}return m;}
const NV=8,CH=192,CEDAR=[[2181,774,170],[-2420,-450,120],[-170,-20,230],[-1540,-1400,160],[2560,930,130]]; // planted cedar and pine stands
const TV=/*glsl*/`${COMMON}attribute vec4 aI;attribute vec4 aJ;varying vec3 vP,vN,vC;varying vec2 vU,vR;uniform float uLight,uFade;uniform mat4 uLVP;
// vR: rime; how far the tree has turned into its picture. Every tree has a distance of its own for that, and the picture counts in the same way, so the two fit together without holes
void main(){float c=cos(aI.w),s=sin(aI.w);mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c);vec3 p=R*(position*aJ.x)+aI.xyz;p.y+=position.x*aJ.x*(fract(aJ.y+.5)-.5)*2.5;/* silvergrass follows the slope */float sw=max(position.y-2.,0.);p.xz+=vec2(sin(uTime*1.3+aI.x),cos(uTime*1.1+aI.z))*sw*sw*.0009*(uv.x>0.?1.5:1.)*(1.-uLight);/* the shadows are kept and so stand still */
vP=p;vN=R*normal;vU=uv;vC=color*(.86+.28*aJ.z);vR=vec2(aJ.w,clamp((length(uCam-aI.xyz)-uFade+14.-9.*fract(aI.w*5.37+aJ.z*2.9))/5.,0.,1.));gl_Position=(uLight>.5?uLVP:projectionMatrix*viewMatrix)*vec4(p,1.);}`;
// how thick the silvergrass stands: the noise that terrain.js reads for the stubble, at the same place
let NO=null;const n1=(x,z,d)=>{const {data:D,width:n}=NO,u=x/d*n-.5,v=z/d*n-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,g=(p,q)=>D[((q&n-1)*n+(p&n-1))*4+1];return ((g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b)/255;},sward=(x,z)=>{NO||=U.tNoise.value.image;return n1(x,z,47)*.6+n1(x,z,11)*.4;};
export class Forest{
  constructor(rend,opt){
    this.opt=opt;this.rend=rend;this.tex=cardAtlas();const f0=shape('fir',0);this.models=Array.from({length:NM},()=>f0);this.chunks=new Map();this.group=new THREE.Group();this.shadowGroup=new THREE.Group();this.queue=[];{const o={samples:4,type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter};this.rtA=new THREE.WebGLRenderTarget(NV*256,NM*384,o);this.rtN=new THREE.WebGLRenderTarget(NV*256,NM*384,o);}
    this.lightVP=lightVP;
    const FR=/*glsl*/`${COMMON}${SURF}${LIGHT}varying vec3 vP,vN,vC;varying vec2 vU,vR;uniform sampler2D tCard;
    void main(){vec3 alb=vC;float a=1.;vec3 N=normalize(vN);float card=step(0.,vU.x);if(card>.5){vec4 t=texture2D(tCard,vU);a=t.a;a=clamp((a-.4)/max(fwidth(a),.001)+.5,0.,1.);
        // a card seen edge-on would show as a line: let it dissolve; relief from the picture breaks up the flat face
        vec3 dx=dFdx(vP),dy=dFdy(vP),g=cross(dx,dy);float gm=max(length(g),1e-9);g/=gm;a*=smoothstep(.03,.20,abs(dot(g,normalize(uCam-vP))));if(a<.05)discard;
        float h=dot(t.rgb,vec3(.33)),hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(dy,g),r2=cross(g,dx);float bf=.030*smoothstep(38.,6.,length(vP-uCam));N=normalize(N-clamp((hx*r1+hy*r2)/gm*bf,-.75,.75));
        float fir=step(vU.x,.1428)+step(.5715,vU.x)*step(vU.x,.7143);alb=mix(t.rgb*vC,vec3(.84,.88,.94)*(.35+.65*vC.r),vR.x*(fir>.5?.10+.30*smoothstep(.25,1.,vU.y):.42));}
      else{if(!gl_FrontFacing)N=-N;if(vC.r<.7&&vC.r>.06){float bk=texture2D(tNoise,vec2((vP.x+vP.z)*.9,vP.y*.16)).g;alb*=.55+.85*bk;}}
      float n=texture2D(tNoise,vP.xy*.13+vP.zz*.11).g;if(card<.5&&vC.r<.7&&vC.r>.06){float up=smoothstep(.15,.6,N.y+(n-.5)*.9);float wind=smoothstep(.35,.9,dot(N,vec3(-.8,.1,-.55))+(n-.5));alb=mix(alb*(.7+.6*n),vec3(.88,.91,.95),max(up,wind*.75));}
      if(fract(dot(floor(gl_FragCoord.xy),vec2(.7548,.5698)))<vR.y)discard;
      alb=thaw(alb,card>.5?vec3(.060,.085,.045):vec3(.13,.105,.085));vec3 c=lit(alb,N,vP,sunShadow(vP,N*2.),card>.5?.45:.12,card>.5?.92:.85);vec3 vv=normalize(vP-uCam);if(card>.5)c+=uSunCol*alb*pow(max(dot(vv,uSunDir),0.),6.)*.35;gl_FragColor=vec4(fog(c,vP),a);}`;
    const R=this.R=opt.near;this.uFade={value:R};
    this.near=this.models.map((m,i)=>{const N=opt.maxNear,g=new THREE.InstancedBufferGeometry();g.index=m.geo.index;for(const k in m.geo.attributes)g.setAttribute(k,m.geo.attributes[k]);const a=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4),b=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);a.setUsage(THREE.DynamicDrawUsage);b.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aI',a);g.setAttribute('aJ',b);g.instanceCount=0;
      const u={tCard:{value:this.tex},uFade:this.uFade,uLight:{value:0},uLVP:this.lightVP};const M=mat({vertexShader:TV,fragmentShader:FR,uniforms:u,vertexColors:true,side:THREE.DoubleSide,alphaToCoverage:true});const mesh=new THREE.Mesh(g,M);mesh.frustumCulled=false;mesh.renderOrder=1;this.group.add(mesh);
      const S=mat({vertexShader:TV,fragmentShader:'varying vec2 vU;uniform sampler2D tCard;void main(){if(vU.x>=0.&&texture2D(tCard,vU).a<.45)discard;gl_FragColor=vec4(1.);}',uniforms:{...u,uLight:{value:1}},vertexColors:true,side:THREE.DoubleSide,colorWrite:false});const sm=new THREE.Mesh(g,S);sm.frustumCulled=false;sm.userData.near=1;this.shadowGroup.add(sm);
      // the same tree once more, for the store of still shadows (shade.js), which picks its own trees
      const cg=new THREE.InstancedBufferGeometry();cg.index=m.geo.index;for(const k of['position','normal','uv','color'])if(m.geo.attributes[k])cg.setAttribute(k,m.geo.attributes[k]);const ca=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4).setUsage(THREE.DynamicDrawUsage),cb=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4).setUsage(THREE.DynamicDrawUsage);cg.setAttribute('aI',ca);cg.setAttribute('aJ',cb);cg.instanceCount=0;const cm=new THREE.Mesh(cg,S);cm.frustumCulled=false;cm.userData.cast=1;cm.visible=false;this.shadowGroup.add(cm);
      return {a,b,g,m,n:0,N,c:{a:ca,b:cb,g:cg,n:0}};});
    const q=new THREE.PlaneGeometry(1,1);this.quad=q;
    const BV=/*glsl*/`${COMMON}attribute vec4 aI;attribute vec4 aJ;varying vec3 vP;varying vec2 vU;varying vec4 vX,vW;varying vec2 vR;uniform float uLight,uFade,uFar;uniform mat4 uLVP;uniform vec4 uDim[${NM}];
    void main(){int k=int(aJ.y+.5);vec4 M=uDim[k];vec3 o=aI.xyz;vec3 to=uLight>.5?uSunDir:uCam-o;float dist=length(uCam-o);
      // where the trees end, each one shrinks away at a distance of its own. Thinning them out point by point drew rows of dots on the hillside
      float en=uFar*(.80+.20*fract(aI.w*7.13+aJ.z*3.71)),gr=1.-smoothstep(en-.09*uFar,en,dist);vec2 D=M.xy*aJ.x*gr;vR=vec2(D.x*.42,clamp((dist-uFade+14.-9.*fract(aI.w*5.37+aJ.z*2.9))/5.,0.,1.));vec2 f=normalize(to.xz+vec2(1e-5,0.));vec3 r=vec3(f.y,0.,-f.x);
      vec3 p=o+r*position.x*2.*D.x+vec3(0.,(position.y+.5)*D.y-.5*aJ.x,0.);vP=p;
      float ang=atan(f.x,f.y)-aI.w;float fr=fract(ang/6.2831853)*${NV}.;float i=mod(floor(fr+.5),${NV}.);vU=(vec2(i,float(k))+vec2(position.x+.5,position.y+.5)*.98+.01)/vec2(${NV}.,${NM}.);vX=vec4(f,aJ.z,dist);vW=vec4(aJ.w,position.y,M.zw);
      if(gr<=0.||(uLight<.5&&vR.y<=0.)||(uLight>.5&&dist<uFade-6.))p=vec3(0.,-1e5,0.);
      gl_Position=(uLight>.5?uLVP:projectionMatrix*viewMatrix)*vec4(p,1.);}`;
    const BF=/*glsl*/`${COMMON}${SURF}${LIGHT}varying vec3 vP;varying vec2 vU;varying vec4 vX,vW;varying vec2 vR;uniform sampler2D tAlb,tNor;
    void main(){vec4 t=texture2D(tAlb,vU);float lod=max(0.,log2(max(length(dFdx(vU*vec2(${NV*256}.,${NM*384}.))),1e-3)));float a=t.a*(1.+lod*vW.z);a=clamp((a-.38)/max(fwidth(a),.02)+.5,0.,1.);if(a<.06)discard;vec3 alb=t.rgb/max(t.a,.05)*(.86+.28*vX.z);vec4 nn=texture2D(tNor,vU);vec3 n=nn.xyz/max(nn.a,.05)*2.-1.;
      float d=vX.w;if(fract(dot(floor(gl_FragCoord.xy),vec2(.7548,.5698)))>=vR.y)discard;
      vec3 N=normalize(vec3(vX.y,0.,-vX.x)*n.x+vec3(0,1,0)*n.y+vec3(vX.x,0.,vX.y)*n.z);float fk=max(vW.w,0.),so=step(vW.w,-.5);alb*=1.-.22*fk;alb=mix(alb,vec3(.86,.89,.94),vW.x*mix(.42,.12,fk));alb=thaw(alb,mix(vec3(.060,.085,.045),vec3(.13,.10,.08),so));
      /* the light falls on the round tree and not on the flat picture that stands in its middle */float sh=d<200.?sunShadow(vP+N*vR.x,N*1.5):texture2D(tTS,guv(vP.xz)).r;vec3 c=lit(alb,N,vP,sh,mix(.4,.12,so),mix(.62+.38*(vW.y+.5),.85,so));vec3 vv=normalize(vP-uCam);c+=uSunCol*sh*alb*pow(max(dot(vv,uSunDir),0.),6.)*.3*(1.-so);gl_FragColor=vec4(fog(c,vP),a);}`;
    const bu={tAlb:{value:this.rtA.texture},tNor:{value:this.rtN.texture},uFade:this.uFade,uFar:{value:opt.far},uDim:{value:this.models.map(m=>new THREE.Vector4(m.w,m.h,.22,1))},uLight:{value:0},uLVP:this.lightVP};
    this.bm=mat({vertexShader:BV,fragmentShader:BF,uniforms:bu,alphaToCoverage:true,side:THREE.DoubleSide});
    this.bs=mat({vertexShader:BV,fragmentShader:'varying vec2 vU;uniform sampler2D tAlb;void main(){if(texture2D(tAlb,vU).a<.4)discard;gl_FragColor=vec4(1.);}',uniforms:{...bu,uLight:{value:1}},side:THREE.DoubleSide,colorWrite:false});
    this.last=new THREE.Vector3(1e9,0,0);this.ridge=new Ridge();
  }
  // the shapes that grow at this resort take the ten places; the pictures for the distance are drawn anew when they differ from the last ones
  plant(){const L=[];this.slot={};for(const k of this.fl.kinds){this.slot[k]=[];KIND[k].forEach((_,i)=>{this.slot[k].push(L.length);L.push(shape(k,i));});}this.count=L.length;while(L.length<NM)L.push(L[0]);
    if(L.length>NM)throw new Error('too many kinds of tree: '+this.fl.kinds);if(this.baked&&L.every((m,i)=>m===this.models[i]))return;this.models=L;
    L.forEach((m,i)=>{const n=this.near[i];if(n.m===m)return;n.m=m;for(const g of[n.g,n.c.g]){g.index=m.geo.index;for(const k of['position','normal','uv','color'])g.setAttribute(k,m.geo.attributes[k]);}});
    this.bm.uniforms.uDim.value.forEach((v,i)=>v.set(L[i].w,L[i].h,L[i].d?.22:.03,L[i].f||0));this.bake(this.rend);this.baked=true;}
  bake(r){
    const W=NV*256,H=NM*384;
    const sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(),old=r.getClearColor(new THREE.Color()),oa=r.getClearAlpha();
    const mk=n=>new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexColors:true,uniforms:{tCard:{value:this.tex},tNoise:U.tNoise,uR:{value:0}},vertexShader:'varying vec2 vU;varying vec3 vN,vC,vP;void main(){vU=uv;vN=mat3(viewMatrix)*mat3(modelMatrix)*normal;vC=color;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 vU;varying vec3 vN,vC,vP;uniform sampler2D tCard,tNoise;void main(){vec3 a=vC,N=normalize(vN);if(vU.x>=0.){vec4 t=texture2D(tCard,vU);if(t.a<.42)discard;a*=t.rgb;if(N.z<0.)N.z*=-.4;}else{if(N.z<0.)N=-N;float n=texture2D(tNoise,vP.xy*.13).g;if(vC.r<.7)a=mix(a,vec3(.88,.91,.95),smoothstep(.2,.65,N.y+(n-.5)*.9));}gl_FragColor=vec4(${n?'normalize(N)*.5+.5':'a'},1.);}`});
    const mats=this.bmats||=[mk(0),mk(1)],ac=r.autoClear,N=this.count*NV,ms=this.models.slice(0,this.count).map(m=>new THREE.Mesh(m.geo));r.setClearColor(0,0);r.autoClear=false;
    [this.rtA,this.rtN].forEach((rt,k)=>{r.setRenderTarget(rt);rt.scissorTest=false;rt.viewport.set(0,0,W,H);r.setRenderTarget(rt);r.clear();let q=0;ms.forEach((me,j)=>{const m=this.models[j];me.material=mats[k];sc.clear();sc.add(me);for(let i=0;i<NV;i++){const a=i/NV*Math.PI*2;cam.left=-m.w;cam.right=m.w;cam.bottom=-.5;cam.top=m.h-.5;cam.near=1;cam.far=60;cam.position.set(Math.sin(a)*30,0,Math.cos(a)*30);cam.lookAt(0,0,0);cam.updateProjectionMatrix();rt.viewport.set(i*256,j*384,256,384);r.setRenderTarget(rt);const last=++q===N;rt.hold=!last;rt.texture.generateMipmaps=last;r.render(sc,cam);}});rt.viewport.set(0,0,W,H);});
    r.setRenderTarget(null);r.setClearColor(old,oa);r.autoClear=ac;
  }
  setWorld(w,ob){this.clear();this.ridge.reset();this.w=w;this.key=w.meta.key;this.low=!!w.meta.marble;this.fl=flora(this.key,this.low);this.plant();this.extra=new Map();this.cherries=null;if(this.fl.cherry)this.orchard(w,ob||{obb:[],pyl:[]});}
  // short rows of cherry trees round the lowest stations (or houses, where there is no lift), clear of runs, roads, cables and walls
  orchard(w,{obb,pyl}){let h=7;for(const c of this.key)h=h*31+c.charCodeAt(0)|0;const r=mulberry(h),S=[],P=[],at=w.meta.lifts.length?w.meta.lifts.map(l=>{const a=l.pts[0],b=l.pts[l.pts.length-1];return w.H0(a[0],a[1])<w.H0(b[0],b[1])?a:b;}):w.meta.buildings.map(b=>[b[0],b[1]]);
    for(const p of at.map(a=>[a[0],a[1],w.H0(a[0],a[1])]).sort((a,b)=>a[2]-b[2])){if(S.length>5)break;if(w.inside(p[0],p[1],60)&&S.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>220))S.push(p);}
    const ok=(x,z)=>{if(!w.inside(x,z,20)||w.SD(x,z)>-5||w.R(0,x,z)>.08||w.R(1,x,z)>.05)return false;if(w.liftClear&&w.liftClear[Math.round((z+w.hz)/w.cell)*w.nx+Math.round((x+w.hx)/w.cell)]<8)return false;if(Math.abs(w.H0(x+3,z)-w.H0(x-3,z))>2.6||Math.abs(w.H0(x,z+3)-w.H0(x,z-3))>2.6)return false;
      for(const o of obb){const a=x-o[0],b=z-o[1];if(Math.abs(a*o[4]-b*o[5])<o[2]+3.4&&Math.abs(a*o[5]+b*o[4])<o[3]+3.4)return false;}for(const p of pyl)if(Math.hypot(p[0]-x,p[1]-z)<p[2]+4)return false;return P.every(q=>Math.hypot(q[0]-x,q[1]-z)>5);};
    for(const s of S){let n=0;for(let t=0;t<40&&n<9;t++){const a=r()*6.283,R=16+62*r(),d=r()*6.283,m=3+(r()*3|0),v=r()<.7?0:1;for(let i=0;i<m;i++){const x=s[0]+Math.cos(a)*R+Math.cos(d)*7.2*i+(r()-.5)*1.4,z=s[1]+Math.sin(a)*R+Math.sin(d)*7.2*i+(r()-.5)*1.4,q=[x,z,.78+.42*r(),v,r()*6.283,r()];if(ok(x,z)){P.push(q);n++;}}}}
    this.cherries=P;for(const q of P){const k=Math.floor(q[0]/CH)+','+Math.floor(q[1]/CH);let a=this.extra.get(k);if(!a)this.extra.set(k,a=[]);a.push(q);}}
  clear(){for(const c of this.chunks.values()){if(c.mesh){this.group.remove(c.mesh);this.shadowGroup.remove(c.sm);c.geo.dispose();}}this.chunks.clear();this.queue=[];this.last.set(1e9,0,0);}
  gen(cx,cz){ // deterministic scatter; the same list drives rendering and collisions
    const w=this.w,st=this.opt.step*(this.key==='yangming'?.85:1),n=Math.round(CH/st),r=mulberry((cx*73856093)^(cz*19349663)),I=[],J=[],g=[0,0,0];let lo=1e9,hi=-1e9,top=-1e9;const F=this.fl,S=this.slot,ex=this.extra.get(cx+','+cz),[t0,t1]=w.meta.treeline,ss=THREE.MathUtils.smoothstep,ym=this.key==='yangming';
    if(ex)for(const q of ex){const y=w.H0(q[0],q[1]);I.push(q[0],y,q[1],q[4]);J.push(q[2],S.cherry[q[3]],q[5],.02);lo=Math.min(lo,y);hi=Math.max(hi,y);top=Math.max(top,y+12*q[2]);}
    for(let a=0;a<n;a++)for(let b=0;b<n;b++){const x=(cx+(a+r())/n)*CH,z=(cz+(b+r())/n)*CH,q=r(),ty=r(),sc=r(),ro=r(),hu=r();if(!w.inside(x,z,8))continue;const td=w.M(0,x,z);const gr=ym?w.M(1,x,z):0,grass=ym&&q>td*1.05;/* silvergrass grows in wide patches, the same ones that show through the snow (terrain.js); tall and close where the photo shows much of it, thin on the pasture that is grazed short */const gn=grass&&q<=td*1.05+gr*.85?sward(x,z):0,pt=ss(gn,.545-.13*gr,.60-.13*gr);if(grass?q>td*1.05+gr*.85*Math.min(1,pt*3):(q>td*1.05||td<.05))continue;if(w.SD(x,z)>(ym&&!grass?-3.4:-2.2))continue;if(ym&&w.R(3,x,z)>(grass?.10+.32*hu:.14))continue;
if(ex&&ex.some(q=>Math.hypot(q[0]-x,q[1]-z)<4.5))continue;
      const y=w.H0(x,z),con=Math.min(F.max,Math.max(F.min,w.M(1,x,z)))*(1-F.top*ss(y,t0-220,t0)),up=ss(y,F.z0,F.z1);let k,kd,s=.62+.72*sc,rime=THREE.MathUtils.clamp((y-(t0-250))/350,0,1)*.8;
      if(ym){if(grass){k=S.grass[0];s=(.62+.42*pt+.34*sc)*(.72+.28*ss(gr,.35,.75))*(1-.22*ss(y,860,1080));rime=.10+.25*hu;}else{const cd=CEDAR.some(c=>Math.hypot(x-c[0],z-c[1])<c[2]);kd=ty<(cd?.6:.05)?'fir':'ever';k=S[kd][kd==='fir'?(sc>.5?0:1):hu>.42?0:1];s=(.72+.55*sc)*(kd==='fir'?.72:1)*(1-.34*ss(y,820,1080));rime=.04+.34*ss(y,500,1050)+.10*hu;}}
      else if(F.juhyo&&y>1360){const f=THREE.MathUtils.clamp((y-1360)/130,0,1);if(ty<f){k=S.juhyo[sc>.5?0:1];s=.7+.65*hu;}else{k=ty<.9?S.fir[0]:S.pale[1];rime=.9;}}
      else{const nd=ty<con;kd=nd?pick(F.con,up,ty/con):pick(F.leaf,up,(ty-con)/(1-con));const L=S[kd];k=L[L.length<2?0:nd?(sc>.45?0:1):kd==='ever'?(hu>.40?0:1):hu>.55?1:0];if(!nd&&this.low){/* evergreen forest of the warm lower valley */s*=.86;rime=.05+.30*ss(y,300,1700)+.10*hu;}}
      s*=F.s;s*=1-.45*ss(y,t0-150,t1);{const a=w.liftClear?w.liftClear[Math.round((z+w.hz)/w.cell)*w.nx+Math.round((x+w.hx)/w.cell)]:99;if(a<99&&(a<3||this.models[k].h*s*1.04>a))continue;}let yaw=ro*6.283,kk=k;if(grass){/* its long side lies up and down the hill; how steep that is rides along as the fraction of the number of the shape, which everybody rounds */const gx=(w.H0(x+1.5,z)-w.H0(x-1.5,z))/3,gz=(w.H0(x,z+1.5)-w.H0(x,z-1.5))/3,fl=ro<.5,ji=(ro*2%1-.5)*1.1;yaw=Math.atan2(-gz,gx)+ji+(fl?3.1416:0);kk=k+Math.min(.45,Math.hypot(gx,gz)*Math.cos(ji)*.4)*(fl?-1:1);}
      I.push(x,y,z,yaw);J.push(s,kk,hu,rime);if(y+this.models[k].h*s>top)top=y+this.models[k].h*s;if(y<lo)lo=y;if(y>hi)hi=y;}
    return {I:new Float32Array(I),J:new Float32Array(J),n:I.length/4,lo,hi,top,cx,cz,hid:false};
  }
  get(cx,cz){const k=cx+','+cz;let c=this.chunks.get(k);if(!c){c=this.gen(cx,cz);this.chunks.set(k,c);if(c.n){const g=c.geo=new THREE.InstancedBufferGeometry();g.index=this.quad.index;g.setAttribute('position',this.quad.attributes.position);g.setAttribute('aI',new THREE.InstancedBufferAttribute(c.I,4));g.setAttribute('aJ',new THREE.InstancedBufferAttribute(c.J,4));g.instanceCount=c.n;
      g.boundingSphere=new THREE.Sphere(new THREE.Vector3((cx+.5)*CH,(c.lo+c.hi)/2+8,(cz+.5)*CH),Math.hypot(CH*.72,(c.hi-c.lo)/2+10));c.mesh=new THREE.Mesh(g,this.bm);c.sm=new THREE.Mesh(g,this.bs);c.sm.frustumCulled=false;c.mesh.renderOrder=2+Math.round(Math.hypot(cx-(this.ccx??cx),cz-(this.ccz??cz)));this.group.add(c.mesh);this.shadowGroup.add(c.sm);}}return c;}
  update(cam,budget=5){
    const w=this.w;if(!w)return;const F=this.reach||this.opt.far,cx=Math.floor(cam.x/CH),cz=Math.floor(cam.z/CH),R=Math.ceil(F/CH);
    if(this.ccx!==cx||this.ccz!==cz||this.last.x>1e8){this.ccx=cx;this.ccz=cz;this.queue=[];for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++){const d=Math.hypot(a,b);if(d*CH<F+CH&&!this.chunks.has((cx+a)+','+(cz+b))&&Math.abs((cx+a+.5)*CH)<w.hx+CH&&Math.abs((cz+b+.5)*CH)<w.hz+CH)this.queue.push([d,cx+a,cz+b]);}this.queue.sort((p,q)=>q[0]-p[0]);
      for(const [k,c] of this.chunks){const d=Math.hypot(c.cx-cx,c.cz-cz)*CH;if(d>F*1.35){if(c.mesh){this.group.remove(c.mesh);this.shadowGroup.remove(c.sm);c.geo.dispose();}this.chunks.delete(k);}else if(c.mesh){c.near=d<F+CH;c.mesh.visible=c.near&&!c.hid;c.mesh.renderOrder=2+Math.round(d/CH);}}}
    const t=performance.now();while(this.queue.length&&performance.now()-t<budget){const q=this.queue.pop();this.get(q[1],q[2]);}
    {const g=this.ridge,ok=g.step(w,cam);if(g.jump||ok)for(const c of this.chunks.values())if(c.mesh){c.hid=ok&&g.hides((c.cx+.5)*CH,(c.cz+.5)*CH,CH*.7072+3,c.top);c.mesh.visible=c.near!==false&&!c.hid;}}
    for(const c of this.chunks.values())if(c.sm){const d=Math.hypot((c.cx+.5)*CH-cam.x,(c.cz+.5)*CH-cam.z);c.sm.visible=d<300;}
    if(this.last.distanceTo(cam)>5){this.last.copy(cam);const N=this.near,L=[];for(const m of N)m.n=0;const r=this.R+8,r2=r*r;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const c=this.get(cx+a,cz+b);for(let i=0;i<c.n;i++){const k=i*4,dx=c.I[k]-cam.x,dz=c.I[k+2]-cam.z,d=dx*dx+dz*dz;if(d<=r2)L.push([d,c,k]);}}/* near ones first: they hide others, and if there are too many the far ones are left out */L.sort((p,q)=>p[0]-q[0]);for(const [,c,k] of L){const m=N[Math.round(c.J[k+1])];if(m.n>=m.N)continue;const A=m.a.array,B=m.b.array,o=m.n++*4;for(let i=0;i<4;i++){A[o+i]=c.I[k+i];B[o+i]=c.J[k+i];}}for(const m of N){m.g.instanceCount=m.n;m.a.needsUpdate=m.b.needsUpdate=true;}}
  }
  hit(x,z,y,rad){const cx=Math.floor(x/CH),cz=Math.floor(z/CH);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(a<0&&x-cx*CH>3||a>0&&(cx+1)*CH-x>3||b<0&&z-cz*CH>3||b>0&&(cz+1)*CH-z>3)continue;const c=this.get(cx+a,cz+b);for(let i=0;i<c.n;i++){const k=i*4,dx=c.I[k]-x,dz=c.I[k+2]-z;if(Math.abs(dx)>3||Math.abs(dz)>3)continue;const m=this.models[Math.round(c.J[k+1])];if(m.r<0)continue;const R=m.r*c.J[k]+rad;if(dx*dx+dz*dz<R*R&&y<c.I[k+1]+m.h*c.J[k])return [c.I[k],c.I[k+2],R];}}return null;}
  get mats(){return [this.bm,this.bs];}
  // nothing beyond r metres is worth growing (heavy snow); 0 = the usual distance
  limit(r){if((this.reach||0)===r)return;this.reach=r;this.bm.uniforms.uFar.value=this.bs.uniforms.uFar.value=r||this.opt.far;this.ccx=null;}
  // trees whose shadow falls into one of the strips R ([x0,y0,x1,y1] in metres across the light), no more than 115 m up or down the ray from c
  cast(S,c,R){for(const m of this.near)m.c.n=0;const {x:X,y:Y,s}=S,k0=c.dot(s),cx=Math.floor(c.x/CH),cz=Math.floor(c.z/CH);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const q=this.get(cx+a,cz+b),{I,J}=q;for(let i=0,k=0;i<q.n;i++,k+=4){const x=I[k],y=I[k+1],z=I[k+2],kd=Math.round(J[k+1]),m=this.models[kd],h=J[k],lx=x*X.x+y*X.y+z*X.z,w=(m.w*1.1+.3)*h;
        let hit=false;for(const r of R){if(lx+w<r[0]||lx-w>r[2])continue;const ly=x*Y.x+y*Y.y+z*Y.z;if(ly-w-.5*h<=r[3]&&ly+w+m.h*h*Y.y>=r[1]){hit=true;break;}}if(!hit||Math.abs(x*s.x+y*s.y+z*s.z-k0)>115)continue;
        const n=this.near[kd],o=n.c;if(o.n>=n.N)continue;const e=o.n++*4,A=o.a.array,B=o.b.array;A[e]=x;A[e+1]=y;A[e+2]=z;A[e+3]=I[k+3];B[e]=J[k];B[e+1]=J[k+1];B[e+2]=J[k+2];B[e+3]=J[k+3];}}
    for(const {c:o} of this.near){o.g.instanceCount=o.n;o.a.needsUpdate=o.b.needsUpdate=true;}}
  // which trees the next shadow map gets: the picked ones, or all that are near the camera and the flat ones beyond
  shadowPass(cast){for(const m of this.shadowGroup.children){m.userData.v=m.visible;m.visible=cast?!!m.userData.cast:!m.userData.cast&&m.visible;}}
  shadowEnd(){for(const m of this.shadowGroup.children)m.visible=m.userData.v;}
}
