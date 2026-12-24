// Shadows of everything that stands still (trees, rocks, houses, pylons), kept from one picture to the next. The store covers the ground around the skier,
// seen from the sun, and wraps round like a scroll: when the skier moves on, only the strip that comes into sight is drawn. What moves is laid over a copy.
import * as THREE from 'three';
import {lightVP} from './mb.js';
export const STEP=32; // the window moves by this many points at a time
export class StillShade{
  constructor(r,n){this.r=r;this.n=n;const t=this.t=new THREE.WebGLRenderTarget(n,n,{depthBuffer:true,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,format:THREE.RedFormat}),d=t.depthTexture=new THREE.DepthTexture(n,n,THREE.FloatType);d.minFilter=d.magFilter=THREE.NearestFilter;t.scissorTest=true;
    this.L=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.box=null;
    this.m=new THREE.ShaderMaterial({depthFunc:THREE.AlwaysDepth,colorWrite:false,uniforms:{tS:{value:d},uO:{value:new THREE.Vector2()},uA:{value:new THREE.Vector2()}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`precision highp float;uniform highp sampler2D tS;uniform vec2 uO,uA;void main(){float d=texelFetch(tS,(ivec2(gl_FragCoord.xy)+ivec2(uO))&${n-1},0).r;gl_FragDepth=d>=1.?1.:clamp(d*uA.x+uA.y,0.,1.);gl_FragColor=vec4(1.);}`});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));const q=new THREE.Mesh(g,this.m);q.frustumCulled=false;this.sc=new THREE.Scene();this.sc.add(q);this.cam=new THREE.Camera();}
  // something in it has changed
  stale(){this.box=null;}
  // S = {x,y,s: the axes of the light (s = towards the sun), k0: how far up the sun's axis the world reaches, r: how far it reaches in all}; t = metres per point; a0,b0 = first point of the window
  // `fill` is handed the new strips in metres and picks the trees that throw shadows into them
  update(S,t,a0,b0,scene,fill){const N=this.n,b=this.box,Q=[];if(b&&b[0]===a0&&b[1]===b0)return;const dx=b?a0-b[0]:N,dy=b?b0-b[1]:N;
    if(!b||Math.abs(dx)>N*.6||Math.abs(dy)>N*.6)Q.push([a0,b0,a0+N,b0+N]);else{if(dx>0)Q.push([b[0]+N,b0,a0+N,b0+N]);else if(dx<0)Q.push([a0,b0,b[0],b0+N]);if(dy>0)Q.push([a0,b[1]+N,a0+N,b0+N]);else if(dy<0)Q.push([a0,b0,a0+N,b[1]]);}
    this.box=[a0,b0];fill(Q.map(q=>q.map(v=>v*t)));const {r,L,t:T}=this,w=v=>((v%N)+N)%N;L.near=0;L.far=S.r;L.up.set(0,1,0);L.position.set(0,0,0);L.lookAt(-S.s.x,-S.s.y,-S.s.z);L.position.copy(S.s).multiplyScalar(S.k0);L.updateMatrixWorld();
    for(const [x0,y0,x1,y1] of Q)for(let x=x0;x<x1;){const u=Math.min(x1,(Math.floor(x/N)+1)*N);for(let y=y0;y<y1;){const v=Math.min(y1,(Math.floor(y/N)+1)*N);L.left=x*t;L.right=u*t;L.bottom=y*t;L.top=v*t;L.updateProjectionMatrix();lightVP.value.multiplyMatrices(L.projectionMatrix,L.matrixWorldInverse);T.viewport.set(w(x),w(y),u-x,v-y);T.scissor.copy(T.viewport);r.setRenderTarget(T);r.clear();r.render(scene,L);y=v;}x=u;}}
  // the window as an ordinary shadow map of `depth` metres whose middle lies k metres up the sun's axis
  copy(S,k,depth,to){const u=this.m.uniforms,w=v=>((v%this.n)+this.n)%this.n;u.uO.value.set(w(this.box[0]),w(this.box[1]));u.uA.value.set(S.r/depth,(k-S.k0)/depth+.5);this.r.setRenderTarget(to);this.r.render(this.sc,this.cam);}
}
