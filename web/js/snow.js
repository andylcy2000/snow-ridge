// What the snow underfoot is like: worked out once per frame from the time of day, the weather, the height, the sun on the slope and how steep it is.
//  hard 0 soft .. .55 good groomed snow .. 1 ice   ice 0..1   slush 0..1   fresh 0..1 new snow on the piste   dep 0..1 depth of loose snow   T air temperature
import {Tr} from './i18n.js';
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t);};
// scraped patches, some 15 to 40 m across, always in the same place
const patch=(x,z)=>sm(-.1,.75,(Math.sin(x*.071+1.7*Math.sin(z*.043))+Math.sin(z*.083-1.3*Math.sin(x*.037))+.6*Math.sin((x+z)*.19))/2.1);
// how the runs hold up over a day: 0 straight from the groomer .. 1 cut up by everybody. The runs are groomed again before night skiing; falling snow covers part of it
export const wearAt=c=>(c.hour>=17.3?.20:sm(8.3,15.5,c.hour))*(c.weather==='storm'?.4:c.weather==='snow'?.65:1);
export const snowLine=c=>{if(c.weather==='storm')return Tr('大雪不停,雪道上一直積著新雪');const w=wearAt(c);return c.fresh?w<.3?Tr('整片沒人滑過的新雪'):w<.7?Tr('新雪開始被切碎'):Tr('新雪已經滑成一堆一堆'):c.hour>=17.3?Tr('夜間開放前重新壓過'):w<.15?Tr('剛壓好,紋路完整'):w<.6?Tr('壓雪紋路漸漸磨掉'):Tr('滑了一天,雪堆變多、陡坡變硬');};
export class Snow{
  constructor(w,cond,sun){this.w=w;this.cond=cond;this.sun=sun;}
  // S.fix: prepared snow that is the same for everybody (lesson, gates, jumps, terrain park)
  at(S,o){if(S.onIce){o.bare=o.dep=o.slush=o.fresh=o.chop=0;o.hard=1;o.ice=.9;o.T??=-4;return o;}const {w}=this,p=S.p,un=S.un||0,sd=S.sd??1,mog=S.mog||0;o.mud=0;if(w.thaw){let m=sm(10.2,9.2,sd);for(const g of w.thaw){const x=p[0]-g[0],z=p[2]-g[1];if(x*x+z*z<1600&&Math.abs(x*g[2]+z*g[3])<1)m=1;}o.mud=m;}const bare=o.bare=w.meta.vents?sm(.12,.34,w.R(3,p[0],p[2])):0;o.dep=un*(sd<-3?1:.55)*(1-.8*mog)*(1-bare);if(!this.cond||S.fix||w.park||w.jump||S.ft){o.hard=.55;o.ice=o.slush=o.fresh=o.chop=0;o.T=-4;return o;}
    const {hour:h,weather:W}=this.cond(),q=W==='clear'?1:W==='cloud'?.4:.1,n=S.n,s=this.sun,heat=Math.exp(-(((h-14)/3.5)**2));
    const T=o.T=cl(2-.0055*p[1]-((w.meta.lat||40)-36)*.7,-20,1.5)+5*heat*q,lit=W==='clear'?Math.max(0,n[0]*s.x+n[1]*s.y+n[2]*s.z):W==='cloud'?.2:0,warm=sm(-5,3,T+8*heat*lit);
    const worn=w.worn||0,g=1-cl(un*1.6),chop=o.chop=worn*g*(1-mog)*(.45+.55*patch(p[2]*.8+31,p[0]*.8));const fresh=o.fresh=Math.max(W==='storm'?.85:W==='snow'?cl(.45+.03*(h-7),.45,.8):0,w.pow?.95-.35*worn:0)*(1-.6*warm),firm=Math.max(1-sm(8.5,11.5,h),.8*sm(16.5,20,h))*(W==='clear'?1:W==='cloud'?.6:.15)*(1-warm);
    o.ice=g*Math.min(.7,patch(p[0],p[2])*(w.icy??1)*(1-warm)*(1-fresh)*(.65*sm(.36,.62,S.slope)+.35*firm*sm(.24,.42,S.slope)));o.slush=sm(.55,1,warm);o.hard=cl(.50+.25*firm+.3*o.ice-.35*o.slush-.45*fresh-.10*chop);o.dep=cl(Math.max(o.dep*(1-.45*o.slush),fresh*.42*g,chop*.12)*(1-bare));return o;}
}
