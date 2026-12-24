// Tiny mesh builder shared by lifts, buildings and landmarks.
import * as THREE from 'three';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const lightVP={value:new THREE.Matrix4()};
export class MB{ // tiny mesh builder: coloured boxes/cylinders/polys, uv.x = emissive (night windows), uv.y = snow catch
  constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.i=[];}
  tri(a,b,c,col,e=0,s=0){const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize(),k=this.p.length/3;for(const q of[a,b,c]){this.p.push(q.x,q.y,q.z);this.n.push(n.x,n.y,n.z);this.c.push(...col);this.u.push(e,s);}this.i.push(k,k+1,k+2);}
  quad(a,b,c,d,col,e=0,s=0){const u=c.clone().sub(a),n=b.clone().sub(a).cross(u).normalize(),m=u.cross(d.clone().sub(a)).normalize();if(!(n.dot(m)>.99999)){this.tri(a,b,c,col,e,s);this.tri(a,c,d,col,e,s);return;}
    /* flat: four corners do for both halves */const k=this.p.length/3;for(const q of[a,b,c,d]){this.p.push(q.x,q.y,q.z);this.n.push(n.x,n.y,n.z);this.c.push(...col);this.u.push(e,s);}this.i.push(k,k+1,k+2,k,k+2,k+3);}
  box(cx,cy,cz,w,h,d,col,e=0,s=1,M=null){const x=w/2,y=h/2,z=d/2,q=[[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]].map(a=>{const v=V(...a);v.x+=cx;v.y+=cy;v.z+=cz;return M?v.applyMatrix4(M):v;});
    for(const [a,b,c,f] of[[4,5,6,7],[1,0,3,2],[5,1,2,6],[0,4,7,3],[7,6,2,3],[0,1,5,4]])this.quad(q[a],q[b],q[c],q[f],col,e,s);}
  cyl(a,b,r0,r1,col,k=8,e=0,s=0,cap=true){const d=b.clone().sub(a).normalize(),t=new THREE.Vector3().crossVectors(d,Math.abs(d.y)<.9?V(0,1,0):V(1,0,0)).normalize(),w=new THREE.Vector3().crossVectors(d,t),o=this.p.length/3;
    for(const [q,r] of[[a,r0],[b,r1]])for(let i=0;i<k;i++){const h=i/k*6.2832,n=t.clone().multiplyScalar(Math.cos(h)).addScaledVector(w,Math.sin(h));this.p.push(q.x+n.x*r,q.y+n.y*r,q.z+n.z*r);this.n.push(n.x,n.y,n.z);this.c.push(...col);this.u.push(e,s);}
    for(let i=0;i<k;i++){const j=(i+1)%k;this.i.push(o+i,o+j,o+k+i,o+j,o+k+j,o+k+i);}
    if(cap)for(const [q,r,sg] of[[a,r0,-1],[b,r1,1]]){const c=this.p.length/3;this.p.push(q.x,q.y,q.z);this.n.push(d.x*sg,d.y*sg,d.z*sg);this.c.push(...col);this.u.push(e,s);for(let i=0;i<=k;i++){const h=i/k*6.2832,n=t.clone().multiplyScalar(Math.cos(h)).addScaledVector(w,Math.sin(h));this.p.push(q.x+n.x*r,q.y+n.y*r,q.z+n.z*r);this.n.push(d.x*sg,d.y*sg,d.z*sg);this.c.push(...col);this.u.push(e,s);}for(let i=0;i<k;i++)sg>0?this.i.push(c,c+1+i,c+2+i):this.i.push(c,c+2+i,c+1+i);}}
  geo(){const g=new THREE.BufferGeometry(),f=(n,a,s)=>g.setAttribute(n,new THREE.BufferAttribute(new Float32Array(a),s));f('position',this.p,3);f('normal',this.n,3);f('color',this.c,3);f('uv',this.u,2);g.setIndex(this.i);g.computeBoundingSphere();return g;}
}
// the same numbers in less room: a card without memory of its own has to fetch every one of them from the main memory
export function slim(g){const A=g.attributes,n=A.normal?.array,c=A.color?.array;
  if(n){const m=n.length/3,o=new Int8Array(m*4);for(let i=0,j=0,k=0;i<m;i++,j+=3,k+=4){o[k]=Math.round(n[j]*127);o[k+1]=Math.round(n[j+1]*127);o[k+2]=Math.round(n[j+2]*127);}g.setAttribute('normal',new THREE.BufferAttribute(o,4,true));}
  if(c){const o=new Uint16Array(c.length);let ok=true;for(let i=0;i<c.length;i++){const v=c[i];if(!(v>=0&&v<=1))ok=false;o[i]=Math.round(v*65535);}if(ok)g.setAttribute('color',new THREE.BufferAttribute(o,3,true));}return g;}
// geometry that only the card needs: the copy in the main memory goes as soon as the card has its own
function gone(){this.array=null;}
export function sent(g){for(const a of [...Object.values(g.attributes),g.index])a?.onUpload(gone);return g;}
// One large mesh -> one per square of `cell` metres (same corners, other triangles), so that what lies outside the view is left out
export function cells(g,cell=250){const p=g.attributes.position.array,ix=g.index.array,M=new Map();for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,k=Math.floor(p[a]/cell)*4096+Math.floor(p[a+2]/cell);let l=M.get(k);if(!l)M.set(k,l=[]);l.push(ix[i],ix[i+1],ix[i+2]);}
  const out=[],lo=new THREE.Vector3(),hi=new THREE.Vector3(),v=new THREE.Vector3();for(const l of M.values()){const h=new THREE.BufferGeometry();for(const n in g.attributes)h.setAttribute(n,g.attributes[n]);h.setIndex(l);lo.setScalar(1e9);hi.setScalar(-1e9);for(const i of l){v.fromArray(p,i*3);lo.min(v);hi.max(v);}h.boundingSphere=new THREE.Sphere(lo.clone().add(hi).multiplyScalar(.5),lo.distanceTo(hi)/2+.5);out.push(sent(h));}return out;}
