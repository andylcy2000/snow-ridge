// The other player. Few messages arrive (never more than two a second, sometimes one in five seconds), so between them the way is worked out:
// both computers carry the last message on by the same rule, and the sender only speaks up when that rule has strayed too far from the truth.
import {Rider} from './rider.js';
const cl=(x,a,b)=>x<a?a:x>b?b:x,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),G=9.81;
export const SPAN=5; // s without a message at most
// ---------- one message: time (ms since the start), place and speed (cm), pose
const F=['t','x','y','z','vx','vy','vz','ya','w','a','ed','sl','tk','br','fl','fg','gV','gP','j'],K=[1,100,100,100,100,100,100,1000,1000,100,100,100,50,50,10,1,8,99,1];
export const pack=q=>'p'+F.map((k,i)=>Math.round((q[k]||0)*K[i])).join();
export function unpack(s){const a=s.slice(1).split(',').map(Number);if(a.length!==F.length||!a.every(Number.isFinite))return null;const q={};F.forEach((k,i)=>q[k]=a[i]/K[i]);if(Math.abs(q.x)>2e4||Math.abs(q.z)>2e4||Math.hypot(q.vx,q.vy,q.vz)>80||Math.abs(q.w)>12||Math.abs(q.a)>15)return null;return q;}
// ---------- the shared rule: gaining or losing speed runs out within a second, a turn sooner, in the air it falls
export class Path{
  set(q,W){Object.assign(this,{x:q.x,y:q.y,z:q.z,vy:q.vy,w:q.w,a:q.a,V:Math.hypot(q.vx,q.vz),age:0,W,q,air:!(q.fg&1)});this.h=this.V>.4?Math.atan2(q.vx,q.vz):q.ya;}
  step(dt){for(;dt>1e-4;dt-=.05){const d=Math.min(dt,.05);this.age+=d;if(this.q.fg&2)this.V*=Math.exp(-1.6*d);else if(this.age>SPAN+.7)this.V*=Math.exp(-3*d);else if(!this.air){this.V=Math.max(0,this.V+this.a*d);this.a*=Math.exp(-d);}if(!this.air){this.h+=this.w*d;this.w*=Math.exp(-d/.5);}this.x+=Math.sin(this.h)*this.V*d;this.z+=Math.cos(this.h)*this.V*d;const g=this.W.seen(this.x,this.z);if(this.air){this.vy-=G*d;this.y+=this.vy*d;if(this.y<=g){this.air=false;this.y=g;}}else this.y=g;}}
}
// ---------- what I tell the other side, and when
export class Teller{
  constructor(){this.P=new Path();this.last=-1e9;this.w=this.a=this.V=0;this.h=null;this.j=0;this.n=0;}
  // how far off the picture may be, and how long to wait between messages, for a distance to the other player. `seen`: I am in the picture of the other one.
  // Usually only one of the two is, the one in front; what nobody looks at only has to be right on the small map
  rule(D,seen){return !seen&&D<200?[1.5,1]:D<50?[.3,.5]:D<200?[1,.5]:D<600?[3,1]:[12,2.5];}
  step(dt,t,ph,W,D,closing,seen=true,see=true){const v=ph.v,V=Math.hypot(v[0],v[2]),h=V>.4?Math.atan2(v[0],v[2]):ph.yaw;if(this.h!==null&&dt>0){const w=cl(wrap(h-this.h)/dt,-6,6);this.w+=(V>.8&&ph.grounded&&ph.crash<=0?w-this.w:-this.w)*(1-Math.exp(-dt*9));this.a+=((ph.grounded&&ph.crash<=0?cl((V-this.V)/dt,-12,12):0)-this.a)*(1-Math.exp(-dt*6));}this.h=h;this.V=V;if(this.P.W)this.P.step(dt);
    const fg=(ph.grounded?1:0)|(ph.crash>0?2:0)|(ph.side<0?4:0)|(ph.grab>.5?8:0)|(ph.gait&7)<<4|(see?128:0),q=this.P.q,since=t/1000-this.last,[tol,gap]=this.rule(Math.max(0,D-Math.max(0,closing)*1.5),seen);if(since<(q&&(q.j!==this.j||see&&!(q.fg&128))?.5:gap))return null;
    const P=this.P,e=q?Math.hypot(P.x-ph.p[0],P.z-ph.p[2],P.air||!ph.grounded?(P.y-ph.p[1])*.7:0):1e9,ev=q&&(((fg^q.fg)&3)&&D<250||q.j!==this.j||/* tell at once that I see the other one now */see&&!(q.fg&128)||seen&&D<50&&(Math.abs(ph.edge-this.ed)>.55||(fg^q.fg)&0x70));if(!(e>tol||ev||since>=SPAN))return null;
    const m={t,x:ph.p[0],y:ph.p[1],z:ph.p[2],vx:v[0],vy:v[1],vz:v[2],ya:wrap(ph.yaw),w:this.w,a:this.a,ed:ph.edge,sl:ph.slip,tk:ph.tuck,br:ph.brk,fl:ph.flip,fg,gV:ph.gV,gP:(ph.gP%1+1)%1,j:this.j},s=pack(m);this.P.set(unpack(s)||m,W);this.ed=ph.edge;this.last=t/1000;this.n++;return s;}
}
// ---------- the figure on the snow
export class Rival{
  // C: {E, track, plume}
  constructor(C){this.C=C;this.P=new Path();this.on=false;}
  begin(gear,suit){const E=this.C.E;if(!this.r){this.r=new Rider(gear,suit,2);E.near.add(this.r.root);E.sh.add(this.r.shadow);}else this.r.build(gear,suit);this.gear=gear;this.on=true;this.q=null;this.o=[0,0,0];this.ed=this.lat=this.tum=0;this.n=0;this.hide();}
  hide(){if(this.r){this.r.root.visible=false;this.r.sync();}}
  end(){this.on=false;this.q=null;this.hide();}
  get p(){const P=this.P;return this.q?[P.x+this.o[0],P.y+this.o[1],P.z+this.o[2]]:null;}
  get v(){const P=this.P;return [Math.sin(P.h)*P.V,0,Math.cos(P.h)*P.V];}
  // a message, and the time it is now on the common clock (ms since the start)
  hear(s,t,W){const q=unpack(s);if(!q||this.q&&q.t<=this.q.t)return;const was=this.p,j=this.q&&q.j!==this.q.j;this.P.set(q,W);this.P.step(cl((t-q.t)/1000,0,1.5));this.q=q;this.n++;this.sl0=q.sl;const P=this.P;if(was){this.o=[was[0]-P.x,was[1]-P.y,was[2]-P.z];if(j||Math.hypot(...this.o)>30)this.o=[0,0,0];}else{this.ya=q.ya;}this.off=wrap(q.ya-P.h);}
  step(dt,me,W,time){if(!this.on||!this.q)return;const P=this.P,q=this.q,r=this.r,k=x=>1-Math.exp(-x*dt);P.step(dt);for(let i=0;i<3;i++)this.o[i]*=Math.exp(-dt*5);
    const x=P.x+this.o[0],z=P.z+this.o[2],g0=W.seen(x,z),y=P.air?Math.max(g0,P.y+this.o[1]):g0,d=Math.hypot(x-me[0],z-me[2]),cr=!!(q.fg&2)&&P.age<3.2,quiet=P.age>SPAN+3;this.at=[x,y,z];
    if(d>900||quiet){r.root.visible=false;r.sync();return;}r.root.visible=true;
    const om=P.air?0:cl(-P.w*P.V/G,-1.3,1.3),want=P.air?0:cl(P.age<.6?q.ed*(1-P.age/.6)+om*1.05*P.age/.6:om*1.05,-1.1,1.1);this.ed+=(want-this.ed)*k(9);this.lat+=(om-this.lat)*k(7);this.ya+=wrap(P.h+this.off*Math.exp(-P.age*(P.V>2?.9:0))-this.ya)*k(10);this.tum=cr?this.tum+dt*5:0;
    const ya=this.ya,g=W.sample(x,z,[0,0,0]),nl=1/Math.hypot(g[1],1,g[2]),sx=Math.sin(ya),cz=Math.cos(ya),fv=P.air?0:g[1]*sx+g[2]*cz,fl=1/Math.hypot(1,fv),sl=q.sl*Math.exp(-P.age*.9),br=P.age<1.2?q.br:0,gait=q.fg>>4&7;
    r.pose({pos:[x,y,z],f:[sx*fl,fv*fl,cz*fl],n:[-g[1]*nl,nl,-g[2]*nl],edge:this.ed,latG:this.lat,tuck:q.tk,slip:sl,brk:br,side:q.fg&4?-1:1,comp:0,grounded:!P.air,flip:P.air?q.fl:0,grab:P.air&&q.fg&8?1:0,charge:0,speed:P.V,crash:cr?1:0,tum:this.tum,gait,gP:gait?(q.gP+P.age*.7)%1:0,gV:q.gV,time},Math.max(dt,.001));
    if(!P.air&&!cr&&d<90&&P.V>.5){const s=Math.sin(P.h),c=Math.cos(P.h);this.C.track('vs',this.gear,x,z,s,c,this.ed,.08,Math.min(.75,Math.abs(Math.sin(sl))+br*.7));if(P.V>3&&(Math.abs(this.ed)>.25||br>.3))this.C.plume([x,y,z],[s*P.V,fv*P.V,c*P.V],[sx,fv,cz],[-cz,0,sx],P.V,Math.abs(this.ed)*2.4+br*5,.3,0,-Math.sign(this.ed||1),dt,.35);}}
}
