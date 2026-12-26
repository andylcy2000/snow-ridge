// 陽明山 scenery that is neither terrain nor forest: lakes, steaming vents, and the Taipei basin with its landmarks on the horizon.
import * as THREE from 'three';
import {COMMON,SURF,LIGHT,mat,mulberry} from './glsl.js';
import {MB,objMat} from './props.js';
const GRAND=[-1239,10579],GUANDU=[[-7927,5200],[-8420,5509]];
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),drop=(x,z)=>(x*x+z*z)/14.8e6;
import {ICE} from './ice.js';
const WATER=/*glsl*/`vec3 sheen(vec3 c,vec3 N,vec3 V,float a){vec3 r=reflect(-V,N);r.y=abs(r.y);float F=.03+.97*pow(1.-clamp(dot(N,V),0.,1.),5.);vec3 s=skyBase(normalize(r));return mix(c,s,F*a)+uSunCol*pow(max(dot(normalize(r),uSunDir),0.),180.)*1.6*a;}`;
export class Scape{
  constructor(w,buf){this.near=new THREE.Group();this.far=new THREE.Group();this.w=w;this.lakes(w);this.steam(w);if(buf)this.city(w,new Int16Array(buf));this.towers(w);}
  add(g,m,to){const q=new THREE.Mesh(g,m);q.frustumCulled=false;to.add(q);return q;}
  lakes(w){
    const p=[],k=[],I=[];for(const l of w.meta.lakes){const b=p.length/3,o=l.pts.map(q=>new THREE.Vector2(q[0],q[1])),sg=THREE.ShapeUtils.area(o)>0?1:-1,c=o.map((q,i)=>{const a=o[(i+o.length-1)%o.length],e=o[(i+1)%o.length],t=e.clone().sub(a).normalize();return new THREE.Vector2(q.x+t.y*3.2*sg,q.y-t.x*3.2*sg);});for(const q of c){p.push(q.x,l.y+.07,q.y);k.push(l.k);}for(const t of THREE.ShapeUtils.triangulateShape(c,[]))I.push(b+t[0],b+t[1],b+t[2]);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aK',new THREE.Float32BufferAttribute(k,1));g.setIndex(I);
    this.add(g,mat({side:THREE.DoubleSide,vertexShader:'attribute float aK;varying float vK;varying vec3 vP;void main(){vK=aK;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:`${COMMON}${SURF}${LIGHT}${WATER}${ICE}varying float vK;varying vec3 vP;
    void main(){vec2 p=vP.xz;vec3 V=normalize(uCam-vP);float d=length(uCam-vP);vec2 e=vec2(1./512.,0.);vec2 u=p/5.+uTime*vec2(.010,.006),v=p/2.1-uTime*vec2(.012,-.009);vec3 N=vec3(texture2D(tNoise,u).g-texture2D(tNoise,u+e.xy).g+.6*(texture2D(tNoise,v).g-texture2D(tNoise,v+e.xy).g),0.,texture2D(tNoise,u).g-texture2D(tNoise,u+e.yx).g+.6*(texture2D(tNoise,v).g-texture2D(tNoise,v+e.yx).g));N=normalize(vec3(0.,1.,0.)+N*.55*smoothstep(260.,10.,d));
    gX=dFdx(vP);gY=dFdy(vP);float sh=sunShadow(vP,vec3(0.,1.,0.));vec4 nA=texture2D(tNoise,p/610.),nB=texture2D(tNoise,p/83.+.37);
    // milky sulphur water stays open: pale turquoise with drifting white streaks. The clear ponds are frozen over
    if(vK<.5){Ice o=ice(p,.9,d,nA,nB);gl_FragColor=vec4(fog(gloss(lit(o.alb,o.N,vP,sh,.1,1.),o,V,sh,1.),vP),1.);return;}
    float n=texture2D(tNoise,p/34.+.2).g*.65+texture2D(tNoise,p/9.).g*.35;vec3 alb=mix(vec3(.56,.74,.75),vec3(.86,.92,.90),smoothstep(.35,.62,n+.12*texture2D(tNoise,p/60.+uTime*.003).g));
    vec3 c=lit(alb,N,vP,sh,.1,1.);c=sheen(c,N,V,.45);gl_FragColor=vec4(fog(c,vP),1.);}`}),this.near);
  }
  steam(w){
    const n=64,q=new THREE.PlaneGeometry(1,1),g=new THREE.InstancedBufferGeometry();g.index=q.index;g.setAttribute('position',q.attributes.position);const a=[],b=[],r=mulberry(9);
    for(const [x,z,R,s] of w.meta.vents){const m=Math.max(6,Math.round(n*s));for(let i=0;i<m;i++){const t=r()*6.283,d=r()*r()*R*.30,X=x+Math.cos(t)*d,Z=z+Math.sin(t)*d;a.push(X,w.H0(X,Z),Z,(i+r()*.6)/m);b.push(r(),s,11+9*r());}}
    g.setAttribute('aA',new THREE.InstancedBufferAttribute(new Float32Array(a),4));g.setAttribute('aB',new THREE.InstancedBufferAttribute(new Float32Array(b),3));g.instanceCount=a.length/4;
    const m=mat({transparent:true,depthWrite:false,vertexShader:`${COMMON}attribute vec4 aA;attribute vec3 aB;varying vec2 vU,vS;varying float vA;varying vec3 vP;void main(){float t=fract(uTime/aB.z+aA.w);float s=(5.+30.*t)*(.55+.6*aB.y);vec3 o=aA.xyz+vec3(9.*t*t+2.*sin(uTime*.3+aB.x*9.)*t,(1.+48.*t)*(.45+.65*aB.y),-5.*t*t+2.*cos(uTime*.23+aB.x*7.)*t);
      vec3 f=normalize(uCam-o),x=normalize(vec3(f.z,0.,-f.x)),y=cross(f,x);vP=o+(x*position.x+y*position.y)*s;vU=position.xy;vS=vec2(aB.x*7.3,aB.x*3.1+t*.35);vA=smoothstep(0.,.12,t)*pow(1.-t,1.3)*(.13+.17*aB.y)*smoothstep(3.,26.,length(uCam-o));gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragmentShader:`${COMMON}varying vec2 vU,vS;varying float vA;varying vec3 vP;void main(){float r=length(vU)*2.;if(r>1.)discard;float n=texture2D(tNoise,vU*.16+vS).g*.6+texture2D(tNoise,vU*.42+vS*1.7).g*.4;float a=smoothstep(1.,.0,r+(n-.5)*.9)*vA;if(a<.004)discard;vec3 v=normalize(vP-uCam);vec3 c=uSunCol*(.36+.26*vU.y+.5*pow(max(dot(v,uSunDir),0.),5.))+uHor*.42+uZen*.22;gl_FragColor=vec4(fog(c,vP),a);}`});
    this.add(g,m,this.near).renderOrder=5;
  }
  city(w,A){ // one instanced box per building, in 5 km sectors so that off-screen districts are skipped
    const box=new THREE.BoxGeometry(1,1,1);box.translate(0,.5,0);const S=new Map(),n=A.length/6,r=mulberry(4);for(let i=0;i<n;i++){const x=A[i*6],z=A[i*6+1],k=Math.floor(x/5000)+','+Math.floor(z/5000);(S.get(k)||S.set(k,[]).get(k)).push(i);}
    const m=this.cm=mat({vertexShader:`${COMMON}attribute vec4 aA;attribute vec3 aB;varying vec3 vP,vN;varying vec4 vQ;varying float vS;void main(){vec3 q=position*aB;vP=aA.xyz+q;vN=normal;vS=aA.w;vQ=vec4(abs(normal.x)>.5?q.z:q.x,q.y,aB.y,position.y);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragmentShader:`${COMMON}${SURF}${LIGHT}varying vec3 vP,vN;varying vec4 vQ;varying float vS;float h1(float x){return fract(sin(x*127.1)*43758.5);}
      void main(){float a=h1(vS),b=h1(vS+3.7),e=h1(vS+9.1),roof=step(.5,vN.y);vec3 f=a<.34?vec3(.50,.48,.45):a<.58?vec3(.62,.60,.56):a<.76?vec3(.42,.35,.30):a<.90?vec3(.36,.38,.40):vec3(.52,.42,.38);f=mix(f,vec3(.20,.29,.34),step(70.,vQ.z)*step(.45,b));f*=1.05+.6*e;
      vec3 rf=b<.62?vec3(.34,.35,.35):b<.76?vec3(.20,.36,.34):b<.88?vec3(.40,.17,.12):vec3(.55,.56,.57);
      vec2 g=vec2(vQ.x/3.4,vQ.y/3.2),w=fwidth(g);float k=clamp(1.4-max(w.x,w.y)*1.6,0.,1.);vec2 c0=fract(g);float win=mix(.42,step(.22,c0.x)*step(c0.x,.80)*step(.28,c0.y)*step(c0.y,.78),k);vec3 alb=mix(mix(f,vec3(.12,.155,.19),win*.7),rf,roof);
      float ao=mix(.50,1.,smoothstep(0.,22.,vQ.y));vec3 c=lit(alb,vN,vP,1.,.12,ao);
      if(uNight>0.){vec2 id=floor(g);float on=mix(.15,step(.62,fract(sin(dot(id,vec2(12.99,78.23))+vS*7.)*43758.5))*win*1.5,k);c+=mix(vec3(1.,.72,.40),vec3(.85,.93,1.),step(.7,e))*on*(1.-roof)*uNight*(.5+.9*b);c+=roof*uNight*vec3(1.,.6,.3)*.05;}
      gl_FragColor=vec4(fog(c,vP),1.);}`});
    for(const l of S.values()){const g=new THREE.InstancedBufferGeometry();g.index=box.index;g.setAttribute('position',box.attributes.position);g.setAttribute('normal',box.attributes.normal);const a=new Float32Array(l.length*4),b=new Float32Array(l.length*3),c=V();let lo=1e9,hi=0;l.forEach((i,j)=>{const x=A[i*6],z=A[i*6+1],y=A[i*6+5]/10-drop(x,z)-9;a.set([x,y,z,r()*500],j*4);b.set([A[i*6+2]/10,A[i*6+4]/10+9,A[i*6+3]/10],j*3);c.x+=x/l.length;c.z+=z/l.length;lo=Math.min(lo,y);hi=Math.max(hi,y+b[j*3+1]);});c.y=(lo+hi)/2;
      g.setAttribute('aA',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('aB',new THREE.InstancedBufferAttribute(b,3));g.instanceCount=l.length;let R=0;for(let j=0;j<l.length;j++)R=Math.max(R,Math.hypot(a[j*4]-c.x,a[j*4+2]-c.z));g.boundingSphere=new THREE.Sphere(c,R+hi-lo);const q=new THREE.Mesh(g,m);this.far.add(q);}
    this.count=n;
  }
  towers(w){ // landmarks modelled at true size and place
    const b=new MB(),gy=(x,z)=>{const m=w.mid,c=(m.n-1)/2;return m.h[Math.round(z/m.cell+c)*m.n+Math.round(x/m.cell+c)];};let M,g;const at=(x,z,a=0)=>{g=gy(x,z);M=new THREE.Matrix4().makeRotationY(a).setPosition(x,g,z);},box=(x,y,z,W,H,D,c,e=0)=>b.box(x,y+H/2,z,W,H,D,c,e,0,M),P=(x,y,z)=>V(x,y,z).applyMatrix4(M),rod=(p,q,r,c,r1=r,k=8,e=0)=>b.cyl(P(...p),P(...q),r,r1,c,k,e,0);
    // frustum: square section growing or shrinking with height
    const fr=(y,H,A,B,c,e=0,D=1)=>{const q=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let i=0;i<4;i++){const s=q[i],t=q[(i+1)%4];b.quad(P(s[0]*A,y,s[1]*A*D),P(t[0]*A,y,t[1]*A*D),P(t[0]*B,y+H,t[1]*B*D),P(s[0]*B,y+H,s[1]*B*D),c,e,0);}b.quad(P(-B,y+H,-B*D),P(B,y+H,-B*D),P(B,y+H,B*D),P(-B,y+H,B*D),c,0,0);};
    const JADE=[.20,.46,.42],JD=[.34,.60,.54],GL=[.30,.42,.52],W=[.62,.63,.63];
    // 台北101: tapering base, eight flared pods of eight floors, crown and spire (508 m)
    at(2625,15514,.09);box(0,0,45,70,28,60,[.45,.46,.44]);fr(0,113,32,24,JADE,.35);for(let i=0;i<8;i++){const y=113+i*34;fr(y,31,22.5,29,JADE,.45);fr(y+31,3,29.8,24,JD,.8);for(const s of[-1,1]){box(s*24,y+27,0,3,6,10,[.55,.52,.38],.6);box(0,y+27,s*24,10,6,3,[.55,.52,.38],.6);}}fr(385,14,21,17,JD,.5);fr(399,20,14,13,JADE,.6);fr(419,20,10,8,JD,.8);fr(439,10,6,5,W,.8);rod([0,449,0],[0,492,0],2.6,W,1.8);rod([0,492,0],[0,508,0],1.2,W,.4,8,1);
    // 台北南山廣場 (272 m), two folded-hands slabs, with the stacked boxes of 微風南山 at its foot
    at(2935,15463,.09);for(const s of[-1,1]){const q=[[-27,s*1.5],[27,s*1.5],[27,s*17],[-27,s*17]],T=[[-17,s*1],[17,s*1],[17,s*8],[-17,s*8]],h=s>0?272:250;for(let i=0;i<4;i++){const u=q[i],v=q[(i+1)%4],k=T[(i+1)%4],l=T[i];b.quad(P(u[0],0,u[1]),P(v[0],0,v[1]),P(k[0],h,k[1]),P(l[0],h,l[1]),[.40,.45,.48],.45,0);}b.quad(...T.map(t=>P(t[0],h,t[1])),W,0,0);}for(let i=0;i<4;i++)box(-88+(i&1)*5,i*12,0,64-i*8,10.5,46-i*5,[.52,.42,.24],.8);
    // 國泰置地廣場, home of 微風信義 (212 m)
    at(2857,14790,.09);box(0,0,0,112,34,66,[.48,.47,.45],.5);box(10,34,0,58,168,42,GL,.5);for(const s of[-1,1])box(10+s*30,34,0,3,178,45,W);box(10,202,0,50,10,34,W);
    // 新光人壽保險摩天大樓 (244 m) in front of 台北車站: pink-grey shaft, stepped shoulders and a pointed crown
    at(-2337,14180,.05);const PK=[.50,.40,.37],PG=[.42,.36,.35];box(0,0,14,62,52,86,PG,.35);fr(0,196,18,17,PK,.45);for(const s of[-1,1]){box(s*18.5,0,0,3,178,20,[.60,.54,.50]);box(0,0,s*18.5,20,178,3,[.60,.54,.50]);}fr(196,14,14.5,13.5,PK,.6);fr(210,12,10.5,9.5,PK,.7);fr(222,15,8.5,1.2,[.36,.30,.30],.9);rod([0,236,0],[0,244,0],.8,W,.4);
    // 台北車站: red-brown hipped roof with its open middle
    at(-2155,13989,.05);box(0,0,0,150,24,110,[.55,.48,.42],.4);{const X=88,Z=66,h=22,y=24;for(const s of[-1,1]){b.quad(P(-X,y,s*Z),P(X,y,s*Z),P(X-42,y+h,s*20),P(-X+42,y+h,s*20),[.50,.20,.11],0,0);b.quad(P(s*X,y,-Z),P(s*X,y,Z),P(s*(X-42),y+h,20),P(s*(X-42),y+h,-20),[.44,.17,.10],0,0);}box(0,y+h-2,0,92,3,40,[.30,.34,.36]);}
    // 圓山大飯店: red columns, golden hipped roof (87 m)
    at(...GRAND,-.35);box(0,0,0,118,58,38,[.46,.10,.07],.7);for(let i=0;i<5;i++)box(0,8+i*10.5,0,122,1.2,42,[.70,.60,.42]);{const X=66,Z=28,G=[.62,.40,.10];for(const [y,x,z,h,r] of[[58,X,Z,10,50],[70,X-14,Z-9,17,34]]){if(y>60)box(0,66,0,2*x-14,6,2*z-8,[.46,.10,.07],.7);for(const s of[-1,1]){b.quad(P(-x,y,s*z),P(x,y,s*z),P(r,y+h,s*2),P(-r,y+h,s*2),G,.15,0);b.tri(P(s*x,y,-z),P(s*x,y,z),P(s*r,y+h,0),G,.15,0);}}}
    // 臺北大巨蛋
    at(2125,14579,0);for(let i=0;i<6;i++){const a0=i/6*1.45,a1=(i+1)/6*1.45,R=104;b.cyl(P(0,12+Math.sin(a0)*44,0),P(0,12+Math.sin(a1)*44,0),R*Math.cos(a0),R*Math.cos(a1),[.52,.47,.38],28,.12,0,i===5);}rod([0,0,0],[0,14,0],106,[.42,.40,.36],106,28);
    // 美麗華摩天輪 (100 m)
    at(1880,10040,.6);box(0,0,0,110,30,90,[.52,.44,.40],.5);{const y=65,R=34;for(let i=0;i<32;i++){const a=i/32*6.283,c=(i+1)/32*6.283;rod([Math.cos(a)*R,y+Math.sin(a)*R,0],[Math.cos(c)*R,y+Math.sin(c)*R,0],1.3,[.75,.76,.78],1.3,5,.9);if(i%2==0)rod([0,y,0],[Math.cos(a)*R,y+Math.sin(a)*R,0],.4,[.7,.7,.72],.4,4,.5);}for(const s of[-1,1])rod([s*18,28,4],[0,y,0],1.5,W);}
    // 關渡大橋: three red arches over 淡水河
    {const [A,B]=GUANDU,a=Math.atan2(-(B[1]-A[1]),B[0]-A[0]),L=Math.hypot(B[0]-A[0],B[1]-A[1]);at((A[0]+B[0])/2,(A[1]+B[1])/2,a);const RD=[.58,.075,.05];box(0,14,0,L,2.5,19,[.50,.48,.46]);for(const [c,l,h] of[[0,165,32],[-154,143,26],[154,143,26]])for(const s of[-9,9])for(let i=0;i<18;i++){const f=t=>[c+(t-.5)*l,15+h*4*t*(1-t),s],p=f(i/18),q=f((i+1)/18);rod(p,q,1.5,RD,1.5,6,.4);if(i%2)rod(p,[p[0],15,s],.35,RD,.35,4);}for(let i=-3;i<=3;i++)box(i*77+38,-12,0,5,27,14,[.5,.5,.48]);}
    this.tm=objMat(.35);this.add(b.geo(),this.tm,this.far);
  }
  dispose(){for(const G of[this.near,this.far])for(const m of G.children){m.geometry.dispose();m.material.dispose();}}
}
