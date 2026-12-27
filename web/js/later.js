// The second half of a life: drawing eights in new snow with a friend, a total eclipse of the sun, a child who leads the way, the last race with an old
// rival, and the night when it is the player who lights the torches.
import * as THREE from 'three';
import {Tr,Nm} from './i18n.js';
import {mat,U} from './glsl.js';
import {at} from './path.js';
import {JOBS,Duel,quick,clock,learn,level} from './jobs.js';
import {Moment,Lost,along} from './moments.js';
import {offset,width} from './perils.js';
const cl=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);},pc=x=>Math.round(x*100)+'%';
// ---------- two tracks that cross again and again
export class Eights extends Moment{
  cond(){return {hour:10.4,weather:'clear',fresh:true};}
  get pow(){return true;}
  begin(){this.c=this.find(2,900,1500);this.go();}
  go(){this.over=false;this.ride(this.c);this.C.crowd(0);const n=this.n=this.person('rival'),A=this.A=Math.min(5,width(this.c,this.c.L*.5)*.5);this.q=s=>A*sm(20,60,s)*Math.sin((s-40)/72*6.283);Object.assign(n,{c:this.c,s:16,v:0,lam:72,off:0,ph:0,hold:1,down:0,path:this.q});this.C.pop(Nm(this.c.name),Tr('同伴往右,你就往左。兩個人的雪痕會畫出一串 8'));}
  fresh(){this.t=this.sum=this.w=this.good=this.all=this.e=this.half=0;if(this.n)this.n.s=16;}
  tick(dt,r){const n=this.n,p=this.ph.p,s=this.s=along(r,p);if(!r.on){n.v=0;return;}const g=n.s-s,v=cl(this.ph.speed+(13-g)*.7,3.5,13.5);n.v+=((n.s>n.c.L-8?0:v)-n.v)*(1-Math.exp(-dt*1.6));
    if(s<60||s>this.c.L-25)return;const k=g>4&&g<40&&this.ph.crash<=0?Math.exp(-(((offset(this.c,s,p)+this.q(s))/2.6)**2)):0;this.near=k;this.sum+=k*dt;this.w+=dt;this.e+=k*dt;this.half+=dt;
    // each time the two lines meet, one half of an eight is done
    const h=Math.floor((s-40)/36);if(h!==this.h){if(this.h!==undefined&&this.half>.5){this.all++;if(this.e/this.half>.52){this.good++;this.C.snd.ding();}}this.h=h;this.e=this.half=0;}}
  hud(){const s=Math.min(this.c.L,(this.s||0)+13);return {s:Tr`漂亮的交叉 ${this.good||0} / ${this.all||0}`+((this.n?.s-this.s)>28?Tr(',跟緊一點'):''),p:cl((this.s||0)/this.c.L,0,1),at:this.s>30&&s<this.c.L-10?{at:at(this.c,s,-this.q(s))}:null,go:Tr('你的線'),bad:this.all>1&&this.near<.2};}
  ended(k,r){if(k!=='run')return;this.over=true;const a=this.good/Math.max(1,this.all);this.T.finish(this,{score:cl(.3+.7*a-.05*r.crash,.2,1),stars:1+(a>=.5)+(a>=.8&&!r.crash),t:r.t,crash:r.crash,lines:[[Tr('漂亮的交叉'),`${this.good} / ${this.all}`],[Tr('時間'),clock(r.t)],[Tr('摔倒'),Tr`${r.crash} 次`]]});}
  halted(){}
  stop(){if(this.n)this.n.path=null;this.C.noGuest();}
}
// ---------- 22 July 2028: the shadow of the moon crosses the south of New Zealand (NASA: totality 16:16 local time, just under three minutes, the sun ten degrees high)
const TOT=178,WAIT=26;
class Corona{
  constructor(E){this.E=E;this.m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{uA:{value:0},uD:{value:0}},vertexShader:'varying vec2 vU;void main(){vU=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D tNoise;varying vec2 vU;uniform float uA,uD;void main(){float r=length(vU),R=.105,a=atan(vU.y,vU.x);float q=texture2D(tNoise,vec2(a*.318,.31)).g*.55+texture2D(tNoise,vec2(a*.955+.2,.67)).g*.45,z=max(r-R,0.)/R;
      // long streamers to both sides, short ones over the poles, a thin pink edge
      float l=mix(.75,2.3,pow(abs(cos(a-.5)),1.6))*(.45+1.1*q);float c=(exp(-z/(.32*l))*1.25+exp(-z/(1.3*l))*.34)*smoothstep(1.,.45,r)*smoothstep(R*.985,R*1.03,r);vec3 k=vec3(.93,.95,1.)*c*1.5+vec3(1.,.28,.30)*exp(-z*42.)*smoothstep(R*.985,R*1.01,r)*.5*smoothstep(.45,.62,q);
      float disc=1.-smoothstep(R*.985,R*1.01,r);vec2 b=vU-vec2(-.72,.69)*R;float d=length(b);vec3 g=vec3(1.,.95,.86)*(exp(-d*d*900.)*26.+exp(-d*9.)*1.9*smoothstep(1.,.3,r))*uD;gl_FragColor=vec4((k*uA+vec3(.004,.005,.010)*disc*uA+g),disc*uA);}`,...{}}));this.m.material.uniforms.tNoise=U.tNoise;this.m.frustumCulled=false;this.m.renderOrder=11;this.m.visible=false;E.far.add(this.m);/* behind the mountains, like the sky */}
  async ready(){const E=this.E,T=E.r.getRenderTarget();this.m.visible=true;try{E.r.setRenderTarget(E.comp.readBuffer);await Promise.race([E.r.compileAsync(this.m,E.camF,E.far),new Promise(q=>setTimeout(q,4000))]);}catch(e){console.warn(e);}finally{E.r.setRenderTarget(T);this.m.visible=false;}}
  set(a,d){const m=this.m,c=this.E.cam;m.visible=a>.001||d>.001;if(!m.visible)return;m.material.uniforms.uA.value=a;m.material.uniforms.uD.value=d;m.position.copy(c.position).addScaledVector(U.uSunDir.value,9000);m.quaternion.copy(c.quaternion);m.scale.setScalar(1150);m.updateMatrixWorld();}
}
let corona=null;const SKY=()=>[U.uAmb,U.uZen,U.uHor,U.uSunCol,U.uBounce,U.uGlow];
export class Eclipse extends Moment{
  cond(){return {hour:16.27,weather:'clear'};}
  ready(){return (corona||=new Corona(this.C.E)).ready();}
  // the runs lie in the shade of the ridge at that hour, so this one begins on top of it, where the sun is
  begin(){const c=this.find(2,1300,2200);this.C.E.setCond({hour:16.27});this.c=this.ridge(c);this.go();}
  ridge(c){const W=this.W,d=U.uSunDir.value,[x,z]=c.pts[0],lit=(x,z)=>{const y=W.H0(x,z)+2;for(let q=25;q<4500;q*=1.08){const X=x+d.x*q,Z=z+d.z*q;if(!W.inside(X,Z,5))break;if(W.H0(X,Z)>y+d.y*q-3)return false;}return true;};let B=null;for(let r=0,k=0;r<330&&k<60;r+=10)for(let a=0;a<32;a++){const X=x+r*Math.cos(a*.196),Z=z+r*Math.sin(a*.196);if(!W.inside(X,Z,20)||!lit(X,Z)||!this.C.clear(X,Z,4))continue;k++;
      // straight down from there into the run, past the stations and the masts
      for(let s=40;s<460;s+=30){const e=at(c,s),l=Math.hypot(e[0]-X,e[1]-Z),h=W.H0(X,Z)-W.H0(e[0],e[1]);if(l<60||l>420||h<l*.12||B&&l+s*.3>B[4])continue;let ok=1;for(let q=6;q<l&&ok;q+=5){const u=X+(e[0]-X)*q/l,v=Z+(e[1]-Z)*q/l;if(!this.C.clear(u,v,7)||W.SD(u,v)>.5&&W.sample(u,v,[0,0,0]).slice(1).reduce((a,b)=>a+b*b,0)>.72)ok=0;}if(ok)B=[X,Z,l,s,l+s*.3];}}
    if(!B)return c;const b=B,J=c.s.findIndex(s=>s>=B[3]),[ex,ez]=c.pts[J],n=Math.ceil(b[2]/12),P=[];for(let i=0;i<n;i++)P.push([b[0]+(ex-b[0])*i/n,b[1]+(ez-b[1])*i/n]);const o={...c,T:null,obs:null,start:null,pts:[...P,...c.pts.slice(J)],w:c.w&&[...P.map(()=>22),...c.w.slice(J)],s:[0]};let L=0;for(let i=1;i<o.pts.length;i++)o.s.push(L+=Math.hypot(o.pts[i][0]-o.pts[i-1][0],o.pts[i][1]-o.pts[i-1][1]));o.L=L;return o;}
  go(){this.over=false;this.light();this.C.E.setCond({});this.ride(this.c);
    const c=this.c;this.C.pop(Nm(c.name),Tr('下午 4 點 15 分,山脊上。月亮的影子正從海上過來'));}
  fresh(){this.t=0;this.saw=0;this.st=0;this.go_=0;this.p0=[...this.ph.p];this.light();const c=this.c;this.C.crowd(5);this.L=this.C.riders.slice(0,5);this.L.forEach((n,i)=>{n.c=c;n.hold=1;n.s=.6+(i*1.7)%2.6;n.v=0;n.off=3.1+i*1.15;n.lam=60;n.ph=0;n.yaw=undefined;});}
  // k: how much is left of the sun, 1 to 0
  dim(k){const S=SKY();this.sky||=S.map(u=>u.value.clone());const n=1-k,B=this.sky,[am,ze,ho,su,bo,gl]=S,C=(u,i,f,a)=>u.value.copy(B[i]).multiplyScalar(f).add(new THREE.Vector3(...a).multiplyScalar(n*n*n*n));
    C(am,0,k,[.040,.044,.066]);C(ze,1,k,[.020,.032,.082]);/* a sunset all the way round: beyond the shadow the day goes on */C(ho,2,k,[.105,.076,.070]);C(su,3,k*k,[0,0,0]);C(bo,4,k,[.034,.026,.026]);C(gl,5,k*k,[.10,.09,.10]);U.uNight.value=n>.97?1:0;U.uLit.value=Math.max(this.lit0??=U.uLit.value,n>.9?.95:0);this.C.E.exK=1+.45*n*n*n*n;}
  light(){if(this.sky)this.dim(1);this.sky=null;this.lit0=undefined;this.C.E.exK=1;corona?.set(0,0);U.uNight.value=0;}
  tick(dt,r){const p=this.ph.p,s=this.s=along(r,p),t=this.t-WAIT;/* 0: the last bead of the sun goes out */let k;if(t<0)k=.30+.70*sm(0,1,-t/WAIT)-.26*sm(9,0,-t);else if(t<TOT)k=0;else k=.04+.26*sm(0,9,t-TOT)+.5*sm(9,80,t-TOT);if(t<0&&t>-1.4)k*=-t/1.4;this.dim(k);
    const tot=t<0?sm(-1.6,0,t):t<TOT?1:sm(TOT+1.6,TOT,t),bead=t<0?sm(-7,-1,t)*sm(.2,-.5,t):t>TOT-.4?sm(TOT-.3,TOT+.6,t)*sm(TOT+9,TOT+2,t):0;corona.set(tot,bead);
    if(!this.st&&t>-1){this.st=1;this.C.pop(Tr('日全食'),Tr('2 分 58 秒。整座山都安靜下來'));this.C.snd.gale=0;}if(this.st===1&&t>TOT){this.st=2;this.C.snd.cheer(.7);this.C.pop(Tr('鑽石環'),Tr('太陽回來了'));}
    /* nobody leaves before the shadow has come; then W says when */this.C.$('#hud').classList.toggle('hush',!this.go_);if(!this.go_){if(t>0&&(this.C.keys.KeyW||this.C.keys.ArrowUp))this.go_=1;else{this.ph.p=[...this.p0];this.ph.v=[0,0,0];this.ph.crash=0;}}const here=s<30&&this.ph.speed<1.6&&this.ph.crash<=0;this.here=here;if(here&&t>-1&&t<60)this.saw+=dt;
    // whoever stands still there looks at the sun
    if(here&&this.ph.speed<1){const l=this.C.look,a=Math.atan2(U.uSunDir.value.x,U.uSunDir.value.z)-this.ph.yaw,w=Math.atan2(Math.sin(a),Math.cos(a));this.tn=Math.min(1,(this.tn||0)+dt*.6);l.x+=(w-l.x)*(1-Math.exp(-dt*1.5));l.y+=(-.21-l.y)*(1-Math.exp(-dt*1.5));l.t=.25;}else this.tn=0;}
  hud(){const t=this.t-WAIT,m=q=>`${q/60|0}:${String(Math.floor(q%60)).padStart(2,'0')}`;return {s:t<0?Tr`離全食還有 ${m(-t)}`+(this.here?Tr(',先在山脊上等'):''):t<TOT?(!this.go_?Tr`全食剩下 ${m(TOT-t)}。看夠了就按 W 出發`:Tr`全食剩下 ${m(TOT-t)}。趁影子還在,滑到山下`):Tr('太陽回來了'),p:t<0?cl(1+t/WAIT,0,1):cl(1-t/TOT,0,1)};}
  ended(k,r){if(k!=='run')return;this.over=true;const t=this.t-WAIT,w=this.saw>8,sh=t>0&&t<TOT;this.T.finish(this,{score:cl(.45+.3*w+.25*sh-.08*r.crash,.25,1),stars:1+w+(w&&sh&&!r.crash),t:r.t,crash:r.crash,lines:[[Tr('在山脊上看見全食'),w?Tr('有'):Tr('沒有')],[Tr('在月影裡滑到山下'),sh?Tr('有'):Tr('沒有')],[Tr('摔倒'),Tr`${r.crash} 次`]]});}
  halted(){this.light();}
  stop(){this.C.$('#hud').classList.remove('hush');this.light();this.C.E.setCond({});for(const n of this.L||[])n.hold=0;}
}
// ---------- the child goes first
const SAY=[[.10,Tr('跟好喔,我轉哪裡你就轉哪裡!')],[.30,Tr('這裡我昨天發現的,雪最軟!')],[.50,Tr('你有在看嗎?這個彎我練很久!')],[.70,Tr('快一點,你變慢了!')],[.88,Tr('到了!換我等你!')]];
export class Lead extends Moment{
  cond(){return {hour:14.6,weather:'clear',fresh:true};}
  get pow(){return true;}
  begin(){this.c=this.find(2,1000,1900);this.go();}
  go(){this.over=false;this.ride(this.c);this.C.crowd(0);const w=Math.min(1,width(this.c,this.c.L*.5)/13);this.q=s=>w*sm(15,50,s)*(4.2*Math.sin(s*.083)*(.55+.45*Math.sin(s*.0107))+3.2*Math.sin(s*.021+1)-2.7);const n=this.n=this.person('kid');Object.assign(n,{c:this.c,s:14,v:0,lam:60,off:0,ph:0,hold:1,down:0,path:this.q});this.C.pop(Nm(this.c.name),Tr('今天換孩子帶路。跟著那道小小的雪痕'));}
  fresh(){this.t=this.on=this.w=this.i=0;this.far=0;if(this.n)this.n.s=14;}
  tick(dt,r){const n=this.n,c=this.c,p=this.ph.p,s=this.s=along(r,p);if(!r.on){n.v=0;return;}const g=this.g=n.s-s,b=Math.sin(n.s*.013)>.55?2.6:0,v=g>45?3:g<7?this.ph.speed+3:10.4+b;n.v+=((n.s>c.L-7?0:Math.min(v,16))-n.v)*(1-Math.exp(-dt*1.1));
    const S=SAY[this.i];if(S&&n.s>c.L*S[0]){this.i++;this.C.pop(S[1]);}if(s<45||n.s>c.L-9)return;const e=Math.abs(offset(c,s,p)-this.q(s));this.ok=e<2.3&&g<34&&this.ph.crash<=0;this.w+=dt;if(this.ok)this.on+=dt;}
  hud(){const s=Math.min(this.c.L,(this.s||0)+10);return {s:Tr`跟在雪痕上 ${pc(this.on/Math.max(.1,this.w||0))}`+(this.g>34?Tr(',太遠了'):''),p:cl((this.s||0)/this.c.L,0,1),at:this.s>20&&!this.ok&&this.g<60?{at:at(this.c,s,this.q(s))}:null,go:Tr('孩子的雪痕'),bad:this.w>2&&!this.ok};}
  ended(k,r){if(k!=='run')return;this.over=true;const a=this.on/Math.max(.1,this.w);this.T.finish(this,{score:cl(.3+.8*a-.05*r.crash,.25,1),stars:1+(a>=.45)+(a>=.7&&!r.crash),t:r.t,crash:r.crash,lines:[[Tr('跟在雪痕上'),pc(a)],[Tr('時間'),clock(r.t)],[Tr('摔倒'),Tr`${r.crash} 次`]]});}
  halted(){}
  stop(){if(this.n)this.n.path=null;this.C.noGuest();}
}
// ---------- the last race with the rival of the first test: halfway down he falls, and there is a choice
export class Rematch extends Moment{
  cond(){return {hour:15.2,weather:'cloud'};}
  begin(){this.c=this.find(3,900,2400);this.go();}
  go(){this.over=false;this.ride(this.c);this.C.crowd(0);const n=this.n=this.person('rival');Object.assign(n,{c:this.c,s:9,v:0,lam:46,off:3.5,ph:0,hold:1,down:0,path:null});this.v0=this.c.L/(quick(this.c)*level(this.T.g?.s||{},'trial',1.02,1));this.C.pop(Nm(this.c.name),Tr('你一出發,對手就出發'));}
  fresh(){this.t=0;this.st='race';this.help=this.w=0;this.ft=0;const n=this.n;if(n){n.s=9;n.v=0;n.down=0;n.at=null;}}
  tick(dt,r){const n=this.n,c=this.c,s=this.s=along(r,this.ph.p);if(!r.on){n.v=0;return;}this.gap=s-n.s;const g=n.p?this.W.sample(n.p[0],n.p[1],[0,0,0]):[0,0,0],sl=Math.hypot(g[1],g[2]);
    if(this.st==='race'){/* they stay close together until then */const v=this.v0*cl(.72+sl*1.4,.72,1.18)*cl(1+(this.gap+16)*.012,.55,1.3);n.v+=(v-n.v)*(1-Math.exp(-dt*.8));if(n.s>c.L*.52&&this.gap<2&&this.gap>-70||n.s>c.L*.72){this.st='down';this.dt=0;n.v=0;n.at=[...n.p];n.down=1;this.C.snd.fall();this.C.pop(Tr('對手摔倒了!'),Tr('停下來,還是一個人滑到終點?'));}}
    else if(this.st==='down'){this.dt+=dt;const d=this.d=Math.hypot(n.at[0]-this.ph.p[0],n.at[1]-this.ph.p[2]);if(d<8&&this.ph.speed<2.2&&this.ph.crash<=0){if((this.w+=dt)>1.6){this.help=1;this.up('side',Tr('「你以前不會停下來的。」'),Tr('兩個人一起滑完最後一段'));}}else this.w=0;if(this.gap>150||this.dt>50)this.up('chase',Tr('他自己站起來了'),'');}
    else if(this.st==='side'){const v=cl((this.gap+1.5)*.7+this.ph.speed,0,20);n.v+=(v-n.v)*(1-Math.exp(-dt*1.4));}
    else n.v+=(this.v0*.9*cl(.72+sl*1.4,.72,1.18)-n.v)*(1-Math.exp(-dt*.5));if(n.s>c.L-12&&!this.ft)this.ft=r.t;}
  up(st,a,b){const n=this.n;this.st=st;n.down=0;n.at=null;n.lay=1;n.v=0;n.yaw=undefined;if(st==='side')n.off=(offset(this.c,this.s,this.ph.p)>0?-1:1)*3.2;this.C.snd.ding();this.C.pop(a,b);}
  hud(){const g=Math.round(this.gap||0);if(this.st==='down'){const d=this.d||0;return {s:Tr`對手倒在 ${Math.round(d)} m 外`,at:{at:this.n.at},go:d<8?Tr('停下來'):Tr('對手'),bad:true};}if(this.st==='side')return {s:Tr('並肩滑到終點')};return {s:g>=0?Tr`領先對手 ${g} m`:Tr`落後對手 ${-g} m`,bad:g<0&&this.st!=='race'};}
  ended(k,r){if(k!=='run')return;this.over=true;const h=this.help,w=h||!this.ft||r.t<=this.ft;if(this.T.g&&!h&&!r.crash)learn(this.T.g.s,'trial',r.t/quick(this.c));this.T.finish(this,{score:h?1:w?.75:.5,win:w,stars:h?3:w?2:1,t:r.t,crash:r.crash,help:h,lines:[[Tr('結果'),h?Tr('一起到了'):w?Tr('贏了'):Tr('輸了')],[Tr('時間'),clock(r.t)],[Tr('摔倒'),Tr`${r.crash} 次`]]});}
  halted(){}
  stop(){this.C.noGuest();}
}
// ---------- the torches again: this time the player is the one who lights them
export class Light extends Lost{
  cond(){return {hour:16.9,weather:'storm'};}
  go(){this.over=false;this.ride(this.c);this.C.pop(Tr('四個人還在山頂'),Tr('把沿路的火把一支一支點亮,他們會跟著光下來'));}
  fresh(){super.fresh();this.P[0].on=0;this.got=0;this.cold=100;this.C.crowd(4);this.F=this.C.riders.slice(0,4);this.F.forEach((n,i)=>{n.c=this.c;n.hold=1;n.s=2+i*2.5;n.v=0;n.lam=[44,52,38,48][i];n.off=[-2,2,-3.5,3.5][i];n.yaw=undefined;});}
  tick(dt,r){const p=this.ph.p,q=this.P[this.lit],s=along(r,p);this.C.veil(cl((42-this.warm)/42,0,1)*.34);if(!r.on&&this.t<8)return;this.warm-=dt*(this.ph.speed<1.5?1.5:1.0);this.cold=Math.min(this.cold,this.warm);
    if(this.warm<=0){this.over=true;this.try++;this.C.veil(0);this.again(Tr('太冷了,巡邏隊把你接了回來'),`${this.got} / ${this.n}`,Tr('點亮火把時身體也會暖起來。跟著距離變化找下一支'));return;}
    // they come as far as the light reaches
    let to=0;for(const m of this.P)if(m.on)to=m.s;this.F.forEach((n,i)=>{const g=to-7-i*3-n.s,v=cl(g*.35,0,11);n.v+=(v-n.v)*(1-Math.exp(-dt*1.1));});
    if(!q)return;const d=this.d=Math.hypot(q.x-p[0],q.z-p[2]);if((this.w=(this.w||0)-dt)<0){this.tr=d-(this.d1??d);this.d1=d;this.w=.7;}
    if(d<5.5||s>q.s+45){if(d<5.5){q.on=1;this.got++;this.warm=Math.min(100,this.warm+42);this.C.snd.ding();this.C.pop(Tr`第 ${this.lit+1} 支火把`,Tr('後面的人看見了'));}else{this.miss=(this.miss||0)+1;this.C.pop(Tr('錯過了一支'),Tr('他們得在黑暗裡多走一段'));}this.lit++;this.d1=undefined;}}
  hud(){const q=this.P?.[this.lit],d=this.d||0;return {s:Tr`體溫 ${Math.max(0,Math.round(this.warm??100))}%`+(q?Tr`,火把 ${this.lit+1} / ${this.n} 約 ${Math.round(d/10)*10} m`+(this.tr>.8?Tr('(越來越遠)'):''):''),p:cl((this.warm??100)/100,0,1),at:q&&d<75?{at:[q.x,q.z]}:null,go:Tr('火把'),bad:(this.warm??100)<35};}
  ended(k,r){if(k!=='run')return;this.over=true;const a=this.got===this.n;this.T.finish(this,{score:cl(.4+.6*this.got/this.n-.08*this.try-.05*r.crash,.25,1),stars:1+(this.got>=this.n-1)+(a&&this.cold>=30&&!r.crash),t:r.t,crash:r.crash,lines:[[Tr('點亮的火把'),`${this.got} / ${this.n}`],[Tr('剩下的體溫'),Math.round(this.warm)+'%'],[Tr('時間'),clock(r.t)],[Tr('摔倒'),Tr`${r.crash} 次`]]});}
  stop(){super.stop();for(const n of this.F||[])n.hold=0;}
}
Object.assign(JOBS,{eights:Eights,eclipse:Eclipse,lead:Lead,rematch:Rematch,light:Light});
