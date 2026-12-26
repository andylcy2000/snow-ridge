// What stands behind a ridge need not be drawn. From the eye, NA rays run outwards over the ground; each remembers the steepest line of sight
// found so far. A tile of the forest whose highest top stays below that line, in every direction it takes up, is left out.
// A few rays are worked out for every picture and a round takes nine pictures, so everything leans to the safe side:
// the eye is taken 5 m higher, the ground lower than it is, and nothing nearer than R0 hides anything.
const NA=256,PER=32,R0=60,Q=1.07,LQ=Math.log(Q),NR=62,EYE=5,SIDE=2;
const RAD=Float32Array.from({length:NR},(_,j)=>R0*Q**j),SIN=Float32Array.from({length:NA},(_,a)=>Math.sin(a/NA*2*Math.PI)),COS=Float32Array.from({length:NA},(_,a)=>Math.cos(a/NA*2*Math.PI));
export class Ridge{
  constructor(){this.S=new Float32Array(NA*NR);this.o=[0,0,0];this.p=[1e9,0,0];this.a=0;}
  reset(){this.p[0]=1e9;}
  // jump: the eye is somewhere else than a moment ago, nothing known holds any more. true = a round is complete
  step(w,cam){const p=this.p,far=Math.hypot(cam.x-p[0],cam.y-p[1],cam.z-p[2])>6;p[0]=cam.x;p[1]=cam.y;p[2]=cam.z;this.jump=far;if(far)this.a=0;if(this.a>=NA)this.a=0;
    const o=this.o;if(!this.a){o[0]=cam.x;o[1]=cam.y+EYE;o[2]=cam.z;}const S=this.S,[ex,ey,ez]=o;
    for(const e=this.a+PER;this.a<e;this.a++){const s=SIN[this.a],c=COS[this.a],k=this.a*NR;let m=-1e9,j=0;for(;j<NR;j++){const r=RAD[j],x=ex+c*r,z=ez+s*r;if(!w.inside(x,z,5))break;const v=(w.H0(x,z)-3-.002*r-ey)/r;if(v>m)m=v;S[k+j]=m;}for(;j<NR;j++)S[k+j]=m;}
    return this.a>=NA;}
  // round tile: middle, radius, highest point
  hides(x,z,rad,top){const o=this.o,dx=x-o[0],dz=z-o[2],d=Math.hypot(dx,dz),n=d-rad;if(n<R0*Q)return false;const h=top-o[1],t=h>0?h/n:h/(d+rad),j=Math.min(NR-1,Math.floor(Math.log(n/R0)/LQ)),a=Math.atan2(dz,dx)/(2*Math.PI)*NA,b=Math.asin(rad/d)/(2*Math.PI)*NA+SIDE,S=this.S;
    for(let i=Math.floor(a-b),e=Math.ceil(a+b);i<=e;i++)if(S[(i&NA-1)*NR+j]<=t)return false;return true;}
}
