// Interface language: Chinese, English or Japanese. The Chinese text in the code is the key.
import {TEXT,CREDIT} from './lang.js';
import {NAMES_EN} from './names_en.js';
// the edition for the public web site (tools/publish.py) carries this mark
export const PUB=document.documentElement.hasAttribute('data-pub');
const L={'zh':0,'en':1,'ja':2};let g;try{g=JSON.parse(localStorage.getItem('ski2')||'{}').lang;}catch{}
export const LANG=g in L?g:/^zh/i.test(navigator.language)?'zh':/^ja/i.test(navigator.language)?'ja':'en';
const D=new Map();if(LANG!=='zh')for(const l of TEXT.trim().split('\n')){const q=l.split(' ¦ ');D.set(q[0].trim(),q[L[LANG]]);}
export const missing=new Set();const CJ=/[\u3400-\u9fff\u3040-\u30ff]/;
// one phrase; blanks round it are kept
function look(s){if(LANG==='zh'||!s)return s;const k=s.trim(),v=D.get(k);if(v===undefined){if(CJ.test(k))missing.add(k);return s;}return s.slice(0,s.indexOf(k))+v+s.slice(s.indexOf(k)+k.length);}
// Tr('text') or Tr`text ${value} text`
export function Tr(s,...v){if(typeof s==='string')return look(s);if(LANG==='zh')return s.reduce((a,b,i)=>a+b+(i<v.length?v[i]:''),'');let t=look(s.reduce((a,b,i)=>a+b+(i<v.length?`{${i}}`:''),''));t=t.replace(/\{(\d)\}/g,(m,i)=>v[i]);return LANG==='en'?t.replace(/\b1 (run|lift|resort)s\b/g,'1 $1'):t;}
// names of runs, areas, lifts and summits come from the map data
export function Nm(n){if(!n||LANG==='zh')return n;const u=/^(.*)未命名雪道(.*)$/.exec(n);if(u)return u[1]+D.get('未命名雪道')+u[2];const o=/^(\w+) 號雪道(.*)$/.exec(n);if(o)return (LANG==='en'?'Run '+o[1]:o[1]+' 番コース')+o[2];if(LANG==='en')return NAMES_EN[n]||D.get(n)||n;
  // areas abroad carry a Chinese name in front of the local one
  const w=/^[^A-Za-z]*[\u3400-\u9fff)]\s?([A-ZÀ-Ý][A-Za-zÀ-ÿ .–\-'’]{3,})$/.exec(n);if(w&&!/[\u3040-\u30ff]/.test(n)&&!/PARK/.test(n))return w[1];if(JA[n]||D.get(n))return JA[n]||D.get(n);
  // descriptive names in brackets and names with two readings
  const q=/^(\(?)[\u3400-\u9fff・]+(?: \d+)? ([A-ZÀ-Þ].*)$/.exec(n);return q&&(q[1]||n.includes(' / '))?q[1]+q[2]:n;}
const JA={'瑞士牆 Chavanette (Le Mur Suisse)':'スイスの壁 Chavanette (Le Mur Suisse)','瑞士牆 Chavanette':'スイスの壁 Chavanette','紅色 Red':'Red','紅色樂園 Red Paradise (2)':'Red Paradise (2)','彩虹 1 Rainbow 1':'Rainbow 1','彩虹 2 Rainbow 2':'Rainbow 2','彩虹 3 Rainbow 3':'Rainbow 3','彩虹 4 Rainbow 4':'Rainbow 4','谷底初學區':'谷の初心者エリア','高山草原 山腳':'アルパインメドウズ 山麓','山腳區 Village':'Village 山麓','朗德夫山 Rendezvous(空中纜車)':'Rendezvous(ロープウェイ)','切爾維尼亞側(義大利)Plateau Rosa':'チェルヴィニア側(イタリア)Plateau Rosa','特羅肯納・小馬特洪峰 Trockener Steg':'Trockener Steg','初級區':'初級エリア','車道':'車道','プリンスルート(經寶永山)':'プリンスルート(宝永山経由)','富士宮ルート接村山古道':'富士宮ルート~村山古道','雪上技巧(賽場)':'モーグル(競技用)','坡面障礙技巧(賽場)':'スロープスタイル(競技用)','空中技巧(賽場)':'エアリアル(競技用)','U 型場地(賽場)':'ハーフパイプ(競技用)','障礙追逐道(賽場)':'スキークロス(競技用)','平行大回轉賽道':'パラレル大回転コース','雲頂(賽事場地)':'雲頂(競技会場)','台北101':'台北101'};
// width of a label in letters of the Chinese size
export const wide=s=>{let w=0;for(const c of String(s))w+=c.codePointAt(0)>0x2e7f?1:.56;return w;};
// the fixed text of index.html
export function page(){document.documentElement.lang={zh:'zh-Hant',en:'en',ja:'ja'}[LANG];if(LANG==='zh')return;document.title=Tr(document.title);const c=document.querySelector('#opt small');if(c)c.innerHTML=CREDIT[LANG];
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),T=[];while(w.nextNode())T.push(w.currentNode);for(const n of T)if(CJ.test(n.data)&&!n.parentElement.closest('small,script,[lang=mul]'))n.data=look(n.data);
  for(const e of document.querySelectorAll('[title],[aria-label]'))for(const a of['title','aria-label'])if(e.hasAttribute(a))e.setAttribute(a,look(e.getAttribute(a)));}
