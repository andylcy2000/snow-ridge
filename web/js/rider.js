// Rider: one skinned body (body.js) posed by balance. The pelvis goes where the centre of mass must sit for the current
// turn, legs and arms are solved by two-bone IK inside human joint limits, and the skis take the tilt of the shins.
import {Tr,Nm} from './i18n.js';
import {stepPose} from './physics.js';
import {skiFoot,hand,pushFoot,skiHop} from './gait.js';
import * as THREE from 'three';
import {MB,objMat,objShadow,lightVP} from './props.js';
import {COMMON,SURF,LIGHT,mat} from './glsl.js';
import {bodyGeo,J,BI,BONES,footX,kneeX} from './body.js';
import {flex} from './wear.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion(),lerp=THREE.MathUtils.lerp,cl=THREE.MathUtils.clamp;
const X1=V(1,0,0),Y1=V(0,1,0),Z1=V(0,0,1),Rx=a=>Q().setFromAxisAngle(X1,a),Ry=a=>Q().setFromAxisAngle(Y1,a),Rz=a=>Q().setFromAxisAngle(Z1,a),mul=(...q)=>q.reduce((a,b)=>a.multiply(b),Q());
const basis=(y,z)=>{y=y.clone().normalize();const w=z.clone().addScaledVector(y,-z.dot(y)).normalize(),x=V().crossVectors(y,w);return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,w));};
const hex=h=>{const c=new THREE.Color(h);return [c.r,c.g,c.b];};
export const SUITS=[{n:Tr('柿'),j:'#d9541e',j2:'#2a2d33',p:'#23262c',h:'#f0ede4',g:'#e8a21c'},{n:Tr('藍'),j:'#1c4f8f',j2:'#e7e2d4',p:'#c9b68c',h:'#16181c',g:'#d8532a'},{n:Tr('抹茶'),j:'#6f8f3a',j2:'#29352a',p:'#2b2f36',h:'#e9e6dc',g:'#c94f7c'},{n:Tr('紅白'),j:'#c4202c',j2:'#f2efe8',p:'#ece8de',h:'#c4202c',g:'#2f7fc1'}];
// people of the story who are not on the player's list of clothes
SUITS.star={j:'#d23a5c',j2:'#5c2030',p:'#2a3246',h:'#d8d2c4',g:'#e6b7c4'};SUITS.owner={j:'#6a4a86',j2:'#e2ded4',p:'#3a3f48',h:'#2a2d33',g:'#e8a21c'};SUITS.star2={j:'#2a4478',j2:'#1a2338',p:'#2a3246',h:'#15161a',g:'#d8d2c4'};
const TH=J.hipY-J.knee,SH=J.knee,UA=J.ua,FA=J.fa+.075,FW=.26; // thigh, shin, upper arm, forearm to grip, half stance on the board
// ---- skis, board, poles
export function plank(L,wt,ww,twin,cols){const b=new MB(),n=48,th=.013,pt=i=>{const t=Math.sin((i/n*2-1)*Math.PI/2),z=t*L/2,a=Math.abs(t),tip=t>0||twin,c0=tip?.86:.965,w=(ww+(wt-ww)*a*a*(tip?1:.75))*(a>c0?Math.sqrt(Math.max(.0004,1-((a-c0)/(1-c0))**2)):1)/2,lift=a>.82&&tip?Math.pow((a-.82)/.18,1.8)*(twin?.055:.085):a>.95?(a-.95)*.3:0;return [z,w,lift,(t+1)/2];};
  for(let i=0;i<n;i++){const [z0,w0,y0,u]=pt(i),[z1,w1,y1]=pt(i+1),c=cols[Math.min(cols.length-1,Math.floor(u*cols.length))];b.quad(V(-w0,y0+th,z0),V(-w1,y1+th,z1),V(w1,y1+th,z1),V(w0,y0+th,z0),c,0,0);b.quad(V(-w0,y0,z0),V(w0,y0,z0),V(w1,y1,z1),V(-w1,y1,z1),[.05,.05,.06]);for(const s of[-1,1])b.quad(V(s*w0,y0,z0),V(s*w0,y0+th,z0),V(s*w1,y1+th,z1),V(s*w1,y1,z1),[.62,.64,.67]);}
  const D=[.055,.058,.066],S=[.50,.52,.55];
  if(twin){for(const s of[1,-1]){const M=new THREE.Matrix4().makeRotationY(footYaw(s)).setPosition(0,0,s*FW),B=(x,y,z,w,h,d,c)=>b.box(x,y,z,w,h,d,c,0,0,M);B(0,.023,0,.12,.020,.25,D);for(const k of[-1,1])B(k*.064,.052,-.015,.010,.055,.22,D);
      for(let k=0;k<5;k++){const a=-.55+k*.275;B(Math.sin(a)*.085,.135+Math.cos(a)*.020,-.135-.012*Math.cos(a),.040,.185,.010,[.09,.095,.105]);} // highback cradles the calf
      const strap=(z0,h,w,r)=>{for(let k=0;k<8;k++){const p=q=>{const a=-1.45+q*2.9/8;return V(Math.sin(a)*r,.045+Math.cos(a)*h,z0+Math.cos(a)*.03).applyMatrix4(M);};b.cyl(p(k),p(k+1),w,w,k===6?S:D,6);}};strap(.045,.112,.011,.068);strap(.135,.082,.010,.064);}}
  else{b.box(0,.020,-.005,.058,.014,.40,D,0,0);b.box(0,.040,.172,.070,.040,.060,[.10,.105,.12],0,0);b.box(0,.048,.128,.076,.016,.030,S,0,0);b.box(0,.044,-.165,.064,.048,.062,[.10,.105,.12],0,0);b.box(0,.070,-.150,.044,.030,.030,D,0,0);b.box(0,.024,-.265,.066,.012,.012,S,0,0);}
  return b.geo();}
const sm01=x=>x*x*(3-2*x);
const footYaw=s=>-Math.PI/2+(s>0?.26:-.10); // regular stance: +15° front, -6° back
function poleGeo(hue){const b=new MB();b.cyl(V(0,.075,0),V(0,-1.0,0),.0085,.0055,[.60,.62,.66],8);b.cyl(V(0,.085,0),V(0,-.065,0),.0165,.0145,[.03,.032,.036],10);b.cyl(V(0,.084,0),V(0,.096,0),.021,.018,[.03,.032,.036],10);b.cyl(V(0,-.18,0),V(0,-.42,0),.0088,.0080,hue,8);b.cyl(V(0,-.93,0),V(0,-.942,0),.012,.045,[.03,.032,.036],12);return b.geo();}
// ---- cloth and hard-shell shading, painted from bind-space coordinates
const BV=sh=>/*glsl*/`${COMMON}attribute float aR;attribute vec4 aB,aW;attribute vec3 aC,aD,aN1;attribute vec2 aO;uniform mat4 uB[16],uLVP;uniform vec4 uFx;uniform float uHide,uWear;varying vec3 vP,vN,vB,vM;varying float vR,vH,vA;
void main(){mat4 S=uB[int(aB.x)]*aW.x+uB[int(aB.y)]*aW.y+uB[int(aB.z)]*aW.z+uB[int(aB.w)]*aW.w;vec3 p=position,n=normal;vB=p;vA=1.;
// the folds follow hips and knees from the tall fitting to the deep one
if(uWear>.5){vB=aC;vA=aO.x;if(aR<1.5){float s=smoothstep(-.06,.06,aC.x),h=mix(uFx.y,uFx.x,s),k=aR>.5?h:mix(mix(uFx.w,uFx.z,s),h,smoothstep(.50,.68,aC.y));p=mix(p,aD,k);n=mix(n,aN1,k);vA=mix(aO.x,aO.y,clamp(k,0.,1.));}}
mat3 T=mat3(S);vec4 w=modelMatrix*S*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*(uWear>.5?mat3(cross(T[1],T[2]),cross(T[2],T[0]),cross(T[0],T[1]))*n:T*n));vM=n;vR=aR;
bool arm=aB.x>9.5;vH=0.;if(uHide>.5&&((aR>1.5&&aR<6.5)||aR==10.||aR>12.5||(aR>.5&&aR<1.5&&!arm)))vH=1.;if(uHide>1.5&&aR>.5&&aR!=7.&&aR!=11.&&aR!=12.)vH=1.;gl_Position=${sh?'uLVP*w':'projectionMatrix*viewMatrix*w'};${sh?'':`
// trousers under the jacket count as lying 5 cm deeper: they never show through it
if(uWear>.5&&aR<.5&&aC.y>.70){vec4 q=projectionMatrix*viewMatrix*vec4(vP+normalize(vP-cameraPosition)*.05*smoothstep(.70,.77,aC.y),1.);gl_Position.z=q.z/q.w*gl_Position.w;}`}}`;
export {BF as BODY,BN as BODY2};
const FHEAD=/*glsl*/`${COMMON}${SURF}${LIGHT}varying vec3 vP,vN,vB,vM;varying float vR,vH,vA;uniform vec3 cJ,cK,cL,cH,cG;uniform float uBoard,uPack;
vec3 bump(vec3 P,vec3 N,float h){vec3 sx=dFdx(P),sy=dFdy(P),r1=cross(sy,N),r2=cross(N,sx);float D=dot(sx,r1);vec3 g=sign(D)*(dFdx(h)*r1+dFdy(h)*r2);vec3 q=(abs(D)*N-g)*1e6;float l=dot(q,q);return l>1e-12?q*inversesqrt(l):N;}
float ln(float d,float w){float a=fwidth(d)*.8+.0004;return 1.-smoothstep(w-a,w+a,abs(d));}
float bnd(float v,float a,float b){float w=fwidth(v)*.8+.0004;return smoothstep(a-w,a+w,v)*(1.-smoothstep(b-w,b+w,v));}
float tri3(vec3 p,vec3 n){n=n*n;return texture2D(tNoise,p.zy).g*n.x+texture2D(tNoise,p.xz).g*n.y+texture2D(tNoise,p.xy).g*n.z;}
void main(){if(vH>.5)discard;vec3 N=normalize(vN),V=normalize(uCam-vP);if(dot(N,V)<-.2)N=-N;vec3 b=vB,M=normalize(vM);float X=abs(b.x)-(vR<.5?${J.spl}*max(0.,${J.hipY}-b.y):0.),fr=step(0.,b.z),d=length(vP-uCam),nr=smoothstep(26.,5.,d),ao=1.,cloth=0.,gl=.08,pw=24.,h=0.,wet=0.;float skin=0.,dir=1.;vec3 a=vec3(.5),refl=vec3(1.);
float w0=tri3(b*.62,M),w1=tri3(b*2.6+.3,M);
`,FTAIL=/*glsl*/`N=bump(vP,N,h*nr);float sn=smoothstep(.62,.80,tri3(b*2.3+.17,M)+wet*.30-.05);sn=max(sn*wet,0.);a=mix(a,vec3(.82,.86,.92),sn*.75);
vec3 H=normalize(V+uSunDir);float sh=sunShadow(vP,N)*dir,nv=max(dot(N,V),0.),F=.04+.96*pow(max(1.-nv,0.),5.);vec3 c=lit(a,N,vP,sh,cloth*.14,ao);c+=uBounce*a*max(-N.y,0.)*.35;
if(skin>.5){float nl=dot(N,uSunDir);c+=a*vec3(.42,.11,.05)*uSunCol*sh*smoothstep(-.35,.25,nl)*(1.-smoothstep(.0,.6,nl));}
vec3 R=reflect(-V,N);vec3 en=mix(vec3(.62,.68,.78)*(uHor*.6+uSunCol*.10),skyBase(R),smoothstep(-.12,.10,R.y));c+=refl*(en*(vR>4.5&&vR<5.5?.55+.45*F:F*.7)+uSunCol*sh*pow(max(dot(N,H),0.),pw)*(pw>100.?1.6:.6))*gl*ao;
c+=cloth*a*(skyBase(-V)*.45+uSunCol*sh*.55)*pow(max(1.-nv,0.),3.)*ao;gl_FragColor=vec4(fog(c,vP),1.);}`;
// far people: the plain body
const BF=FHEAD+/*glsl*/`if(vR<.5){cloth=1.;a=cL;float kp=bnd(b.y,.33,.545)*smoothstep(.02,.035,b.z)*bnd(X,.045,.150);a*=1.-.22*kp;float sm=ln(b.z+.004,.0022)*step(.12,X)+ln(b.y-.545,.0016)*kp+ln(b.y-.33,.0016)*kp;float pk=bnd(b.y,.60,.735)*bnd(b.z,-.055,.055)*step(.13,X);a*=1.+.07*pk;sm+=pk*(ln(b.y-.705,.0018));a*=1.-.45*clamp(sm,0.,1.);a=mix(a,vec3(.035),bnd(b.y,0.,.10)*step(X,.060)*.8);h=(w0-.5)*.016+(w1-.5)*.0010;h-=.0016*clamp(sm,0.,1.);ao=1.-.40*smoothstep(.06,-.02,X)*smoothstep(.95,.70,b.y);ao*=.70+.30*smoothstep(.745,.68,b.y);wet=smoothstep(.24,.03,b.y)*.75;}
else if(vR<1.5){cloth=1.;float t=(X-${J.shX})*${J.arm[0]}-(b.y-${J.shY})*${-J.arm[1]},arm=smoothstep(.03,.07,t)*step(-.125,(X-${J.shX})*${-J.arm[1]}+(b.y-${J.shY})*${J.arm[0]});a=cJ;float yk=(1.-arm)*step(0.,b.y-1.335-.05*fr*smoothstep(.0,.15,X))*step(b.y,1.475);a=mix(a,cK,yk*.0);
 float sm=ln(b.y-1.335-.05*fr*X/.15,.0016)*(1.-arm)+ln(t-.045,.0018)*step(1.2,b.y);float zp=ln(b.x,.0052)*fr*bnd(b.y,.73,1.565);float pz=ln((X-.128)-(.98-b.y)*.42,.0038)*fr*bnd(b.y,.885,1.03);float cp=ln(b.x-.075-(b.y-1.3)*.1,.0034)*fr*bnd(b.y,1.235,1.335);
 float st=bnd(X,.079,.117)*(1.-arm)*bnd(b.y,1.045,1.60)*step(b.y,1.49);float ss=ln(b.y-1.262,.0085)*fr*step(X,.085);float hb=ln(b.y-.972,.013)*(1.-arm)*step(.02,X);
 a=mix(a,cK,bnd(t,.505,.60)*arm);sm+=ln(t-.505,.0016)*arm;a=mix(a,cK*.75,step(1.532,b.y)*.85);a=mix(a,cK*.8,clamp(zp+pz+cp,0.,1.)*.9);a*=1.-.40*clamp(sm,0.,1.);a=mix(a,vec3(.028,.030,.035),clamp(max(st,max(ss,hb)),0.,1.));float bk=ln(b.y-.972,.017)*step(X,.022)*fr;a=mix(a,vec3(.05),bk);
 h=(w0-.5)*.019*(1.-.8*st)+(w1-.5)*.0010;h-=.002*clamp(sm+zp+pz,0.,1.);h+=0.;ao=1.-.30*smoothstep(.10,.0,abs(X-.185))*smoothstep(1.34,1.20,b.y)*(1.-arm);ao*=1.-.35*smoothstep(-.10,-.13,b.z)*bnd(b.y,1.0,1.42);ao*=.75+.25*smoothstep(.0,.05,abs(b.y-1.515)+step(b.y,1.45));wet=.25*smoothstep(1.40,1.46,b.y)*step(.4,M.y);}
else if(vR<2.5){cloth=.7;a=vec3(.050,.056,.066);float z1=min(abs(b.y-1.300),abs(b.y-1.185));a=mix(a,cG*.55,bnd(X,.060,.071)*0.+ln(b.y-1.10,.010)*step(b.z,-.255)*step(X,.028));a=mix(a,vec3(.16),1.-smoothstep(.002,.0045,z1));a*=1.+.35*step(1.318,b.y);h=(w0-.5)*.010+(w1-.5)*.0012;wet=.35*step(.5,M.y);}
else if(vR<3.5){a=cH;gl=.55;pw=160.;float ve=bnd(X,.031,.049)*step(.098,b.y)*bnd(b.z,-.042,.072);a=mix(a,vec3(.018),ve);a=mix(a,cG*.9,bnd(X,.069,.079)*step(.055,b.y)*.85);float ear=step(b.y,.004)*step(.080,X)*step(b.z,.06);a=mix(a,vec3(.040,.042,.048),ear);float bd=ln(b.y-.034-.10*(b.z+.14)*.0,.0165)*step(b.z,.070);a=mix(a,vec3(.030,.032,.037),bd);a=mix(a,cG,ln(b.y-.034,.0035)*step(b.z,.070));gl*=1.-.9*max(ear,bd);ao=.6+.4*smoothstep(-.06,.04,b.y);}
else if(vR<4.5){a=vec3(.030,.032,.036);gl=.25;}
else if(vR<5.5){a=cG*.22;gl=1.;pw=240.;refl=mix(vec3(1.),cG*1.5+.12,.8);}
else if(vR<6.5){float gt=smoothstep(-.044,-.050,b.y+b.z*.05);a=mix(vec3(.52,.33,.24),cK*.72+.02,gt);cloth=gt;h=(w1-.5)*.004*gt;ao=.62+.38*smoothstep(-.12,-.02,b.y);}
else if(vR<7.5){float s=sign(b.x),x=(b.x-s*${footX.toFixed(4)})*s+${J.spl}*max(0.,b.y);if(uBoard<.5){gl=.35;pw=70.;a=vec3(.055,.060,.070);a=mix(a,vec3(.62,.63,.62),step(b.y,.018-b.z*.25)*step(-.085,b.y)*.92);a=mix(a,cG,ln(b.y-.022+b.z*.25,.004));float bu=0.;bu=max(bu,bnd(b.y,.142,.158)*step(.052,b.z));bu=max(bu,bnd(b.y,.077,.093)*step(.055,b.z));bu=max(bu,bnd(b.y,-.018,-.002)*step(.082,b.z)*step(b.z,.10));bu=max(bu,bnd(b.y,-.038,-.022)*step(.122,b.z)*step(b.z,.14));a=mix(a,vec3(.48,.50,.53),bu);a=mix(a,vec3(.03),step(b.y,-.088));}
 else{cloth=.3;a=vec3(.115,.085,.060);a=mix(a,vec3(.60,.56,.48),bnd(b.y,-.125,-.082));float la=step(.03,b.z+b.y*.3)*step(abs(x),.030)*step(-.055,b.y);a=mix(a,mix(vec3(.05),vec3(.42,.38,.30),smoothstep(.3,.8,sin((b.y+b.z*.55)*190.+x*40.*sign(x)))),la*nr);a=mix(a,cK*.8,step(.165,b.y));h=(w1-.5)*.003;}wet=smoothstep(.02,-.09,b.y)*.8;}
else{cloth=.35;a=vec3(.045,.048,.055);a=mix(a,cK*.7,step(b.z,-.090));a=mix(a,cG*.8,ln(b.z+.052,.005));a=mix(a,vec3(.24,.16,.10),step(.012,b.z)*step(abs(b.x),.02)*.0);h=(w1-.5)*.004;gl=.10;}
`+FTAIL;
// near people: clothes that were really hung on them
const BN=FHEAD+/*glsl*/`if(vR<.5){cloth=1.;a=cL;float n2=smoothstep(12.,3.,d);
 float sm=ln(b.z+.004,.0016)*step(.12,X)+ln(b.y-.030,.0013)+ln(b.y-.022,.0010);float kp=bnd(b.y,.345,.535)*smoothstep(.02,.03,b.z);sm+=(ln(b.y-.345,.0014)+ln(b.y-.535,.0014))*smoothstep(.02,.03,b.z);a*=1.-.10*kp;
 float pz=b.z+.012,pk=bnd(b.y,.585,.735)*bnd(pz,-.062,.062)*step(.125,X);sm+=step(.125,X)*step(abs(pz),.0635)*step(.584,b.y)*step(b.y,.737)*(ln(abs(pz)-.062,.0016)+ln(b.y-.585,.0016)+ln(b.y-.735,.0016)+1.4*ln(b.y-.700,.0020));a*=1.+.07*pk;
 float vz=ln(b.z+.004,.0036)*step(.12,X)*bnd(b.y,.36,.57);a=mix(a,vec3(.030),vz*.85);a=mix(a,vec3(.032,.034,.038),bnd(b.y,-.2,.135)*step(X,.075)*.85);
 a*=1.-.42*clamp(sm,0.,1.);h=(w1-.5)*.0012-.0016*clamp(sm+vz,0.,1.)+.0010*pk;wet=smoothstep(.22,.03,b.y)*.75;}
else if(vR<1.5||vR>12.5&&vR<13.5){cloth=1.;a=cJ;if(vR<2.){float t=(X-${J.shX})*${J.arm[0]}-(b.y-${J.shY})*${-J.arm[1]},arm=smoothstep(.03,.07,t)*step(-.125,(X-${J.shX})*${-J.arm[1]}+(b.y-${J.shY})*${J.arm[0]}),bd=1.-arm;
 float yl=b.y-1.315-.05*fr*smoothstep(0.,.15,X),sm=ln(yl,.0015)*bd+ln(t-.045,.0017)*step(1.2,b.y)+(ln(b.y-.768,.0012)+ln(b.y-.760,.0010))*bd+ln(t-.300,.0014)*arm*step(b.z,.02);
 float zp=ln(b.x,.0050)*fr*bnd(b.y,.70,1.565),fl=ln(b.x-.011,.0013)*fr*step(b.y,1.50),pz=ln((X-.120)-(.955-b.y)*.42,.0036)*fr*bnd(b.y,.845,1.005)*bd,cp=ln(b.x-.066-(b.y-1.24)*.1,.0032)*fr*bnd(b.y,1.165,1.275)*bd,ap=ln(b.y-1.18-X*.1,.0026)*0.;
 float pf=bnd(b.y,.80,.985)*bnd(X,.075,.165)*fr*bd;sm+=fr*bd*bnd(b.y,.80,.985)*ln(X-.078,.0013)*.8+fr*bd*bnd(X,.078,.17)*ln(b.y-.80,.0013)*.8;
 a=mix(a,cK*.75,step(1.530,b.y)*.85);a=mix(a,cK*.8,arm*bnd(t,.470,.60));sm+=ln(t-.470,.0016)*arm;a=mix(a,cK*.7+.01,clamp(zp+pz+cp,0.,1.)*.9);sm+=fl*.6;a*=1.-.40*clamp(sm,0.,1.);
 float st=uPack*bnd(X,.078,.118)*bd*bnd(b.y,1.060,1.60)*step(b.y,1.49),ss_=uPack*ln(b.y-1.255,.0080)*fr*step(X,.085)*bd,sb=uPack*ln(b.y-1.255,.0135)*fr*step(X,.017);float str=clamp(max(st,ss_),0.,1.);a=mix(a,vec3(.028,.030,.035)*(1.+.5*ln(X-.098,.0050)),str);a=mix(a,vec3(.055),sb);if(str>.5){cloth=.4;}
 float lg=fr*bnd(b.x,-.118,-.080)*bnd(b.y,1.215,1.229);a=mix(a,vec3(.80,.80,.77),lg*(1.-str)*.9);
 h=(w1-.5)*.0012-.0018*clamp(sm+zp+pz+cp,0.,1.)+.0035*str+.0015*sb;wet=.25*smoothstep(1.40,1.46,b.y)*step(.4,M.y);}
 else{h=(w1-.5)*.0012;a*=1.-.35*ln(X,.0014);wet=.30*step(.55,M.y);}}
else if(vR<2.5){cloth=.55;a=vec3(.046,.051,.060);float bz=step(b.z,-.255),sp=bnd(X,.0425,.0615)*step(b.z,-.235)*step(1.09,b.y);a*=1.+.30*step(1.324,b.y);float sm=max(ln(b.y-1.324,.0020),ln(b.y-1.228,.0018)*step(-.262,b.z));a=mix(a,vec3(.15),sm*.8);a=mix(a,vec3(.020),sp);a=mix(a,vec3(.022),step(${.121},X)*max(bnd(b.y,1.064,1.086),bnd(b.y,1.274,1.296)));
 a=mix(a,vec3(.10),sp*bnd(b.y,1.262,1.290));float zz=ln(b.y-1.192,.0030)*bz*step(X,.085);a=mix(a,cG*.55,zz);a=mix(a,cG*.75,bnd(b.y,1.062,1.090)*bz*step(abs(b.x-.0),.024));a=mix(a,vec3(.02),step(1.405,b.y)*step(X,.028));h=(w1-.5)*.0016-.0015*zz;wet=.35*step(.5,M.y);}
else if(vR<3.5){a=cH;gl=.50;pw=140.;float e=length((b-vec3(0.,.032,-.008))/vec3(.116,.112,.140));float dk=smoothstep(.975,.955,e);a=mix(a,cG*.9,ln(X-.0560,.0022)*step(.074,b.y));a=mix(a,cH*.72+.01,step(X,.053)*step(.078,b.y)*.35);a=mix(a,vec3(.018),max(dk,step(.118,b.z)*step(b.y,.085)*step(1.03,e)));gl*=1.-dk;}
else if(vR<4.5){a=vec3(.030,.032,.036);gl=.16;pw=40.;h=(w1-.5)*.0008;}
else if(vR<5.5){a=cG*.22;gl=1.;pw=240.;refl=mix(vec3(1.),cG*1.5+.12,.8);}
else if(vR<6.5){a=cK*.72+.02;cloth=1.;h=(w1-.5)*.0018;}
else if(vR<7.5){float s=sign(b.x),x=(b.x-s*${footX.toFixed(4)})*s+${J.spl}*max(0.,b.y);if(uBoard<.5){gl=.42;pw=80.;float cu=step(0.,b.y-.040+.30*b.z);a=mix(vec3(.085,.090,.10),vec3(.60,.61,.60),cu);a=mix(a,cG*.85,ln(b.y-.052+.30*b.z,.0030)*step(b.z,.05));a=mix(a,cG*.8,bnd(b.y,.125,.150)*step(b.z,-.045)*step(abs(x),.012));a=mix(a,vec3(.03),step(b.y,-.088));}
 else{cloth=.3;a=vec3(.115,.085,.060);float tg=step(abs(x),.031)*step(.032,b.z+b.y*.12)*step(-.052,b.y);a=mix(a,vec3(.050,.042,.036),tg*.8);a=mix(a,vec3(.40,.36,.29),tg*smoothstep(.55,.8,sin((b.y+b.z*.55)*118.))*nr*.85);a=mix(a,vec3(.075,.056,.042),bnd(b.y,-.079,-.030)*(1.-tg));a=mix(a,vec3(.50,.46,.39),step(b.y,-.080));a=mix(a,cK*.7,step(.185,b.y)*(1.-tg));h=(w1-.5)*.0014;}wet=smoothstep(.02,-.09,b.y)*.8;}
else if(vR<8.5){cloth=.35;float bk=smoothstep(.012,.018,abs(b.x))*step(-.045,b.z);a=vec3(.040,.043,.050);a=mix(a,cK*.62+.008,step(b.z,-.058));a=mix(a,vec3(.022),ln(b.z+.050,.0065));a=mix(a,cG*.8,ln(b.z+.118,.0042));a=mix(a,vec3(.060,.064,.072),step(abs(b.y),.034)*bnd(b.z,-.018,.026)*step(.028,abs(b.x)));h=(w1-.5)*.0016;gl=.14;pw=30.;}
else if(vR<10.5){vec3 q=b;a=vec3(.57,.355,.255);float ck=exp(-dot(vec2((X-.042)/.022,(q.y+.036)/.018),vec2((X-.042)/.022,(q.y+.036)/.018))),ns=exp(-dot(vec2(q.x/.013,(q.y+.036)/.013),vec2(q.x/.013,(q.y+.036)/.013)));a=mix(a,vec3(.58,.295,.215),.30*ck+.32*ns*step(.08,q.z));
 float lp=1.-smoothstep(.75,1.15,length(vec2(q.x/.0235,(q.y+.0715)/.0088)));a=mix(a,vec3(.46,.175,.15),lp*.75*step(.05,q.z));a*=1.-.65*ln(q.y+.0712,.0009)*step(X,.022)*step(.05,q.z);a=mix(a,vec3(.020,.016,.014),smoothstep(-.012,-.026,q.z+.35*min(q.y+.04,0.))*smoothstep(-.095,-.075,q.y));gl=.12+.12*lp;pw=28.;h=(w1-.5)*.0006;skin=1.;}
else if(vR<11.5){a=vec3(.52,.54,.57);gl=.9;pw=90.;}
else if(vR<12.5){a=vec3(.030,.032,.037);gl=.14;cloth=.2;}
else{cloth=.4;a=vec3(.034,.036,.042);float yy=b.y-.012-.040*smoothstep(.06,-.08,b.z);a=mix(a,cG*.75,bnd(yy,-.0055,.0055)*step(b.z,.030));a=mix(a,vec3(.12),step(b.z,-.1485)*step(X,.0128));a=mix(a,vec3(.022),step(.030,b.z));}
if(cloth>.9){a=mix(vec3(dot(a,vec3(.3,.6,.1))),a,.90);a*=.93+.14*w0;}ao*=mix(1.,vA,.92);dir=mix(.45,1.,smoothstep(.08,.48,vA));
`+FTAIL;
export class Rider{
  constructor(gear='ski',suit=0,lod=1){this.lod=lod;this.root=new THREE.Group();this.shadow=new THREE.Group();this.mat=objMat(.35);this.sm=objShadow();this.parts={};this.pairs=[];this.Q=Q();this.s={};
    const U={uB:{value:BONES.map(()=>new THREE.Matrix4())},uHide:{value:0},uBoard:{value:0},uPack:{value:1},uWear:{value:0},uFx:{value:new THREE.Vector4()},uLVP:lightVP,cJ:{value:V()},cK:{value:V()},cL:{value:V()},cH:{value:V()},cG:{value:V()}};this.u=U;
    const nw=bodyGeo(gear,lod).wear;U.uWear.value=nw?1:0;this.bm=mat({vertexShader:BV(0),fragmentShader:nw?BN:BF,uniforms:U,side:THREE.DoubleSide});this.bsm=mat({vertexShader:BV(1),fragmentShader:'void main(){gl_FragColor=vec4(1.);}',uniforms:{...U,uHide:{value:0}},side:THREE.DoubleSide,colorWrite:false});
    // bind pose, inverted
    const [ax,ay]=J.arm,B={};B.pelvis=V(0,J.pelvis,0);B.spine=V(0,J.spine,0);B.chest=V(0,J.chest,0);B.head=V();this.ib=[];const rot={};
    for(const s of['L','R']){const g=s==='L'?1:-1;B['th'+s]=V(g*J.hipX,J.hipY,0);B['sh'+s]=V(g*kneeX,J.knee,0);B['ft'+s]=V(g*footX,0,0);rot['th'+s]=rot['sh'+s]=basis(V(-g*J.spl,1,0),Z1);B['ua'+s]=V(g*J.shX,J.shY,0);B['fa'+s]=V(g*(J.shX+ax*UA),J.shY+ay*UA,0);B['ha'+s]=V();rot['ua'+s]=rot['fa'+s]=basis(V(-g*ax,-ay,0),Z1);}
    this.ib=BONES.map(n=>new THREE.Matrix4().compose(B[n],rot[n]||Q(),V(1,1,1)).invert());this.build(gear,suit);}
  add(n,g,m,sm){const a=new THREE.Mesh(g,m||this.mat),b=new THREE.Mesh(g,sm||this.sm);a.frustumCulled=b.frustumCulled=false;b.matrixAutoUpdate=false;this.root.add(a);this.shadow.add(b);this.parts[n]=a;this.pairs.push([a,b]);return a;}
  build(gear,suit){for(const [a] of this.pairs)if(a!==this.parts.body)a.geometry.dispose();this.root.clear();this.shadow.clear();this.pairs=[];this.parts={};this.gear=gear;const C=SUITS[suit],j=hex(C.j),k=hex(C.j2),w=[.80,.80,.78],set=(u,c)=>this.u[u].value.set(...c);
    set('cJ',j);set('cK',k);set('cL',hex(C.p));set('cH',hex(C.h));set('cG',hex(C.g));this.u.uBoard.value=gear==='board'?1:0;
    this.u.uPack.value=this.jk?0:1;this.add('body',bodyGeo(gear,this.lod,!!this.jk),this.bm,this.bsm);
    if(gear==='ski')for(const s of['L','R']){this.add('sk'+s,plank(1.70,.122,.076,false,[k,k,j,j,j,w,k,k,j,j]));this.add('po'+s,poleGeo(j));}else this.add('bd',plank(1.56,.292,.250,true,[j,j,k,k,w,k,k,j,j]));
    this.parts.hd=new THREE.Object3D();this.root.add(this.parts.hd);this.s={cr:.3,lat:0,fore:0,tuck:0,br:0,yb:0,pl:0,air:0,lt:0,plant:0,ps:1};}
  bone(n,p,q){const i=BI[n];this.u.uB.value[i].compose(p,q,V(1,1,1)).multiply(this.ib[i]);}
  ik(a,t,L1,L2,pole){const d=t.clone().sub(a);let D=d.length();const M=(L1+L2)*.992;if(D>M){t=a.clone().addScaledVector(d,M/D);D=M;}d.normalize();const c=cl((L1*L1+D*D-L2*L2)/(2*L1*D),-1,1),q=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();return [a.clone().addScaledVector(d,L1*c).addScaledVector(q,L1*Math.sqrt(1-c*c)),t,q];}
  // T: pelvis, qp, qs, qc, look, headUp, feet[{a,q,pole}], hands[{t,pole,dir}] for L then R
  solve(T){const pv=T.pelvis,sp=pv.clone().add(V(0,J.spine-J.pelvis,0).applyQuaternion(T.qp)),ch=sp.clone().add(V(0,J.chest-J.spine,0).applyQuaternion(T.qs));this.bone('pelvis',pv,T.qp);this.bone('spine',sp,T.qs);this.bone('chest',ch,T.qc);
    const nk=ch.clone().add(V(0,.375,.002).applyQuaternion(T.qc)),qh=basis(T.headUp,T.look),hd=nk.clone().add(V(0,.112,.024).applyQuaternion(T.qc.clone().slerp(qh,.65)));this.bone('head',hd,qh);this.parts.hd.position.copy(hd);
    ['L','R'].forEach((s,i)=>{const g=i?-1:1,F=T.feet[i],h=pv.clone().add(V(g*J.hipX,J.hipY-J.pelvis,0).applyQuaternion(T.qp)),[k,,q]=this.ik(h,F.a,TH,SH,F.pole);this.bone('th'+s,h,basis(h.clone().sub(k),q));this.bone('sh'+s,k,basis(k.clone().sub(F.a),q));this.bone('ft'+s,F.a,F.q);if(this.u.uWear.value){const a=k.clone().sub(h).normalize(),b=F.a.clone().sub(k).normalize(),[x,y]=flex(this.gear,i,Math.acos(cl(-a.dot(Y1.clone().applyQuaternion(T.qp)),-1,1)),Math.acos(cl(a.dot(b),-1,1))),f=this.u.uFx.value;if(i){f.y=x;f.w=y;}else{f.x=x;f.z=y;}}
      const H=T.hands[i],a=ch.clone().add(V(g*J.shX,J.shY-J.chest,0).applyQuaternion(T.qc));
      // the collarbone lets the shoulder travel a few centimetres toward a far reach
      const rc=H.t.clone().sub(a),far=cl((rc.length()-.50)/.2,0,1);a.addScaledVector(rc.normalize(),.035*far);
      const [e,w,p]=this.ik(a,H.t,UA,FA,H.pole),z=p.clone().negate();this.bone('ua'+s,a,basis(a.clone().sub(e),z));this.bone('fa'+s,e,basis(e.clone().sub(w),z));const fd=w.clone().sub(e).normalize();
      let y=H.dir?H.dir.clone().negate():Y1.clone().applyQuaternion(T.qc);const c=y.dot(fd),m=Math.sin(.75);if(Math.abs(c)>m){y.addScaledVector(fd,-c).normalize().multiplyScalar(Math.sqrt(1-m*m)).addScaledVector(fd,Math.sign(c)*m);}y.normalize(); // wrist range
      const x=V().crossVectors(y,fd).normalize(),qz=V().crossVectors(x,y),qw=basis(y,qz.lerp(fd,.35));this.bone('ha'+s,w,qw);const P=this.parts['po'+s];if(P){P.position.copy(w).addScaledVector(fd,.028);P.quaternion.copy(basis(H.dir?H.dir.clone().negate().lerp(y,.5):y,fd));}});
    this.sync();}
  // st: pos,f,n,edge(+right),latG,tuck,brk,side,slip,comp,air,flip,grab,charge,speed,crash,tum,skate,time
  pose(st,dt){/* one bad frame must never stick */if(!isFinite(this.Q.x+this.Q.w+(this.s.lat||0)+(this.s.cr||0))){this.Q.identity();this.s={cr:.3,lat:0,fore:0,tuck:0,br:0,yb:0,pl:0,air:0,lt:0,plant:0,ps:1};}const S=this.s,P=this.parts,sk=this.gear==='ski',k=(a,b,r)=>a+(b-a)*(1-Math.exp(-r*dt)),air=!st.grounded,f=V(...st.f),n=V(...st.n),q=Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(n,f).normalize(),n,f));
    this.Q.copy(air?this.Q.slerp(q,1-Math.exp(-7*dt)):this.Q.slerp(q,1-Math.exp(-30*dt)));this.root.position.set(...st.pos);this.root.quaternion.copy(this.Q);
    if(st.flip){const o=V(0,.95,0).applyQuaternion(this.Q);this.root.quaternion.multiply(Rx(st.flip));this.root.position.add(o).sub(V(0,.95,0).applyQuaternion(this.root.quaternion));}
    // spring follower: parts of the body arrive late and overshoot a little instead of moving as one block
    const spr=(n,t,w,z)=>{let x=S[n]??t,v=S[n+'_']||0;const T=Math.min(dt,.1),m=Math.max(1,Math.ceil(T*90)),h=T/m;for(let i=0;i<m;i++){v+=((t-x)*w*w-2*z*w*v)*h;x+=v*h;}S[n]=x;S[n+'_']=v;return x;},nz=a=>Math.sin(st.time*1.13+a)*.6+Math.sin(st.time*2.07+a*2.3)*.4,tm=st.tum||0;
    if(st.crash>0){const t=st.tum;this.root.quaternion.multiply(Q().setFromEuler(new THREE.Euler(t*.9,t*.35,t*.6)));this.root.position.add(V(0,.42+.16*Math.abs(Math.sin(t)),0)).sub(V(0,.6,0).applyQuaternion(this.root.quaternion));this.rq=this.root.quaternion.clone();this.ro=this.root.position.clone().sub(V(...st.pos));this.rec=1;}
    else if(this.rec>0){this.rec=Math.max(0,this.rec-dt/.8);const w=this.rec*this.rec*(3-2*this.rec);this.root.quaternion.slerp(this.rq,w);this.root.position.addScaledVector(this.ro,w);}
    S.cra=k(S.cra||0,st.crash>0?1:0,st.crash>0?9:4);const cra=S.cra,dsv=cl(((st.sus||0)-(S.ps0||0))/Math.max(dt,.004),-2.5,2.5);S.ps0=st.sus||0;S.dv=k(S.dv||0,dsv,7);
    const up=Y1.clone().applyQuaternion(this.Q.clone().invert()),fast=cl((st.speed-1)/4,0,1),sl=(st.slip||0)*(1-S.br);
    S.air=k(S.air,air?1:0,8);S.tuck=k(S.tuck,st.tuck*(sk?1:.8),7);
    // on skis a stop begun at speed stays a skid with the skis across until the rider stands; the wedge is for braking that begins slowly
    if(!(st.brk>.12))S.hs=0;else if(!S.hs)S.hs=sk&&st.speed>4.2?1:2;const skd=sk&&S.hs===1,bf=sk&&S.hs?(skd?1:0):fast,hv=cl(st.speed/4,0,1);S.br=k(S.br,st.brk*bf,skd&&st.speed<1?3:sk?6:7);S.pl=k(S.pl,sk&&S.hs!==1?st.brk*(1-bf):0,5);const gt=air||st.crash>0?0:st.gait||0,gp=st.gP||0;for(const m of[1,2,3])S['g'+m]=k(S['g'+m]||0,(gt===4?3:gt)===m?1:0,gt?7:9);if(S.g3<.05)S.gs=st.side||1;const g1=S.g1,g2=S.g2,g3=S.g3,gA=Math.min(1,g1+g2+g3),sway=Math.sin(gp*6.2832);
    S.yb=k(S.yb,S.br*(sk?-1.34*st.side:1.30)+g3*(sk?-1.42*S.gs:1.32),gt||g3>.05?7:12);
    // direction the body must lean to be in balance: gravity + turning force + braking, in ski space
    const bal=cl(st.latG||0,-1.35,1.35),ef=V(up.x*.9-bal,Math.max(.4,up.y),lerp(up.z*lerp(.85,.12,fast),up.z*.9-(sk?.25*hv:.28),S.br)+(st.fa||0)*.11*fast);ef.lerp(V(-st.edge*.35,1,0),S.air);const es=ef.clone().applyQuaternion(Ry(-S.yb));
    spr('lat',cl(Math.atan2(es.x,es.y),-.98,.98)*.94,sk?9.5:8.2,.92);S.fore=k(S.fore,cl(Math.atan2(es.z,Math.hypot(es.x,es.y)),-.6,.6),8);
    const L=S.lat,aL=Math.abs(L);S.lv=k(S.lv||0,S.lat_||0,6);S.act=k(S.act||0,Math.min(1,Math.abs(S.lv)/.95)*fast,S.act>Math.abs(S.lv)/.95?2.2:6);
    // rise to release the old edge, sink as the new one loads up
    const rise=Math.exp(-((L/.15)**2))*S.act*(1-S.tuck)*(1-S.air);spr('cr',cl((sk?.30:.36)+.55*S.tuck+.42*st.charge+(sk?.36:.31)*aL-(sk?.21:.18)*rise+(sk?-.23:.16)*S.br+.12*S.pl+S.air*(.16+.55*st.grab)-(1-fast)*.10+.015*nz(7)*fast+.35*cra,0,1),7,.92);let cr=cl(S.cr+st.comp*.7,-.05,1.05);cr+=sk?g1*(.10-.09*Math.cos(gp*12.566-1.3))+g2*.10+g3*.08:g1*(.16-.10*Math.sin(gp*6.2832))+g2*.14+g3*(.20-.25*skiHop(gp));if(st.stD&&!air)cr=cl(cr+(sk?.05:.30*stepPose(false,st.stP).dip-.14*stepPose(false,st.stP).hop),0,1);
    // stepping round on the spot
    const sD=air||st.crash>0?0:st.stD||0,SP=stepPose(sk,sD?st.stP:0);S.stA=k(S.stA||0,sD?1:0,9);const lg=sD>0?-1:1,sO=g=>sD?-sD*(g===lg?1:-1)*SP.open:0,sL=g=>sD&&sk?(g===lg?SP.lead:SP.trail):0,hop=!sk&&sD?SP.hop:0;
    // stance frame
    const b=sk?0:lerp(-1.36,-.70,Math.min(1,g1+g2)),Rs=mul(Ry(S.yb),Ry(b)),si=sk?L:S.fore*.6,ft=sk?S.fore:-L,toe=sk?0:cl(ft/.55,0,1),heel=sk?0:cl(-ft/.55,0,1),grab=st.grab*S.air;
    const ph=lerp(.16,.46,cl(cr,0,1))*(sk?1:1-.45*heel),H=cl(lerp(.795,.43,cr)+(st.sus||0)*(1-S.air),.40,.80),th=Math.acos(cl((H-SH*Math.cos(ph))/TH,-1,1));let hz=SH*Math.sin(ph)-TH*Math.sin(th);hz*=1-.70*toe;hz-=.05*heel;const hz0=hz;if(sk)hz=lerp(hz,-.045,S.br*.85*(1-S.air));
    let pit=Math.asin(cl((.075-hz0)/.50,-.1,.92));pit=lerp(pit,1.22,S.tuck*(sk?1:.30))+.10*S.pl;pit+=sk?g1*(.20+.16*Math.sin(gp*12.566-.5))+g2*.16+g3*.06:.10*(g1+g2);if(sk)pit=lerp(pit,.24+.10*hv,S.br*.85*(1-S.air));pit=lerp(pit,1.28,grab)*(1-.35*toe);pit=lerp(pit,.55+.45*Math.sin(tm*1.5),cra);pit=spr('pt',pit-.10*rise+.10*S.air,7.5,.8)+cl(S.dv*.03,-.05,.05);const Lc=spr('lc',L,7,.72);
    const oy=S.air*(.05+.20*st.grab)+.13*hop+(sk?0:.12*g3*(gt===3?skiHop(gp):0)),Rl=mul(Rz(-si),Rx(ft));let bz=0;const mid=V(0,oy+.15,sk?-.03:0);
    // feet
    const roll=sk?-L*.95-Math.sign(L)*.05*cl(aL*4,0,1)+st.edge*.06:-L*.98,feet=[],yq=Ry(S.yb);
    ['L','R'].forEach((s,i)=>{const g=i?-1:1;
      if(sk){const hw=(st.jr?.043:0)+.112+.035*aL+.015*S.br+S.pl*.185+.02*S.air,q2=mul(yq,Ry(-g*S.pl*.275),Rx(S.air*(-.10-.30*st.grab)),Rz(roll+g*S.pl*.20),Ry(-g*.45*grab)),o=V(g*hw,oy+.037*Math.abs(Math.sin(roll+g*S.pl*.20)),.075*Math.sin(L)*g+(S.br*.05*g*st.side)+.018*nz(g*3)*fast).applyQuaternion(yq);if(st.fh)o.y+=st.fh[i]*(1-S.air);if(cra>.01){o.add(V(g*.17,.10+.16*Math.sin(tm*1.7+g*1.4),.26*Math.sin(tm*1.3+g*2)).multiplyScalar(cra));q2.multiply(mul(Rx(.6*Math.sin(tm*1.9+g)*cra),Ry(.5*Math.sin(tm*1.2+g*2)*cra)));}{const a=sO(g),u=sL(g);if(sD){q2.premultiply(Ry(a));q2.multiply(Rx(-.10*u));o.x+=g*Math.max(0,.80*Math.sin(Math.abs(a))-.05);o.y+=.13*u;mid.x-=g*.075*u;mid.y-=0;}}if(gA>.01){const U=S.yb>0?-1:1;let yw=0,rl=0,pt=0;const d=V();for(const [m,w] of[[1,g1],[2,g2],[3,g3]]){if(w<.01)continue;const F=skiFoot(m,gp,g,g===U,st.gV);d.x+=w*(g*F.x+(F.u||0)*U);d.y+=w*F.y;d.z+=w*F.z;yw+=w*F.yaw;rl+=w*F.roll;pt+=w*F.pit;}o.add(d.applyQuaternion(yq));q2.premultiply(Ry(g*yw));q2.multiply(mul(Rz(g*rl),Rx(-pt)));if(!i)mid.x+=.03*g1*sway+.035*g2*sway+.045*g3*sway*U;}P['sk'+s].position.copy(o);P['sk'+s].quaternion.copy(q2);
        feet.push({a:o.clone().add(V(0,.152,-.035).applyQuaternion(q2)),q:q2,pole:V(-g*.05*(1-S.pl)-g*.10*S.pl+Math.sin(L)*.35,0,1).applyQuaternion(yq).addScaledVector(X1,0)});}
      else{const bq=mul(yq,Rz(roll),Rx(-.20*grab));if(!i){P.bd.position.set(0,oy+.125*Math.abs(Math.sin(roll)),0);P.bd.quaternion.copy(bq);}const q2=mul(bq,Ry(footYaw(g)));let a=V(0,.146,g*FW).applyQuaternion(bq).add(P.bd.position).add(V(0,0,-.045).applyQuaternion(q2)),pl=V(g*.10,0,1).applyQuaternion(mul(yq,Ry(footYaw(g))));const fr=Math.min(1,g1+g2);if(i&&fr>.01){const F=pushFoot(gp),w=sm01(fr),s=g2>g1?.62:1;a.lerp(V(-.27*F.x,(F.x>.5?.105:.15)+F.y,-FW*.55+F.z*s).applyQuaternion(yq),w);q2.slerp(mul(yq,Ry(lerp(-1.0,-.22,F.x)),Rx(F.x*.35*Math.max(0,-F.z))),w);pl.lerp(V(-.35,0,1).applyQuaternion(yq),w);}feet.push({a,q:q2,pole:pl});}});
    if(!sk){mid.y=lerp((feet[0].a.y+feet[1].a.y)/2,feet[0].a.y,Math.min(1,g1+g2));mid.applyQuaternion(Q());bz=.15*Math.min(1,g1+g2);}
    // trunk: less tilted than the legs (angulation), shoulders turned toward the line of travel
    const pyaw=sk?-S.yb*.30+sl*.40-L*.10:.14+sl*.25,cyaw=spr('cy',sk?-S.yb*(.72-.10*S.br)+sl*.90-L*.30:lerp(.42,.05,S.br)+sl*.40+toe*.12-heel*.10-sD*.20,6.5,.72)+.030*nz(1)+.35*cra*Math.sin(tm*1.1)+(sk?g1*.16*sway+g2*.12*Math.cos(gp*6.2832)+g3*S.yb*-.45:0),wb=S.wb=k(S.wb||0,st.wob||0,6),tl=(sk?Lc*.46:si*.7)+wb*.20*Math.sin(st.time*8.7)+(sk?.09*g1*sway:0)+.022*nz(4)*fast,tf=ft*(sk?1:ft>0?.30:.42);
    const qp=mul(Rs,Rz(-si*.74),Rx(ft*(sk?1:.62)),Ry(pyaw),Rx(pit*.52)),qc=mul(Rs,Rz(-tl),Rx(tf),Ry(cyaw),Rx(pit*1.10)),qs=qp.clone().slerp(qc,.5);
    const hip=V(0,H,hz).applyQuaternion(Rl).add(mid);hip.applyQuaternion(Rs);if(!sk)hip.add(V(0,0,bz).applyQuaternion(yq));
    for(let i=0;i<3;i++){let ex=0,wh=null;feet.forEach((F,j)=>{const g=j?-1:1,h=hip.clone().add(V(g*J.hipX,0,0).applyQuaternion(qp)),D=h.distanceTo(F.a);if(D-.808>ex){ex=D-.808;wh=F.a.clone().sub(h).normalize();}});if(!wh)break;hip.addScaledVector(wh,ex*1.05);}
    const pelvis=hip.clone().add(V(0,J.pelvis-J.hipY,0).applyQuaternion(qp));
    // head stays level and looks down the line
    const lk=sl+spr('lk',-st.edge*.26*(1-S.br)-sD*.42,6,.8)+.05*nz(11),trav=V(Math.sin(lk),0,Math.cos(lk)),look=trav.addScaledVector(up,-.10).normalize(),hu=V(up.x,up.y,0).normalize().lerp(Y1.clone().applyQuaternion(Rz(-L*.55)),.45).normalize();if(!sk)look.addScaledVector(Z1.clone().applyQuaternion(qc),.18).normalize();
    // pole plant: the new inside hand reaches forward as the edges change over
    if(sk&&!air&&fast>.6&&Math.sign(L)!==Math.sign(S.lt)&&Math.abs(L-S.lt)>.25*dt&&S.plant<=0&&S.tuck<.4){S.plant=1;S.ps=Math.sign(L);}S.lt=L;S.plant=Math.max(0,S.plant-dt/.55);const pl=Math.sin(Math.PI*S.plant)**2;
    const sp=pelvis.clone().add(V(0,.10,0).applyQuaternion(qp)),ch=sp.add(V(0,.17,0).applyQuaternion(qs)),sm=ch.clone().add(V(0,.257,0).applyQuaternion(qc)),qa=mul(Rs,Rz(-tl*.8),Rx(tf),Ry(cyaw*(sk?1:.8)),Rx(pit*.30)),wob=Math.sin(st.time*1.7)*.008;
    const hands=['L','R'].map((s,i)=>{const g=i?-1:1;let t,dir=null,pole;
      if(sk){const p=pl*(S.ps===g?1:0),ins=Math.sin(L)*g;t=V(g*(.335+.07*aL+.05*S.act+.14*S.air-.04*p),-.335+wob+.09*ins+.05*rise+.17*S.air+.05*p+.018*nz(g*2+5),.375+.12*p-.04*S.br-.05*ins).lerp(V(g*.085,-.13,.43),S.tuck);dir=V(g*.16,-.86,-.52).lerp(V(g*.12,-1,.18),p).lerp(V(g*.10,-.06,-1),S.tuck);if(gA>.01&&!air)for(const [m,w] of[[1,g1],[2,g2],[3,g3]])if(w>.01){const q=hand(m,gp,g);t.lerp(V(g*(m===1?.27:.31),q[1],q[0]),w);dir.lerp(V(g*.12,-1,q[2]),w);}if(st.jr)t.lerp(V(g*.215,-.47,-.36),S.tuck);dir.normalize().applyQuaternion(qa);
        pole=V(g*(.62+.3*S.tuck*-1),-.62,-.55).applyQuaternion(qa);}
      else{t=(g>0?V(.545,-.300+.05*heel-.07*toe,.20+.10*heel-.04*toe):V(-.475,-.345+.10*toe,.17+.14*heel)).add(V(g*.08*S.air,wob+.20*S.air+.08*aL+.07*rise+.022*nz(g*2+5),.03*nz(g+9)));pole=V(g*.35,-.70,-.62).applyQuaternion(qa);}
      if(wb>.01){t.x+=g*.20*wb;t.y+=wb*(.24+.26*Math.sin(st.time*9.3+g*1.4));t.z+=wb*.12*Math.sin(st.time*7.1+g);}t.applyQuaternion(qa);if(cra>.01)t.lerp(V(g*.44,.06+.30*Math.sin(tm*2.1+g*1.3),.34*Math.cos(tm*1.6+g*2)).applyQuaternion(qc),cra);
      {const h='h'+i,F=V(-(S.lat_||0)*.045,cl(S.dv*.035,-.045,.045),0),o=V(spr(h+'x',t.x+F.x,8.5,.72),spr(h+'y',t.y+F.y,8.5,.72),spr(h+'z',t.z,8.5,.72)).sub(t);o.clampLength(0,.17).multiplyScalar((1-grab)*(1-.75*gA));t.add(o);}
      if(dir){const h='d'+i,m=(1-.8*S.tuck)*(1-.75*gA);dir.set(lerp(dir.x,spr(h+'x',dir.x,8,.6),m),lerp(dir.y,spr(h+'y',dir.y,8,.65),m),lerp(dir.z,spr(h+'z',dir.z+cl(S.dv*.03,-.06,.06),8,.6),m)).normalize();if(cra>.01)dir.lerp(V(g*.8,Math.sin(tm*1.8+g),Math.cos(tm*1.4+g)),cra*.8).normalize();}
      t.add(sm);if(grab>.02&&g<0){const M=sk?P.skR:P.bd,o=(sk?V(-.055,.02,.02):V(-.135,.02,.02)).applyQuaternion(M.quaternion).add(M.position);t.lerp(o,grab);if(dir)dir.lerp(V(0,.1,-1).applyQuaternion(qa),grab).normalize();}
      return {t,pole,dir};});
    const T={pelvis,qp,qs,qc,look,headUp:hu,feet,hands};if(this.fw>0){this.fw=Math.max(0,this.fw-dt/.45);if(this.FT)this.mixT(T,this.FT,sm01(this.fw));}this.LT=T;this.solve(T);}
  // ski-jump kit: long wide skis, no poles
  kit(on){const P=this.parts;this.jk=on;for(const s of['L','R']){if(P['po'+s])P['po'+s].visible=!on;if(P['sk'+s])P['sk'+s].scale.set(on?1.12:1,1,on?1.46:1);}for(const [a,b] of this.pairs){b.visible=a.visible;b.scale.copy(a.scale);}}
  mixT(T,F,w){for(const k of['pelvis','look','headUp'])T[k].lerp(F[k],w);for(const k of['qp','qs','qc'])T[k].slerp(F[k],w);T.feet.forEach((f,i)=>{f.a.lerp(F.feet[i].a,w);f.q=f.q.clone().slerp(F.feet[i].q,w);f.pole.lerp(F.feet[i].pole,w);});T.hands.forEach((h,i)=>{h.t.lerp(F.hands[i].t,w);h.pole.lerp(F.hands[i].pole,w);});}
  // in the air off the big hill: body laid out over skis held in a V, arms along the hips; telemark = one foot forward, arms wide
  fly(st,dt){const S=this.s,P=this.parts;this.fw=Math.min(1,(this.fw||0)+dt/.42);const w=sm01(this.fw),tm=S.tmk=(S.tmk||0)+(st.tm-(S.tmk||0))*(1-Math.exp(-7*dt)),lean=S.fl=(S.fl??st.lean)+(st.lean-(S.fl??st.lean))*(1-Math.exp(-10*dt)),wob=Math.sin(st.time*6.1)*.02+Math.sin(st.time*9.7)*.012;
    const pit=st.fp-(.10+.44*lean)*(1-tm);this.Q.slerp(mul(Ry(st.yaw),Rz(-st.roll*.62),Rx(pit)),1-Math.exp(-9*dt));this.root.position.set(...st.pos);this.root.quaternion.copy(this.Q);
    const a=lerp(.26+1.04*lean,.02,tm),d=V(0,Math.cos(a),Math.sin(a)),v=(.05+.27*Math.min(1,lean*1.25))*w*(1-tm),feet=[];
    ['L','R'].forEach((s,i)=>{const g=i?-1:1,q=mul(Ry(g*v),Rz(g*(.10+.34*v)+wob*g),Rx(-.04*lean)),o=V(g*lerp(.115+.66*v,.085,tm),.02,g*.20*tm+.34*v);P['sk'+s].position.lerp(o,w);P['sk'+s].quaternion.slerp(q,w);feet.push({a:o.clone().add(V(0,.152,-.035).applyQuaternion(q)),q,pole:V(g*.10,0,1)});});
    const leg=lerp(.800,.62,tm),hip=V(0,.155,.02+.34*v*.5).addScaledVector(d,leg),b=a+lerp(.10,.16,tm),qp=Rx(a+.02),qc=Rx(b),qs=qp.clone().slerp(qc,.5),pelvis=hip.clone().add(V(0,J.pelvis-J.hipY,0).applyQuaternion(qp));
    const hands=[1,-1].map(g=>({t:hip.clone().add(V(g*(.31+.05*Math.abs(st.roll)+wob),.02+.10*st.roll*g,-.13).lerp(V(g*.74,.56+.05*wob-.16*st.roll*g,.10),tm).applyQuaternion(qc)),pole:V(g*.9,-.1,-.35).applyQuaternion(qc),dir:null}));
    const T={pelvis,qp,qs,qc,look:V(0,-.10-.12*tm,1).normalize(),headUp:V(0,1,.55*(1-tm)).normalize(),feet,hands};this.FT={pelvis:pelvis.clone(),qp:qp.clone(),qs:qs.clone(),qc:qc.clone(),look:T.look.clone(),headUp:T.headUp.clone(),feet:feet.map(f=>({a:f.a.clone(),q:f.q.clone(),pole:f.pole.clone()})),hands:hands.map(h=>({t:h.t.clone(),pole:h.pole.clone()}))};if(this.LT&&w<1)this.mixT(T,this.LT,1-w);this.solve(T);}
  // on a chair: hips on the seat, thighs level, shins hanging, hands resting on the bar
  sit(pos,yaw,t=0){this.root.position.set(...pos);this.root.quaternion.copy(Ry(yaw));const sk=this.gear==='ski',sw=Math.sin(t*1.3)*.03,P=this.parts,feet=[];['L','R'].forEach((s,i)=>{const g=i?-1:1;
      if(sk){const q=mul(Ry(g*.06),Rx(.10+sw*g)),a=V(g*.13,.585,.37+sw*g);feet.push({a,q,pole:V(0,.5,1)});P['sk'+s].quaternion.copy(q);P['sk'+s].position.copy(a).sub(V(0,.152,-.035).applyQuaternion(q));}
      else{const bq=mul(Ry(-b0),Rx(0),Rz(sw)),q=mul(bq,Ry(footYaw(g)));if(!i){P.bd.quaternion.copy(bq);P.bd.position.set(0,.44,.36);}feet.push({a:V(0,.146,g*FW).applyQuaternion(bq).add(P.bd.position).add(V(0,0,-.045).applyQuaternion(q)),q,pole:V(g*.2,.5,1)});}});
    const qp=Rx(-.10),qc=mul(Ry(Math.sin(t*.21)*.12),Rx(.12)),yaw2=Math.sin(t*.21)*.5;this.solve({pelvis:V(0,1.05,-.07),qp,qs:qp.clone().slerp(qc,.5),qc,look:V(Math.sin(yaw2),-.08,Math.cos(yaw2)),headUp:Y1.clone(),feet,hands:[1,-1].map(g=>({t:V(g*.17,1.31,.21),pole:V(g*.8,-.6,-.4),dir:sk?V(g*.10,-.75,.55).normalize():null}))});}
  sync(){this.root.updateMatrixWorld(true);for(const [a,b] of this.pairs){b.matrix.copy(a.matrixWorld);b.matrixWorld.copy(a.matrixWorld);b.matrixWorldAutoUpdate=false;b.visible=a.visible&&this.root.visible;}}
  headless(v,all=false){this.u.uHide.value=v?(all?2:1):0;}
}
const b0=-Math.PI/2;
