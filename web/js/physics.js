import {Tr,Nm} from './i18n.js';
import {thrust,skiHop,skateGeo} from './gait.js';
// Ski / snowboard dynamics on the real terrain surface. SI units, fixed 120 Hz step.
export const HV=[1.45,.95]; // moguls: vertical speed the legs absorb (m/s), balance lost beyond it
const G=9.81,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ap=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt));
export const GEAR={
  ski:{name:Tr('雙板'),R:13.5,maxEdge:1.08,edgeRate:7.5,pivot:2.5,grip:1.38,smear:1,scrub:.40,cdStand:.0044,cdTuck:.0022,push:99,foot:.85,spin:4.6,brake:.62,mu:.030},
  board:{name:Tr('單板'),R:8.2,maxEdge:.98,edgeRate:5.2,pivot:2.1,grip:1.24,smear:1.08,scrub:.40,cdStand:.0048,cdTuck:.0030,push:3,foot:.72,spin:5.6,brake:.58,mu:.034}};
// own power (W): the drive fades out so that a rider on flat, groomed snow settles at 40 km/h; above OWN gravity takes over
const OWN=11.9,DRIVE=v=>1-(v/12.5)**2;
const ez=x=>{x=clamp(x,0,1);return x*x*(3-2*x);},hump=x=>x<=0||x>=1?0:Math.sin(Math.PI*x);
// one step cycle, p 0..1. ski: leading foot opens, then the other closes. board: crouch, hop, land.
export function stepPose(sk,p){if(sk){const a=ez(p/.46),b=ez((p-.50)/.46);return {body:(a+b)/2,open:(a-b)/2*.50,lead:hump(p/.46),trail:hump((p-.50)/.46)};}return {body:ez((p-.32)/.36),open:0,hop:hump((p-.30)/.40),dip:Math.max(hump(p/.36),.8*hump((p-.66)/.34))};}
// The border of the map. Runs keep 45 m away from it; past that the snow gets deeper and deeper and whoever goes on comes to rest 26 m before the border (any closer and
// the land beyond it would be cut open by the near plane of the far camera) instead of hitting a wall: the way out is slowed by just as much as it takes. Along the border
// and back in nothing holds. `wide`: nobody is on a timed run, so the slowing may begin earlier and be gentler
export const RIM=45,FREE=80,END=26,rim=(w,p)=>Math.min(w.hx-Math.abs(p[0]),w.hz-Math.abs(p[2]));
export function brim(w,p,v,dt,wide=true,end=END,z=2){const from=(wide?FREE:RIM)-end;for(const [a,b,h] of[[0,0,w.hx],[2,z,w.hz]]){const s=Math.sign(p[a]),left=h-end-Math.abs(p[a]);if(left>from)continue;const o=v[b]*s;if(left<=0){p[a]=s*(h-end);if(o>0)v[b]=0;}else if(o>0)v[b]-=s*Math.min(o,.75*o*o/left*dt);}}
// what the expert difficulty multiplies (tune.js); 1 everywhere is the usual feel
export const PLAIN={grav:1,glide:1,air:1,grip:1,rad:1,vtop:1,bal:1,deep:1,ice:1,bump:1,shake:1,spray:1,edge:1,lean:1,pivot:1,smear:1,brake:1,skate:1,jump:1,spin:1,soft:1};
export class Physics{
  constructor(w,forest,bld,lifts,rocks){this.w=w;this.rocks=rocks;this.forest=forest;this.bld=bld;this.lifts=lifts;this.p=[0,0,0];this.v=[0,0,0];this.n=[0,1,0];this.f=[0,0,1];this.r=[-1,0,0];this.gear='ski';this.ev=[];this.sn={hard:.55,ice:0,slush:0,fresh:0,dep:0,T:-4};this.snow=null;/* settings: ctl = how much speed and steepness upset the rider (1, less, 0 = not at all), auto = a board going tail first swaps the direction keys */this.ctl=1;this.tuned();this.auto=false;this.fix=false;this.reset(0,0,0);}
  get g(){return this.gs[this.gear];}
  // set the feel; without a table everything is as usual
  tuned(t){const q=this.tn=t?{...PLAIN,...t}:PLAIN;this.gr=G*q.grav;this.gs=t?Object.fromEntries(Object.entries(GEAR).map(([k,g])=>[k,{...g,R:g.R*q.rad,maxEdge:g.maxEdge*q.lean,edgeRate:g.edgeRate*q.edge,pivot:g.pivot*q.pivot,grip:g.grip*q.grip,smear:g.smear*q.smear,cdStand:g.cdStand*q.air,cdTuck:g.cdTuck*q.air,spin:g.spin*q.spin,brake:g.brake*q.brake,mu:g.mu*q.glide}])):GEAR;}
  reset(x,z,yaw){const w=this.w;this.onIce=0;if(w.decks?.length)w.bridge([x,1e5,z]);this.p=[x,this.w.ground(x,z),z];this.v=[0,0,0];this.yaw=yaw;this.edge=0;this.brk=0;this.side=1;this.air=0;this.grounded=true;this.spin=0;this.flip=0;this.spinV=0;this.flipV=0;this.charge=0;this.crash=0;this.load=1;this.comp=0;this.compV=0;this.skid=0;this.slip=0;this.slope=0;this.tuck=0;this.grab=0;this.stD=0;this.stP=0;this.gait=0;this.gP=0;this.gV=0;this.pump=0;this.pP=0;this.up=0;this.rail=null;this.railT=0;this.airSpin=0;this.airFlip=0;this.speed=0;this.surf='g';this.bal=1;this.wob=0;this.steep=0;this.omS=0;this.why='';this.dist=0;this.maxV=0;this.acc=0;this.gl=1;this.eb=0;this.pop=0;this.fa=0;this.sink=0;this.flat=0;this.warned=0;this.vh=null;this.lc=0;this.un=0;this.sd=1;this.sw=1;this.swT=0;this.safe=0;this.mog=0;Object.assign(this.sn,{hard:.55,ice:0,slush:0,fresh:0,dep:0,T:-4});this.norm(x,z);this.frame();}
  norm(x,z){ // average the contact patch along the ski: bridges small bumps, follows big ones
    const L=this.g.foot,sx=Math.sin(this.yaw),cz=Math.cos(this.yaw),w=this.w,a=w.ground(x+sx*L,z+cz*L),b=w.ground(x-sx*L,z-cz*L),c=w.ground(x,z),l=w.ground(x+cz*.22,z-sx*.22),r=w.ground(x-cz*.22,z+sx*.22);
    const df=(a-b)/(2*L),ds=(l-r)/.44;let nx=-(df*sx+ds*cz),nz=-(df*cz-ds*sx),k=1/Math.hypot(nx,1,nz);this.n=[nx*k,k,nz*k];this.gh=Math.max(c,(a+b)*.5*.6+c*.4);return this.gh;}
  frame(){const s=Math.sin(this.yaw),c=Math.cos(this.yaw),n=this.n,d=s*n[0]+c*n[2];let x=s-n[0]*d,y=-n[1]*d,z=c-n[2]*d,k=1/Math.hypot(x,y,z);x*=k;y*=k;z*=k;this.f=[x,y,z];this.r=[y*n[2]-z*n[1],z*n[0]-x*n[2],x*n[1]-y*n[0]];}
  step(dt,inp){/* whole number of equal sub-steps per frame, so motion is even at any refresh rate */dt=Math.min(.1,dt);if(dt<=0)return;if(this.snow){this.snow.at(this,this.sn);const a=this.timed?RIM-2:FREE-10,k=ez((a-rim(this.w,this.p))/(a-END-2));if(k>0&&!this.onIce&&!this.hill){this.sn.dep=Math.max(this.sn.dep,.62*k);this.sn.fresh=Math.max(this.sn.fresh,.85*k);}}if(this.w.decks.length){const k=this.w.bridge(this.p,this.v);if(k>1.2)this.ev.push({t:'bump',v:k});}const n=Math.max(1,Math.ceil(dt*120-.02));for(let k=0;k<n;k++)this.tick(dt/n,inp);this.carriers();}
  // Turning on the spot: skis are lifted and set down one after the other, a board is hopped round. Yaw only moves while something is off the snow.
  stepTurn(dt,s,sp){const sk=this.gear==='ski',T=sk?.66:.80,A=sk?.50:.52,go=sp<1&&Math.abs(s)>.2;if(sp>1.7){this.stD=0;this.stP=0;return;}if(!this.stD){if(!go)return;this.stD=Math.sign(s);this.stP=0;}
    const a=stepPose(sk,this.stP).body;this.stP=Math.min(1,this.stP+dt/T);this.yaw-=this.stD*A*(stepPose(sk,this.stP).body-a);const half=sk?[.46,.96]:[.70];for(const h of half)if(this.stP>=h&&this.stP-dt/T<h)this.ev.push({t:'step'});
    if(this.stP>=1){this.stP=0;this.stD=go?Math.sign(s):0;}}
  // Which end of the board leads. Two seconds with the nose uphill and the keys follow the way the board is going; two seconds with the nose downhill and they are as before
  lead(dt,sp){if(!this.auto||this.gear==='ski'||this.hill||sp<.5){this.sw=1;this.swT=0;return 1;}const u=this.f[1],to=u>.03?-1:u<-.03?1:this.sw;if(to===this.sw)this.swT=0;else if((this.swT+=dt)>=2){this.sw=to;this.swT=0;this.ev.push({t:'swap',sw:to});}return this.sw;}
  carriers(){const h=this.crash>0?null:this.lifts?.hitCar?.(this.p);if(!h)return;const p=this.p,v=this.v;p[0]+=h[0]*h[2];p[2]+=h[1]*h[2];const vn=v[0]*h[0]+v[2]*h[1];if(vn<0){v[0]-=h[0]*vn*1.3;v[2]-=h[1]*vn*1.3;if(-vn>3)this.fall(Tr('撞到纜車了'));else if(-vn>.8)this.ev.push({t:'bump',v:-vn});}}
  tick(dt,i){
    const w=this.w,p=this.p,v=this.v,g=this.g,G=this.gr,tn=this.tn;const sp=Math.hypot(...v);this.speed=sp;this.maxV=Math.max(this.maxV,sp);
    if(this.crash>0){this.tumble(dt);return;}if(this.safe>0)this.safe-=dt;
    if(this.rail){this.grind(dt,i);return;}const park=w.park,uv0=park?.uv(p[0],p[2]);
    if(this.grounded){
      this.norm(p[0],p[2]);this.frame();const n=this.n,f=this.f,r=this.r,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
      let vf=dot(v,f),vr=dot(v,r);/* 1 on the ice of a lake or river (not on a bridge above it): level, hard, hardly any friction, and the edges bite badly */const ice=this.onIce=w.R(1,p[0],p[2])>.5&&this.slope<.14&&!(w.over&&w.deck(p[0],p[2]))?1:0;const sd=w.SD(p[0],p[2]),mog=w.M(2,p[0],p[2])*(1-ice),un=Math.max(w.M(3,p[0],p[2]),sd<0?Math.min(1,-sd/6):0)*(1-ice),road=w.R(0,p[0],p[2])*(1-ice);this.surf=mog>.4?'m':un>.4?(sd<-3?'p':'u'):'g';this.un=un;this.sd=sd;this.mog=mog;const sn=this.sn,dep=sn.dep,brd=this.gear!=='ski',pop=this.pop;
      // loose snow carries the skis only when they move: standing and slow they sink in, fast they plane up; a board floats earlier
      const fl=clamp(sp/(brd?7:8.5),0,1);this.sink=ap(this.sink,dep*(1-.86*fl*fl*(3-2*fl))*(.85+.15*this.gl)*Math.min(1.25,tn.deep),3.2,dt);const sink=this.sink;
      this.slope=Math.acos(clamp(n[1],-1,1));const gn=G*n[1]*this.load*(1-.26*pop);
      // edging: the rider tips toward the angle that balances the turn
      const steer=clamp(i.steer,-1,1)*this.lead(dt,sp),dir=vf>=-.3?1:-1;this.tuck=ap(this.tuck,i.tuck&&!i.brake&&!this.gait?1:0,6,dt);
      if(!i.tuck||this.stD)this.stepTurn(dt,steer,sp);const roll=clamp((sp-.5)/1.3,0,1);const side=brd?Math.sign(steer||this.edge):0,tgt=steer*g.maxEdge*(1+.025*side)*(1-.35*this.tuck)*(i.tuck&&!this.gait?1:roll);const rate=g.edgeRate*(1+.08*side)*(1+.5*pop)*(1-.22*sink)*(Math.sign(tgt)!==Math.sign(this.edge)&&Math.abs(this.edge)>.1?1.25:1);const e0=this.edge;this.edge=ap(this.edge,tgt,rate*.80/(1+Math.max(0,sp-4)/15),dt);
      const e=Math.abs(this.edge),en=e/g.maxEdge;if(steer)this.side=Math.sign(steer);this.brk=ap(this.brk,i.brake?1:0,5.5,dt);
      const slid=clamp((Math.abs(vr)-.8)/2,0,1),gripS=g.grip*lerp(1,.80,un)*(1-.25*road)*(1-.12*mog)*(1+.025*(brd?Math.sign(this.edge):0))*(1+.04*clamp((sn.hard-.55)/.25,0,1)*(1-sn.ice)-sn.ice*tn.ice*(.20+.14*slid)-.09*sn.slush-.05*sn.fresh);const stp=this.steep=clamp((this.slope-.37)/.35,0,1),wob=this.wob=clamp((.45-this.bal)/.45,0,1)*clamp((sp-3)/5,0,1);let aMax=gn*(.44+gripS*Math.sqrt(en)*.96)*(1-.22*wob);
      // carved radius shrinks with edge angle; clipped slightly above available grip so hard inputs wash out
      const fa=this.fa,kap=Math.pow(en,1.15)*(1+.13*fa)*(1-.22*sink)/(g.R*Math.max(.38,Math.cos(e))),v2=Math.max(vf*vf,1);const kl=Math.min(kap,gn*(.35+gripS*.98)*1.10/v2);
      const slow=clamp((sp-.6)/2.6,0,1),piv=(1+.22*fa)*(1-.30*sink)*(i.tuck?Math.max(.45,slow):slow)*(g.pivot*Math.exp(-sp/6.5)*steer+(this.brk>.2?steer*1.5*Math.exp(-sp/30):0));
      // steering smears the tails out by default; holding the tuck key while turning rolls the skis onto a clean carve
      const sa=Math.abs(steer),slT=dir<0?0:steer*(i.tuck?.07:(.20+.38*sa))*g.smear*Math.min(1,Math.max(0,(sp-1.5)/4))*(1-this.brk),ds=ap(this.slip,slT,(slT*this.slip<0||!steer?5.2:3.6)/(1+Math.max(0,sp-5)*.045),dt)-this.slip;this.slip+=ds;
      // body and skis have angular momentum: the turn builds up and dies away over a few tenths of a second, longer at speed
      const omT=vf*kl*(1-.25*Math.min(1,Math.abs(this.slip)*1.6))*Math.sign(this.edge)+piv*dir;this.omS=ap(this.omS,omT,16/(1+Math.max(0,sp-3)*.13),dt);if(wob){this.wt=(this.wt||0)+dt;this.omS+=Math.sin(this.wt*8.3)*wob*4.5*dt;}
      const om=this.omS+ds/dt*(sp>1.5?1:0);this.yaw-=om*dt;this.om=om;this.turn(dt,{e,e0:Math.abs(e0),steer,tgt,dep});
      // rotate the frame with the turn, then let the edge fight the sideways velocity
      this.frame();vf=dot(v,this.f);vr=dot(v,this.r);const F=this.f,R=this.r;
      const ga=[G*n[1]*n[0],G*(n[1]*n[1]-1),G*n[1]*n[2]];let af=dot(ga,F),ar=dot(ga,R);
      const hold=lerp(1,.35,this.brk);const vrT=-Math.sin(this.slip)*sp;let lat=-((vr-vrT)/dt+ar);const mx=aMax*hold;this.skid=ap(this.skid,Math.max(Math.abs(vr),Math.abs(vrT))+this.brk*sp*.8,10,dt);if(Math.abs(lat)>mx)lat=mx*Math.sign(lat);ar+=lat;
      const mu=Math.max(.001,g.mu+.30*(sn.mud||0)+.034*un+.012*mog+.02*road+.010*sn.fresh+.005*(sn.chop||0)+.014*sn.slush-(.009*sn.ice+.007*ice)*tn.ice+(sn.T<-14?.004:0)),cd=lerp(g.cdStand,g.cdTuck,this.tuck);
      if(sp>.05){const wedge=this.brk*g.brake*(1-.26*sn.ice*tn.ice+.10*dep)*gn*(sp<1?sp:1),fr=(mu*(1+.5*(this.gl-1))+.28*this.balance(dt,{sp,stp,un,mog,sd,steer,e0,tgt,dem:v2*kap/(1+.13*fa)/(G*n[1]*this.load*(.44+gripS*.96))}))*gn+wedge+cd*sp*sp+tn.deep*(dep*(.0015*sp*sp+.058*sp)+sink*(this.gait===1?.5:1.25)*Math.min(1,sp/1.5))+Math.min(3,Math.max(0,Math.abs(vr)-Math.abs(vrT))*.16)+g.scrub*gn*Math.sin(Math.abs(this.slip));const k=Math.min(1/dt,fr/sp);af-=vf*k;ar-=vr*k;if(pop>.02&&sp>4&&sp<23)af+=.35*pop*(1-this.brk);
        if(this.brk>.5&&sp<1.2){v[0]*=.94;v[1]*=.94;v[2]*=.94;}}
      else if(this.brk>.3||!i.tuck&&Math.abs(af)<(mu+.05)*gn){af=0;v[0]=v[1]=v[2]=0;}
      // own power: skate or push on the flat, step up a rise, side-step up a steep one
      {const sk=this.gear==='ski',h=this.gait,u=this.up=ap(this.up,F[1],6,dt);let m=0;
        const own=i.tuck&&!i.brake&&!i.jump&&sp<(h||this.pump>.5?OWN:OWN-1.1)&&af<(h?1.5:1.1)&&!(sp>5&&Math.abs(this.edge)>.30);
        if(own&&sp<g.push)m=sp>2.3||u<(h>1?.070:.090)?1:u<(h===3?.150:.175)?2:3;
        else if(!i.tuck&&!i.jump&&!this.stD&&sp<.5&&u>.06)m=4; // standing on a rise: skis across, edges hold
        this.gV=ap(this.gV||0,Math.max(0,vf),5,dt);if(m===1&&(!h||h===4)&&this.gO>.7)this.gP=sk?.46:0;this.gO=m===1?0:(this.gO??9)+dt; // the first stroke starts at once; after a short break the old one goes on
        const p0=this.gP;if(m===1){af+=tn.skate*(sk?3.1:2.8)*thrust(sk,this.gP)*DRIVE(sp);this.gP+=sk?dt/skateGeo(this.gV).T:dt*(this.gP<.40?Math.max(.8,vf)/1.85:.95);}
        // a board is only pushed with the foot up to a jog; from there the rider pumps, sinking and rising over the board
        const pu=own&&!m;this.pump=ap(this.pump,pu?1:0,5,dt);if(pu){af+=tn.skate*3.6*DRIVE(sp)*(1-.6*Math.cos(this.pP*6.2832));this.pP=(this.pP+dt/1.05)%1;}
        if(m===2){const w=thrust(sk,this.gP);af=((sk?1.05*(.86+.14*w):.85*(.5+.5*w))-vf)*7;ar=-vr*8;this.gP+=Math.max(.25,vf)*dt/(sk?.89:1.05);}
        else if(m===3){af=((sk?.52:.62*(.15+2.6*skiHop(this.gP)))-vf)*9;ar=-vr*8;this.gP+=sk?Math.max(.2,vf)*dt/.55:dt/1.5;}
        else if(m===4){af=ar=0;v[0]=v[1]=v[2]=0;const q=(this.gP*2)%1;if(q>.12)this.gP+=dt*.8;}
        if(m&&m<4){const a=Math.floor(p0*2+.02),b=Math.floor(this.gP*2+.02);if(a!==b&&(sk||m===3||b%2===0))this.ev.push({t:'step',m,g:b%2?-1:1});}
        this.gP%=1;this.gait=m;this.skate=m?1:0;}
      for(let k=0;k<3;k++)v[k]+=(F[k]*af+R[k]*ar)*dt;
      // jump
      if(i.jump)this.charge=Math.min(1,this.charge+dt/.55);else if(this.charge>0){const J=tn.jump*(2.0+2.7*this.charge+.6*Math.min(1,this.eb+pop));for(let k=0;k<3;k++)v[k]+=n[k]*J*(k===1?1:.6);this.charge=0;this.leave(true);}
    }else{this.gait=0;this.pump=0;
      const s=clamp(i.steer,-1,1);this.air+=dt;
      // stepping off a rail: the skis swing back into line by themselves unless the rider keeps spinning
      if(this.off&&!s&&this.air<.8){const d=Math.atan2(Math.sin(this.yaw-this.off.b),Math.cos(this.yaw-this.off.b));this.spinV*=1-Math.min(1,8*dt);this.yaw-=d*(1-Math.exp(-8*dt));}
      const cd=.0032*tn.air;for(let k=0;k<3;k++)v[k]-=v[k]*cd*sp*dt;v[1]-=G*dt;
      this.spinV=ap(this.spinV,s*g.spin*(1+.35*(i.grab?1:0)),this.air<.25?2.2:4.2,dt);this.yaw-=this.spinV*dt;this.airSpin+=this.spinV*dt;
      const fl=(i.flipB?-1:0)+(i.flipF?1:0);this.flipV=ap(this.flipV,fl*5.6*tn.spin,fl?3.6:5,dt);this.flip+=this.flipV*dt;this.airFlip+=this.flipV*dt;if(!fl){const T=Math.PI*2,q=Math.round(this.flip/T)*T;this.flip=ap(this.flip,q,Math.abs(this.flip-q)<1?3.5:1,dt);}
      this.grab=ap(this.grab,i.grab?1:0,9,dt);if(this.grab>.6)this.grabT+=dt;this.edge=ap(this.edge,s*.25,4,dt);this.brk=ap(this.brk,0,6,dt);this.tuck=ap(this.tuck,.4,3,dt);this.charge=0;this.skid=0;this.slip=ap(this.slip,0,6,dt);
      if(this.air>.15){const y=this.norm(p[0],p[2]);this.frame();}
    }
    p[0]+=v[0]*dt;p[1]+=v[1]*dt;p[2]+=v[2]*dt;this.dist+=sp*dt;
    brim(w,p,v,dt,!this.timed);
    if(park&&this.jib(uv0,dt))return;
    const ft=this.ft=w.feat?.at(p[0],p[2])||null;if(ft)this.pound(dt,ft);else this.hv=0;const mz=this.mz||0;
    const gh=this.norm(p[0],p[2]),n=this.n,vn=v[0]*n[0]+v[1]*n[1]+v[2]*n[2],gap=p[1]-gh;
    if(this.grounded&&park&&this.lip(uv0,gap)){}
    else if(this.grounded){
      const pop=this.pop;if(gap<=0){ // terrain pushes back: that is the felt load (compressions, bumps)
        const imp=Math.max(0,-vn);p[1]=gh;if(imp>1.1&&this.speed>5)this.lose(tn.bump*this.ctl*(imp-1.1)*.10*(.40+.5*this.steep+.25*(this.un||0)),Tr('被雪丘彈開,失去平衡'));if(vn<0)for(let k=0;k<3;k++)v[k]-=n[k]*vn;this.load=ap(this.load,1+clamp(imp/dt/G*.5,0,2.2),14,dt);this.compV+=imp*1.5;
        if(this.ctl&&imp>(this.ctl<1?13:9.5)*tn.soft)this.fall(Tr('撞擊過大'));
      }else if(gap<.05+Math.min(.16,sp*.006)*(1-.6*mz)*(1-.35*pop)&&vn<(1.15+.02*sp)*(1-.35*mz)*(1-.25*pop)){ // legs extend to keep snow contact over soft rolls
        p[1]=lerp(p[1],gh,1-Math.exp(-26*dt));if(vn>0)for(let k=0;k<3;k++)v[k]-=n[k]*vn*.55;this.load=ap(this.load,.62,12,dt);this.compV-=.6*dt*20;
      }else this.leave(false);
    }else if(gap<=0){p[1]=gh;this.land(-vn);}
    this.compV+=(-this.comp*95-this.compV*13)*dt;this.comp=clamp(this.comp+this.compV*dt,-.5,1);if(this.grounded)this.load=ap(this.load,1,5,dt);
    this.collide();
  }
  // The weight in the legs. A turn presses the rider down; skis bent by a clean carve give that back when they are released, so the rider goes light and the next turn starts almost by itself.
  // fa is where the weight is, -1 on the tails .. +1 on the tips: forward to start a turn, back when braking, landing and in deep snow.
  turn(dt,{e,e0,steer,tgt,dep}){const v=this.v,h=Math.atan2(v[0],v[2]),dh=this.speed>1.5&&this.vh!==null?Math.atan2(Math.sin(h-this.vh),Math.cos(h-this.vh))/dt:0;this.vh=h;/* how sharply the path really bends */const lc=this.lc=ap(this.lc,clamp(Math.abs(dh)*this.speed/G,0,2),14,dt);this.gl=ap(this.gl,Math.sqrt(1+lc*lc),8,dt);const clean=clamp(1-Math.abs(this.slip)*2.2,0,1)*(1-this.brk)*(1-.6*dep)*(1-.5*this.sn.ice)*(1-.3*this.sn.slush);this.eb=Math.max(this.eb*Math.exp(-1.2*dt),ap(this.eb,clean*clamp((this.gl-1)*1.5,0,1.1),6,dt));
    const x=this.eb*clamp((e0-e)/dt/1.6,0,1)*Math.min(1,14*dt);this.eb-=x;this.pop=Math.min(1,this.pop*Math.exp(-3.4*dt)+x*1.7);
    const go=steer&&Math.sign(tgt)===Math.sign(steer)&&e<Math.abs(tgt)*.8?1:0;this.fa=ap(this.fa,clamp(.45*go*(1-this.brk)-.55*this.brk-.28*dep-.35*(this.wob||0),-1,1),4.5,dt);}
  // ---------- moguls and rollers: the legs can swallow the snow rising and falling under them only up to a point. Slow down and it is easy; rush and every bump kicks the rider further off balance
  pound(dt,[P,s,q]){const mog=P.k==='mogul',v=this.v;this.mz=ap(this.mz||0,mog&&Math.abs(q)<12.5&&P.d.zone.some(z=>s>z[0]&&s<z[1])?1:0,8,dt);if(!this.grounded||P.ramp(s,q)){this.hv=0;return;}const o=P.f(s,q,this._f||(this._f=[0,0,0]));this.hv=ap(this.hv||0,o[1]*(v[0]*P.u[0]+v[2]*P.u[1])+o[2]*(v[0]*P.n[0]+v[2]*P.n[1]),30,dt);const e=Math.abs(this.hv)-(mog?HV[0]:2.5);if(e>0)this.lose(this.tn.bump*this.ctl*e*(mog?HV[1]:.45)*dt,mog?Tr('衝太快,被雪包彈開'):Tr('被滾浪彈開'));}
  // ---------- terrain park
  // the skis leave a lip along the ramp: without this the leg suspension would glue them over the edge
  lip(a,gap){const P=this.w.park,p=this.p,v=this.v,b=P.uv(p[0],p[2]);if(this.speed<3)return false;for(const j of P.jumps)if(a[0]<=j.s&&b[0]>j.s&&Math.abs(b[1]-j.q)<j.w/2+.6){this.leave(false);p[1]=Math.max(p[1],this.w.ground(p[0],p[2])+.02);return true;}
    // out of the pipe: aim the flight so it comes back down on the transition, as a rider does by riding up the wall square
    const X=P.pipe.x,q=b[1],g=Math.sign(q);if(b[0]>P.pipe.a+2&&b[0]<P.pipe.b-2&&Math.abs(q)>X-.45&&Math.abs(a[1])<=X-.45&&v[1]>1.6){this.leave(false);const t=2*v[1]/this.gr+.12,n=P.n,vq=v[0]*n[0]+v[2]*n[1],k=(g*(X-1.0)-q)/t-vq;v[0]+=n[0]*k;v[2]+=n[1]*k;return true;}return false;}
  // catching a rail or box: from the ride-on wedge or by dropping onto it
  jib(a,dt){const P=this.w.park,p=this.p,v=this.v,[s,q]=P.uv(p[0],p[2]);if(this.railT>0){this.railT-=dt;return false;}for(const r of P.rails){if(s<r.s0-11||s>r.s1-.4)continue;const dq=q-r.q,ad=Math.abs(dq);if(ad>r.w+1.5)continue;if(s<r.s0-.05){/* lined up for it: a light guide onto the ride-on */if(this.grounded&&v[0]*P.u[0]+v[2]*P.u[1]>2){const vq=v[0]*P.n[0]+v[2]*P.n[1],k=(-dq*2.4-vq)*(1-Math.exp(-6*dt));v[0]+=P.n[0]*k;v[2]+=P.n[1]*k;}continue;}if(ad>r.w+.6)continue;const y=r.at(Math.max(s,r.s0))[0],h=p[1]-y,on=a[0]<=r.s0+.02&&this.grounded,vs=v[0]*P.u[0]+v[2]*P.u[1];
      if((on&&h>-.35&&vs>1.5)||(!this.grounded&&h<.10&&h>-.45&&v[1]<2.5&&vs>1.5)){this.rail=r;this.rg={t:0,s,yaw:0,n:0};this.flipOK=Math.abs(this.flip-Math.round(this.flip/6.2832)*6.2832)<.9;if(!this.flipOK){this.rail=null;this.fall(Tr('空翻沒轉完'));return true;}if(!this.grounded){const air=this.air;if(air>.45)this.trick(air);}this.grounded=true;this.air=0;this.flip=this.flipV=0;this.spinV*=.4;this.grab=0;this.charge=0;this.ev.push({t:'rail'});return true;}
      if(h<-.45&&ad<r.w+.22){const g=Math.sign(dq)||1,pen=r.w+.23-ad,vq=v[0]*P.n[0]+v[2]*P.n[1];p[0]+=P.n[0]*g*pen;p[2]+=P.n[1]*g*pen;if(vq*g<0){v[0]-=P.n[0]*vq*1.2;v[2]-=P.n[1]*vq*1.2;if(Math.abs(vq)>4.5)this.fall(Tr('撞到鐵桿了'));else if(Math.abs(vq)>1)this.ev.push({t:'bump',v:Math.abs(vq)});}}}return false;}
  grind(dt,i){const G=this.gr,P=this.w.park,r=this.rail,p=this.p,v=this.v,R=this.rg;let [s,q]=P.uv(p[0],p[2]);const [y,m]=r.at(Math.min(r.s1,Math.max(s,r.s0))),l=Math.hypot(1,m);let vs=(v[0]*P.u[0]+v[2]*P.u[1])+v[1]*m,vq=v[0]*P.n[0]+v[2]*P.n[1];vs/=l;
    vs+=(-G*m/l-Math.sign(vs)*G*(r.k==='rail'?.035:.045)-.0032*vs*Math.abs(vs))*dt;const st=clamp(i.steer,-1,1);let dq=q-r.q;if(r.k==='rail'){vq=ap(vq,-dq*9,14,dt);}else{vq=ap(vq,Math.abs(dq)>r.w*.55?-(dq-Math.sign(dq)*r.w*.5)*6:0,5,dt);}
    // steering turns the skis across the rail (boardslide); let go and they come back in line
    const al=Math.atan2(Math.sin(this.yaw-P.yaw),Math.cos(this.yaw-P.yaw)),base=R.b??(R.b=Math.round(al/Math.PI)*Math.PI),da=Math.atan2(Math.sin(al-base),Math.cos(al-base)),out=st&&Math.sign(-st)===Math.sign(da);this.spinV=ap(this.spinV,st?(out?clamp((1.5-Math.abs(da))*8,-1,1):1)*st*4.2:da*5,14,dt);this.yaw-=this.spinV*dt;
    const vh=vs/l;v[0]=P.u[0]*vh+P.n[0]*vq;v[2]=P.u[1]*vh+P.n[1]*vq;v[1]=vh*m;p[0]+=v[0]*dt;p[2]+=v[2]*dt;[s,q]=P.uv(p[0],p[2]);p[1]=r.at(Math.min(r.s1,Math.max(s,r.s0)))[0]+.01;
    this.n=[-P.u[0]*m/l,1/l,-P.u[1]*m/l];this.frame();this.speed=Math.abs(vs);this.dist+=this.speed*dt;R.t+=dt;R.yaw+=Math.abs(Math.sin(al))*dt;this.surf='r';this.un=0;this.slope=Math.atan(Math.abs(m));for(const k of['edge','brk','slip','skid'])this[k]=ap(this[k],0,8,dt);this.tuck=ap(this.tuck,.35,5,dt);this.load=1;this.comp=ap(this.comp,.12,6,dt);this.compV=0;this.gait=0;this.stD=0;
    const off=(why)=>{this.rail=null;this.railT=.25;const d=Math.max(0,s-R.s);if(R.t>.18){const a=R.yaw/R.t,nm=a>.8?'Boardslide':a>.35?Tr('斜滑'):'50-50';this.ev.push({t:'trick',grind:true,name:nm+' '+r.n,pts:Math.round(80+d*22+(a>.8?160:a>.35?60:0)+(s>r.s1-.6?120:0)),air:R.t,d});}this.leave(false);this.off={b:P.yaw+base};if(why)for(let k=0;k<3;k++)v[k]+=[P.n[0]*1.2,.4,P.n[1]*1.2][k];};
    if(s>=r.s1)return off();if(vs<.7)return off(true);
    if(i.jump)this.charge=Math.min(1,this.charge+dt/.55);else if(this.charge>0){const J=this.tn.jump*(2.0+2.4*this.charge);off();v[1]+=J;this.charge=0;this.air=.02;this.railT=.45;this.ev.push({t:'jump'});}}
  leave(j){this.off=null;this.grounded=false;this.air=j?.02:0;this.airSpin=0;this.airFlip=0;this.grabT=0;this.spinV=j?-0:0;this.flipV=0;this.flip=0;this.takeoff=[...this.p];if(j)this.ev.push({t:'jump'});}
  land(imp){
    this.grounded=true;const v=this.v,n=this.n,air=this.air;this.frame();const T=Math.PI*2,fe=Math.abs(this.flip-Math.round(this.flip/T)*T);const vh=Math.hypot(v[0],v[2]);let mis=0;
    if(vh>1.5){const a=Math.atan2(v[0],v[2]);mis=Math.atan2(Math.sin(a-this.yaw),Math.cos(a-this.yaw));let m=Math.abs(mis);if(m>Math.PI/2)m=Math.PI-m;mis=m;}
    const vn=v[0]*n[0]+v[1]*n[1]+v[2]*n[2];if(vn<0)for(let k=0;k<3;k++)v[k]-=n[k]*vn;const dep=this.sn.dep;this.compV+=imp*2.1*(1-.35*dep);this.sink=Math.min(1,this.sink+dep*imp*.13);this.fa=Math.max(-1,this.fa-imp*.07*(1-.4*dep));this.eb=this.pop=0;this.load=1+Math.min(2,imp*.25);if(this.mz>.5&&imp>1.8)this.lose(this.tn.bump*(imp-1.8)*.10,Tr('被雪包彈開,落地不穩'));else if(this.ft?.[0].k==='air'&&imp>5)this.lose((imp-5)*.2/this.tn.soft,Tr('落地太重'));else if(air>.3)this.lose(clamp((imp-4.5-1.5*this.sn.dep)*.075/this.tn.soft,0,.55)*(w=>1-.3*w)(this.un||0)+Math.max(0,mis-.5)*.5,Tr('落地不穩'));
    const soft=(1+.45*(this.un||0))*(this.ctl===1?1:this.ctl?1.25:1.6)*this.tn.soft,bad=imp>10.5*soft||fe>.95||(mis>1.05&&vh>5&&!(this.off&&air<.8));
    this.vh=null;this.ev.push({t:'land',imp,air,bad});
    if(bad&&air>.2){this.fall(fe>.95?Tr('空翻沒轉完'):mis>1.05?Tr('落地方向歪了'):Tr('落地太重'));}
    else{if(air>.45)this.trick(air);if(mis>.35){const k=1-.35*Math.sin(mis);v[0]*=k;v[1]*=k;v[2]*=k;}}
    this.flip=0;this.flipV=0;this.spinV=0;this.air=0;this.grab=0;
  }
  trick(air){const s=Math.round(Math.abs(this.airSpin)/Math.PI)*180,f=Math.round(Math.abs(this.airFlip)/(Math.PI*2)),d=Math.hypot(this.p[0]-this.takeoff[0],this.p[2]-this.takeoff[2]);const nm=[];if(f)nm.push((f>1?f+'× ':'')+(this.airFlip<0?'Backflip':'Frontflip'));if(s)nm.push(String(s));if(this.grabT>.25)nm.push('Grab');const pts=Math.round(air*120+d*4+s*1.6+f*450+(this.grabT>.25?this.grabT*260:0));this.ev.push({t:'trick',name:nm.join(' ')||(d>12?Tr('大跳躍'):Tr('跳躍')),pts,air,d});}
  // 1 = settled over the skis, 0 = down. Steep ground, too much speed, hasty edge changes, over-tight turns, rock and hard bumps use it up; riding calmly or braking brings it back
  lose(a,why){a*=this.tn.bal;if(a<=0||this.crash>0||this.safe>0)return;this.bal-=a;if(a>.004||!this.why)this.why=why;if(this.bal<=0){this.bal=0;this.fall(this.why||Tr('失去平衡'));}}
  balance(dt,o){const {sp,stp,un,sd}=o,md=clamp((this.slope-.12)/.25,0,1),K=.30+.16*md+.56*stp;let d=0,why='';const add=(a,t)=>{if(a>0){d+=a;if(a>=d*.5)why=t;}};
    const vl=this.hill?46:lerp(lerp(27.5,23,md),17.5,stp)*(1-.10*un-.08*o.mog)*(this.ctl===1?1:this.ctl?1.3:9)*this.tn.vtop;this.vmax=vl;add((sp-vl)/vl*1.5,Tr('速度太快,失去控制'));
    // running flat at speed: the skis start to hunt from side to side until they are set on an edge or slowed
    if(!this.hill&&!this.rail){const v=18.5*this.tn.vtop;add((sp-v)/v*.75*clamp(1-Math.abs(this.edge)/.22,0,1),Tr('直衝太快,板子開始抖動'));}
    // a board running flat has no edge to hold it: sooner or later the downhill edge catches. The rider is warned well before that
    if(this.gear!=='ski'&&!this.hill&&!this.fix&&sp>15&&this.slope>.19&&Math.abs(this.edge)<.09&&this.brk<.2)this.flat+=dt;else this.flat=Math.max(0,this.flat-3*dt);if(this.flat>1&&!this.warned){this.warned=1;this.ev.push({t:'warn',why:'flat'});}else if(!this.flat)this.warned=0;add(Math.min(1.5,this.flat-3.5)*.22*(.5+.7*this.sn.hard)*(1-.7*this.sn.dep),Tr('板子放太平,卡刃了'));
    // heaps left by a day of skiing knock the skis about when they are taken too fast
    if(this.sn.chop>.1)add((sp-16)/14*.38*this.tn.bump*this.sn.chop*(.35+.65*md),Tr('雪面被滑亂了,衝太快會被彈開'));
    if(sp>7)add((this.skid-3)*.06*this.sn.ice*(1-this.brk),Tr('在冰面上滑掉了'));
    if(sp>9){if(Math.sign(o.tgt)!==Math.sign(o.e0)&&Math.abs(o.tgt)>.3)add(Math.abs(this.edge-o.e0)/dt*(sp/14)**2*.30*K*(1-.55*Math.min(1,this.pop*1.6)),Tr('換刃太急'));add(Math.min(1.2,o.dem-1.75)*.30*K*(sp/15),Tr('轉太急,離心力過大'));add((Math.abs(this.slip)-.62)*1.2*K*(sp/15)*(1-this.brk),Tr('側滑過頭'));}
    // bare rock showing through on the really steep faces
    const g=this.n,st=Math.hypot(g[0],g[2])/g[1],rk=sd<-3&&this.rocks?.on&&!this.rocks.geo?clamp((st-(this.w.meta.intl?.88:1.02))/.32,0,1):0;this.rk=rk;d*=this.ctl;if(rk&&this.ctl&&sp>2)add(rk*.75*this.ctl*Math.min(1,sp/7),Tr('滑到裸露的岩石'));
    if(d>.02)this.lose(d*dt,why);else this.bal=Math.min(1,this.bal+dt*(.29+.42*this.brk+.25*clamp(1-sp/12,0,1))*(1-.35*stp));return rk;}
  fall(why){if(this.crash>0)return;this.flat=this.eb=this.pop=this.lc=0;this.gl=1;this.crash=2.3;this.tT=0;this.gait=0;this.rail=null;this.tumV=clamp(this.speed*.75,3,11);this.tum=0;this.grounded=true;this.ev.push({t:'crash',why,v:this.speed});}
  tumble(dt){const G=this.gr,v=this.v,p=this.p,w=this.w;this.tT=(this.tT||0)+dt;/* on a steep face the slide goes on until the slope lets go, but nobody stays down for more than three seconds */if(!(this.crash<1.1&&this.speed>2.4))this.crash-=dt;if(this.tT>=3)this.crash=0;v[1]-=G*dt;for(let k=0;k<3;k++)p[k]+=v[k]*dt;brim(w,p,v,dt,!this.timed);const gh=this.norm(p[0],p[2]),n=this.n;if(p[1]<gh+.02){p[1]=gh;const vn=v[0]*n[0]+v[1]*n[1]+v[2]*n[2];if(vn<0)for(let k=0;k<3;k++)v[k]-=n[k]*vn*1.15;const s=Math.hypot(...v),fr=Math.min(1,(4.3+.12*s+Math.max(0,this.tT-2.2)*1.1)*dt/Math.max(s,.01));for(let k=0;k<3;k++)v[k]-=v[k]*fr;}
    // bumps stop a sliding body, also while it skips from one to the next
    if(w.feat?.at(p[0],p[2])&&p[1]<gh+.9){const s=Math.hypot(...v),k=Math.min(1,(8+.35*s)*dt/Math.max(s,.01));for(let i=0;i<3;i++)v[i]-=v[i]*k;}
    this.speed=Math.hypot(...v);this.tumV=ap(this.tumV,this.speed*.9,2,dt);this.tum+=this.tumV*dt;this.collide();
    if(this.crash<=0){this.crash=0;this.bal=1;this.safe=1.5;this.sw=1;this.swT=0;this.omS=0;this.slip=0;v[0]=v[1]=v[2]=0;this.tum=0;this.edge=0;this.brk=0;this.grounded=true;this.comp=.4;const s=w.sample(p[0],p[2],[0,0,0]);if(Math.hypot(s[1],s[2])>.05)this.yaw=Math.atan2(-s[1],-s[2])+Math.PI/2*.7;this.ev.push({t:'up'});}}
  collide(){const p=this.p,v=this.v,push=(nx,nz,pen,why,lim)=>{p[0]+=nx*pen;p[2]+=nz*pen;const vn=v[0]*nx+v[2]*nz;if(vn<0){const h=-vn;v[0]-=nx*vn*1.25;v[2]-=nz*vn*1.25;if(h>lim&&this.crash<=0)this.fall(why);else if(h>1)this.ev.push({t:'bump',v:h});}};
    const t=this.forest?.hit(p[0],p[2],p[1],.28);if(t){const dx=p[0]-t[0],dz=p[2]-t[1],d=Math.hypot(dx,dz)||1;push(dx/d,dz/d,t[2]-d,Tr('撞到樹了'),3.4);}
    const k=this.rocks?.hit(p[0],p[2],p[1]-.05,.22);if(k){const dx=p[0]-k[0],dz=p[2]-k[2],d=Math.hypot(dx,dz)||1;if(this.crash<=0){const vn=-(v[0]*dx+v[2]*dz)/d;if(vn>.6)this.lose(vn*.16,Tr('撞到岩石了'));}push(dx/d,dz/d,k[4]+.22-d,Tr('撞到岩石了'),3.2);}
    const b=this.bld?.hit(p[0],p[2]);if(b)push(b[0],b[1],b[2]+.02,Tr('撞到建築了'),3.8);const o=this.bld?.herd?.hit(p[0],p[2]);if(o)push(o[0],o[1],o[2]+.02,Tr('撞到水牛了'),3.6);const m=this.parked?.(p[0],p[2]);if(m)push(m[0],m[1],m[2]+.02,Tr('撞到停著的車了'),3.6);
    if(this.lifts)for(const q of this.lifts.pyl){const dx=p[0]-q[0],dz=p[2]-q[1];if(Math.abs(dx)<2&&Math.abs(dz)<2){const d=Math.hypot(dx,dz)||1;if(d<q[2]+.25)push(dx/d,dz/d,q[2]+.25-d,Tr('撞到纜車柱了'),3.4);}}
    if(this.folk)for(const q of this.folk){const dx=p[0]-q[0],dz=p[2]-q[1],d=Math.hypot(dx,dz)||1;if(d<q[2]+.25&&Math.abs(p[1]-q[3])<1.6)push(dx/d,dz/d,q[2]+.25-d,Tr('撞到人了'),4.2);}}
}
