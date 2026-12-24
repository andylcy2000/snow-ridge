// Gate racing: soft cloth panels between two elastic poles, dyed blue lines on the snow, safety nets, start and finish.
import {Tr,Nm} from './i18n.js';
import * as THREE from 'three';
import {MB,objMat,objShadow,lightVP} from './props.js';
import {mat,COMMON,SURF,LIGHT} from './glsl.js';
import {at,project} from './path.js';
const cl=(x,a,b)=>x<a?a:x>b?b:x,MAXG=160,LANE=6;
export const HEATS=[{n:Tr('平行大回轉 藍道'),d:Tr('左側藍色旗門,對手在紅道同時出發'),c:'pgs',lane:0},{n:Tr('平行大回轉 紅道'),d:Tr('右側紅色旗門,對手在藍道同時出發'),c:'pgs',lane:1},{n:Tr('大回轉 GS'),d:Tr('單人計時,紅藍旗門交替,彎比較大'),c:'gs',lane:0}];
const VS=/*glsl*/`${COMMON}attribute vec4 aG;attribute vec3 aC;varying vec3 vP,vN,vC;varying vec2 vU;varying float vK;uniform vec4 uB[${MAXG}];uniform float uLight;uniform mat4 uLVP;
// aG: gate, height above the snow, cloth (0 pole edge .. 1 middle), pole length
void main(){vec4 B=uB[int(aG.x+.5)];float L=length(B.xy),h=aG.y;vec3 p=position,n=normal;vec2 D=L>1e-4?B.xy/L:vec2(1.,0.);
 // the poles bend in an arc and keep their length
 float k=L*1.15/1.8,x=k>.001?(1.-cos(k*h))/k:0.,y=k>.001?sin(k*h)/k:h;p.y+=y-h;p.xz+=D*x;
 float fl=(sin(uTime*7.3+aG.x*2.1+position.x*3.+h*5.)*.55+sin(uTime*11.7+aG.x*1.3-h*7.)*.45)*(.018+.10*min(1.,B.z));p+=n*fl*aG.z;p.xz+=D*L*.10*aG.z*sin(uTime*18.+h*4.)*min(1.,B.z);
 vP=p;vN=n;vC=aC;vU=uv;vK=aG.z<0.?1.:0.;gl_Position=(uLight>.5?uLVP:projectionMatrix*viewMatrix)*vec4(p,1.);}`;
const FS=/*glsl*/`${COMMON}${SURF}${LIGHT}varying vec3 vP,vN,vC;varying vec2 vU;varying float vK;
void main(){vec3 N=normalize(cross(dFdx(vP),dFdy(vP)));vec3 V=normalize(uCam-vP);if(dot(N,V)<0.)N=-N;vec3 a=vC;float cloth=step(0.,vU.x);
 if(cloth>.5){float hem=max(step(vU.y,.06),step(.94,vU.y));a*=1.-.18*hem;float d=length(uCam-vP);float w=sin(vU.x*420.)*sin(vU.y*300.);a*=1.+.07*w*smoothstep(8.,2.,d);vec2 q=(vU-vec2(.5,.52))*vec2(1.7,1.);float band=step(abs(q.y+q.x*.25),.085);a=mix(a,vec3(.86),band*step(abs(q.x),.62));}
 else{float s=step(.5,fract(vU.y*2.2));a=mix(a,a*.75,s*.3);}
 vec3 c=lit(a,N,vP,sunShadow(vP,N*.5),cloth>.5?.35:.1,1.);c+=cloth*a*uSunCol*max(dot(-N,uSunDir),0.)*.35*sunShadow(vP,N*.5);gl_FragColor=vec4(fog(c,vP),1.);}`;
const NF=/*glsl*/`${COMMON}${SURF}${LIGHT}varying vec3 vP,vC;varying vec2 vU;
void main(){vec2 g=vU/.055;vec2 w=fwidth(g),l=abs(fract(g)-.5);float px=max(w.x,w.y);float a=max(smoothstep(.5-.09-w.x,.5-.03,l.x),smoothstep(.5-.09-w.y,.5-.03,l.y));a=mix(a,.34,smoothstep(.25,.9,px));float edge=max(step(vU.y,.05),step(1.83,vU.y));a=max(a,edge);float dth=fract(dot(floor(gl_FragCoord.xy),vec2(.7548,.5698)));if(a<dth)discard;vec3 c=lit(vC,vec3(0.,1.,0.),vP,sunShadow(vP,vec3(0.,1.,0.)),.6,.9);gl_FragColor=vec4(fog(c,vP),1.);}`;
const BLUE=[.035,.13,.62],RED=[.70,.045,.05];
export class Race{
  // two race courses that share a slope cannot be set at the same time: `want` is the one that is set
  constructor(w,want){this.w=w;const RC=w.meta.courses.filter(c=>c.race),near=(a,b)=>a.pts.some(p=>project(b,p[0],p[1])[2]<32);want||=RC.find(c=>c.race==='pgs')||RC[0];this.off=new Set(RC.filter(c=>c!==want&&near(c,want)));this.g=new THREE.Group();this.sh=new THREE.Group();this.B=Array.from({length:MAXG},()=>new THREE.Vector4());this.V=this.B.map(()=>[0,0]);this.gates=[];this.tr=[];
    for(const c of RC){if(this.off.has(c))continue;if(c.race==='pgs')this.pgs(c);else if(c.race==='gs')this.gs(c);}this.mesh();}
  // lanes: {c, col, G:[{s,q,side}], F: finish s, off}
  lane(c,col,off,G,A,F){const L={c,col,off,A,F,G:[]};for(const [s,side,cc] of G){const q=off+side*A,[x,z,ux,uz]=at(c,s,q),inn=[uz*side,-ux*side];/* unit vector from the turning pole toward the middle of the lane */L.G.push({id:this.gates.length,s,q,side,x,z,inn,u:[ux,uz],col:cc??col,wide:c.race==='pgs'});this.gates.push(L.G[L.G.length-1]);}this.tr.push(L);return L;}
  pgs(c){const n=28,F=c.L-16,s0=25,st=(F-12-s0)/(n-1);[-LANE,LANE].forEach((off,k)=>{const G=[];for(let i=0;i<n;i++)G.push([s0+i*st,i%2?-1:1]);this.lane(c,k,off,G,1.05,F);});}
  gs(c){const F=c.L-18,G=[];let s=32,i=0;while(s<F-14){G.push([s,i%2?-1:1,i%2]);s+=30+4*Math.sin(i*1.7);i++;}this.lane(c,0,0,G,2.3,F);}
  track(c,lane){const l=this.tr.filter(t=>t.c===c);return l[Math.min(lane,l.length-1)];}
  // ideal line: outside every turning pole, easing from one to the next
  path(L,s){const G=L.G,P=g=>L.off+g.side*(L.A+.62);if(s<=G[0].s){const t=cl(s/G[0].s,0,1);return L.off+(P(G[0])-L.off)*(1-Math.cos(Math.PI*t))/2;}for(let i=1;i<G.length;i++)if(s<=G[i].s){const t=(s-G[i-1].s)/(G[i].s-G[i-1].s),a=P(G[i-1]),b=P(G[i]);return a+(b-a)*(1-Math.cos(Math.PI*t))/2;}const g=G[G.length-1],t=cl((s-g.s)/Math.max(1,L.F-g.s),0,1);return P(g)+(L.off-P(g))*(1-Math.cos(Math.PI*t))/2;}
  xz(L,s,q){return at(L.c,s,q);}
  start(L){const [x,z,ux,uz]=at(L.c,3,L.off);return [x,z,Math.atan2(ux,uz),0];}
  mesh(){const w=this.w,p=[],n=[],u=[],g=[],c=[],ix=[],V=(x,y,z)=>new THREE.Vector3(x,y,z),b=new MB(),N={p:[],c:[],u:[],i:[]};
    const push=(q,nn,uv,gg,cc)=>{p.push(q.x,q.y,q.z);n.push(nn.x,nn.y,nn.z);u.push(...uv);g.push(...gg);c.push(...cc);return p.length/3-1;};
    for(const G of this.gates){const W=G.wide?1.15:.80,Ha=G.wide?.78:1.78,Hb=1.78,col=G.col?RED:BLUE,y0=w.seen(G.x,G.z),ex=G.x+G.inn[0]*W,ez=G.z+G.inn[1]*W,y1=w.seen(ex,ez),nn=V(-G.inn[1],0,G.inn[0]);G.ex=ex;G.ez=ez;
      for(const [x,z,y,H] of[[G.x,G.z,y0,Ha],[ex,ez,y1,Hb]]){const S=8,R=6;for(let j=0;j<=S;j++)for(let i=0;i<=R;i++){const a=i/R*6.2832,h=H*j/S,d=V(Math.cos(a),0,Math.sin(a)),k=push(V(x+d.x*.0165,y+h,z+d.z*.0165),d,[-1,h],[G.id,h,-1e-3,H],col);if(j<S&&i<R)ix.push(k,k+R+1,k+1,k+1,k+R+1,k+R+2);}
        // hinge collar at the snow
        b.cyl(V(x,y-.12,z),V(x,y+.05,z),.032,.028,[.05,.05,.06],8);}
      const X=8,Y=6,b0=G.wide?.12:.98,t0=G.wide?.66:1.62,b1=G.wide?.42:.98,t1=G.wide?1.34:1.62;for(let j=0;j<=Y;j++)for(let i=0;i<=X;i++){const f=i/X,e=j/Y,h=(b0+(b1-b0)*f)+((t0-b0)+((t1-b1)-(t0-b0))*f)*e,y=y0+(y1-y0)*f+h,k=push(V(G.x+(ex-G.x)*f,y,G.z+(ez-G.z)*f),nn,[f,e],[G.id,h,4*f*(1-f)*(.6+.4*Math.sin(Math.PI*e)),1.8],col);if(j<Y&&i<X)ix.push(k,k+X+1,k+1,k+1,k+X+1,k+X+2);}}
    const geo=new THREE.BufferGeometry(),F=(k,a,s)=>geo.setAttribute(k,new THREE.Float32BufferAttribute(a,s));F('position',p,3);F('normal',n,3);F('uv',u,2);F('aG',g,4);F('aC',c,3);geo.setIndex(ix);
    const un={uB:{value:this.B},uLight:{value:0},uLVP:lightVP};const m=mat({vertexShader:VS,fragmentShader:FS,uniforms:un,side:THREE.DoubleSide}),sm=mat({vertexShader:VS,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',uniforms:{...un,uLight:{value:1}},side:THREE.DoubleSide,colorWrite:false});const a=new THREE.Mesh(geo,m),s=new THREE.Mesh(geo,sm);a.frustumCulled=s.frustumCulled=false;this.g.add(a);this.sh.add(s);
    // safety nets, start gates and finish
    const net=(P,cols)=>{for(let i=0;i<P.length-1;i++){const A=P[i],Z=P[i+1],ya=w.seen(...A),yz=w.seen(...Z),l=Math.hypot(Z[0]-A[0],Z[1]-A[1]),k=N.p.length/3,co=cols[(i/6|0)%cols.length];for(const [q,y,uu] of[[A,ya,0],[Z,yz,l]])for(const h of[0,1.9]){N.p.push(q[0],y+h,q[1]);N.u.push(uu,h);N.c.push(...co);}N.i.push(k,k+1,k+2,k+1,k+3,k+2);b.cyl(V(A[0],ya-.4,A[1]),V(A[0],ya+2.0,A[1]),.024,.02,[.80,.80,.76],6);}};
    this.nets=[];for(const c of new Set(this.tr.map(t=>t.c))){const pg=c.race==='pgs',off=pg?17:15.5,L=this.tr.find(t=>t.c===c),bn=(s,t,wd,co,y0=5.0)=>{const [x,z,ux,uz]=at(c,s,0),y=w.H0(x,z);const n=[-uz,ux];for(const g of[-1,1]){const X=x+n[0]*g*wd,Z=z+n[1]*g*wd,yy=w.H0(X,Z);b.cyl(V(X,yy-1,Z),V(X,y+y0+.9,Z),.10,.10,[.55,.57,.60],8);}const M=new THREE.Matrix4().makeRotationY(Math.atan2(ux,uz)).setPosition(x,y+y0,z);b.box(0,0,0,wd*2,1.5,.14,co,0,1,M);this.sign(t,wd*2-.3,1.36,M);};
      for(const g of[-1,1]){const P=[];for(let s=pg?14:40;s<L.F+12;s+=2.6){const [x,z]=at(c,s,g*off);if(w.SD(x,z)>-14)P.push([x,z]);}if(pg||P.length>8)net(P,pg?[RED,RED,BLUE]:[BLUE,RED]);}this.nets.push({c,off,a:pg?14:40,b:L.F+10});
      bn(1.5,pg?Tr('平行大回轉  START'):Tr('大回轉  START'),pg?11:6,[.05,.14,.42],4.4);bn(L.F,'FINISH',pg?13:9,[.62,.05,.05],5.2);
      for(const t of this.tr.filter(t=>t.c===c)){const M0=at(c,2.2,t.off),y=w.seen(M0[0],M0[1]),M=new THREE.Matrix4().makeRotationY(Math.atan2(M0[2],M0[3])).setPosition(M0[0],y,M0[1]),co=pg?(t.col?RED:BLUE):BLUE;for(const g of[-1,1]){b.box(g*.72,.55,0,.12,1.3,.5,co,0,0,M);b.box(g*.72,1.24,.1,.16,.10,.7,[.85,.86,.88],0,0,M);}}
      if(pg){/* timing hut beside the finish */const [x,z,ux,uz]=at(c,L.F-3,-off-4.5),y=w.H0(x,z),M=new THREE.Matrix4().makeRotationY(Math.atan2(ux,uz)).setPosition(x,y,z);b.box(0,1.2,0,3.2,3,4.2,[.75,.77,.80],0,1,M);b.box(1.62,1.7,0,.06,1.1,3.2,[.05,.07,.10],.4,0,M);}}
    const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.Float32BufferAttribute(N.p,3));ng.setAttribute('uv',new THREE.Float32BufferAttribute(N.u,2));ng.setAttribute('aC',new THREE.Float32BufferAttribute(N.c,3));ng.setIndex(N.i);const nm=mat({vertexShader:`${COMMON}attribute vec3 aC;varying vec3 vP,vC;varying vec2 vU;void main(){vec3 p=position;p.xz+=.05*sin(uTime*1.7+position.x*.6+position.z*.4)*uv.y;vP=p;vC=aC;vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:NF,side:THREE.DoubleSide});const nmsh=new THREE.Mesh(ng,nm);nmsh.frustumCulled=false;this.g.add(nmsh);
    const G=b.geo();this.g.add(new THREE.Mesh(G,objMat(.4)));this.sh.add(new THREE.Mesh(G,objShadow()));}
  sign(t,wd,h,M){const cv=document.createElement('canvas');cv.width=1024;cv.height=Math.max(48,Math.round(1024*h/wd));const x=cv.getContext('2d');x.fillStyle=t==='FINISH'?'#b3141a':'#0d3a8c';x.fillRect(0,0,1024,cv.height);x.fillStyle='#fff';x.font=`700 ${cv.height*.66}px "Microsoft JhengHei",sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(t,512,cv.height*.54);const T=new THREE.CanvasTexture(cv);T.colorSpace=THREE.SRGBColorSpace;T.anisotropy=8;
    const m=mat({uniforms:{tT:{value:T}},vertexShader:'varying vec2 vU;varying vec3 vP;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`${COMMON}varying vec2 vU;varying vec3 vP;uniform sampler2D tT;void main(){gl_FragColor=vec4(fog(texture2D(tT,vU).rgb*(uHor*.75+.12),vP),1.);}`});m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-6;const p=new THREE.Mesh(new THREE.PlaneGeometry(wd,h),m);for(const f of[0,1]){const q=f?new THREE.Mesh(p.geometry.clone(),m):p;q.applyMatrix4(new THREE.Matrix4().makeRotationY(f?0:Math.PI).setPosition(0,0,f?.13:-.13).premultiply(M));this.g.add(q);}}
  // blue dye: the racing line, arrowheads that point down it, a red finish line
  paint(T,c){for(const L of this.tr){if(L.c!==c)continue;const P=[];for(let s=5;s<=L.F;s+=1.2)P.push(at(c,s,this.path(L,s)).slice(0,2));T.line(P,.17,1);
      for(let s=14;s<L.F-4;s+=9.75){const a=at(c,s,this.path(L,s)),d=at(c,s+.6,this.path(L,s+.6)),l=Math.hypot(d[0]-a[0],d[1]-a[1])||1,x=(d[0]-a[0])/l,z=(d[1]-a[1])/l,A=(u,v)=>[a[0]+x*u-z*v,a[1]+z*u+x*v];T.line([A(-.95,-.62),A(.05,0)],.20,1);T.line([A(-.95,.62),A(.05,0)],.20,1);}}
    const L=this.tr.find(t=>t.c===c),pg=c.race==='pgs',wd=pg?12.5:8.5;if(!L)return;T.line([at(c,L.F,-wd).slice(0,2),at(c,L.F,wd).slice(0,2)],.45,-1);if(pg){const M=[];for(let s=10;s<L.F;s+=6)T.line([at(c,s,0).slice(0,2),at(c,s+2.4,0).slice(0,2)],.10,.75);}}
  // springs: a pole that is pushed over whips back and swings to rest
  update(dt,ph,ev){const h=Math.min(.05,dt),n=4,B=this.B;if(!dt)return;const p=ph?.p,v=ph?.v;
    for(const g of this.gates){const b=B[g.id],V=this.V[g.id];let hit=false;
      if(p&&ph.crash<=0||p&&ph.crash>0){const dx=p[0]-g.x,dz=p[2]-g.z;if(dx*dx+dz*dz<16){const W=Math.hypot(g.ex-g.x,g.ez-g.z),a=cl((dx*g.inn[0]+dz*g.inn[1]),0,W),u=g.u,al=dx*u[0]+dz*u[1],la=Math.abs(dx*g.inn[0]+dz*g.inn[1]-a);const y=p[1]-this.w.H0(g.x,g.z),pa=g.pa;g.pa=al;
          // the skier carries the poles along until they slip off
          if(la<.34&&al>-.30&&al<1.25&&y<1.1&&v[0]*u[0]+v[2]*u[1]>.4&&(g.on||al<.25)||!g.on&&la<.34&&pa<0&&al>=0&&al-pa<3&&y<1.1/* fast riders cross the whole gate between two frames */){hit=true;const t=al+.42;b.x+=(u[0]*t-b.x)*.55;b.y+=(u[1]*t-b.y)*.55;V[0]=v[0]*.55;V[1]=v[2]*.55;b.z=1;if(!g.on){g.on=true;ev?.push({t:'gate',g});if(ph.grounded){/* brushing the pole is cheap, going straight through the panel is not */const f=a>.22?cl((a-.22)/.3,0,1):0;for(let k=0;k<3;k++)v[k]*=.975-.20*f;ph.lose?.(.035+.50*f,Tr('撞上旗門'));}}}}else g.pa=undefined;}
      if(!hit){g.on=false;if(Math.abs(b.x)+Math.abs(b.y)+Math.abs(V[0])+Math.abs(V[1])>.002){const d=h/n;for(let k=0;k<n;k++){V[0]+=(-b.x*190-V[0]*3.3)*d;V[1]+=(-b.y*190-V[1]*3.3)*d;b.x+=V[0]*d;b.y+=V[1]*d;}const l=Math.hypot(b.x,b.y);if(l>1.5){b.x*=1.5/l;b.y*=1.5/l;}}else{b.x=b.y=V[0]=V[1]=0;}b.z*=Math.exp(-1.6*dt);}}}
  // nets give way and stop the skier
  net(ph){for(const N of this.nets){const c=N.c,p=ph.p,P=c.pts,m=P[P.length>>1];if(Math.hypot(p[0]-m[0],p[2]-m[1])>c.L)continue;const [s,q,d]=project(c,p[0],p[2]);if(s<N.a||s>N.b||d>N.off+1.2||d<N.off-.5)continue;const [,,ux,uz]=at(c,s,0),g=Math.sign(q),nx=-uz*g,nz=ux*g,inside=d<N.off,vn=(ph.v[0]*nx+ph.v[2]*nz)*(inside?1:-1);if(vn<=0)continue;const k=inside?1:-1;ph.v[0]-=nx*vn*1.15*k;ph.v[2]-=nz*vn*1.15*k;for(let i=0;i<3;i++)ph.v[i]*=.90;p[0]-=nx*.06*k;p[2]-=nz*.06*k;if(vn>7&&ph.crash<=0)ph.fall(Tr('衝進安全網'));else if(vn>1.2)ph.ev.push({t:'bump',v:vn});}}
  dispose(){for(const m of[...this.g.children,...this.sh.children]){m.geometry.dispose();m.material.dispose();}}
}
// Follows one rider through the gates: which were passed on the right side, which were missed
export class Heat{
  constructor(R,L){this.R=R;this.L=L;this.hit=new Set();this.old=null;this.i=0;this.miss=0;this.s=0;this.done=false;this.vs=6;}
  touch(g){this.hit.add(g.id);}
  // every gate is judged once, at the moment the rider crosses its line. Outside the turning pole is a pass, and so is any contact with the poles or the cloth; only a gate that was neither rounded nor touched is missed
  step(p){const L=this.L,[s,,d]=project(L.c,p[0],p[2]),o=[],a=this.old||p,pgs=L.c.race==='pgs';if(d>60){this.old=null;return o;}
    while(this.i<L.G.length){const g=L.G[this.i],al=(p[0]-g.x)*g.u[0]+(p[2]-g.z)*g.u[1];if(al<0)break;
      const a0=(a[0]-g.x)*g.u[0]+(a[2]-g.z)*g.u[1],f=a0<0?a0/(a0-al):1,x=a[0]+(p[0]-a[0])*f-g.x,z=a[2]+(p[2]-a[2])*f-g.z,la=x*g.inn[0]+z*g.inn[1],W=Math.hypot(g.ex-g.x,g.ez-g.z);
      const ok=this.hit.has(g.id)||la<=W+.6&&la>-(pgs?5.2:11);if(!ok)this.miss++;o.push(ok?'ok':'miss');this.i++;}
    this.old=[p[0],p[1],p[2]];this.s=s;if(s>=L.F&&!this.done){this.done=true;o.push('finish');}return o;}
}
