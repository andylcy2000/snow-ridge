// People and things that wait on the hill for a task: a standing figure, and a ski or board on its own.
import * as THREE from 'three';
import {plank} from './rider.js';
import {objMat,objShadow} from './props.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),E3=(x,y=0,z=0)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));
// r: Rider, pos: on the snow, yaw: where the chest points. how: 'wave', 'talk' or 'shoes' (without skis, waving). look: turn of the head
export function stand(r,pos,yaw,t,how='talk',look=0){const P=r.parts,off=how==='shoes',sk=r.gear==='ski';for(const n of['skL','skR','poL','poR','bd'])if(P[n])P[n].visible=!off&&!/^po/.test(n);r.root.position.copy(pos);r.root.quaternion.copy(E3(0,yaw));const b=.006*Math.sin(t*1.7),sw=.012*Math.sin(t*.6),feet=[];
  for(const g of[1,-1]){if(sk||off){feet.push({a:V(g*.12,off?.105:.152,-.02),q:E3(0,g*(off?.18:.05)),pole:V(g*.15,0,1)});if(!off){const s=P[g>0?'skL':'skR'];s.position.set(g*.12,0,.015);s.quaternion.copy(E3(0,g*.05));}}else{const q=E3(0,-Math.PI/2+(g>0?.26:-.10));feet.push({a:V(0,.146,g*.26).add(V(0,0,-.045).applyQuaternion(q)),q,pole:V(-1,0,g*.2)});if(g>0){P.bd.position.set(0,0,0);P.bd.quaternion.copy(E3(0));}}}
  const w=how!=='talk'?Math.sin(t*5.2):0,qp=E3(0,sk||off?0:-.6),qc=E3(.03+b,(sk||off?0:-1.0)+(how==='talk'?.15*Math.sin(t*.5):0)),fw=v=>v.applyQuaternion(E3(0,sk||off?0:-1.0));
  r.solve({pelvis:V(sw,off?.875:.905,.01),qp,qs:qp.clone().slerp(qc,.5),qc,look:fw(V(Math.sin(look),.04,Math.cos(look))),headUp:V(0,1,0),feet,hands:[how==='talk'?{t:fw(V(.20,1.08+.03*Math.sin(t*2.1),.30)),pole:V(1,-.5,-.3),dir:null}:{t:fw(V(.34+.13*w,1.72,.16)),pole:V(1,-.2,-.2),dir:null},{t:fw(V(-.27,.86,.10)),pole:V(-1,-.3,-.6),dir:null}]});r.sync();}
// a ski or a board that lies, stands or slides by itself: move `g`, then call sync()
export function loose(C,board,cols){const geo=plank(board?1.56:1.62,board?.292:.122,board?.250:.076,board,cols),g=new THREE.Mesh(geo,objMat(.35)),s=new THREE.Mesh(geo,objShadow());s.matrixAutoUpdate=false;s.frustumCulled=false;C.E.near.add(g);C.E.sh.add(s);return {g,sync(){g.updateMatrixWorld(true);s.matrix.copy(g.matrixWorld);s.matrixWorld.copy(g.matrixWorld);s.matrixWorldAutoUpdate=false;s.visible=g.visible;},drop(){C.E.near.remove(g);C.E.sh.remove(s);geo.dispose();g.material.dispose();s.material.dispose();}};}
