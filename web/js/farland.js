// The mountains round a resort come from a survey with one point every 31 m (every 160 m beyond 21 km), which leaves them as round as pillows.
// Once, while a resort loads, the graphics card works out what water, snow slides and frost would have cut into them: ribs and gullies that run down the fall line and
// branch, the ragged edge of the woods, rock bands. The picture takes the place of several reads per pixel, so the land costs less to draw than without it.
// r, g = slope added in x and z, b = woods, a = height added (.5 = none): gullies low, ribs high
import * as THREE from 'three';
import {U,COMMON,SURF} from './glsl.js';
export const DET=3; // range of the slopes held in r and g
const FRAG=/*glsl*/`
#define VERTEX_LOD
${COMMON}${SURF}
varying vec2 vU;uniform sampler2D tCover;uniform float uFE,uL,uFar,uOut;
vec2 hs(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
// stripes along the slope, broken up by cells so that they join and split: height and the way it changes
vec3 cut(vec2 p,vec2 t){vec2 c=floor(p),f=p-c;vec3 s=vec3(0.);float w=0.;for(int j=-1;j<=2;j++)for(int i=-1;i<=2;i++){vec2 o=vec2(i,j),r=f-o-(hs(c+o)-.5)*.9;float k=exp(-dot(r,r)*2.2),m=dot(r,t)*3.1416,n=sin(m);/* crests sharp, gullies wide */s+=vec3(1.-2.*abs(n),-sign(n)*cos(m)*t*6.2832)*k;w+=k;}return s/w;}
/* as fine as the points of the picture can hold, no finer */float no(vec2 p,float s){return textureLod(tNoise,p/s,max(0.,log2(float(textureSize(tNoise,0).x)*uOut*.7/s))).g;}
void main(){
  vec2 p=(vU*uGrid-.5)*uCell-uHalf,s=textureLod(tSlope,vU,0.).rg;float st=length(s),h=hLin(clamp(p,-uHalf,uHalf))+dot(p,p)/14.8e6;
  float k=uFar>.5?smoothstep(.04,.34,st):smoothstep(.12,.62,st);
  vec2 g=s+(vec2(no(p,uL*9.),no(p+7e3,uL*9.))-.5)*.25,D=vec2(0.);float H=0.,a=1.,f=1./uL;
  for(int o=0;o<4;o++){vec2 e=g+D*.9;vec2 t=vec2(-e.y,e.x)/max(length(e),.02);vec3 c=cut(p*f,t);H+=a*c.x;D+=a*c.yz*f*uL*.085;a*=.54;f*=2.;}
  H*=.56;D*=k;
  // bands of harder rock lie level in the steep faces
  float bd=textureLod(tNoise,vec2((h+(no(p,2300.)-.5)*260.)/(uFar>.5?1500.:760.),.31),0.).g-.5;
  float n=no(p,uFar>.5?5200.:1500.)*.6+no(p.yx,uFar>.5?1700.:410.)*.4-.5,c;
  if(uFar>.5)c=smoothstep(uFE+60.,uFE-160.,h+n*900.)*smoothstep(-.02,.10,st+n*.35);
  else{/* the survey of the woods is made of squares: push its edges about, and read it in five places */vec2 w=(vec2(no(p,1500.),no(p+3e3,1500.))-.5)*230.+(vec2(no(p+9e2,480.),no(p+5e3,480.))-.5)*130.,o=vec2(26.,0.);w+=D*22.;vec2 q=vU+w/(uHalf*2.);o/=uHalf.x*2.;c=(textureLod(tCover,q,0.).r*2.+textureLod(tCover,q+o,0.).r+textureLod(tCover,q-o,0.).r+textureLod(tCover,q+o.yx,0.).r+textureLod(tCover,q-o.yx,0.).r)/6.;c*=smoothstep(uFE+430.,uFE+20.,h+n*700.);}
  // the woods climb the ribs; slides keep the gullies open, most of all near the tree line
  float up=smoothstep(uFE-900.,uFE-60.,h),m=c*1.10-.05+n*.75*(1.-abs(c*2.-1.)*.55)+H*k*.85*(.40+.60*up)-.14*up*k;
  float tr=smoothstep(.44,.56,m);
  /* thick and thin woods */float gr=no(p,uFar>.5?2600.:560.)-.5,g2=no(p.yx+4e2,uFar>.5?7000.:1900.)-.5;tr*=clamp(1.02+gr*1.0+g2*.6+H*k*.18,.50,1.);
  gl_FragColor=vec4(.5+D/${DET.toFixed(1)},tr,.5+.5*clamp(H*k+bd*.45*smoothstep(.45,.9,st*(1.+uFar*.6)),-1.,1.));
}`;
export class FarLand{
  constructor(q){const S={high:[2560,2048],mid:[2048,1536],low:[1408,1024]}[q]||[2048,1536];
    this.rt=S.map(n=>new THREE.WebGLRenderTarget(n,n,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:8}));
    this.m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{...U,uHalf:{value:new THREE.Vector2()},uGrid:{value:new THREE.Vector2()},uCell:{value:1},tSlope:{value:null},tHeight:{value:null},tCover:{value:null},uFE:{value:0},uL:{value:1},uFar:{value:0},uOut:{value:1}},vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FRAG});
    this.sc=new THREE.Scene();const o=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.m);o.frustumCulled=false;this.sc.add(o);this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);}
  // i = 0 the land up to 21 km, 1 the land beyond
  bake(r,i,d,cover,fe){const u=this.m.uniforms,t=r.getRenderTarget();u.uHalf.value.set(d.size/2,d.size/2);u.uGrid.value.set(d.n,d.n);u.uCell.value=d.cell;u.tSlope.value=d.slope;u.tHeight.value=d.height;u.tCover.value=cover;u.uFE.value=fe;u.uL.value=i?1900:540;u.uFar.value=i;u.uOut.value=d.size/this.rt[i].width;r.setRenderTarget(this.rt[i]);r.render(this.sc,this.cam);r.setRenderTarget(t);return this.rt[i].texture;}
}
