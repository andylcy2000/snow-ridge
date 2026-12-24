// How the rider moves under their own power. Phase g runs 0..1 per full cycle (left + right).
// 1 skate / push on the flat, 2 stepping up a gentle rise, 3 side-stepping with the skis across a steep one.
const sm=x=>x*x*(3-2*x);
// keys [t,value,linear?]; cyclic, eased between keys
const K=(q,k)=>{q-=Math.floor(q);for(let i=1;i<k.length;i++)if(q<=k[i][0]){const a=k[i-1],b=k[i],f=(q-a[0])/(b[0]-a[0]||1);return a[1]+(b[1]-a[1])*(b[2]?f:sm(f));}return k[k.length-1][1];};
const SK={z:[[0,.13],[.45,.02],[.68,-.24],[.86,-.05],[1,.13]],y:[[0,0],[.67,0],[.80,.12],[.93,.06],[1,0]],roll:[[0,0],[.42,.03],[.64,.42],[.82,.04],[1,0]]};
const WK={z:[[0,.25],[.56,-.25,1],[1,.25]],y:[[0,0],[.58,0],[.78,.11],[.96,.02],[1,0]],pit:[[0,0],[.56,0],[.72,.16],[.90,-.12],[1,0]]};
const SS={u:[[0,.16],[.58,-.16,1],[1,.16]],y:[[0,0],[.60,0],[.79,.13],[.97,.02],[1,0]]};
// Skating geometry from the real speed: a ski only ever travels along its own length, so the stroke length,
// the V angle and the side-to-side path of the body all follow from how far one cycle carries the skier.
export function skateGeo(v){v=Math.max(.35,v);const q=Math.max(0,v-4.5),T=1.05+.6*Math.min(1,v/4.5)-.045*Math.min(q,7),d=v*T,a=Math.min(.40,Math.atan((1.02+.055*q)/d)),t=Math.tan(a),zs=Math.min(1,d/1.9);return {T,d,a,t,zs,A:Math.max(0,(t*(.68*d-.37*zs)-.285)/1.42)};}
// sideways position of the body, + = left
export const weave=(ph,v)=>-skateGeo(v).A*Math.cos(ph*6.2832);
const LIFT=.68;
// foot of side g (+1 left, -1 right): offsets from the neutral stance; x is outward, u is up the hill
export function skiFoot(mode,ph,g,upper,v=2){
  if(mode===1){let q=ph+(g>0?0:.5);q-=Math.floor(q);const G=skateGeo(v),X=q=>.115+G.t*(G.d*q+(K(q,SK.z)-.13)*G.zs)-G.A*(1-Math.cos(q*6.2832)),on=q<=LIFT,e=on?0:sm(Math.min(1,(q-LIFT)/(.97-LIFT)));
    return {x:(on?X(q):X(LIFT)+(.115-X(LIFT))*e)-.112,z:K(q,SK.z)*G.zs,y:K(q,SK.y),yaw:on?G.a:G.a*(1-.75*Math.sin((q-LIFT)/(1-LIFT)*Math.PI)),roll:K(q,SK.roll),pit:0};}
  if(mode===2){const q=ph+(g>0?0:.5);return {x:.012,z:K(q,WK.z),y:K(q,WK.y),yaw:.07,roll:0,pit:K(q,WK.pit)};}
  const q=ph+(upper?0:.5);return {x:.045,z:0,y:K(q,SS.y),yaw:0,roll:0,pit:0,u:K(q,SS.u)};}
const PZ=[[0,.46],[.12,.48],[.48,-.14],[.62,-.17],[1,.46]],PY=[[0,-.20],[.12,-.23],[.48,-.47],[.62,-.42],[1,-.20]],PD=[[0,-.28],[.12,-.36],[.48,-1.6],[.62,-1.5],[1,-.28]];
// hands: double-poling with every skating stroke, opposite arm to leg when walking. [z,y,pole slope]
export function hand(mode,ph,g){if(mode===1){const p=ph*2;return [K(p,PZ),K(p,PY),K(p,PD)];}const c=Math.cos((ph+(g>0?.5:0))*6.2832);return mode===2?[.16+.27*c,-.33+.07*c,-.70+.42*c]:[.24,-.36,-.10];}
// free back foot of a snowboarder: push beside the board, swing, rest on the deck. w = 1 on the snow
const BK={z:[[0,.34],[.40,-.40,1],[.56,-.30],[.72,.0],[.88,.02],[1,.34]],x:[[0,1],[.42,1],[.58,.9],[.72,0],[.86,0],[1,1]],y:[[0,0],[.40,.02],[.54,.17],[.68,.16],[.76,.05],[.86,.05],[.94,.12],[1,0]]};
export const pushFoot=q=>({x:K(q,BK.x),z:K(q,BK.z),y:K(q,BK.y)});
// drive over the cycle, mean about 1
export const thrust=(sk,ph)=>{if(sk){const p=(ph*2+.10)%1;return .05+4.2*(p<.46?Math.sin(p/.46*Math.PI):0);}return .15+3.2*(ph<.42?Math.sin(ph/.42*Math.PI):0);};
export const skiHop=ph=>{const p=(ph*2)%1;return p>.30&&p<.72?Math.sin((p-.30)/.42*Math.PI):0;};
