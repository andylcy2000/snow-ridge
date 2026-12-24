// A tile of broken rock, drawn once by the graphics card: rg = slope, b = light between the stones, a = tone of the single stone.
import * as THREE from 'three';
import {U} from './glsl.js';
const FS=/*glsl*/`precision highp float;varying vec2 vU;
vec3 h3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float vn(vec2 u,float n){vec2 p=u*n,c=floor(p),f=p-c;f=f*f*(3.-2.*f);return mix(mix(h3(mod(c,n)).x,h3(mod(c+vec2(1,0),n)).x,f.x),mix(h3(mod(c+vec2(0,1),n)).x,h3(mod(c+1.,n)).x,f.x),f.y);}
// one layer of a repeating heap: every cell may hold one angular block with a tilted top and broken sides; blocks lie over each other. height (in cells), tone, height above its own foot
vec3 heap(vec2 u,float n,float o,float keep){vec2 p=u*n,c=floor(p);vec3 b=vec3(0.,.5,0.);
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 k=c+vec2(i,j),q=mod(k,n);vec3 r=h3(q+o),s=h3(q+o+37.);if(r.z>keep)continue;vec2 d=p-k-r.xy;float R=.24+.42*s.x*s.x+.12*s.y,a=s.z*6.283,m=-1.;
  for(int e=0;e<6;e++){float t=a+float(e)*1.047+(h3(q+o+float(e)*3.1).x-.5)*.95;m=max(m,dot(d,vec2(cos(t),sin(t)))*(.80+.55*h3(q+o+float(e)*5.3).y));}
  if(m>R)continue;vec2 T=(s.xy-.5)*.95;float f=min((R-m)*(1.05+1.5*r.x),R*(.42+.5*s.y)+dot(d,T));f=min(f,R*(.55+.4*r.y)+dot(d,(r.yx-.5)*2.2));if(f>b.x)b=vec3(f,fract(r.z*9.7+s.y*3.1),smoothstep(0.,R*.40,f));}
 return b;}
// height in units of the tile, tone, light that gets in between the stones
vec3 H(vec2 u){vec2 w=u+(vec2(vn(u,43.),vn(u+.37,43.))-.5)*.010;float g=(vn(u,9.)-.5)*.022;vec3 r=vec3(g+.0012*vn(u,190.),.42,.30),a;float n=8.,o=3.,k=.34;for(int i=0;i<4;i++){a=heap(w,n,o,k);a.x=a.x/n+g*.6-.003;if(a.x>r.x)r=vec3(a.x,a.y,mix(.30,1.,a.z));n=i==0?19.:i==1?43.:96.;o+=23.;k=i==0?.62:i==1?.80:.92;}
 r.x+=.0016*vn(u,96.)+.0011*vn(u+.5,210.);return r;}
void main(){float e=1./1024.;vec3 c=H(vU);float x=H(vU+vec2(e,0.)).x,y=H(vU+vec2(0.,e)).x;gl_FragColor=vec4(clamp(vec2(x-c.x,y-c.x)/e*.25+.5,0.,1.),c.z,c.y);}`;
// A tile of a sheer face of marble and gneiss: joint blocks whose faces lean a little, open cracks between them, thin layers across. Same channels.
const FACE=/*glsl*/`precision highp float;varying vec2 vU;
vec3 h3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float vn(vec2 u,vec2 n){vec2 p=u*n,c=floor(p),f=p-c;f=f*f*(3.-2.*f);return mix(mix(h3(mod(c,n)).x,h3(mod(c+vec2(1,0),n)).x,f.x),mix(h3(mod(c+vec2(0,1),n)).x,h3(mod(c+1.,n)).x,f.x),f.y);}
// blocks: x = how far the face stands out, y = tone, z = distance to the next joint (in cells)
vec3 blk(vec2 u,vec2 n,float o){vec2 p=u*n;p.x+=(h3(vec2(mod(floor(p.y),n.y),o)).x)*3.;vec2 c=floor(p),bk=vec2(0.);float a=9.,b=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 k=c+vec2(i,j);vec3 r=h3(mod(k,n)+o);vec2 d=abs(p-k-.5-(r.xy-.5)*.8);float e=max(d.x*.92+d.y*.25,d.y+d.x*.18);if(e<a){b=a;a=e;bk=k;}else b=min(b,e);}
 vec3 r=h3(mod(bk,n)+o),t=h3(mod(bk,n)+o+51.);vec2 d=p-bk-.5;return vec3((r.z-.5)*.55+dot(d,(t.xy-.5)*vec2(.9,1.1)),t.z,b-a);}
vec3 H(vec2 u){vec2 w=u+vec2(vn(u,vec2(11.))-.5,vn(u+.4,vec2(9.))-.5)*.035+vec2(vn(u,vec2(47.))-.5,vn(u+.6,vec2(53.))-.5)*.008;
 vec3 A=blk(w,vec2(4.,5.),3.),B=blk(w+.13,vec2(11.,17.),17.),C=blk(w+.31,vec2(29.,53.),41.);float ly=vn(w+vec2(0.,.02*vn(w,vec2(5.))),vec2(3.,96.)),l2=vn(w,vec2(9.,230.)),g=vn(u,vec2(260.))*.6+vn(u+.3,vec2(120.))*.4;
 float open=step(.42,A.y),cr=smoothstep(.0,.05,A.z)*mix(1.,smoothstep(.0,.07,B.z),.75);
 float h=A.x*.050+B.x*.017*(.4+B.y)+C.x*.0055*step(.35,C.y)+(ly-.5)*.0060+(l2-.5)*.0016+(g-.5)*.0030-.012*(1.-cr);
 return vec3(h,clamp(.5+(ly-.5)*.55+(l2-.5)*.25+(A.y-.5)*.22+(B.y-.5)*.22+(g-.5)*.35,0.,1.),mix(.25,1.,cr)*mix(.78,1.,smoothstep(0.,.12,C.z)));}
void main(){float e=1./1024.;vec3 c=H(vU);float x=H(vU+vec2(e,0.)).x,y=H(vU+vec2(0.,e)).x;gl_FragColor=vec4(clamp(vec2(x-c.x,y-c.x)/e*.25+.5,0.,1.),c.z,c.y);}`;
const rts={};
export function bindRubble(r,kind='heap'){if(!rts[kind]){const n=1024,rt=rts[kind]=new THREE.WebGLRenderTarget(n,n,{type:THREE.UnsignedByteType,format:THREE.RGBAFormat,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,anisotropy:8});
  const m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:kind==='face'?FACE:FS}),g=new THREE.PlaneGeometry(2,2),q=new THREE.Mesh(g,m),s=new THREE.Scene();q.frustumCulled=false;s.add(q);r.setRenderTarget(rt);r.render(s,new THREE.OrthographicCamera(-1,1,1,-1,0,1));r.setRenderTarget(null);g.dispose();m.dispose();}
  U.tRub.value=rts[kind].texture;}
// seen from three sides, so that steep faces are not smeared. xyz = push on the normal, w = height; tone in t
export const RUBBLE=/*glsl*/`uniform sampler2D tRub;
vec4 rub(vec3 P,vec3 W,float s,out float t){vec4 o=vec4(0.);t=0.;vec4 q;if(W.y>.02){q=textureGrad(tRub,P.xz/s,gX.xz/s,gY.xz/s);o+=W.y*vec4(.5-q.r,0.,.5-q.g,q.b);t+=W.y*q.a;}if(W.x>.02){q=textureGrad(tRub,P.zy/s+.31,gX.zy/s,gY.zy/s);o+=W.x*vec4(0.,.5-q.g,.5-q.r,q.b);t+=W.x*q.a;}if(W.z>.02){q=textureGrad(tRub,P.xy/s+.67,gX.xy/s,gY.xy/s);o+=W.z*vec4(.5-q.r,.5-q.g,0.,q.b);t+=W.z*q.a;}return o;}
vec3 rubW(vec3 N){vec3 w=pow(abs(N),vec3(5.));w.y*=.55;return w/(w.x+w.y+w.z);}
// rock leached by hot acid steam: bleached grey-white, rust and ochre, a little dark fresh stone; k = closeness to a vent
vec3 hotRock(float tone,float n,float k){vec3 c=mix(vec3(.33,.30,.255),vec3(.55,.515,.45),smoothstep(.1,.9,tone));c=mix(c,vec3(.17,.16,.15),step(.90,tone)*(1.-.7*k));c=mix(c,vec3(.45,.325,.20),smoothstep(.50,.70,n)*.60);c=mix(c,vec3(.35,.20,.115),smoothstep(.64,.78,n)*.45);return mix(c,vec3(.64,.62,.565),k*.35);}`;
