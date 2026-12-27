// Every file of the game data is fetched here (also in the worker, so: nothing of the page and no three.js).
// On the public site each address carries a mark of what the file holds (VER, written by tools/publish.py), so a browser keeps it for good and asks again only when
// it has changed; large files are packed there (gzip) and the pictures of the terrain are WebP without loss. In the source folder there is no VER and nothing changes.
export const at=u=>{const V=globalThis.VER;if(!V||u.includes('?'))return u;const i=u.indexOf('data/');if(i<0)return u;const p=u.slice(i+5),j=p.lastIndexOf('/'),h=V[j<0?p:p.slice(0,j)];return h?(V.webp?u.replace(/\.png$/,'.webp'):u)+'?'+h:u;};
const rest=t=>new Promise(r=>setTimeout(r,t));
// one short break of the line must not end a visit: two more tries, past whatever the browser has kept (it may be a broken copy). When the server says twice that there is no such file, that is that
async function ask(u,as){for(let n=0;;n++){let gone=false;try{const q=await fetch(u,n?{cache:'reload'}:undefined);if(!q.ok){gone=n>0&&q.status>=400&&q.status<500&&q.status!==408&&q.status!==429;throw new Error(q.status+' '+u.split('/').slice(-2).join('/'));}return await q[as]();}catch(e){if(gone||n>1)throw e;await rest(400+n*1200);}}}
export const json=u=>ask(at(u),'json');
// Files that will be wanted soon, fetched into the browser's own store with the lowest right of way, three at a time. Only on the public site: elsewhere nothing says that a copy may be kept
const had=new Set(),line=[];let on=0;
export function ahead(L,most=3){if(!globalThis.VER)return;for(const u of L)if(!had.has(u)){had.add(u);line.push(u);}const go=()=>{while(on<most&&line.length){on++;const u=line.shift();fetch(at(u),{priority:'low'}).then(q=>q.blob()).catch(()=>had.delete(u)).finally(()=>{on--;go();});}};go();}
export const blob=u=>ask(at(u),'blob');
export async function bytes(u){const b=await ask(at(u),'arrayBuffer'),h=new Uint8Array(b,0,Math.min(2,b.byteLength));return h[0]===31&&h[1]===139?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b;}
// for the worker, which does not know VER: the finished addresses
export const list=(b,names)=>Object.fromEntries(names.map(n=>[n,at(b+n)]));
