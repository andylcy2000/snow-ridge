// Hand-built landmarks of 合歡山, modelled after photographs: the ruined lift station, 松雪樓, the visitor centre, 滑雪山莊, the 武嶺 sign and the smaller markers.
// Local axes: +x along the building, +z out of its front, y up from the levelled pad.
import * as THREE from 'three';
import {COMMON,SURF,LIGHT,mat} from './glsl.js';
import {MB,objMat,objShadow,paneMat,slim,cells} from './props.js';
import {galleries} from './gallery.js';
import {Herd} from './buffalo.js';
import {taroko,TNAMES} from './taroko-marks.js';
import {zao,prepare,ZNAMES} from './zao-marks.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const NAMES={ruin:'纜車站遺址',songxue:'松雪樓',visitor:'遊客中心',lodge:'滑雪山莊',wuling:'武嶺牌樓',npstone:'太魯閣國家公園碑',st_xyk:'小油坑服務站',st_qtg:'擎天崗服務站',st_lsk:'冷水坑服務站',st_ezp:'二子坪服務站',gate:'金包里城門',vor:'大屯山助航站',bridge:'菁山吊橋',...TNAMES,...ZNAMES};
const GLASS=[.10,.13,.17],CONC=[.50,.49,.46],BRICK=[.40,.155,.10],RUST=[.34,.125,.065],STONE=[.30,.28,.26],WOOD=[.33,.125,.07],GREY=[.36,.39,.41];
const FT='"Kaiti TC","DFKai-SB","BiauKai","KaiTi",serif',GO='"Microsoft JhengHei","Noto Sans TC","Yu Gothic",sans-serif';
export function landmarks(w,bld,lifts){
  const L=w.meta.landmarks;if(!L)return;const b=new MB(),gl=new MB(),signs=[],halls=[];
  for(const m of L)if(m.k.startsWith('zao_'))prepare(m,w,lifts?.st.find(s=>s.o.own)?.M.elements[13]??w.H0(m.x,m.z));
  for(const m of L){
    // a rock gallery stands on the road as it is now, level across and leaning along with it; it needs a wall of rock behind it
    if(m.k==='tg_halftunnel'){const c=Math.cos(m.a),s=Math.sin(m.a),at=(x,z)=>w.ground(m.x+c*x+s*z,m.z-s*x+c*z),e=x=>(at(x,-2.5)+at(x,0)+at(x,2.5))/3,A=e(-m.w*.4),B=e(m.w*.4);m.y0=(A+B)/2;m.r=(B-A)/.8;if(Math.max(at(-9,-14),at(0,-14),at(9,-14))<m.y0+8)continue;}
    // stand on the highest snow around the footprint so nothing is half buried
    const c0=Math.cos(m.a),s0=Math.sin(m.a);let g=m.y0??w.H0(m.x,m.z);if(m.y0===undefined&&!['post','tower','reflector','bridge'].includes(m.k)){const p0=g;for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){const u=i*m.w/8,v=j*m.d/8;g=Math.max(g,w.seen(m.x+u*c0+v*s0,m.z-u*s0+v*c0));}g=Math.min(g,p0+(m.k==='ruin'?.45:1.5));}m.y=g;const M=new THREE.Matrix4().makeRotationY(m.a).setPosition(m.x,g,m.z).multiply(new THREE.Matrix4().makeRotationZ(m.r?Math.atan(m.r/m.w):0)),c=Math.cos(m.a),s=Math.sin(m.a);
    const P=(x,y,z)=>V(x,y,z).applyMatrix4(M),box=(x,y,z,W,H,D,col,e=0,sn=0)=>b.box(x,y,z,W,H,D,col,e,sn,M),rod=(p,q,r,col,k=6,sn=0)=>b.cyl(P(...p),P(...q),r,r,col,k,0,sn);
    const quad=(p,q,r,t,col,sn=0)=>b.quad(P(...p),P(...q),P(...r),P(...t),col,0,sn),SPAN=['deck','tg_cimu','tg_moonbridge','tg_footbridge','tg_shakadang'].includes(m.k)&&m.y0!==undefined,solid=SPAN?()=>{}:(x,z,hw,hd)=>{const q=P(x,0,z);bld.obb.push([q.x,q.z,hw,hd,c,s]);};
    // text panel: centre, width, height in metres; painted in centimetres; ry turns it about the vertical
    const sign=(x,y,z,W,H,draw,ry=0,cut=0)=>signs.push({cut,p:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,q])=>P(x+Math.cos(ry)*a*W/2,y+q*H/2,z-Math.sin(ry)*a*W/2)),n:V(Math.sin(ry),0,Math.cos(ry)).transformDirection(M),W,H,draw});
    // hipped or gabled roof over a W x D plan with its eaves at y; snow lies on the slopes
    const roof=(x,y,z,W,D,rh,hip,col,over=.8,sn=.75)=>{const X=W/2+over,Z=D/2+over,R=Math.max(.1,X-hip),t=.28;for(const q of[-1,1]){quad([x-X,y,z+q*Z],[x+X,y,z+q*Z],[x+R,y+rh,z],[x-R,y+rh,z],col,sn);quad([x-X,y-t,z+q*Z],[x+X,y-t,z+q*Z],[x+X,y,z+q*Z],[x-X,y,z+q*Z],col,0);b.tri(P(x+q*X,y,z-Z),P(x+q*X,y,z+Z),P(x+q*R,y+rh,z),hip>.2?col:WOOD,0,hip>.2?sn:0);quad([x+q*X,y-t,z-Z],[x+q*X,y-t,z+Z],[x+q*X,y,z+Z],[x+q*X,y,z-Z],col,0);}quad([x-X,y-t,z-Z],[x+X,y-t,z-Z],[x+X,y-t,z+Z],[x-X,y-t,z+Z],col,0);rod([x-R,y+rh+.05,z],[x+R,y+rh+.05,z],.14,col,6,.6);};
    const row=(x0,x1,n,y,z,W,H,e=.5)=>{const FR=[.56,.57,.57],f=z+Math.sign(z)*.05;for(let i=0;i<n;i++){const X=x0+(x1-x0)*(n>1?i/(n-1):.5);box(X,y,z,W,H,.12,GLASS,e*(((i*7+n*3)%5)/4),0);
      for(const q of[-1,1]){box(X,y+q*H/2,f,W+.12,.08,.14,FR);box(X+q*W/2,y,f,.08,H,.14,FR);}const m=Math.max(2,Math.round(W/.95));for(let k=1;k<m;k++)box(X-W/2+W*k/m,y,f-Math.sign(z)*.02,.05,H,.12,FR);box(X,y-H/2-.07,f+Math.sign(z)*.05,W+.24,.07,.26,FR,0,.9);}};
    if(m.k==='deck'&&m.y0!==undefined){ // road bridge of concrete: girder, piers of the abutments, parapets with a rail; the snow on it is the run
      const X=m.w/2,HW=m.d/2;box(0,-.62,0,2*X,1.2,m.d+.7,CONC,0,1);box(0,-1.75,0,2*X,1.3,m.d*.55,CONC);const n=Math.max(3,Math.round(m.w/3));for(const q of[-1,1]){box(0,.18,q*(HW+.2),2*X,.42,.36,CONC,0,.7);box(0,1.02,q*(HW+.2),2*X,.12,.14,[.42,.10,.07],0,.6);for(let i=0;i<=n;i++)box(-X+2*X*i/n,.62,q*(HW+.2),.22,.86,.24,CONC,0,.6);box(q*(X+.4),-5,0,2.2,9.6,m.d+1.4,STONE,0,-.38);}
      if(m.w>90)box(0,-14,0,2.6,24,m.d*.5,CONC);
    }else if(m.k.startsWith('zao_'))zao(m,{bld,b,G:gl,M,P,box,rod,quad,solid,sign,w,g,FT,GO});
    else if(m.k.startsWith('tg_'))taroko(m,{halls,ground:(x,z)=>w.ground(x,z),b,P,box,rod,quad,solid,sign,roof,row,V,w,g,FT,GO});
    else if(m.k==='songxue'){
      const F=-1,W=42,D=16,W1=[.40,.45,.48],TR=[.62,.66,.68],TEAL=[.16,.50,.47],RF=[.20,.22,.24]; // the front looks east, to 奇萊
      box(0,.6,0,W+1,6.2,D+1,STONE,0,-.38);box(0,6.6,0,W,6,D,W1);box(-13,5,11,14,8.4,8,W1);roof(-13,9.4,11,14,8,2.6,3,RF);
      for(const y of[3.75,6.75,9.6])box(0,y,F*(D/2+.75),W+1,.26,2.1,TR,0,.3);
      for(const y of[4.45,7.45])box(0,y,F*(D/2+1.75),W,.95,.07,TEAL);
      for(let i=0;i<=10;i++)box(-W/2+W*i/10,6.7,F*(D/2+.85),.34,5.8,1.9,TR);row(-W/2+2.1,W/2-2.1,10,5.35,F*(D/2+.05),2.7,2.1,.9);row(-W/2+2.1,W/2-2.1,10,8.3,F*(D/2+.05),2.7,2.0,.9);row(-W/2+2.1,W/2-2.1,9,5.3,-F*(D/2+.05),2,1.7);row(-W/2+2.1,W/2-2.1,9,8.3,-F*(D/2+.05),2,1.7);
      row(-17,-6,4,2,F*(D/2+.55),2.2,1.9,.9);row(9,19,4,2,F*(D/2+.55),2.2,1.9,.9);
      roof(0,9.75,0,W,D,2.6,7,RF,1.5);box(0,11.5,0,W-12,2.5,D-7,W1);row(-13,13,9,11.7,F*((D-7)/2+.05),2,1.2,.8);row(-13,13,9,11.7,-F*((D-7)/2+.05),2,1.2);roof(0,12.8,0,W-12,D-7,3.0,6,RF,1.2);
      // stone porch with the red name board
      box(1,1.7,F*(D/2+4),14,3.4,.7,STONE,0,-.38);for(const q of[-6,8])box(q,1.7,F*(D/2+2.3),.7,3.4,4,STONE,0,-.38);box(1,1.5,F*(D/2+4.02),6.4,2.8,.8,[.55,.40,.16],.9);roof(1,3.5,F*(D/2+2.4),14,4.2,1.5,.1,RF,.7);
      for(let i=0;i<4;i++)box(1,.1+i*-.02+(.45-i*.15),F*(D/2+4.9+i*.4),9,.3,.42,CONC,0,.6);
      sign(-4,1.95,F*(D/2+4.42),.95,2.7,(x,w,h)=>{x.fillStyle='#b3171c';x.fillRect(0,0,w,h);x.fillStyle='#f3cf55';x.font=`700 74px ${FT}`;[...'松雪樓'].forEach((t,i)=>x.fillText(t,w/2,h*(.2+.3*i)));},Math.PI);
      solid(0,0,W/2+.6,D/2+.6);solid(-13,11,7.2,4.2);solid(1,F*(D/2+2.4),7.4,2.2);
    }else if(m.k==='visitor'){
      const W=50,D=9.6,CR=[.66,.55,.36],RF=[.42,.45,.47];
      box(0,-1.1,0,W,4,D+.1,CR);box(0,2.15,0,W-.1,2.5,D,WOOD,0,-.3);roof(0,3.45,0,W,D,2.9,.1,RF,.9,.6);for(let i=0;i<14;i++){const x=-W/2+2.2+i*(W-4.4)/13;if(Math.abs(x)<6.4)continue;box(x,2.05,D/2+.04,2.3,1.35,.1,GLASS,.7);box(x,2.05,D/2+.09,.09,1.35,.08,WOOD);box(x,2.05,-D/2-.04,2.3,1.2,.1,GLASS,.4);}
      // gabled entrance in the middle of the front
      const z=D/2+2.2,Z=D/2+4.45,G=[[-6,0],[6,0],[6,3.5],[0,8.2],[-6,3.5]];box(-5.95,1.75,z,.2,3.5,4.5,WOOD,0,-.3);box(5.95,1.75,z,.2,3.5,4.5,WOOD,0,-.3);b.quad(P(-6,-.8,Z),P(6,-.8,Z),P(6,3.5,Z),P(-6,3.5,Z),WOOD,0,-.3);b.tri(P(-6,3.5,Z),P(6,3.5,Z),P(0,8.2,Z),WOOD,0,-.3);box(0,.05,Z+.02,12.1,1.5,.1,CR);
      for(const q of[-1,1]){quad([q*6.8,2.85,Z+.7],[0,8.45,Z+.7],[0,8.45,-1],[q*6.8,2.85,-1],RF,.6);rod([q*6.8,2.8,Z+.7],[0,8.4,Z+.7],.17,[.20,.09,.06]);}
      box(0,1.45,Z+.08,3,2.9,.1,[.05,.06,.07],.55);for(const q of[-1.5,0,1.5])box(q,1.45,Z+.14,.12,2.9,.1,[.16,.08,.05]);for(const q of[-3.3,3.3]){box(q,1.9,Z+.06,2.6,1.9,.1,GLASS,.8);box(q,1.9,Z+.12,.1,1.9,.08,[.16,.08,.05]);}
      sign(0,5.05,Z+.09,6.6,2.1,(x,w,h)=>{x.fillStyle='#5b2a1c';x.fillRect(0,0,w,h);x.fillStyle='#e9e6dc';x.font=`700 88px ${FT}`;x.fillText('合 歡 山',w/2,h*.29);x.font=`700 84px ${FT}`;x.fillText('遊客服務中心',w/2,h*.74);});
      // cream block and stairs at the road end, rear wing up the bank
      box(W/2+3,1.4,.4,6,5.2,D+1.5,CR,0,.5);box(W/2+6.05,1.5,1,.1,2.2,1.6,GLASS,.6);for(let i=0;i<6;i++)box(W/2+3,-.1-i*.22,D/2+1.6+i*.5,6,.3,.55,[.42,.18,.12],0,.4);
      const y=w.H0(P(-12,0,-13).x,P(-12,0,-13).z)-g;box(-12,y+1,-13,34,5.4,8,[.46,.42,.36]);roof(-12,y+3.8,-13,34,8,2.2,.1,RF,.7,.6);row(-26,2,9,y+2.4,-8.95,1.8,1.2);
      solid(0,0,W/2+.4,D/2+.4);solid(0,z,6.2,2.5);solid(W/2+3,.4,3.2,D/2+1);solid(-12,-13,17.3,4.3);
    }else if(m.k==='lodge'){
      const W=36,D=11,CR=[.58,.53,.44],RF=[.27,.29,.31];box(0,.4,0,W,3.6,D,STONE,0,-.38);box(0,3.7,0,W-.2,3.2,D-.2,CR);for(const y of[2.25,5.2])box(0,y,0,W+.1,.22,D+.1,WOOD);row(-W/2+2,W/2-2,10,1.2,-D/2-.04,1.9,1.3,.8);row(-W/2+2,W/2-2,10,3.9,-D/2+.06,1.9,1.4,.8);row(-W/2+2,W/2-2,10,3.9,D/2-.06,1.9,1.4,.5);roof(0,5.3,0,W,D,3.4,.1,RF,1.1);box(5,1.1,-D/2-1.6,4,2.6,3.2,STONE,0,-.38);roof(5,2.5,-D/2-1.6,4,3.4,1.2,.1,RF,.5);box(5,.9,-D/2-3.25,1.8,2.2,.1,[.10,.07,.05],.8);
      sign(-4,2.75,-D/2-.12,4.6,.95,(x,w,h)=>{x.fillStyle='#4a2517';x.fillRect(0,0,w,h);x.fillStyle='#f1ead6';x.font=`700 74px ${FT}`;x.fillText('滑 雪 山 莊',w/2,h*.54);},Math.PI);solid(0,0,W/2+.4,D/2+.4);solid(5,-D/2-1.6,2.2,1.9);
    }else if(m.k==='ruin'){
      // roofless brick hall about 11 x 10 m around a rusted drive tower with its horizontal bull wheel; the roof trusses have come down on top
      const X=5.4,Z=4.9,T=.36;box(0,-.65,0,2*X+1,1.5,2*Z+1,CONC,0,.8);
      const wall=(x,z,L,h,al)=>{al?box(x,h/2+.1,z,L,h,T,BRICK,0,-.45):box(x,h/2+.1,z,T,h,L,BRICK,0,-.45);const n=Math.max(2,Math.round(L/.55));for(let i=0;i<n;i++){const o=(i/(n-1)-.5)*(L-.5),q=.12+.42*(((i*37+Math.round(L*13))%11)/11);al?box(x+o,h+.1+q/2,z,.5,q,T*.9,BRICK,0,-.45):box(x,h+.1+q/2,z+o,T*.9,q,.5,BRICK,0,-.45);}solid(x,z,al?L/2:T/2,al?T/2:L/2);};
      wall(-3.9,-Z,3,2.7,1);wall(-.4,-Z,2,.9,1);wall(3.1,-Z,4.6,2.4,1);wall(-X,-3,3.8,2.6,0);wall(-X,.2,1.4,1.0,0);wall(-X,3.3,3.2,2.1,0);wall(X,-3.2,3.4,1.6,0);wall(X,2.6,4.6,2.5,0);wall(-3.8,Z,3.2,1.5,1);wall(4.2,Z,2.4,2.2,1);
      for(const [x,z,h] of[[-X,-Z,3.4],[X,-Z,3.2],[-X,Z,3.3],[X,Z,2.6],[0,-Z,3.1],[-2.2,Z,3.0],[2.9,Z,3.2]])box(x,h/2,z,.42,h,.42,CONC,0,.2);
      box(-2.7,3.25,-Z,5.6,.34,.42,CONC,0,.5);box(-X,3.2,-1.6,.42,.34,6.6,CONC,0,.5);rod([-2.2,3.05,Z],[2.7,2.75,Z],.2,CONC,4,.4);b.cyl(P(2.6,0,-1.8),P(3.5,4.7,-2.5),.34,.30,CONC,4);
      const H=3.5,leg=[[-1.15,-1.15],[1.15,-1.15],[1.15,1.15],[-1.15,1.15]],at=(i,f)=>{const [x,z]=leg[i%4];return [x*(1-.52*f)-.4,.1+H*f,z*(1-.52*f)];};
      for(let i=0;i<4;i++){rod(at(i,0),at(i,1),.075,RUST);for(let k=0;k<4;k++){rod(at(i,k/4),at(i+1,(k+1)/4),.032,RUST,4);rod(at(i+1,k/4),at(i,(k+1)/4),.032,RUST,4);rod(at(i,(k+1)/4),at(i+1,(k+1)/4),.036,RUST,4);}}
      for(const z of[-.32,.32]){box(.6,H+.62,z,9.4,.10,.24,RUST,0,.4);box(.6,H+.42,z,9.4,.42,.05,RUST);box(.6,H+.20,z,9.4,.10,.24,RUST);}for(let i=0;i<9;i++)box(-3.6+i*1.05,H+.42,0,.07,.36,.6,RUST);
      const wy=H-.28,wx=1.5,R=1.75,N=32;for(let i=0;i<N;i++){const a=i/N*6.2832,q=(i+1)/N*6.2832;for(const [r,y,t] of[[R,0,.085],[R-.16,.10,.05],[R-.16,-.10,.05]])rod([wx+Math.cos(a)*r,wy+y,Math.sin(a)*r],[wx+Math.cos(q)*r,wy+y,Math.sin(q)*r],t,RUST,5);}for(let i=0;i<8;i++){const a=i/8*6.2832+.2;rod([wx,wy,0],[wx+Math.cos(a)*(R-.1),wy,Math.sin(a)*(R-.1)],.055,RUST,5);}rod([wx,wy-.35,0],[wx,H+.7,0],.17,RUST,10);rod([wx,.1,-.1],[wx,wy-.3,0],.06,RUST,5);
      const truss=(p,q,dn)=>{const A=V(...p),B=V(...q),n=9,f=(t,o)=>{const u=A.clone().lerp(B,t);return [u.x,u.y-o*dn,u.z+o*.15];};rod(f(0,0),f(1,0),.045,RUST,4,.3);rod(f(0,1),f(1,1),.045,RUST,4);for(let i=0;i<n;i++){rod(f(i/n,i&1),f((i+1)/n,(i+1)&1),.024,RUST,4);}};
      truss([-X,3.6,-3.4],[X,5.3,-2.4],.5);truss([-X,3.5,1.2],[X-.3,4.9,2.4],.5);truss([-X+.4,3.4,Z-.4],[1.2,4.7,-1],.45);truss([X-.2,2.7,Z-.5],[2.2,5.0,-Z+.4],.45);
      for(const [p,q,d] of[[[-1.2,3.5,.5],[-5.1,2.7,3.4],.7],[[1.6,4.1,0],[5.2,2.5,1.4],.9],[[1.2,4.1,.3],[2.8,.3,4.6],.3],[[-.4,3.6,-.5],[-2,3.2,-4.7],.5],[[2.9,3.3,.9],[4.8,.2,3.6],.4]])for(let i=0,l=p;i<8;i++){const t=(i+1)/8,o=[0,1,2].map(k=>p[k]+(q[k]-p[k])*t);o[1]-=d*4*t*(1-t);rod(l,o,.018,[.12,.09,.08],4);l=o;}
      for(const [p,q] of[[[-4.6,.25,2.2],[-1.6,.35,4.1]],[[3.2,.2,3.4],[4.9,1.7,-.4]],[[-4.9,.2,-3.8],[-2.3,2.6,-4.6]]])rod(p,q,.11,[.24,.17,.11],4,.6);for(let i=0;i<22;i++)box(((i*53)%97/97-.5)*9.4,.2,((i*31)%89/89-.5)*8.4,.3+.2*(i%3),.18,.26,i%4?BRICK:CONC,0,.3);
      solid(-.4,0,1.05,1.05);
    }else if(m.k==='wuling'){
      // brick-paved viewing deck beside the pass, railings on the three outer sides, the tiled sign in the middle
      const X=m.w/2,Z=m.d/2,PV=[.40,.25,.20];box(0,-2.3,0,m.w,5,m.d,CONC);box(0,.23,0,m.w-.3,.06,m.d-.3,PV,0,.65);const rail=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.round(l/1.7);for(let i=0;i<=n;i++){const x=p[0]+(q[0]-p[0])*i/n,z=p[1]+(q[1]-p[1])*i/n;rod([x,.2,z],[x,1.35,z],.045,GREY);}for(const y of[.55,.92,1.32])rod([p[0],y,p[1]],[q[0],y,q[1]],y>1.2?.045:.025,[.60,.62,.63],6,.4);};rail([-X+.2,Z*.2],[-X+.2,-Z+.2]);rail([-X+.2,-Z+.2],[X-.2,-Z+.2]);rail([X-.2,-Z+.2],[X-.2,Z*.2]);
      solid(-X+.2,-Z*.4,.12,Z*.6);solid(X-.2,-Z*.4,.12,Z*.6);solid(0,-Z+.2,X,.12);
      const z0=-1.2,PK=[.47,.27,.25],TILE=[.46,.10,.055];box(0,.52,z0,4.4,.62,1.7,[.30,.20,.14],0,-.3);box(0,.87,z0,4.7,.10,2,[.36,.24,.16],0,.55);for(const q of[-1.45,1.45])rod([q,.8,z0],[q,3.75,z0],.21,PK,14);box(0,2.18,z0,2.6,1.55,.16,[.70,.71,.72]);
      const art=(x,w,h)=>{x.fillStyle='#c9cbcc';x.fillRect(0,0,w,h);x.strokeStyle='#8d9296';for(let i=0;i<16;i++){x.lineWidth=.6+(i%3);x.globalAlpha=.30;x.beginPath();x.moveTo((i*53)%260,0);x.bezierCurveTo((i*91)%260,h*.3,(i*37)%260,h*.7,(i*71)%260,h);x.stroke();}x.globalAlpha=1;for(const [y,t] of[[0,26],[h-26,26]]){x.fillStyle='#1c6b62';x.fillRect(0,y,w,t);x.fillStyle='#e0b32a';for(const [a,q] of[[.5,64],[.16,30],[.84,30]]){x.beginPath();x.moveTo(w*a-q,y+13);x.lineTo(w*a-q+14,y+3);x.lineTo(w*a+q-14,y+3);x.lineTo(w*a+q,y+13);x.lineTo(w*a+q-14,y+23);x.lineTo(w*a-q+14,y+23);x.fill();}x.fillStyle='#b5342a';x.fillRect(w*.33-5,y,10,t);x.fillRect(w*.67-5,y,10,t);}
        x.fillStyle='#14161a';x.font=`700 82px ${FT}`;x.fillText('嶺',w*.29,h*.45);x.fillText('武',w*.71,h*.45);x.font=`700 23px ${FT}`;x.fillText('尺 公 3 2 7 5 高 標',w/2,h*.755);};
      sign(0,2.18,z0+.09,2.6,1.75,art);sign(0,2.18,z0-.09,2.6,1.75,art,Math.PI);
      // tiled roof: hips swept up at the corners, round tiles down the slopes, a heavy ridge
      box(0,3.55,z0,3.9,.24,.5,[.10,.36,.33]);box(0,3.78,z0,4.3,.2,.9,[.55,.16,.10]);const A=2.75,B=1.25,y0=3.92,rh=.92,K=9,ed=u=>y0+.34*Math.pow(Math.abs(u),4);for(const q of[-1,1]){for(let i=0;i<K;i++){const u0=i/K*2-1,u1=(i+1)/K*2-1;quad([u0*A,ed(u0),z0+q*B],[u1*A,ed(u1),z0+q*B],[u1*A*.74,y0+rh,z0],[u0*A*.74,y0+rh,z0],TILE,.35);}for(let i=0;i<=16;i++){const u=i/8-1;rod([u*A,ed(u)+.05,z0+q*(B+.03)],[u*A*.74,y0+rh+.03,z0+q*.05],.075,TILE,7,.45);}b.tri(P(q*A,ed(1),z0-B),P(q*A,ed(1),z0+B),P(q*A*.74,y0+rh,z0),TILE,0,.3);rod([q*A,ed(1)+.05,z0-B],[q*A*.74,y0+rh,z0],.1,TILE,6,.3);rod([q*A,ed(1)+.05,z0+B],[q*A*.74,y0+rh,z0],.1,TILE,6,.3);rod([q*A*.70,y0+rh+.1,z0],[q*A*.86,y0+rh+.42,z0],.12,TILE,8,.3);}
      rod([-A*.74,y0+rh+.08,z0],[A*.74,y0+rh+.08,z0],.16,TILE,8,.6);solid(0,z0,2.3,.95);
    }else if(m.k==='forestpark'){
      box(0,.35,0,7.2,1.1,1.5,STONE,0,-.38);const TB=[.27,.12,.07];for(const [x0,x1,xt,h,z] of[[-3.3,.4,-1.7,2.2,.06],[-2,2.6,.4,3.2,0],[.4,3,1.9,2.1,.06]]){for(const d of[-.11,.11])b.tri(P(x0,.9,z+d),P(x1,.9,z+d),P(xt,.9+h,z+d),TB,0,-.3);quad([x0,.9,z-.11],[x0,.9,z+.11],[xt,.9+h,z+.11],[xt,.9+h,z-.11],TB,.4);quad([x1,.9,z-.11],[x1,.9,z+.11],[xt,.9+h,z+.11],[xt,.9+h,z-.11],TB,.4);}box(3.3,1.4,0,.9,2.6,.9,STONE,0,-.38);
      sign(.1,1.62,.19,3.3,1.15,(x,w,h)=>{x.fillStyle='#5a2c1b';x.fillRect(0,0,w,h);x.fillStyle='#f0ede4';x.font=`700 62px ${FT}`;x.fillText('合歡山',w/2,h*.33);x.font=`700 30px ${GO}`;x.fillText('國家森林遊樂區',w/2,h*.78);});solid(0,0,3.8,.8);
    }else if(m.k==='npstone'){
      box(0,.2,0,5,.7,1.6,STONE,0,-.38);box(0,1.35,0,2.9,1.6,.3,[.20,.20,.19],0,.4);for(const q of[-1.9,1.9])for(let i=0;i<4;i++)box(q+.05*(i%2),.75+i*.42,0,1-.13*i,.4,.9-.1*i,STONE,0,-.38);sign(0,1.38,.17,2.7,1.35,(x,w,h)=>{x.fillStyle='#34352f';x.fillRect(0,0,w,h);x.fillStyle='#e3b32c';x.font=`700 60px ${FT}`;x.fillText('太魯閣',w/2,h*.30);x.fillText('國家公園',w/2,h*.72);});solid(0,0,2.5,.7);
    }else if(m.k==='post'){
      for(const q of[-.62,.62])rod([q,-.4,0],[q,1.75,0],.07,[.30,.20,.13]);box(0,1.35,0,1.75,.72,.07,[.33,.21,.13],0,.2);const art=(x,w,h)=>{x.fillStyle='#53331f';x.fillRect(0,0,w,h);x.fillStyle='#f4f0e2';x.font=`700 30px ${FT}`;x.fillText(m.t[0],w/2,h*.33);x.font=`700 20px ${GO}`;x.fillText('標高 '+m.t[1]+' 公尺',w/2,h*.76);};sign(0,1.35,.05,1.7,.66,art);sign(0,1.35,-.05,1.7,.66,art,Math.PI);solid(0,0,.8,.12);
    }else if(m.k.startsWith('st_')){
      // national park service stations: low stone-clad halls with a wide dark roof and a covered porch
      const W=Math.max(m.w,11),D=Math.max(m.d,8),RF=[.23,.25,.26],CR=[.60,.56,.48];box(0,-.6,0,W,3.2,D,STONE,0,-.38);box(0,2.05,0,W-.1,2.5,D-.1,CR);row(-W/2+1.8,W/2-1.8,Math.max(3,Math.round(W/3)),2.0,D/2-.02,1.9,1.5,.8);row(-W/2+1.8,W/2-1.8,Math.max(3,Math.round(W/3)),2.0,-D/2+.02,1.9,1.4,.5);roof(0,3.3,0,W,D,2.7,2.5,RF,1.4);
      for(const q of[-3.2,-1.1,1.1,3.2])box(q,1.3,D/2+2.7,.34,3.2,.34,WOOD);box(0,-.35,D/2+1.6,8,1,3.4,CONC,0,.6);roof(0,2.95,D/2+1.7,7.4,2.6,1.3,.1,RF,.6);box(0,1.2,D/2+.06,2.4,2.3,.1,[.06,.07,.08],.8);
      const n={st_xyk:'小油坑遊客服務站',st_qtg:'擎天崗遊客服務站',st_lsk:'冷水坑遊客服務站',st_ezp:'二子坪遊客服務站'}[m.k];sign(0,2.62,D/2+3.02,5.6,.62,(x,w,h)=>{x.fillStyle='#4b2c1c';x.fillRect(0,0,w,h);x.fillStyle='#f2ecd9';x.font=`700 46px ${FT}`;x.fillText(n,w/2,h*.54);});solid(0,0,W/2+.4,D/2+.4);for(const q of[-3.2,3.2])solid(q,D/2+2.7,.35,.35);
    }else if(m.k==='bunker'){
      // concrete pillbox of the 1950s: a drum with firing slits
      b.cyl(P(0,-1.2,0),P(0,1.9,0),2.5,2.4,CONC,14,0,.2);b.cyl(P(0,1.9,0),P(0,2.25,0),2.7,2.6,CONC,14,0,.9);for(let i=0;i<5;i++){const a=i*1.2566;box(Math.sin(a)*2.32,1.25,Math.cos(a)*2.32,.75,.3,.75,[.03,.03,.03]);}solid(0,0,2.4,2.4);
    }else if(m.k==='gate'){
      // 金包里大路城門: low rubble wall with an arched passage across the old fish trail
      for(const q of[-1,1]){box(q*2.45,1.15,0,2.5,3.5,1.7,STONE,0,-.38);box(q*4.7,.55,0,2.2,2.2,1.4,STONE,0,-.38);solid(q*3.5,0,2.25,.9);}for(let i=0;i<9;i++){const a0=i/9*Math.PI,a1=(i+1)/9*Math.PI,x=Math.cos((a0+a1)/2)*1.32,y=1.75+Math.sin((a0+a1)/2)*1.05;box(x,y+.32,0,.62,.62,1.74,STONE,0,-.38);}box(0,3.35,0,7.6,.55,1.9,STONE,0,.7);
      sign(0,3.36,.97,2.6,.46,(x,w,h)=>{x.fillStyle='#6c6a62';x.fillRect(0,0,w,h);x.fillStyle='#2a1a12';x.font=`700 34px ${FT}`;x.fillText('金 包 里 大 路',w/2,h*.54);});
    }else if(m.k==='shrine'){
      box(0,.7,0,2.4,2.2,2,STONE,0,-.38);roof(0,1.85,0,2.4,2,.8,.1,[.42,.16,.10],.4);box(0,.8,1.01,1,1.2,.06,[.10,.03,.02],.8);sign(0,1.62,1.06,1.2,.32,(x,w,h)=>{x.fillStyle='#8d1c18';x.fillRect(0,0,w,h);x.fillStyle='#f1cf62';x.font=`700 24px ${FT}`;x.fillText('嶺 頭 喦',w/2,h*.55);});solid(0,0,1.4,1.2);
    }else if(m.k==='reflector'){
      // the two billboard-like microwave reflectors that mark the top of 面天山
      const TW=[.72,.73,.74];box(0,6.4,0,9.6,8.2,.22,[.80,.81,.80]);for(let i=0;i<5;i++)rod([-4.6+i*2.3,-.8,-.5],[-4.6+i*2.3,10.4,-.3],.11,TW);for(const y of[2.5,4.6,6.7,8.8,10.3])rod([-4.8,y,-.4],[4.8,y,-.4],.09,TW);for(const q of[-4.4,0,4.4]){rod([q,-.8,-5],[q,8.6,-.5],.12,TW);rod([q,2.4,-3.2],[q,2.4,-.5],.07,TW);}solid(0,-.3,4.9,.6);
    }else if(m.k==='vor'){
      // air navigation station on 大屯山: white drum building under a wide disc with a cone in the middle
      b.cyl(P(0,-1.5,0),P(0,4.2,0),6.2,6.2,[.74,.75,.75],24,0,.2);for(let i=0;i<12;i++){const a=i/12*6.283;box(Math.sin(a)*6.12,2.2,Math.cos(a)*6.12,.9,1.2,.9,GLASS,.6);}b.cyl(P(0,4.2,0),P(0,4.7,0),12,12,[.66,.67,.67],32,0,.8);b.cyl(P(0,4.7,0),P(0,9.4,0),2.3,.5,[.84,.84,.83],16,0,.1);for(let i=0;i<24;i++){const a=i/24*6.283;rod([Math.sin(a)*9.5,4.7,Math.cos(a)*9.5],[Math.sin(a)*9.5,5.9,Math.cos(a)*9.5],.16,[.8,.2,.12]);}solid(0,0,5.6,5.6);
    }else if(m.k==='deck'){
      const X=m.w/2,Z=m.d/2,BR=[.36,.25,.17];box(0,-1.1,0,m.w,2.4,m.d,BR,0,.3);for(let i=0;i<=8;i++){const x=-X+m.w*i/8;rod([x,.1,Z-.15],[x,1.25,Z-.15],.055,BR);}for(const y of[.65,1.22])rod([-X,y,Z-.15],[X,y,Z-.15],.05,BR,6,.6);for(const q of[-1,1]){for(const y of[.65,1.22])rod([q*X,y,Z-.15],[q*X,y,0],.05,BR,6,.6);}solid(0,Z-.15,X,.12);
    }else if(m.k==='bridge'){
      // 菁山吊橋: red towers, black cables, brown planks, 42 m; the snow of the trail lies level with the deck, so you ski between the towers
      const RD=[.52,.055,.04],BK=[.05,.05,.05],X=21,Q=3.4,yy=(x,z)=>{const q=P(x,0,z);return w.H0(q.x,q.z)-g;};for(const e of[-1,1])for(const s of[-1,1]){const y=yy(e*X,s*Q);box(e*X,y+3.6,s*Q,.6,8.6,.6,RD,0,.2);solid(e*X,s*Q,.42,.42);const A=[e*X,y+7.7,s*Q];rod(A,[e*(X+11),yy(e*(X+11),s*Q)+.2,s*Q],.07,BK);}
      for(const e of[-1,1]){const y=(yy(e*X,Q)+yy(e*X,-Q))/2;box(e*X,y+7.7,0,.55,.7,2*Q+.6,RD,0,.7);box(e*X,y+6.3,0,.35,.3,2*Q,RD);}
      const N=16,ya=[yy(-X,0),yy(X,0)],f=(i,s)=>{const t=i/N,x=-X+2*X*t;return [x,ya[0]+(ya[1]-ya[0])*t+7.6-5.9*4*t*(1-t),s*Q];};for(const s of[-1,1])for(let i=0;i<N;i++){rod(f(i,s),f(i+1,s),.075,BK);const p=f(i,s),yb=yy(p[0],s*Q);if(i)rod(p,[p[0],yb+.1,s*Q],.03,BK,4);const h0=[p[0],yb+1.15,s*Q],q=f(i+1,s),h1=[q[0],yy(q[0],s*Q)+1.15,s*Q];rod(h0,h1,.05,[.34,.22,.14]);}
      sign(-X-.02,(yy(-X,Q)+yy(-X,-Q))/2+7.7,0,2.6,.62,(x,w,h)=>{x.fillStyle='#8f1410';x.fillRect(0,0,w,h);x.fillStyle='#fff3da';x.font=`700 44px ${FT}`;x.fillText('菁 山 吊 橋',w/2,h*.55);},-Math.PI/2);
    }else if(m.k==='pavilion'){
      const RF=[.30,.20,.15];box(0,-.5,0,6,1.1,6,STONE,0,.7);for(const a of[-1,1])for(const c of[-1,1]){rod([a*2.4,0,c*2.4],[a*2.4,3,c*2.4],.17,WOOD,10);solid(a*2.4,c*2.4,.25,.25);}for(const s of[-1,1])box(s*2.3,.55,0,.5,.14,4,WOOD,0,.4);const Z=3.6;for(let i=0;i<4;i++){const q=[[-1,-1],[1,-1],[1,1],[-1,1]],A=q[i],B=q[(i+1)%4];b.tri(P(A[0]*Z,2.9,A[1]*Z),P(B[0]*Z,2.9,B[1]*Z),P(0,5,0),RF,0,.8);}rod([0,4.9,0],[0,5.6,0],.14,RF);
    }else if(m.k==='tower'){
      const H=22,q=(i,f)=>{const [x,z]=[[-1.4,-1.4],[1.4,-1.4],[1.4,1.4],[-1.4,1.4]][i%4];return [x*(1-.62*f),H*f-.3,z*(1-.62*f)];};for(let i=0;i<4;i++)for(let k=0;k<11;k++){const col=k%4<2?[.62,.10,.07]:[.80,.81,.82];rod(q(i,k/11),q(i,(k+1)/11),.07,col,5);rod(q(i,k/11),q(i+1,(k+1)/11),.03,col,4);rod(q(i,(k+1)/11),q(i+1,(k+1)/11),.03,col,4);}for(const [y,a] of[[15,.3],[17.5,2.4]])b.cyl(P(Math.cos(a)*.9,y,Math.sin(a)*.9),P(Math.cos(a)*1.25,y,Math.sin(a)*1.25),.75,.85,[.82,.83,.84],16);rod([0,H-.4,0],[0,H+3,0],.05,[.8,.8,.8]);box(3.6,1.2,0,3.2,3,2.8,CONC,0,.7);solid(0,0,1.5,1.5);solid(3.6,0,1.7,1.5);
    }
  }
  if(w.meta.lakes){
    // post-and-rail fence along the meadow loop of 擎天崗, and the water buffalo that graze there
    const WD=[.20,.15,.11],c=w.meta.courses.find(c=>c.name==='擎天崗環狀步道');if(c)for(const s of[-1,1]){let l=null;for(let i=1;i<c.pts.length-1;i++){const a=c.pts[i-1],q=c.pts[i+1],n=Math.hypot(q[0]-a[0],q[1]-a[1])||1,ux=-(q[1]-a[1])/n*s,uz=(q[0]-a[0])/n*s;let o=7;while(o<22&&w.SD(c.pts[i][0]+ux*o,c.pts[i][1]+uz*o)>-1.6)o+=.5;const x=c.pts[i][0]+ux*o,z=c.pts[i][1]+uz*o;if(o>=22||(l&&Math.hypot(x-l[0],z-l[1])>30)){l=null;continue;}for(let k=0;l&&k<4;k++){const X=l[0]+(x-l[0])*k/4,Z=l[1]+(z-l[1])*k/4,X1=l[0]+(x-l[0])*(k+1)/4,Z1=l[1]+(z-l[1])*(k+1)/4,y=w.seen(X,Z),y1=w.seen(X1,Z1);b.box(X,y+.55,Z,.15,1.5,.15,WD,0,.6);for(const h of[.55,1.02])b.cyl(V(X,y+h,Z),V(X1,y1+h,Z1),.055,.055,WD,5,0,.6);}
      if(l){const L=Math.hypot(x-l[0],z-l[1]);if(L<40)bld.obb.push([(x+l[0])/2,(z+l[1])/2,L/2,.12,(x-l[0])/L,-(z-l[1])/L]);}l=[x,z];}}
    if(c){const at=(t,s,o)=>{const i=Math.max(1,Math.min(c.pts.length-2,Math.round(t*c.pts.length))),a=c.pts[i-1],q=c.pts[i+1],n=Math.hypot(q[0]-a[0],q[1]-a[1])||1;return [c.pts[i][0]-(q[1]-a[1])/n*s*o,c.pts[i][1]+(q[0]-a[0])/n*s*o];},solids=bld.obb.slice();
      bld.herd=new Herd(w,[[.2,1,19],[.22,1,25],[.27,1,21],[.45,-1,20],[.48,-1,26],[.62,1,22],[.66,1,28],[.78,-1,19],[.84,-1,25],[.36,1,27]].map(q=>at(...q)),(x,z)=>w.inside(x,z,10)&&w.SD(x,z)<-3.4&&w.M(0,x,z)<.55&&!solids.some(([cx,cz,W,D,co,si])=>{const dx=x-cx,dz=z-cz;return Math.abs(dx*co-dz*si)<W+2&&Math.abs(dx*si+dz*co)<D+2;}));bld.group.add(bld.herd.mesh);bld.live.add(bld.herd.shadow);}
  }
  const geos=b.p.length?cells(slim(b.geo())):[];{const m=objMat(.12),s=objShadow();for(const g of geos){bld.group.add(new THREE.Mesh(g,m));bld.shadow.add(new THREE.Mesh(g,s));}}
  galleries(halls,(q,s)=>{bld.group.add(q);if(s)bld.shadow.add(s);});
  // all painted boards share one texture
  const C=512,R=256,cv=document.createElement('canvas');const COL=signs.length>16?4:2;cv.width=C*COL;cv.height=R*Math.ceil(signs.length/COL);const x=cv.getContext('2d'),p=[],n=[],u=[],I=[];
  signs.forEach((q,i)=>{const X=(i%COL)*C,Y=Math.floor(i/COL)*R,w=q.W*100,h=q.H*100;x.save();x.beginPath();x.rect(X,Y,C,R);x.clip();x.setTransform(C/w,0,0,R/h,X,Y);x.textAlign='center';x.textBaseline='middle';q.draw(x,w,h);x.restore();const e=1.5,k=p.length/3;q.p.forEach((v,j)=>{p.push(v.x,v.y,v.z);n.push(q.n.x,q.n.y,q.n.z);u.push((X+(j===1||j===2?C-e:e))/cv.width,1-(Y+(j>1?e:R-e))/cv.height);});I.push(k,k+1,k+2,k,k+2,k+3);});
  const t=new THREE.CanvasTexture(cv);t.anisotropy=8;t.colorSpace=THREE.SRGBColorSpace;const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));G.setIndex(I);
  const q=new THREE.Mesh(G,mat({uniforms:{tT:{value:t}},side:THREE.DoubleSide,vertexShader:'varying vec2 vU;varying vec3 vP,vN;void main(){vU=uv;vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:`${COMMON}${SURF}${LIGHT}varying vec2 vU;varying vec3 vP,vN;uniform sampler2D tT;void main(){vec3 N=normalize(vN),t;vec4 s=texture2D(tT,vU);if(s.a<.5)discard;t=s.rgb;gl_FragColor=vec4(fog(lit(t*.85,N,vP,sunShadow(vP,N),.2,1.)+t*uNight*.35,vP),1.);}`}));q.frustumCulled=false;bld.group.add(q);
  if(gl.p.length){const y=L[0].y,g=gl.geo(),q=new THREE.Mesh(g,paneMat([y+3.35,y+4.3],y+5.75));q.layers.set(1);q.renderOrder=6;bld.group.add(q);geos.push(g);}
  bld.free=()=>{for(const g of geos)g.dispose();G.dispose();t.dispose();};
}
