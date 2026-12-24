// Renderer: far + near passes with MSAA HDR, cascaded shadows, bloom, grade. Sun from real lat/lon.
import {wearAt} from './snow.js';
import * as THREE from 'three';
import {Post} from './post.js';
import {U,makeNoise} from './glsl.js';
import {makeMicro} from './micro.js';
import {Terrain,TerrainShadow,makeSky} from './terrain.js';
import {Forest} from './trees.js';
import {Lifts,Buildings,CourseDressing,lightVP} from './props.js';
import {Crowd} from './crowd.js';
import {Scape} from './scape.js';
import {Wonders} from './wonders.js';
import {Rocks} from './rocks.js';
import {bindRubble} from './rubble.js';
import {Race} from './race.js';
import {landmarks} from './landmarks.js';
import {setObstacles} from './path.js';
import {Spray,Snowfall,Tracks} from './fx.js';
import {Groom} from './vehicle.js';
import {SnowMap} from './snowmap.js';
import {StillShade,STEP} from './shade.js';
import {Pace} from './pace.js';
export const QUAL={high:{scale:1,far:2800,near:85,maxNear:600,step:6.4,seg:48,k:2.3,msaa:4,px:9e6,sm:2048},mid:{scale:1,far:2100,near:60,maxNear:400,step:7,seg:32,k:2.1,msaa:2,px:2.4e6,sm:2048},low:{scale:.8,far:1300,near:36,maxNear:240,step:8,seg:32,k:2.0,msaa:0,px:1.5e6,sm:1024}};
// for groups in which nothing moves by itself (or only on the card): their places need not be worked out again for every picture
const still=()=>{};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export class Engine{
  constructor(canvas,q='high',shared=false){
    const r=this.r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});r.autoClear=false;r.outputColorSpace=THREE.LinearSRGBColorSpace;r.info.autoReset=false;this.q={...QUAL[q]};/* a chip that shares the memory of the processor: what costs it most and shows least */if(shared){this.q.msaa=Math.min(2,this.q.msaa);this.q.seg=Math.min(36,this.q.seg);}this.timer=new Pace(r.getContext(),shared&&q==='high'?2:0);[this.dyn,this.det]=this.timer.step;U.tNoise.value=makeNoise();makeMicro();
    this.near=new THREE.Scene();this.far=new THREE.Scene();this.sh=new THREE.Scene();/* shadows: `sh` = what moves, `shs` = what stands still */this.shs=new THREE.Scene();/* places are worked out once per picture (frame), not again for every layer and shadow map */for(const s of[this.near,this.far,this.sh,this.shs])s.matrixWorldAutoUpdate=false;this.cam=new THREE.PerspectiveCamera(62,1,.12,16000);this.camF=new THREE.PerspectiveCamera(62,1,45,190000);
    this.sky=makeSky();this.far.add(this.sky);this.ts=new TerrainShadow();this.forest=new Forest(r,this.q);this.near.add(this.forest.group);this.shs.add(this.forest.shadowGroup);this.rocks=new Rocks(this.q);this.near.add(this.rocks.group);this.shs.add(this.rocks.shadow);
    this.dress=new CourseDressing();this.near.add(this.dress.group);this.shs.add(this.dress.shadow);this.spray=new Spray();this.near.add(this.spray.mesh);this.snow=new Snowfall();this.near.add(this.snow.mesh);this.spray.mesh.layers.set(1);this.snow.mesh.layers.set(1);this.tracks=new Tracks();this.groom=new Groom();this.tracks.near=this.near;
    // two maps for the shadows of the sun, compared by the card itself, and one with plain depths for the soft shade under a closed sky
    this.smap=new SnowMap();this.smap.init(r);const mk=(n,cmp)=>{const t=new THREE.WebGLRenderTarget(n,n,{depthBuffer:true,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,format:THREE.RedFormat}),d=t.depthTexture=new THREE.DepthTexture(n,n,THREE.FloatType);d.minFilter=d.magFilter=cmp?THREE.LinearFilter:THREE.NearestFilter;if(cmp)d.compareFunction=THREE.LessEqualCompare;r.setRenderTarget(t);r.clear();r.setRenderTarget(null);return t;};this.sm=[mk(this.q.sm,1),mk(this.q.sm,1),mk(1024,0)];U.tSM0.value=this.sm[0].depthTexture;U.tSM1.value=this.sm[1].depthTexture;U.tSMF.value=this.sm[2].depthTexture;this.store=[new StillShade(r,this.q.sm),new StillShade(r,1024)];this.lc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    this.upV=new THREE.Vector3();this.fin=this.comp=this.bloom=new Post(r,this.q.msaa);
    this.crowd=new Crowd(this);for(const g of[this.forest.group,this.forest.shadowGroup,this.rocks.group,this.rocks.shadow])g.updateMatrixWorld=still;this.fr=new THREE.Frustum();this.pm=new THREE.Matrix4();this.time=0;this.cond={hour:10,weather:'clear'};this.resize();addEventListener('resize',()=>this.resize());
  }
  // The canvas has as many points as the screen (within reason); `dyn` says how many of them are really drawn, post.js enlarges the rest
  resize(){const w=innerWidth||1280,h=innerHeight||720,d=devicePixelRatio||1,q=this.q,p=Math.max(Math.min(d,1),Math.min(d,1.5,Math.sqrt(q.px/(w*h))));this.r.setPixelRatio(p);this.r.setSize(w,h,false);this.comp.pr=p;this.comp.setSize(w,h,q.scale*(this.dyn||1));for(const c of[this.cam,this.camF]){c.aspect=w/h;c.updateProjectionMatrix();}}
  // hold a steady frame rate (pace.js)
  adapt(ms){const n=this.timer?.tick(ms);if(n){this.dyn=n[0];this.resize();if(n[1]!==this.det){this.det=n[1];this.detail();}}}
  // how far the detailed trees, the forest and the fine mesh of the ground reach
  detail(){const d=this.det||1,q=this.q,f=this.forest;f.R=f.uFade.value=q.near*d;f.last.set(1e9,0,0);this.reach();if(this.tC){const k=q.k*(.55+.45*d);this.tC.k=this.tC.m.uniforms.uK.value=k;}}
  // near half of the depth range first, so hidden distance is never shaded
  paint(){const R=this.r,C=this.cam,gl=R.getContext(),t=this.comp.rt;R.setRenderTarget(t);R.clear();t.hold=true;C.layers.set(0);gl.depthRange(0,.5);R.render(this.near,C);gl.depthRange(.5,1);R.render(this.far,this.camF);gl.depthRange(0,.5);C.layers.set(1);t.hold=false;R.render(this.near,C);C.layers.set(0);gl.depthRange(0,1);}
  setWorld(w){this.groom.clear(w);
    if(this.w){for(const t of[this.tC,this.tM,this.tF])t.dispose();this.near.remove(this.tC.mesh,this.lifts.group,this.bld.group);this.shs.remove(this.lifts.shadow,this.bld.shadow);this.sh.remove(this.lifts.live,this.bld.live);this.far.remove(this.tM.mesh,this.tF.mesh);this.lifts.dispose();this.bld.dispose();if(this.w.park){this.near.remove(this.w.park.g);this.shs.remove(this.w.park.sh);}if(this.w.feat){this.near.remove(this.w.feat.g);this.shs.remove(this.w.feat.sh);}this.w.dispose();if(this.race){this.near.remove(this.race.g);this.sh.remove(this.race.sh);this.race.dispose();this.race=null;}}
    if(this.scape){this.near.remove(this.scape.near);this.far.remove(this.scape.far);this.scape.dispose();this.scape=null;}
    if(this.wond){this.near.remove(this.wond.near);this.far.remove(this.wond.far);this.wond.dispose();}this.wond=new Wonders(w);this.near.add(this.wond.near);this.far.add(this.wond.far);U.uLava.value=w.meta.wonder==='etna'?1:0;
    if(w.meta.vents)bindRubble(this.r);else if(w.meta.marble)bindRubble(this.r,'face');this.w=w;w.bind();U.uGeo.value=w.meta.snowcore?1:0;U.uCliff.value=w.meta.intl?1:0;{const a=w.meta.marble;U.uMarb.value.set(a?a[0]:1e9,a?a[1]:2e9,a?1:0);}U.uSnowC.value=w.meta.snowcore??w.meta.coreline??-1e4;if(w.meta.lakes){this.scape=new Scape(w,w.cityBuf);w.cityBuf=null;this.near.add(this.scape.near);this.far.add(this.scape.far);}const q=this.q,fe=w.meta.treeline[0]+120;
    const geo=!!w.meta.snowcore;this.tC=new Terrain({geo,marb:!!w.meta.marble,core:true,size:Math.max(w.hx,w.hz)*2,min:40,seg:q.seg,k:q.k,data:{hx:w.hx,hz:w.hz,lo:w.lo-5,hi:w.hi+5,hAt:(x,z)=>w.H0(x,z),h:w.h,nx:w.nx,nz:w.nz,cell:w.cell},forestEl:fe});
    this.tM=new Terrain({geo,lake:w.meta.lake,size:w.mid.size,min:670,seg:q.seg,k:2.2,data:w.mid,cover:w.mid.cover,hole:[0,0,w.hx-45,w.hz-45],forestEl:Math.max(fe,w.meta.key==='happo'?1900:fe)});this.tF=new Terrain({geo,lake:w.meta.lake,crag:3,size:w.far.size,min:5000,seg:q.seg,k:2.0,data:w.far,hole:[0,0,w.mid.size/2-120,w.mid.size/2-120],forestEl:w.meta.farforest??(w.meta.pref==='北海道'?1100:w.meta.key==='jiangjun'?2300:w.meta.key==='hehuan'||w.meta.key==='yangming'?3300:1900)});
    for(const t of[this.tM,this.tF])t.m.uniforms.uSnowEl.value=w.meta.snowline??-1e4;
    this.tM.m.uniforms.tTS.value=this.ts.mid.texture;U.tTS.value=this.ts.core.texture;this.tM.lo=-450;this.tF.lo=-900;
    this.near.add(this.tC.mesh);this.far.add(this.tM.mesh,this.tF.mesh);this.lifts=new Lifts(w,w.meta.key.length);this.bld=new Buildings(w,this.lifts,landmarks);this.rocks.setWorld(w,this.lifts,this.bld);setObstacles(w.meta.courses,[...this.lifts.pyl,...this.bld.obb.map(o=>[o[0],o[1],Math.hypot(o[2],o[3])*.85])],c=>this.rocks.along(c));this.near.add(this.lifts.group,this.bld.group);this.shs.add(this.lifts.shadow,this.bld.shadow);this.sh.add(this.lifts.live,this.bld.live);if(w.park){this.near.add(w.park.g);this.shs.add(w.park.sh);}if(w.feat){w.feat.build();this.near.add(w.feat.g);this.shs.add(w.feat.sh);}for(const g of[this.lifts.group,this.lifts.shadow,this.bld.group,this.bld.shadow]){g.updateMatrixWorld(true);g.updateMatrixWorld=still;}this.forest.setWorld(w);this.tracks.clear();this.tracks.paint(w,null);if(w.meta.courses.some(c=>c.race)){this.setRace(w);}this.dress.set(w,null);this.lf=null;this.smap.clear();this.kept=null;this.timer?.rest(2500);if(this.det)this.detail();this.setCond(this.cond);
  }
  // has the shaders of everything that stands in the world built side by side by the driver, instead of one after another in the first picture
  async warm(){const r=this.r,T=r.getRenderTarget(),J=[];this.warming=(this.warming||0)+1;try{r.setRenderTarget(this.comp.readBuffer);J.push(r.compileAsync(this.near,this.cam),r.compileAsync(this.far,this.camF));r.setRenderTarget(this.sm[0]);J.push(r.compileAsync(this.sh,this.lc),r.compileAsync(this.shs,this.lc));for(const k of this.store)J.push(r.compileAsync(k.sc,k.cam));r.setRenderTarget(this.smap.rt,0);J.push(r.compileAsync(this.smap.sc,this.smap.cam));}finally{r.setRenderTarget(T);}
    try{await Promise.race([Promise.all(J),new Promise(q=>setTimeout(q,9000))]);}finally{this.warming--;}}
  setRace(w,want){if(this.race){this.near.remove(this.race.g);this.sh.remove(this.race.sh);this.race.dispose();}this.race=new Race(w,want);this.near.add(this.race.g);this.sh.add(this.race.sh);}
  setCond(c){
    this.cond={...this.cond,...c};const w=this.w;if(!w)return;const {hour,weather}=this.cond,la=w.meta.lat*Math.PI/180,dec=(w.meta.dec??(w.meta.lat<0?19:-19))*Math.PI/180/* midwinter in both halves of the world, unless the place says otherwise (Narvik has no sun then) */,H=((hour-12)*15+(w.meta.lon-(w.meta.tz??(w.meta.lon<125?120:135)))-3.1)*Math.PI/180;
    const el=Math.asin(Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(H)),az=Math.atan2(-Math.sin(H)*Math.cos(dec),Math.cos(la)*Math.sin(dec)-Math.sin(la)*Math.cos(dec)*Math.cos(H)); // az from north, east +
    let e=el*57.3;const night=e<-4;if(night)U.uSunDir.value.set(-.45,.62,.55).normalize();else{const E=Math.max(el,.018);U.uSunDir.value.set(Math.sin(az)*Math.cos(E),Math.sin(E),-Math.cos(az)*Math.cos(E)).normalize();}
    const sm=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);},d=sm(1,27,e),lo=sm(-3,5,e),am=hour<12?1:0;
    let sun=mix([2.75,1.72,.86],[1.80,1.62,1.38],d).map(v=>v*lo),zen=mix([.070,.190,.46],[.055,.165,.50],d).map(v=>v*(.4+.6*lo)),hor=mix([.42,.56,.72],[.50,.67,.88],d).map(v=>v*(.45+.55*lo)),glow=mix([2.5,1.32,.52],[1.15,1.0,.80],d).map(v=>v*Math.max(.25,lo)),bou=mix([.24,.32,.42],[.36,.42,.52],d),fd=1.35e-5,over=0,exp=1.0-.16*d,snow=0,mist=(am?3.4e-4:1.7e-4)*(1-.62*d);
    const storm=this.storm=weather==='storm',snowy=storm||weather==='snow',o={cloud:.72,snow:1,storm:1}[weather]||0;if(o){const k=(.42+.58*Math.sqrt(d))*(storm?.80:1),g=[.98,1.005,1.045].map(v=>v*k),b=weather==='cloud'?.52:.34;sun=[1.02,1,.97].map(v=>v*k*b);zen=g.map(v=>v*.88);hor=g;glow=[.14,.14,.14];bou=g.map(v=>v*.74);over=o;fd=storm?.020:snowy?6.5e-4:4.2e-5;snow=snowy?1:0;}
    if(snowy)mist=0;if(night){mist=1e-4;sun=[.055,.07,.11];zen=[.006,.011,.028];hor=[.020,.030,.058];glow=[.05,.06,.09];bou=[.012,.016,.028];exp=1.5;if(storm)mist=0;if(o){sun=sun.map(v=>v*.3);}else if(w.meta.wonder==='narvik'){/* light of the aurora */zen=mix(zen,[.006,.032,.026],.7);bou=[.012,.030,.026];}}
    const S=(u,a)=>u.value.set(...a);if(storm&&!night)zen=mix(zen,hor,.45);S(U.uSunCol,sun);S(U.uZen,zen);S(U.uHor,hor);S(U.uGlow,glow);S(U.uBounce,bou);U.uMist.value=mist*(w.meta.city?.09:w.meta.lake?.12:1);U.uMistB.value=w.lo+40;U.uMistH.value=Math.max(90,(w.hi-w.lo)*.16);U.uFogD.value=fd*(w.meta.city&&!o?.6:1);U.uOver.value=over;U.uNight.value=night?1:Math.max(0,Math.min(1,(4-e)/8))*.8;U.uSnowing.value=snow;U.uFogBase.value=w.lo;U.uFogH.value=storm?1e6:snowy?2500:1300;U.uStorm.value=storm?1:0;this.flat=!!o&&!night;U.uFlat.value=this.flat?1:0;this.lf=null;this.fog0=U.uFogD.value;this.reach();this.fin.uniforms.uExp.value=exp*(night?1.4:1);this.fin.uniforms.uWarm.value=night||o?0:1-d;this.ray=night||o?0:.55+.45*(1-d);this.night=night;this.bloom.strength=night?.42:.13;this.bloom.threshold=night?.7:2.3;this.snow.set(snow,storm);
    this.wear();this.ts.render(this.r,w,U.uSunDir.value);
  }
  // In heavy snow nothing is left of the light from half a kilometre away: the valley and the ranges behind it are not drawn at all
  reach(){const s=this.storm;this.cam.far=s?540:16000;const d=this.det||1;this.forest.limit(s?Math.min(540,this.q.far):d<1?this.q.far*d:0);for(const m of[this.tM?.mesh,this.tF?.mesh,this.scape?.far])if(m)m.visible=!s;}
  // the state of the runs. `prep`: snow kept the same for everybody (lesson, gates, jumps, tasks of the story); `still`: leave it alone while a picture is taken
  wear(){const w=this.w;if(!w||this.still)return;const c=this.cond,k=wearAt(c),on=!this.prep;w.worn=on?k:0;w.pow=on&&(!!c.fresh||c.weather==='storm');w.icy=on?.85+.4*k:1;w.wear=on?k*(w.pow?1.35:1):0;U.uWear.value=w.wear;U.uCord.value=on?k:.45;U.uPow.value=w.pow?1:0;{const k=[U.uWear.value,U.uCord.value,U.uPow.value,U.uFlat.value].map(v=>v.toFixed(3)).join();if(k!==this.wearK){this.wearK=k;this.smap.stale();}}this.tracks.worn(on?w.pow?.05+.95*k:.15+.85*k:.6);}
  // axes of the light, and how far the world reaches along it
  axes(){const s=this.flat?this.upV.set(U.uSunDir.value.x*.12,1,U.uSunDir.value.z*.12).normalize():U.uSunDir.value,o=this.ax,k=s.x+','+s.y+','+s.z;if(o&&o.k===k&&o.w===this.w)return o;const L=this.lc,w=this.w;L.up.set(0,1,0);L.position.set(0,0,0);L.lookAt(-s.x,-s.y,-s.z);L.updateMatrixWorld();let a=1e9,b=-1e9;for(const x of[-w.hx,w.hx])for(const y of[w.lo-60,w.hi+160])for(const z of[-w.hz,w.hz]){const d=x*s.x+y*s.y+z*s.z;a=Math.min(a,d);b=Math.max(b,d);}
    return this.ax={k,w,s:s.clone(),x:new THREE.Vector3().setFromMatrixColumn(L.matrixWorld,0),y:new THREE.Vector3().setFromMatrixColumn(L.matrixWorld,1),k0:b+60,r:b-a+120};}
  cascade(i,ext,depth,c,f){const L=this.lc,S=this.axes(),{s,x,y}=S,m=this.sm[this.flat?2:i],n=m.width,t=2*ext/n,q=i?1:STEP,r=this.r;L.left=L.bottom=-ext;L.right=L.top=ext;L.near=0;L.far=depth;L.up.set(0,1,0);L.position.set(0,0,0);L.lookAt(-s.x,-s.y,-s.z);const p=c.clone().addScaledVector(f,ext*.62),a=Math.round(p.dot(x)/t/q)*q,b=Math.round(p.dot(y)/t/q)*q,k=p.dot(s);L.position.copy(x).multiplyScalar(a*t).addScaledVector(y,b*t).addScaledVector(s,k+depth*.5);L.updateMatrixWorld();L.updateProjectionMatrix();
    const vp=(i?U.uSVP1:U.uSVP0).value.multiplyMatrices(L.projectionMatrix,L.matrixWorldInverse);
    if(i){lightVP.value.copy(vp);this.forest.shadowPass(false);r.setRenderTarget(m);r.clear();r.render(this.shs,L);r.render(this.sh,L);this.forest.shadowEnd();return;}
    const A=this.store[this.flat?1:0],v=[S.k,this.w.part,this.lifts.ver,this.dress.ver].join();if(v!==this.kept){this.kept=v;for(const o of this.store)o.stale();}
    this.forest.shadowPass(true);A.update(S,t,a-n/2,b-n/2,this.shs,R=>this.forest.cast(S,p,R));this.forest.shadowEnd();A.copy(S,k,depth,m);lightVP.value.copy(vp);r.render(this.sh,L);}
  frame(dt,focus,liftTime){
    const c=this.cam,w=this.w;if(!w||this.warming)return;this.time+=dt;U.uTime.value=this.time;c.updateMatrixWorld();U.uCam.value.copy(c.position);const F=this.camF;F.position.copy(c.position);F.quaternion.copy(c.quaternion);if(F.fov!==c.fov){F.fov=c.fov;F.updateProjectionMatrix();}c.updateProjectionMatrix();F.updateMatrixWorld();
    const agl=Math.max(0,c.position.y-w.H0(Math.max(-w.hx,Math.min(w.hx,c.position.x)),Math.max(-w.hz,Math.min(w.hz,c.position.z))));this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));this.tC.min=w.feat?.near(c.position)?10:this.fine&&this.foc?(this.q.seg>40?2.5:5):40;{const f=this.tC.min<6;U.uFine.value=f?1:0;this.tC.foc=f?this.foc:null;if(f)U.uFoc.value.set(...this.foc);}this.tC.update(c.position,this.fr,agl);this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(F.projectionMatrix,F.matrixWorldInverse));if(this.storm){/* gusts close the view and open it again */const t=this.time,g=this.gust=.5+.32*Math.sin(t*.42)+.18*Math.sin(t*1.13+1);U.uFogD.value=this.fog0*(.72+.62*g)*(this.thin||1);U.uGust.value.addScaledVector(this.snow.wind.value,dt*1.6);}else{this.tM.update(c.position,this.fr,agl);this.tF.update(c.position,this.fr,agl);}this.snow.update(dt,this.time,c.position);
    this.forest.update(c.position);this.rocks.update(c.position);this.lifts.update(liftTime,c.position);this.crowd.update(liftTime,c.position);this.dress.update(focus);this.bld.update(c.position,this.forest.R*8);this.bld.herd?.update(dt,focus);this.spray.update(dt,w);
    for(const s of[this.near,this.far,this.sh,this.shs])s.updateMatrixWorld();const f=new THREE.Vector3();c.getWorldDirection(f);f.y=0;f.normalize();const r=this.r;r.info.reset();this.timer?.begin();this.tracks.render(r,focus.x,focus.z,f.x,f.z);this.groom.render(r,focus.x,focus.z);this.smap.update(r,c.position.x,c.position.z,!dt);U.uSMOn.value=1;if(this.flat)this.cascade(0,26,190,focus,f);else if(U.uOver.value<.95||this.night){this.cascade(0,26,190,focus,f);const nf=this.nf=(this.nf||0)+1,fl=this.lf;if(nf%4===1||!fl||fl[0].distanceTo(focus)>14||fl[1].dot(f)<.96){this.cascade(1,190,900,focus,f);this.lf=[focus.clone(),f.clone()];}}else U.uSMOn.value=0;
    {const s=U.uSunDir.value.clone().multiplyScalar(1e5).add(c.position).project(F);const vis=s.z<1&&U.uSunDir.value.dot(c.getWorldDirection(new THREE.Vector3()))>.15?Math.max(0,1-Math.max(0,Math.max(Math.abs(s.x),Math.abs(s.y))-1)*1.6):0;this.fin.uniforms.uSS.value.set(s.x*.5+.5,s.y*.5+.5,vis*(this.ray||0),0);}
    this.fin.uniforms.uT.value=this.time*60%1000;this.paint();this.comp.finish();this.timer?.end();
  }
}
