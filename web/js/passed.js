// Free skiing: a run counts as skied once the skier has come past its four checkpoints (1/4, 1/2, 3/4 and the end), in any order and by any line.
import {at} from './path.js';
const NEAR=32,CELL=64,H=(a,b)=>a*73856093^b*19349663;
export class Passed{
  constructor(w){this.w=w;this.G=new Map();this.C=new Map();for(const c of w.meta.courses){if(c.jump||c.park||c.feat||!(c.L>60))continue;[.25,.5,.75,1].forEach((f,i)=>{const [x,z]=f===1?c.pts[c.pts.length-1]:at(c,c.L*f,0),k=H(Math.floor(x/CELL),Math.floor(z/CELL));(this.G.get(k)||this.G.set(k,[]).get(k)).push([x,z,c,1<<i]);});}this.t=0;}
  forget(c){this.C.delete(c);}
  // returns the runs that have just been completed, and remembers which one gained a checkpoint last
  step(dt,p){this.hit=null;if((this.t+=dt)<.05)return [];this.t=0;const out=[],a=Math.floor(p[0]/CELL),b=Math.floor(p[2]/CELL);for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)for(const [x,z,c,m] of this.G.get(H(i,j))||[]){if((x-p[0])**2+(z-p[2])**2>NEAR*NEAR)continue;const o=this.C.get(c)||0;if(o&m)continue;const n=o|m;if(n===15){this.C.delete(c);out.push(c);}else{this.C.set(c,n);this.hit=[c,n];}}
    return out;}
}
export const bits=n=>(n&1)+(n>>1&1)+(n>>2&1)+(n>>3&1);
