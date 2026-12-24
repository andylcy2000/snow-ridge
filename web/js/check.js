// Dev check (run from the console): is every run in the loaded resort free of obstacles?
import {at,avoid,project} from './path.js';
export function clearance(G){const W=G.W,E=G.E,out=[];for(const c of W.meta.courses){let mid=1e9,npc=0,where=0;const near=[];for(const o of c.obs){const gap=o[3]-o[2];if(gap<mid){mid=gap;where=o[0];}}
    for(let s=0;s<c.L;s+=2)for(const b of[-6,0,6]){const [x,z]=at(c,s,avoid(c,s,b));for(const q of E.lifts.pyl)if(Math.hypot(q[0]-x,q[1]-z)<q[2]+.3)npc++;if(E.bld.hit(x,z))npc++;}
    const st=c.start||G.clearStart(c);let sd=1e9;for(const q of E.lifts.pyl)sd=Math.min(sd,Math.hypot(q[0]-st[0],q[1]-st[1])-q[2]);out.push({n:c.name,mid:+mid.toFixed(1),at:Math.round(where),L:Math.round(c.L),hits:npc,start:+sd.toFixed(1)});}return out;}
