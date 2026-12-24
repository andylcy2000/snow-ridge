// Terrain park (特技雪道): snow features and jibs laid out along one straight run, in run coordinates
// (s = metres down the run, q = metres to the rider's right). Physics and rendering share the same height field.
import {Tr,Nm} from './i18n.js';
import * as THREE from 'three';
import {U,mat} from './glsl.js';
import {VERT_PARK,FRAG} from './terrain.js';
import {MB,objMat,objShadow,lightVP} from './props.js';
const cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);},rad=Math.PI/180;
export const HW=30,DS=.25,DQ=.2;
// lip position, lane, steepness of the take-off, lip height, table length, width
const JUMPS=[{n:Tr('小跳台'),s:168,q:13,th:19,H:1.45,T:6.5,w:11},{n:Tr('中跳台'),s:256,q:13,th:23,H:2.2,T:10,w:12},{n:Tr('大跳台'),s:352,q:13,th:26,H:3.0,T:14,w:13},{n:'Big Air',s:792,q:0,th:28,H:4.1,T:19,w:17}];
// s, length, lane, half width, kind, knots [fraction, height above the snow line]
const JIBS=[{n:Tr('平箱'),s:140,l:12,q:-14,w:.62,k:'box',p:[[0,.42],[1,.42]],c:[.10,.35,.75]},{n:Tr('直桿'),s:184,l:13,q:-14,w:.16,k:'rail',p:[[0,.5],[1,.5]],c:[.85,.18,.10]},
 {n:Tr('彩虹箱'),s:232,l:12,q:-14,w:.55,k:'box',p:[[0,.45],[.15,.95],[.35,1.35],[.5,1.45],[.65,1.35],[.85,.95],[1,.45]],c:[.95,.70,.08]},{n:Tr('折桿'),s:282,l:18,q:-14,w:.16,k:'rail',p:[[0,.5],[.34,.5],[.62,1.35],[1,.5]],c:[.85,.18,.10]},
 {n:Tr('長箱'),s:336,l:20,q:-14,w:.62,k:'box',p:[[0,.45],[1,.45]],c:[.10,.35,.75]},{n:Tr('長直桿'),s:438,l:20,q:-14,w:.16,k:'rail',p:[[0,.55],[1,.55]],c:[.12,.12,.14]},{n:Tr('寬箱'),s:446,l:14,q:8,w:1.0,k:'box',p:[[0,.45],[1,.45]],c:[.95,.70,.08]},{n:Tr('高桿'),s:494,l:14,q:-14,w:.16,k:'rail',p:[[0,.7],[1,.85]],c:[.85,.18,.10]},{n:Tr('雙人箱'),s:496,l:12,q:16,w:.62,k:'box',p:[[0,.42],[1,.42]],c:[.10,.35,.75]}];
const PIPE={a:552,b:706,flat:3,R:5.4,ang:74,dig:2.1,deck:5.2};PIPE.x=PIPE.flat+PIPE.R*Math.sin(PIPE.ang*rad);PIPE.d=PIPE.R*(1-Math.cos(PIPE.ang*rad));
export const START=[{n:Tr('從頂端完整滑下'),d:Tr('滾浪、三座跳台、鐵桿與箱子、U 型池、Big Air'),s:0,q:0},{n:Tr('小跳台'),d:Tr('起跳角 19°,平台 6.5 m'),s:100,q:13,v:6.5},{n:Tr('中跳台'),d:Tr('起跳角 23°,平台 10 m,帶速進場'),s:189,q:13,v:13.5},{n:Tr('大跳台'),d:Tr('起跳角 26°,平台 14 m,帶速進場'),s:284,q:13,v:16.5},{n:Tr('鐵桿與箱子線'),d:Tr('左側一整排,雪坡直接滑上去'),s:112,q:-14},{n:Tr('鐵桿花園'),d:Tr('長桿、寬箱、高桿'),s:405,q:-14},{n:Tr('U 型池'),d:Tr('長 154 m,壁高 3.9 m'),s:532,q:0},{n:'Big Air',d:Tr('起跳角 28°,平台 19 m,約 60 km/h 起跳最剛好'),s:704,q:0,v:20.5}];
export class Park{
  constructor(w,c){
    this.w=w;this.c=c;const A=this.A=c.pts[0],B=c.pts[c.pts.length-1],L=this.L=Math.hypot(B[0]-A[0],B[1]-A[1]);this.u=[(B[0]-A[0])/L,(B[1]-A[1])/L];this.n=[-this.u[1],this.u[0]];this.yaw=Math.atan2(this.u[0],this.u[1]);
    const ns=this.ns=Math.floor(L/DS)+1,nq=this.nq=Math.round(2*HW/DQ)+1,F=this.F=new Float32Array(ns*nq),g=[0,0,0];
    this.base=(s,q)=>{const [x,z]=this.xz(s,q);return w.sample(x,z,g)[0];};
    const grade=s=>(this.base(s-9,0)-this.base(s+9,0))/18;
    const put=(s0,s1,q0,q1,f)=>{for(let i=Math.max(0,Math.ceil(s0/DS));i<=Math.min(ns-1,s1/DS);i++)for(let j=Math.max(0,Math.ceil((q0+HW)/DQ));j<=Math.min(nq-1,(q1+HW)/DQ);j++){const k=i*nq+j;F[k]=f(i*DS,j*DQ-HW,F[k]);}};
    // rollers
    put(58,118,-24,24,(s,q,o)=>Math.max(o,.85*.5*(1-Math.cos((s-58)/20*2*Math.PI))*(1-ss(17,24,Math.abs(q)))));
    // table-top jumps: circular take-off, nearly flat deck, steep landing that eases back into the slope
    this.jumps=JUMPS.map(j=>{const al=grade(j.s+j.T/2),R=j.H/(1-Math.cos(j.th*rad)),Lr=R*Math.sin(j.th*rad),N=Math.ceil((Lr+j.T+60)/DS),r=new Float32Array(N),rise=al-Math.tan(3.5*rad),fall=Math.tan(Math.atan(al)+14*rad)-al;let e=0;
      for(let i=0;i<N;i++){const d=i*DS-Lr;let y;if(d<=0)y=R-Math.sqrt(Math.max(0,R*R-(d+Lr)**2));else{const top=j.H-.30*Math.min(1,d/.5)+rise*Math.min(d,j.T);y=d<j.T?top:top-fall*(d-j.T);}if(y<0&&d>0){y=0;e=e||d;}r[i]=y;}
      const l0=Math.ceil((Lr+1.4)/DS);for(let p=0;p<3;p++){const o=r.slice();for(let i=l0;i<N-8;i++){let v=0;for(let k=-6;k<=6;k++)v+=o[Math.max(l0-1,Math.min(N-1,i+k))];r[i]=v/13;}}
      const end=e+4;put(j.s-Lr,j.s+end+6,j.q-j.w,j.q+j.w,(s,q,o)=>{const t=(s-j.s+Lr)/DS,i=Math.min(N-2,t|0),y=r[i]+(r[i+1]-r[i])*(t-i),W=j.w/2+1.6*ss(1,j.T,s-j.s),b=(W+y*1.15-Math.abs(q-j.q))/1.15;return Math.max(o,Math.min(y,Math.max(0,b)));});return {...j,Lr,end,al};});
    // jibs: each gets a small ride-on wedge
    this.rails=JIBS.map(j=>{const y0=this.base(j.s,j.q),y1=this.base(j.s+j.l,j.q),K=j.p.map(k=>[j.s+k[0]*j.l,y0+(y1-y0)*k[0]+k[1]]),h=j.p[0][1]-.03,W=j.w+1.5;
      put(j.s-5,j.s+.5,j.q-4,j.q+4,(s,q,o)=>{const d=s-j.s,y=d<=0?h*ss(-5.4,.6,d)/ss(-5.4,.6,0):h*(1-d/.5);return Math.max(o,Math.min(y,Math.max(0,(W-Math.abs(q-j.q))/1.1+y*0)));});
      return {...j,s0:j.s,s1:j.s+j.l,K,at(s){let i=0;while(i<K.length-2&&s>K[i+1][0])i++;const a=K[i],b=K[i+1];return [a[1]+(b[1]-a[1])*(s-a[0])/(b[0]-a[0]),(b[1]-a[1])/(b[0]-a[0])];}};});
    // halfpipe
    {const P=PIPE,rim=P.d-P.dig,cs=q=>{const a=Math.abs(q);if(a<P.flat)return -P.dig;if(a<P.x){const t=a-P.flat;return -P.dig+P.R-Math.sqrt(P.R*P.R-t*t);}if(a<P.x+P.deck)return rim;return Math.max(0,rim-(a-P.x-P.deck)*.55);};
      put(P.a-16,P.b+26,-HW,HW,(s,q,o)=>o+cs(q)*ss(P.a-14,P.a+4,s)*(1-ss(P.b,P.b+24,s)));this.pipe=P;}
    w.park=this; // from here on w.sample() includes the features
    this.g=new THREE.Group();this.sh=new THREE.Group();this.mesh();this.jibMesh();
  }
  uv(x,z){const X=x-this.A[0],Z=z-this.A[1];return [X*this.u[0]+Z*this.u[1],X*this.n[0]+Z*this.n[1]];}
  xz(s,q){return [this.A[0]+this.u[0]*s+this.n[0]*q,this.A[1]+this.u[1]*s+this.n[1]*q];}
  // feature height and its slope along s and q
  f(s,q,o){const a=s/DS,b=(q+HW)/DQ;if(!(a>=0&&b>=0&&a<this.ns-1&&b<this.nq-1)){o[0]=o[1]=o[2]=0;return o;}const i=a|0,j=b|0,f=a-i,e=b-j,F=this.F,n=this.nq,k=i*n+j,A=F[k],B=F[k+1],C=F[k+n],D=F[k+n+1];o[0]=(A*(1-e)+B*e)*(1-f)+(C*(1-e)+D*e)*f;o[1]=((C-A)*(1-e)+(D-B)*e)/DS;o[2]=((B-A)*(1-f)+(D-C)*f)/DQ;return o;}
  add(x,z,g){const X=x-this.A[0],Z=z-this.A[1],s=X*this.u[0]+Z*this.u[1],q=X*this.n[0]+Z*this.n[1];if(s<0||s>this.L||q>HW||q<-HW)return g;const o=this.f(s,q,this._o||(this._o=[0,0,0]));g[0]+=o[0];g[1]+=o[1]*this.u[0]+o[2]*this.n[0];g[2]+=o[1]*this.u[1]+o[2]*this.n[1];return g;}
  inPipe(x,z){const [s,q]=this.uv(x,z),P=this.pipe;return s>P.a&&s<P.b+6&&Math.abs(q)<P.x+1.2?q:0;}
  mesh(){
    // rows are packed around the lips so that edges stay crisp; columns around the pipe walls
    const S=[],Q=[],lips=[...this.jumps.map(j=>j.s),...this.rails.map(r=>r.s0)];for(let s=0;s<this.L;){S.push(s);let d=1e9;for(const l of lips)d=Math.min(d,Math.abs(s-l),Math.abs(s-l-.5));let st=d<.7?.125:d<2.2?.25:.625;for(const l of lips)if(l>s+1e-6&&l<s+st-1e-6)st=l-s;s+=st;}S.push(this.L);
    for(let q=-HW;q<HW-.01;){Q.push(q);const a=Math.abs(q),P=this.pipe;q+=a>5&&a<P.x+.4?.2:a<20?.5:1;}Q.push(HW);
    const nq=Q.length,o=[0,0,0],g=[0,0,0],P=this.pipe;const mk=()=>mat({vertexShader:VERT_PARK,fragmentShader:FRAG,defines:{CORE:1,PARK:1,CRAG:'1.0'},uniforms:this.un,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    this.un={uForestEl:{value:this.w.meta.treeline[0]+120},uHole:{value:new THREE.Vector4()},tCover:{value:null},tTrk0:U.tTrk0,tTrk1:U.tTrk1,uTrk0:U.uTrk0,uTrk1:U.uTrk1};this.m=mk();this.sm=mat({vertexShader:'uniform mat4 uLVP;void main(){gl_Position=uLVP*vec4(position,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(1.);}',uniforms:{uLVP:lightVP},side:THREE.BackSide,colorWrite:false});
    for(let a=0;a<S.length-1;a+=60){const b=Math.min(S.length-1,a+60),n=(b-a+1)*nq,p=new Float32Array(n*3),sl=new Float32Array(n*2),pt=new Float32Array(n),ix=[];let k=0;
      for(let i=a;i<=b;i++)for(let j=0;j<nq;j++,k++){const s=S[i],q=Q[j],[x,z]=this.xz(s,q);this.w.sample(x,z,g);p[k*3]=x;p[k*3+1]=g[0];p[k*3+2]=z;/* one-sided slopes on a lip would smear the edge: average a short span instead */
          const e=.18,F=(u,v)=>this.f(cl(u,0,this.L-.3),cl(v,-HW,HW-.01),o)[0],fs=(F(s+e,q)-F(s-e,q))/(2*e),fq=(F(s,q+e)-F(s,q-e))/(2*e);this.w.base(x,z,g);sl[k*2]=g[1]+fs*this.u[0]+fq*this.n[0];sl[k*2+1]=g[2]+fs*this.u[1]+fq*this.n[1];
          let c=0;for(const J of this.jumps){const d=Math.abs(q-J.q);if(s<=J.s+.01&&s>J.s-.42&&d<J.w/2+.05)c=1;if(s>J.s+J.T-.2&&s<J.s+J.T+.45&&d<J.w/2+2)c=1;if(s>J.s-J.Lr&&s<J.s&&Math.abs(d-J.w/2)<.24)c=1;}if(s>P.a+4&&s<P.b&&Math.abs(Math.abs(q)-P.x-.25)<.24)c=1;pt[k]=c;}
      for(let i=0;i<b-a;i++)for(let j=0;j<nq-1;j++){const v=i*nq+j;ix.push(v,v+1,v+nq,v+1,v+nq+1,v+nq);}
      const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(p,3));G.setAttribute('aSl',new THREE.BufferAttribute(sl,2));G.setAttribute('aPt',new THREE.BufferAttribute(pt,1));G.setIndex(n>65535?new THREE.BufferAttribute(new Uint32Array(ix),1):ix);G.computeBoundingSphere();this.g.add(new THREE.Mesh(G,this.m));this.sh.add(new THREE.Mesh(G,this.sm));}
  }
  jibMesh(){
    const b=new MB(),V=(s,q,y)=>{const [x,z]=this.xz(s,q);return new THREE.Vector3(x,y,z);},ST=[.42,.44,.47];
    for(const r of this.rails){const N=Math.max(2,Math.round(r.l/1.2));for(let i=0;i<N;i++){const a=r.s0+r.l*i/N,c=r.s0+r.l*(i+1)/N,ya=r.at(a+1e-4)[0],yc=r.at(c-1e-4)[0];
        if(r.k==='rail'){b.cyl(V(a,r.q,ya-.055),V(c,r.q,yc-.055),.055,.055,r.c,10,0,0,i===0||i===N-1);}
        else{const w=r.w,T=(s,q,y)=>V(s,r.q+q,y);b.quad(T(a,-w,ya),T(a,w,ya),T(c,w,yc),T(c,-w,yc),r.c.map(v=>v*.35+.6));for(const g of[-1,1]){b.quad(T(a,g*w,ya),T(c,g*w,yc),T(c,g*w,yc-.28),T(a,g*w,ya-.28),r.c);b.cyl(T(a,g*w,ya),T(c,g*w,yc),.03,.03,ST,6,0,0,false);}if(i===0||i===N-1){const s=i?c:a,y=i?yc:ya;b.quad(T(s,-w,y),T(s,w,y),T(s,w,y-.28),T(s,-w,y-.28),r.c);}}}
      const n=Math.max(2,Math.round(r.l/4)+1);for(let i=0;i<n;i++){const s=r.s0+.5+(r.l-1)*i/(n-1),y=r.at(s)[0];for(const g of r.k==='box'?[-1,1]:[0]){const q=r.q+g*(r.w-.12);b.cyl(V(s,q,this.base(s,q)-.6),V(s,q,y-.08),.045,.045,ST,6);}if(r.k==='rail'){const d=this.n;b.cyl(V(s,r.q-.35,this.base(s,r.q)+.03),V(s,r.q+.35,this.base(s,r.q)+.03),.035,.035,ST,6);}}}
    // start gate and flags beside every feature
    const [gx,gz]=this.xz(30,0),gM=new THREE.Matrix4().makeRotationY(this.yaw).setPosition(gx,0,gz);for(const g of[-1,1]){const y=this.base(30,g*9);b.cyl(V(30,g*9,y-1),V(30,g*9,y+5.6),.14,.14,[.12,.13,.16],10);}{const y=this.base(30,0)+4.9;b.box(0,y,0,18.6,1.35,.16,[.78,.13,.08],0,0,gM);this.gateY=y;}
    const flag=(s,q,c)=>{const y=this.w.seen(...this.xz(s,q));b.cyl(V(s,q,y-.4),V(s,q,y+3.2),.028,.02,[.2,.2,.22],6);const a=V(s,q,y+3.15),d=V(s,q,y+1.1),k=V(s+.75,q,y+3.0),e=V(s+.62,q,y+1.25);b.quad(a,k,e,d,c);};
    for(const j of this.jumps)for(const g of[-1,1]){flag(j.s-1,j.q+g*(j.w/2+j.H*1.15+1),[.85,.16,.08]);flag(j.s+j.T,j.q+g*(j.w/2+j.H*1.15+4.4),[.10,.30,.70]);}for(const s of[PIPE.a+2,PIPE.b])for(const g of[-1,1])flag(s,g*(PIPE.x+3.4),[.95,.70,.08]);
    const G=b.geo();this.om=objMat(.5);this.os=objShadow();this.g.add(new THREE.Mesh(G,this.om));this.sh.add(new THREE.Mesh(G,this.os));
    const cv=document.createElement('canvas');cv.width=1024;cv.height=74;const x=cv.getContext('2d');x.fillStyle='#c62112';x.fillRect(0,0,1024,74);x.fillStyle='#fff';x.font='700 54px "Microsoft JhengHei",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(Tr('將軍山 心流 PARK'),512,39);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;this.txt=t;
    const M=mat({uniforms:{tT:{value:t}},vertexShader:'varying vec2 vU;varying vec3 vP;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'precision highp float;varying vec2 vU;uniform sampler2D tT;uniform vec3 uHor;void main(){gl_FragColor=vec4(texture2D(tT,vU).rgb*(uHor*.8+.12),1.);}'});const p=new THREE.Mesh(new THREE.PlaneGeometry(17.6,1.27),M);p.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0,this.gateY,-.1).premultiply(gM));this.g.add(p);
  }
  bind(on){U.uPk.value.set(this.A[0],this.A[1],this.u[0],this.u[1]);U.uPkL.value.set(this.L,HW,on?1:0);}
  dispose(){for(const m of this.g.children){m.geometry.dispose();m.material.dispose();}this.sm.dispose();this.os.dispose();this.txt.dispose();}
}
