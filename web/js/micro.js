// Irregular snow relief shared by GPU and physics: one 160 m tile, sampled twice at unrelated scales so it never reads as a pattern.
import * as THREE from 'three';
import {U,mulberry} from './glsl.js';
export const N=640,SIZE=160,FEEL=.20,WILD=.85; // share of the relief the rider feels: on and beside the runs / out in the wild snow
const A=new Float32Array(N*N*4);let done=false;
export function makeMicro(){
  if(done)return;done=true;const r=mulberry(77),C=N/SIZE;
  // R: moguls — bumps of very different size, height and spacing, worn into each other
  const G=40,cs=SIZE/G,P=[];for(let j=0;j<G;j++)for(let i=0;i<G;i++)P.push([(i+.5+(r()-.5)*1.15)*cs,(j+.5+(r()-.5)*1.15)*cs,.55+r()*.9,.25+.75*r()*r()+.15*r()]);
  const lat=[];for(let o=0;o<5;o++){const m=5<<o,q=new Float32Array(m*m);for(let i=0;i<q.length;i++)q[i]=r()*2-1;lat.push([m,q]);}
  const val=(o,u,v)=>{const [m,q]=lat[o];u*=m;v*=m;const i=Math.floor(u),j=Math.floor(v);let f=u-i,g=v-j;f=f*f*f*(f*(f*6-15)+10);g=g*g*g*(g*(g*6-15)+10);const a=((i%m)+m)%m,b=(a+1)%m,c=((j%m)+m)%m,d=(c+1)%m;return (q[c*m+a]*(1-f)+q[c*m+b]*f)*(1-g)+(q[d*m+a]*(1-f)+q[d*m+b]*f)*g;};
  // buried rocks, stumps and shrubs: scattered pillows and a few hollows
  const G2=30,c2=SIZE/G2,Q=[];for(let i=0;i<G2*G2;i++)Q.push([r(),r(),1.5+r()*r()*3.2,r()<.62?(r()<.8?.16+.55*r()*r():-.12-.22*r()):0]);
  for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k+=4){const u=x/N,v=y/N,wx=x/C+1.5*val(3,u,v)+2.4*val(2,v,u),wz=y/C+1.5*val(3,v,u)+2.4*val(2,u,v),ci=Math.floor(wx/cs),cj=Math.floor(wz/cs);let f1=1e9,f2=1e9,h=0;
    for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const I=ci+a,J=cj+b,p=P[(((J%G)+G)%G)*G+((I%G)+G)%G],dx=p[0]+Math.floor(I/G)*SIZE-wx,dz=p[1]+Math.floor(J/G)*SIZE-wz,d=Math.hypot(dx,dz)/p[2];if(d<f1){f2=f1;f1=d;h=p[3];}else if(d<f2)f2=d;}
    const e=Math.min(1,(f2-f1)/2.6);A[k]=(e*(2-e)*h-.28)*1.2;
    // G: drifted, wind-packed and tracked-out snow
    const big=val(0,u,v),q=val(1,u,v)*.42+val(2,u,v)*.30+val(3,u,v)*.17+val(4,u,v)*.08;A[k+1]=q*(.55+.45*big)*.34;
    // B: untouched snow — wind drifts with a steeper lee side, soft swells and the pillows
    const u1=u+.035*val(1,v,u),v1=v+.02*val(2,u,v),d=val(1,u1,v1*3),rd=Math.max(0,1-Math.abs(d)*2.1),d2=val(2,u1*2,v1*4),r2=Math.max(0,1-Math.abs(d2)*2.2),gate=Math.min(1,Math.max(0,.5+1.3*val(0,v,u)));let m=0;
    const px=x/C,pz=y/C,ci2=Math.floor(px/c2),cj2=Math.floor(pz/c2);for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const I=ci2+a,J=cj2+b,p=Q[(((J%G2)+G2)%G2)*G2+((I%G2)+G2)%G2];if(!p[3])continue;const dx=(I+p[0])*c2-px,dz=(J+p[1])*c2-pz,e=1-(dx*dx+dz*dz)/(p[2]*p[2]);if(e>0)m+=p[3]*e*e*(3-2*e);}
    A[k+2]=(rd*rd*.55*gate+r2*r2*.13*(1-.5*gate)+val(2,v,u)*.17+val(3,v,u)*.06+m)-.16;}
  for(let pass=0;pass<4;pass++){const B=A.slice();for(let y=0;y<N;y++)for(let x=0;x<N;x++){const l=(x+N-1)%N,q=(x+1)%N,u=((y+N-1)%N)*N,d=((y+1)%N)*N,c=y*N;for(const o of[0,2])A[(c+x)*4+o]=(B[(c+x)*4+o]*4+B[(c+l)*4+o]*2+B[(c+q)*4+o]*2+B[(u+x)*4+o]*2+B[(d+x)*4+o]*2)/12;}}
  const H=new Uint16Array(A.length);for(let i=0;i<A.length;i++)H[i]=THREE.DataUtils.toHalfFloat(A[i]);const t=new THREE.DataTexture(H,N,N,THREE.RGBAFormat,THREE.HalfFloatType);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;U.tMic.value=t;
}
const S=(x,z,ch)=>{let u=x/SIZE*N-.5,v=z/SIZE*N-.5;const i=Math.floor(u),j=Math.floor(v);u-=i;v-=j;const a=((i%N)+N)%N,b=(a+1)%N,c=(((j%N)+N)%N)*N,d=((((j+1)%N)+N)%N)*N;return (A[(c+a)*4+ch]*(1-u)+A[(c+b)*4+ch]*u)*(1-v)+(A[(d+a)*4+ch]*(1-u)+A[(d+b)*4+ch]*u)*v;};
export const pillow=(x,z)=>S(x,z,1)+.6*S(x*.53-z*.41+37,x*.41+z*.53+11,1);
export const moguls=(x,z)=>S(x,z,0)*(.80+2.2*S(x*.19+z*.11,z*.19-x*.11,1))+.40*S(x*.71+z*.52+19,z*.71-x*.52+53,1);

// what a day of skiing leaves on a groomed run: snow pushed into low heaps, more of them where it is steep. k = 0..1.35, sl = slope
export const HEAP=.38; // share of it the rider feels
export const heap=(x,z,k,sl)=>{const t=Math.min(1,Math.max(0,(sl-.10)/.32));return k*(.30+.70*t*t*(3-2*t))*.33*moguls(x*1.13+21,z*1.13-9);};
// off-piste: drifts and pillows riding on slower swells
export const wild=(x,z)=>1.15*S(x*.8+z*.6,z*.8-x*.6,2)+1.5*S(x*.27-z*.12+71,x*.12+z*.27+23,1)+.95*S(x*.31+z*.29+13,z*.31-x*.29+57,2);
