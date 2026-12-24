// Torches along a run: birch poles with a wrapped, burning head. The nearest burning ones light the snow.
import * as THREE from 'three';
import {U} from './glsl.js';
import {MB} from './mb.js';
import {objMat} from './props.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export class Torches{
  constructor(E){this.E=E;this.g=new THREE.Group();E.near.add(this.g);this.mat=objMat(.12);const q=new THREE.PlaneGeometry(.62,1.05,1,1).translate(0,.40,0);this.fg=q;}
  clear(){for(const m of[...this.g.children]){if(m.geometry!==this.fg)m.geometry.dispose();else m.material.dispose();}this.g.clear();this.P=null;this.E.dress.extra=null;}
  set(P){this.clear();if(!P)return;this.P=P;const W=this.E.w,b=new MB();P.forEach((p,i)=>{const y=W.seen(p.x,p.z),l=Math.sin(i*5.1)*.05,k=Math.cos(i*3.7)*.05;p.y=y;const t=V(p.x+l,y+1.72,p.z+k);p.top=t;const at=f=>V(p.x,y-.4,p.z).lerp(t,f);b.cyl(at(0),at(.55),.030,.027,[.42,.31,.21],9);b.cyl(at(.55),at(.90),.027,.024,[.38,.28,.19],9);for(let r=0;r<5;r++)b.cyl(at(.88+r*.024),at(.90+r*.024),.043+.004*Math.sin(r*2),.045,[.16-.02*r,.12-.016*r,.09-.012*r],10);b.cyl(at(.86),at(.88),.034,.034,[.45,.44,.42],10);
      const m=new THREE.Mesh(this.fg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:U.uTime,s:{value:i*3.17},k:{value:0}},vertexShader:'varying vec2 vU;void main(){vU=uv;vec4 c=modelViewMatrix*vec4(0.,position.y,0.,1.);c.x+=position.x;gl_Position=projectionMatrix*c;}',fragmentShader:`varying vec2 vU;uniform float uTime,s,k;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){float y=vU.y;vec2 q=vec2((vU.x-.5)*2.,y);float t=uTime+s;q.x+=(n(vec2(q.x*1.5,y*2.6-t*2.3)+s)-.5)*.85*y+(n(vec2(3.,y*1.2-t*1.1))-.5)*.5*y;float w=.40*pow(max(0.,1.-y),.75)*smoothstep(-.02,.16,y)+.02;float f=n(vec2(q.x*4.,y*5.-t*4.2))*.6+n(vec2(q.x*9.,y*10.-t*6.))*.4;float a=smoothstep(w,w*.15,abs(q.x))*smoothstep(1.,.35,y+.42*f);float c=smoothstep(.15,.95,a-.25*y);vec3 r=mix(vec3(1.,.22,.03),vec3(1.,.72,.28),c);r=mix(r,vec3(1.,.95,.75),c*c*(1.-y)*.8);float g=exp(-dot(vec2(q.x*1.6,(y-.32)*2.2),vec2(q.x*1.6,(y-.32)*2.2))*3.)*.16;gl_FragColor=vec4((r*a*3.6+vec3(1.,.42,.12)*g)*k,1.);}`}));m.position.copy(t);m.visible=false;m.renderOrder=9;m.frustumCulled=false;this.g.add(m);p.m=m;});
    const m=new THREE.Mesh(b.geo(),this.mat);this.g.add(m);}
  step(dt,x,z){if(!this.P)return;const L=[];for(const p of this.P){if(!p.on)continue;p.k=Math.min(1,(p.k||0)+dt*1.6);p.m.visible=true;p.m.material.uniforms.k.value=p.k;L.push([Math.hypot(p.x-x,p.z-z),p]);}L.sort((a,b)=>a[0]-b[0]);const T=U.uTime.value;this.E.dress.extra=L.slice(0,4).map(([,p],i)=>[p.top.x,p.top.y+.5,p.top.z,(.42+.05*Math.sin(T*11+i*2)+.04*Math.sin(T*17.3+i))*p.k]);}
}
