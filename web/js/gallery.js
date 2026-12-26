// Road galleries hewn into the marble walls of 太魯閣 (燕子口, 九曲洞): one folded sheet of rock per gallery – up the back wall, along the ceiling to the lip,
// round it and up the outside until it meets the mountain. At both mouths the outside closes in on the inside, so there is no cut edge anywhere.
// +x runs along the road, +z towards the ravine, y=0 is the snow on the road. The rock carries its own shade: how far each point lies from daylight.
import * as THREE from 'three';
import {COMMON,SURF,LIGHT,mat} from './glsl.js';
import {RUBBLE} from './rubble.js';
import {objShadow} from './props.js';
const cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,v)=>{const t=cl((v-a)/(b-a),0,1);return t*t*(3-2*t);};
const h3=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s);};
const vn=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),s=t=>t*t*(3-2*t),u=s(x-i),v=s(y-j),w=s(z-k),q=(a,b,c)=>h3(i+a,j+b,k+c);return mix(mix(mix(q(0,0,0),q(1,0,0),u),mix(q(0,1,0),q(1,1,0),u),v),mix(mix(q(0,0,1),q(1,0,1),u),mix(q(0,1,1),q(1,1,1),u),v),w);};
// the section [z, y]: inside from the foot of the wall to the lip, outside from the lip to the mountain behind
const IN=[[-4.35,-1.6],[-4.45,.2],[-4.7,1.5],[-4.75,2.8],[-4.45,4.1],[-3.8,5.2],[-2.7,6.0],[-1.3,6.45],[.2,6.55],[1.7,6.4],[3.0,6.15],[4.0,5.95],[4.75,6.05]],
  OUT=[[5.35,6.6],[5.75,7.7],[5.7,9.2],[5.0,11.2],[3.7,13.2],[1.9,15.2],[-.4,17.2],[-3.2,19.2],[-6.4,21.2],[-9.8,23.2],[-13.4,25.4],[-17,27.4]],K=IN.length+OUT.length;
// light of day that gets in at x, z
const day=(x,z,X)=>cl(Math.exp(-Math.max(0,4.4-z)/4.6)*.92+Math.exp(-Math.max(0,X-Math.abs(x))/3.2)*.8,0,1);
export function gallery(m,P,g){
  const X=m.w/2,n=Math.round(m.w/.95),sd=(m.x*.37+m.z*.61)%97,t0=sd*7,p=[],a=[],ix=[],
    at=(i,k)=>{if((i===0||i===n)&&k>=IN.length)k=IN.length-1-Math.round((k-IN.length+1)*(IN.length-1)/OUT.length);/* the mouths: outside and inside are one line */const t=i/n*2-1,e=Math.abs(t),open=1+.10*Math.pow(e,7),base=k<IN.length?IN[k]:null;let z,y,out=0;
      if(base){z=base[0]*open;y=base[1]*(base[1]>0?open:1);}
      else{const j=k-IN.length,c=IN[cl(IN.length-1-Math.round((j+1)*(IN.length-1)/OUT.length),0,IN.length-1)],s=Math.pow(1-Math.pow(e,5),.45);out=s;z=mix(c[0]*open,OUT[j][0],s);y=mix(c[1]*(c[1]>0?open:1),OUT[j][1],s);}
      let x=t*X;
      // big shapes, then blocks broken out along the layers; the outside is rougher
      const N=(f,o)=>vn(x*f+sd,y*f*1.25+o,z*f+sd*.3)-.5,step=Math.floor((y+x*.16+sd)*.85),blk=h3(Math.floor(x/2.3+step*.37+sd),step,3)-.5;
      const amp=base?1:1+1.5*out,chip=h3(Math.floor(x/1.15+sd),Math.floor(y/.9+x*.2),Math.floor(z/1.3))-.5,d=(N(.23,7)*1.5+N(.62,19)*.9+blk*.55+chip*.5)*amp;
      if(base){if(k<5)z=Math.min(-3.75,z-Math.abs(d)*.75+.25);else if(k<IN.length-1){y=Math.max(5.6,y+d*.7);z+=N(.5,31)*.5;}else{y=Math.max(5.6,y+d*.55);z+=d*.5;}}
      else{z+=d*(.35+.75*out);y+=N(.31,41)*2.2*out;if(z>-4&&y<5.7)y=5.7;}
      x+=(N(.55,53)*1.5)*(.35+.9*Math.pow(e,6))+(e>.999?Math.sign(t)*(N(.9,61)*1.6):0);
      return [x,y,z];};
  for(let i=0;i<=n;i++)for(let k=0;k<K;k++){const q=at(i,k),v=P(...q),inn=k<IN.length;p.push(v.x,v.y,v.z);
    // shade, inside or outside, where water seeps out and freezes, metres along the road
    a.push(inn?mix(.24,.94,day(q[0],q[2],X)):mix(.78,1,sm(5.5,9,q[1])),inn?1-sm(3.8,5,q[2]):0,inn?sm(.52,.80,vn(q[0]*.33+sd,1.5,sd))*sm(6.6,4.5,q[1]):0,t0+q[0]);}
  for(let i=0;i<n;i++)for(let k=0;k<K-1;k++){const A=i*K+k,B=A+K;if((i+k)&1)ix.push(A,B,A+1,B,B+1,A+1);else ix.push(A,B,B+1,A,B+1,A+1);}
  // pillars left standing between the windows of the longer dark ones
  if(h3(sd,5,1)>.45){const c=h3(sd,6,2)>.5?[-.36,.30]:[.02];for(const f of c){const o=p.length/3,R=9,L=8,cx=f*X,w=1.25+.7*h3(sd,f*9,4);for(let j=0;j<=L;j++)for(let i=0;i<=R;i++){const u=j/L,an=(i%R)/R*Math.PI*2,fl=1+.95*Math.pow(Math.abs(u*2-1),3)*(u>.5?1.25:.6),y=mix(-2.2,7.0,u),r=1+(vn(Math.sin(an)*1.7+sd+f*31,y*.8,Math.cos(an)*1.7)-.5)*.75;
        const x=cx+Math.sin(an)*w*fl*r,z=Math.max(3.72,5.05+Math.cos(an)*.98*fl*r),v=P(x,y,z);p.push(v.x,v.y,v.z);a.push(mix(.42,.95,sm(3.6,5.6,z)),1-sm(3.9,5.2,z),0,0);}
      for(let j=0;j<L;j++)for(let i=0;i<R;i++){const A=o+j*(R+1)+i,B=A+R+1;ix.push(A,A+1,B,A+1,B+1,B);}}}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('aA',new THREE.Float32BufferAttribute(a,4));{/* which layer of the stone a point lies in, and how much water runs down there: slow to change, so once per point will do */const c=[];for(let i=0;i<p.length;i+=3){const x=p[i],y=p[i+1],z=p[i+2];c.push(y*1.15+x*.21-z*.16+(vn(x/15,y/22,z/15)-.5)*9,.5+(vn((x+z)/1.9,y/13,sd)*.65+vn((x+z)/.95,y/9,sd+5)*.35-.5)*.62);}G.setAttribute('aB',new THREE.Float32BufferAttribute(c,2));}
  G.setIndex(ix);G.computeVertexNormals();G.computeBoundingSphere();
  // the shade on the snow of the road: a thin sheet that follows it
  const S={p:[],a:[],i:[]},nx=26,nz=10;for(let i=0;i<=nx;i++)for(let k=0;k<=nz;k++){const x=mix(-X-1.5,X+1.5,i/nx),z=mix(-4.9,5.4,k/nz),v=P(x,0,z);S.p.push(v.x,g(v.x,v.z)+.07,v.z);S.a.push(i===0||i===nx||k===nz?1:mix(.40,1,day(x,z,X)));}
  for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){const A=i*(nz+1)+k,B=A+nz+1;S.i.push(A,A+1,B,B,A+1,B+1);}
  // points of the lip and of the wall where ice hangs
  const hang=[];for(let i=1;i<n;i++)for(const k of[IN.length-1,IN.length-2,5,6]){const r=h3(i,k,sd);if(r>(k>8?.45:.86))hang.push([...at(i,k),(k>8?.25+1.0*h3(i,k,sd+3)*h3(k,i,sd):.6+1.3*h3(i,k,sd+3))*(vn(i*.35,k,sd)*1.3)]);}
  return {G,S,hang};}
const VS='attribute vec4 aA;attribute vec2 aB;varying vec3 vP,vN;varying vec4 vA;varying vec2 vB;void main(){vP=position;vN=normal;vA=aA;vB=aB;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
const FS=/*glsl*/`${COMMON}${SURF}${LIGHT}varying vec3 vP,vN;varying vec4 vA;varying vec2 vB;uniform float uFine;${RUBBLE}
void main(){vec3 N=normalize(vN),V=uCam-vP;float d=length(V);V/=d;gX=dFdx(vP);gY=dFdy(vP);vec3 W=max(rubW(N)-.26,0.);W/=W.x+W.y+W.z;/* mostly one side is enough: fewer reads */float t1,t2=.5;vec4 r=rub(vP,W,17.,t1);r.w=mix(1.,r.w,.7);
 // folded bands of white, grey and near black; the inside is greyed by water and exhaust
 float s=vB.x,B=texture2D(tNoise,vec2(s/29.,.31)).g,w=vB.y;
 vec3 a=mix(vec3(.135,.14,.147),vec3(.40,.395,.38),smoothstep(.34,.60,B));a=mix(a,vec3(.60,.585,.55),smoothstep(.58,.74,B)*.8);a=mix(a,a*vec3(1.22,1.0,.74),smoothstep(.50,.66,w)*.7);a*=mix(1.,.66,vA.y);
 float ao=vA.x*r.w;a*=.55+.95*t1;vec3 f=r.xyz*3.4;float k=uFine*smoothstep(24.,8.,d);/* the low setting does without the fine grain */if(k>.01){vec4 q=rub(vP+3.7,W,4.6,t2);f+=q.xyz*2.1*k;ao*=mix(1.,q.w,.55*k);a*=mix(1.,.6+.8*t2,k);}
 {vec3 h=normalize(cross(gX,gY));/* the flat faces the rock breaks along */N=mix(N,dot(h,N)<0.?-h:h,.55);}N=normalize(N+f);float wet=smoothstep(.50,.72,w)*vA.y,gl=.05+.16*wet;a*=1.-.38*wet;
 // frozen seepage: strands of ice that ran down the wall and grew together
 if(vA.z>.01){vec2 q=vec2(vA.w,vP.y*.11);float e=texture2D(tNoise,q*.55).g,e1=texture2D(tNoise,q*.55+vec2(.011,0.)).g,e2=texture2D(tNoise,q*1.9+.3).g,ic=smoothstep(.40,.62,vA.z*1.05+(e-.5)*1.9+(e2-.5)*.5-.12);
  vec3 I=mix(vec3(.40,.49,.54),vec3(.80,.85,.88),smoothstep(.34,.68,e*.6+e2*.4));a=mix(a,I,ic*.86);vec3 T=normalize(vec3(N.z,0.,-N.x)+1e-4);N=normalize(mix(N,normalize(normalize(vN)+T*(e1-e)*9.),ic*.85));gl=mix(gl,.9,ic);ao=mix(ao,vA.x*1.15,ic);}
 float sn=(1.-vA.y)*smoothstep(.42,.74,normalize(vN).y+(t1-.5)*.35+(r.w-1.)*.25);a=mix(a,vec3(.88,.91,.95),sn);N=normalize(mix(N,normalize(vN),sn*.75));ao=mix(ao,1.,sn*.8);gl*=1.-sn;
 float sh=sunShadow(vP,N);vec3 c=lit(a,N,vP,sh,0.,ao);vec3 H=normalize(V+uSunDir);float F=.04+.96*pow(1.-clamp(dot(N,V),0.,1.),5.);c+=(uHor*F*.55*vA.x+uSunCol*sh*pow(max(dot(N,H),0.),60.)*.5)*gl;gl_FragColor=vec4(fog(c,vP),1.);}`;
// add(mesh, shadow or null) puts them into the scene
export function galleries(L,add){if(!L.length)return;const m=mat({vertexShader:VS,fragmentShader:FS}),s=objShadow();for(const q of L)add(new THREE.Mesh(q.G,m),new THREE.Mesh(q.G,s));
  const p=[],a=[],ix=[];for(const {S} of L){const o=p.length/3;for(const v of S.p)p.push(v);for(const v of S.a)a.push(v);for(const v of S.i)ix.push(o+v);}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('aO',new THREE.Float32BufferAttribute(a,1));G.setIndex(ix);
  const q=new THREE.Mesh(G,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-24,vertexShader:'attribute float aO;varying float v;void main(){v=aO;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying float v;void main(){if(v>.995)discard;gl_FragColor=vec4(v*mix(vec3(.93,.96,1.),vec3(1.),v),1.);}'}));q.frustumCulled=false;q.renderOrder=2;add(q,null);}
