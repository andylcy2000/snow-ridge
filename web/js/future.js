// What is known or expected to come: the asteroid that passes on 13 April 2029, a winter with hardly any snow in the valley, and the posts that mark where a
// glacier ended in earlier years. The first is computed to the minute; the other two follow published estimates, their places on the hill are made up.
import * as THREE from 'three';
import {Tr,Nm} from './i18n.js';
import {mat,U} from './glsl.js';
import {at} from './path.js';
import {JOBS,quick,clock} from './jobs.js';
import {Moment,along} from './moments.js';
import {Dark,offset,width} from './perils.js';
const cl=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);},mmss=q=>`${q/60|0}:${String(Math.floor(q%60)).padStart(2,'0')}`;
// ---------- 13 April 2029, 23:45 in the Alps: Apophis goes by, nearer than the satellites that stand over the equator
class Dot{
  constructor(E){this.E=E;this.d=new THREE.Vector3(0,1,0);this.m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uA:{value:0},uT:{value:0}},vertexShader:'varying vec2 vU;void main(){vU=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vU;uniform float uA,uT;void main(){float r=length(vU);float c=exp(-r*r*16000.)*7.+exp(-r*70.)*.30;/* a point without a tail, like a star that moves */gl_FragColor=vec4(vec3(1.,.93,.80)*c*uA*smoothstep(1.,.8,r),1.);}'}));this.m.frustumCulled=false;this.m.renderOrder=11;this.m.visible=false;E.far.add(this.m);}
  async ready(){const E=this.E,T=E.r.getRenderTarget();this.m.visible=true;try{E.r.setRenderTarget(E.comp.readBuffer);await Promise.race([E.r.compileAsync(this.m,E.camF,E.far),new Promise(q=>setTimeout(q,4000))]);}catch(e){console.warn(e);}finally{E.r.setRenderTarget(T);this.m.visible=false;}}
  set(a,az,el){const m=this.m,c=this.E.cam;m.visible=a>.001;if(!m.visible)return;const D=(z,e)=>new THREE.Vector3(Math.sin(z)*Math.cos(e),Math.sin(e),-Math.cos(z)*Math.cos(e)),d=this.d.copy(D(az,el)),x=D(az+.02,el).sub(D(az-.02,el)).normalize(),z=d.clone().negate(),y=new THREE.Vector3().crossVectors(z,x).normalize();m.material.uniforms.uA.value=a;m.material.uniforms.uT.value=1;m.position.copy(c.position).addScaledVector(d,9000);m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));m.scale.setScalar(1500);m.updateMatrixWorld();}
}
let dot=null;
export class Flyby extends Moment{
  cond(){return {hour:20.5,weather:'clear'};}
  get E(){return this.C.E;}
  ready(){return (dot||=new Dot(this.C.E)).ready();}
  begin(){this.c=this.find(2,1200,2200);this.go();}
  go(){this.over=false;this.light();this.E.setCond({});this.ride(this.c);this.C.pop(Nm(this.c.name),Tr('2029 年 4 月 13 日深夜。整座山把燈都關了'));}
  // where the sky opens lowest towards the south: there it goes by
  way(){const W=this.W,[x,z]=at(this.c,this.at),y=W.H0(x,z)+2.5;let B=null;for(let a=1.9;a<4.6;a+=.09){let m=0;for(let o=-.35;o<=.36;o+=.175){let h=-.1;for(let q=40;q<6000;q*=1.12){const X=x+Math.sin(a+o)*q,Z=z-Math.cos(a+o)*q;if(!W.inside(X,Z,5))break;h=Math.max(h,(W.H0(X,Z)-y)/q);}m=Math.max(m,h);}if(!B||m<B[1])B=[a,m];}this.az=B[0];this.el=cl(Math.atan(B[1])+.15,.20,.42);}
  dim(k){Dark.prototype.dim.call(this,k);}
  light(){if(this.sky)this.dim(1);this.sky=null;this.E.dress.out=0;this.E.dress.extra=null;dot?.set(0,0,0);}
  fresh(){this.t=this.saw=this.st=0;const c=this.c;{let b=9;this.at=c.L*.7;for(let s=c.L*.58;s<c.L*.82;s+=6){const k=(this.steep(s)+this.steep(s+8)+this.steep(s-8))/3;if(k<b){b=k;this.at=s;}}}this.lim=quick(c)*this.at/c.L*1.32+10;this.way();this.C.crowd(5);this.L=this.C.riders.slice(0,5);const w=width(c,this.at);this.L.forEach((n,i)=>{n.c=c;n.hold=1;n.s=this.at+3+(i*3.7)%9;n.v=0;n.off=cl((i&1?-1:1)*(4.2+i*1.1),-w,w);n.lam=60;n.ph=0;n.yaw=undefined;});}
  tick(dt,r){const p=this.ph.p,s=this.s=along(r,p),t=this.t-this.lim;this.E.dress.out=1;this.dim(.62);
    const k=sm(0,8,this.t);dot.set(k*(1+.5*Math.exp(-t*t/500)),this.az+.75*cl(t/this.lim,-1.2,1.2),this.el-.04*Math.min(1.5,Math.abs(t)/this.lim));
    // a headlamp, turned off by everybody at the lookout
    const d=this.d=this.at-s,here=this.here=Math.abs(d)<24&&this.ph.speed<1.8&&this.ph.crash<=0;if(!here)this.C.$('#hud').classList.remove('hush');this.lamp=(this.lamp??1)+((here?0:1)-(this.lamp??1))*(1-Math.exp(-dt*2));{const f=[Math.sin(this.ph.yaw),Math.cos(this.ph.yaw)],l=(q,h,w)=>{const x=p[0]+f[0]*q,z=p[2]+f[1]*q;return [x,Math.max(this.W.ground(x,z),p[1]-q*.5)+h,z,w*this.lamp];};this.E.dress.extra=[l(3,2.2,.10),l(13,3.6,.32),l(29,5.5,.25)];}
    if(!this.st&&t>-1){this.st=1;this.C.snd.bell(.5);this.C.$('#hud').classList.toggle('hush',!!this.here);this.C.pop(Tr('23:45'),Tr('最近的一刻。離地面不到三萬兩千公里'));}
    if(here&&t>-this.lim&&t<45){this.saw+=dt;if(this.saw>6&&!this.ok){this.ok=1;this.C.snd.ding();if(t<0)this.C.tip(Tr('你趕上了。23:45 會是最近的一刻'),6);}const l=this.C.look,a=Math.atan2(dot.d.x,dot.d.z)-this.ph.yaw,w=Math.atan2(Math.sin(a),Math.cos(a));l.x+=(w-l.x)*(1-Math.exp(-dt*1.6));l.y+=(-.24-l.y)*(1-Math.exp(-dt*1.6));l.t=.25;}}
  hud(){const t=this.t-this.lim,d=this.d||0;return {s:t<0?(this.here?Tr`就是那個移動的光點。離 23:45 還有 ${mmss(-t)}`:Tr`離 23:45 還有 ${mmss(-t)}`+(d>20?Tr`,觀景處 ${Math.round(d/10)*10} m`:'')):this.ok?Tr('它正在遠離地球'):d>20&&t<45?Tr`還看得到,觀景處 ${Math.round(d/10)*10} m`:Tr('滑到山下'),p:t<0?cl(1+t/this.lim,0,1):1,at:d>4&&d<400&&!this.here?{at:at(this.c,this.at,0)}:null,go:Tr('觀景處'),bad:t<0&&d>20&&-t<d/13};}
  ended(k,r){if(k!=='run')return;this.over=true;const w=!!this.ok;this.T.finish(this,{score:cl(.45+.5*w-.08*r.crash,.25,1),stars:1+w+(w&&!r.crash),t:r.t,crash:r.crash,lines:[[Tr('看見小行星飛過'),w?Tr('有'):Tr('沒有')],[Tr('時間'),clock(r.t)],[Tr('摔倒'),Tr`${r.crash} 次`]]});}
  halted(){this.light();}
  stop(){this.C.$('#hud').classList.remove('hush');this.light();this.E.setCond({});for(const n of this.L||[])n.hold=0;}
}
// ---------- the valley is green; only what the snow guns made is left, with holes in it
export class Ribbon extends Moment{
  cond(){return {hour:13.4,weather:'cloud'};}
  begin(){this.c=this.find(2,1100,2200);this.go();}
  thaw(on){const E=this.C.E,W=this.W;if(on&&!this.was){this.was=[U.uSnowC.value,...[E.tM,E.tF].map(t=>t.m.uniforms.uSnowEl.value)];const y=this.W.H0(...this.c.pts[0])+330;U.uSnowC.value=y;for(const t of[E.tM,E.tF])t.m.uniforms.uSnowEl.value=y+60;U.uThaw.value=1;}else if(!on&&this.was){U.uSnowC.value=this.was[0];[E.tM,E.tF].forEach((t,i)=>t.m.uniforms.uSnowEl.value=this.was[i+1]);U.uThaw.value=0;U.uGap.value.forEach(g=>g.set(1e6,1e6,1,0));W.thaw=null;this.was=null;}}
  go(){this.over=false;if(!this.G){const c=this.c,G=this.G=[];for(let s=c.L*.16;s<c.L*.9&&G.length<6;s+=c.L*.125){let q=s;for(let k=0;k<12&&!(this.steep(q)>.16&&this.steep(q)<.42);k++)q+=8;const a=at(c,q),b=at(c,Math.min(c.L,q+2)),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,w=1.2+.95*G.length/5;G.push({s:q,w,v:[a[0],a[1],(b[0]-a[0])/l/w,(b[1]-a[1])/l/w]});}}
    this.thaw(1);U.uGap.value.forEach((g,i)=>g.set(...(this.G[i]?.v||[1e6,1e6,1,0])));this.W.thaw=this.G.map(g=>g.v);this.ride(this.c);this.C.crowd(0);this.C.pop(Nm(this.c.name),Tr('山谷是綠的。只剩這一條造雪機鋪出來的雪'));}
  fresh(){this.t=this.off=this.i=this.hits=this.mud=0;for(const g of this.G)g.on=g.hit=0;}
  tick(dt,r){const P=this.ph,s=this.s=along(r,P.p);while(this.i<this.G.length&&s>this.G[this.i].s+this.G[this.i].w+1.5){const g=this.G[this.i++];if(g.hit)this.hits++;else this.C.snd.ding();}
    const g=this.G[this.i];this.d=g?g.s-g.w-s:null;const m=P.grounded&&P.crash<=0?P.sn.mud||0:0;if(m>.5){if(g&&Math.abs(g.s-s)<g.w+1)g.hit=1;else this.off+=dt;this.mud+=dt;if(this.mud>.16&&P.speed>8.5&&(!g||Math.abs(g.s-s)>g.w+1)&&this.mud>.55||this.mud>.13&&P.speed>12&&g?.hit){this.mud=0;P.fall(Tr('雪板卡進泥土'));}}else this.mud=Math.max(0,this.mud-dt*2);}
  hud(){const g=this.G?.[this.i],d=this.d;return {s:Tr`跳過融雪的缺口 ${this.i-this.hits} / ${this.G?.length||0}`+(g&&d<150?Tr`,前方 ${Math.max(0,Math.round(d))} m,寬 ${(g.w*2).toFixed(1)} m`:''),p:cl((this.s||0)/this.c.L,0,1),bad:this.mud>0||d!==null&&d<25&&d>0};}
  ended(k,r){if(k!=='run')return;this.over=true;const n=this.G.length,h=this.hits,o=this.off;this.T.finish(this,{score:cl(1-.1*h-.03*o-.05*r.crash,.25,1),stars:1+(h<=1&&o<5)+(h===0&&o<1.5&&!r.crash),t:r.t,crash:r.crash,lines:[[Tr('跳過的缺口'),`${n-h} / ${n}`],[Tr('滑到草地上'),Tr`${o.toFixed(1)} 秒`],[Tr('時間'),clock(r.t)],[Tr('摔倒'),Tr`${r.crash} 次`]]});}
  halted(){}
  stop(){this.thaw(0);}
}
// ---------- downhill is back in time: every post stands where the ice still reached in that year
const Y0=2040,NY=9;
class Posts{
  constructor(E){this.E=E;this.g=new THREE.Group();E.near.add(this.g);const c=document.createElement('canvas');c.width=1024;c.height=1024;const g=c.getContext('2d');for(let i=0;i<NY;i++){const x=i%3*341,y=(i/3|0)*170;g.fillStyle='#14304f';g.fillRect(x,y,341,170);g.strokeStyle='#fff';g.lineWidth=9;g.strokeRect(x+14,y+14,313,142);g.fillStyle='#fff';g.font='700 108px "Segoe UI",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(Y0-i*5),x+170,y+92);}
    g.fillStyle='#d8432c';g.fillRect(0,600,1024,200);g.fillStyle='#f2f2ee';g.fillRect(0,800,1024,224);const t=this.t=new THREE.CanvasTexture(c);t.flipY=false;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;
    this.m=mat({side:THREE.DoubleSide,uniforms:{tS:{value:t}},vertexShader:'attribute vec2 aT;varying vec2 vT;varying vec3 vN,vQ;void main(){vT=aT;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vQ=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:'uniform sampler2D tS;uniform vec3 uSunDir,uSunCol,uAmb,uCam;varying vec2 vT;varying vec3 vN,vQ;void main(){vec3 N=normalize(vN);if(dot(N,uCam-vQ)<0.)N=-N;vec3 a=texture2D(tS,vT).rgb;a*=a;gl_FragColor=vec4(a*(uSunCol*max(dot(N,uSunDir),0.)*.8+uAmb*1.15),1.);}'});}
  set(P){for(const m of[...this.g.children]){m.geometry.dispose();}this.g.clear();if(!P)return;P.forEach((q,i)=>{const V=[],N=[],T=[],I=[],quad=(p,n,uv)=>{const k=V.length/3;for(let j=0;j<4;j++){V.push(...p[j]);N.push(...n);T.push(...uv[j]);}I.push(k,k+1,k+2,k,k+2,k+3);},x0=i%3/3,y0=(i/3|0)*170/1024,x1=x0+.333,y1=y0+170/1024,
      box=(w,a,b,v)=>{for(let k=0;k<4;k++){const c=Math.cos(k*1.5708),s=Math.sin(k*1.5708),f=(u,z)=>[u*c+z*s,0,-u*s+z*c],A=f(-w,w),B=f(w,w);quad([[A[0],a,A[2]],[B[0],a,B[2]],[B[0],b,B[2]],[A[0],b,A[2]]],[s,0,c],[[.5,v],[.5,v],[.5,v],[.5,v]]);}};
      for(let k=0;k<6;k++)box(.045,k*.5-.6,k*.5-.1,k&1?.70:.88);
      quad([[-.62,2.42,.06],[.62,2.42,.06],[.62,3.04,.06],[-.62,3.04,.06]],[0,0,1],[[x0,y1],[x1,y1],[x1,y0],[x0,y0]]);quad([[-.62,2.42,-.06],[.62,2.42,-.06],[.62,3.04,-.06],[-.62,3.04,-.06]],[0,0,-1],[[x1,y1],[x0,y1],[x0,y0],[x1,y0]]);
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('aT',new THREE.Float32BufferAttribute(T,2));g.setIndex(I);const m=new THREE.Mesh(g,this.m);m.position.set(q.x,this.E.w.seen(q.x,q.z),q.z);m.rotation.y=q.ya;this.g.add(m);});this.g.updateMatrixWorld(true);}
  async ready(){this.set([{x:0,z:0,ya:0}]);const E=this.E,T=E.r.getRenderTarget();try{E.r.setRenderTarget(E.comp.readBuffer);await Promise.race([E.r.compileAsync(this.g,E.cam,E.near),new Promise(q=>setTimeout(q,4000))]);}catch(e){console.warn(e);}finally{E.r.setRenderTarget(T);this.set(null);}}
}
let posts=null;
export class Years extends Moment{
  cond(){return {hour:10.6,weather:'clear'};}
  ready(){return (posts||=new Posts(this.C.E)).ready();}
  begin(){this.c=this.find(2,1500,3000);this.go();}
  go(){this.over=false;const c=this.c;if(!this.P)this.P=Array.from({length:NY},(_,i)=>{const s=c.L*(i+.75)/(NY+.5),q=(i&1?-1:1)*Math.min(6.5,width(c,s)*.42);let a=at(c,s,q);if(!this.C.clear(a[0],a[1],1.2))a=at(c,s,0);const b=at(c,Math.max(0,s-3));return {s,x:a[0],z:a[1],y:Y0-i*5,ya:Math.atan2(b[0]-a[0],b[1]-a[1])};});posts.set(this.P);this.ride(c);this.C.crowd(0);this.C.pop(Nm(c.name),Tr('冰河退到這裡了。往下滑,就是往回走'));}
  fresh(){this.t=this.i=this.n=0;}
  // what this life brought in those five years
  life(y){const L=(this.o.ev&&this.T.g?.s.log||[]).filter(q=>q[0]>y-5&&q[0]<=y);return L.length?L[L.length>>1][1]:'';}
  tick(dt,r){const p=this.ph.p,s=this.s=along(r,p),q=this.P[this.i];if(!q)return;const d=this.d=Math.hypot(q.x-p[0],q.z-p[2]);if(d<5&&this.ph.crash<=0){this.n++;this.i++;this.C.snd.ding();this.C.pop(String(q.y),this.life(q.y));}else if(s>q.s+9){this.i++;this.C.pop(String(q.y),Tr('離得太遠,沒看清楚'));}}
  hud(){const q=this.P?.[this.i];return {s:Tr`經過的年份 ${this.n||0} / ${NY}`+(q?Tr`,下一支 ${q.y},${Math.round((this.d||0)/5)*5} m`:''),p:cl((this.s||0)/this.c.L,0,1),at:q?{at:[q.x,q.z]}:null,go:q?String(q.y):''};}
  ended(k,r){if(k!=='run')return;this.over=true;const n=this.n;this.T.finish(this,{score:cl(.4+.6*n/NY-.06*r.crash,.25,1),stars:1+(n>=6)+(n===NY&&!r.crash),t:r.t,crash:r.crash,lines:[[Tr('經過的年份'),`${n} / ${NY}`],[Tr('時間'),clock(r.t)],[Tr('摔倒'),Tr`${r.crash} 次`]]});}
  halted(){}
  stop(){posts?.set(null);}
}
Object.assign(JOBS,{flyby:Flyby,ribbon:Ribbon,years:Years});
