// Runs ground.js beside the page. The arrays are handed over, not copied.
import * as G from './ground.js';
onmessage=async({data:[fn,a]})=>{try{const r=await G[fn](...a,()=>postMessage({p:1})),T=new Set(),look=o=>{for(const v of Object.values(o))if(v?.buffer instanceof ArrayBuffer)T.add(v.buffer);else if(v&&typeof v==='object'&&!Array.isArray(v)&&v!==r.meta)look(v);};look(r);postMessage({ok:r},[...T]);}catch(e){postMessage({err:String(e?.message||e)});}};
