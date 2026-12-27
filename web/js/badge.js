// Small drawings for the story pages: a sign for every kind of task, key caps in a line of text, the ridge that fills up, the score ring.
const P={
 run:'M15 3C6 5 6 10 12 11.500S18 17 9 21',
 trial:'M9.500 2.500h5M12 2.500V6M19.500 13.500a7.500 7.500 0 1 1-15 0 7.500 7.500 0 0 1 15 0ZM12 9.500v4l2.700 1.800',
 race:'M5 21V4l7.500 3L5 10M18.500 21V9.500L13 12l5.500 2.500',
 jump:'M2.500 7 9 13.300q2 1.800 5 1.500M13.500 7.500q4.500-2 7.500 3M21.500 6.500l-.4 4.100-4-.7M2.500 7v13h19',
 oly:'M19.500 12a7.500 7.500 0 1 1-2.400-5.500M17.500 2.500v4.300h-4.300M9 14.500l6-5',
 coach:'M12 7.500a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM3.500 20c0-4.200 2-6.500 5.500-6.500s5.500 2.300 5.500 6.500M19.500 10.500a2.200 2.200 0 1 1-4.400 0 2.200 2.200 0 0 1 4.400 0ZM17.500 15.200c2.200 0 3.500 1.800 3.500 4.800',
 shop:'M20.300 6.700 17.500 9.500 14.500 6.500 17.300 3.700a5 5 0 0 0-6.300 6.300L4 17a2.100 2.100 0 0 0 3 3l7-7a5 5 0 0 0 6.300-6.300Z',
 groom:'M5.500 14h10a2.500 2.500 0 0 1 0 5h-10a2.500 2.500 0 0 1 0-5ZM5 14V6.500h6.500L14.500 11H18v3M21.500 10v9',
 rescue:'M9.500 4h5v5.500H20v5h-5.500V20h-5v-5.500H4v-5h5.500Z',
 find:'M16.500 10.500a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM15 15l5.500 5.500',
 torch:'M12 3c1 4.200 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2 1-3.600 2.500-4.600 0 1.600.5 2.500 1.500 3C10.300 9 10.500 6 12 3Z',
 film:'M3 7h11.500v10H3ZM14.500 10.700 21 7.300v9.400l-6.500-3.400',
 duel:'M8 3.500V20M4 16l4 4 4-4M16.500 3.500V14M12.900 10.400l3.600 3.600 3.600-3.600',
 snap:'M4 8h3.700L9.200 5.500h5.600L16.300 8H20v11H4ZM15.200 13.200a3.200 3.200 0 1 1-6.400 0 3.200 3.200 0 0 1 6.400 0Z',
 stray:'M8 4.500 18.500 17q1.700 2 3.500.5M2.500 11.500h5M4.500 16h6.500M7 20.500h8',
 test:'M6 21V4.500q6-2.500 12.500 0v8.500q-6.500-2.500-12.500 0',
 last:'M2.500 19 9 7.800q.7-1.100 1.400 0L13 12.300l1.600-2.500q.7-1.100 1.400 0L21.500 19Z',
 ski:'M8 21V5.500Q8 3 6.500 3M15.500 21V5.500Q15.500 3 17 3M6.500 13H9.500M14 13h3',
 board:'M12 2.500c2.300 0 3.500 1.500 3.500 4 0 3-1 4-1 5.500s1 2.500 1 5.500c0 2.500-1.200 4-3.500 4s-3.500-1.500-3.500-4c0-3 1-4 1-5.500s-1-2.500-1-5.500c0-2.500 1.200-4 3.500-4ZM9.500 8.500h5M9.500 15.500h5'};
P.flee='M2.500 20.500 9 8.500l3.500 5.500M12.500 20.500a3 3 0 0 1 .8-5.900 3.600 3.600 0 0 1 6.900.9 2.600 2.600 0 0 1 .3 5ZM14 4.500h6M17 2v5';P.lost=P.torch;P.pack='M5 4v12M1.500 12.500 5 16l3.500-3.500M12 7v12M8.500 15.500 12 19l3.500-3.500M19 4v12M15.500 12.500 19 16l3.500-3.500';P.haul=P.groom;P.eights='M12 3c5 2.500 5 6 0 9s-5 6.500 0 9M12 3c-5 2.500-5 6 0 9s5 6.500 0 9';P.eclipse='M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2.500V5M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M18.700 5.300 17 7M7 17l-1.700 1.700';P.lead=P.coach;P.flyby='M14.500 9.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0ZM17 5l4-2M17 9.500l4.500-1M15 13l3 3M3 20.500q4-6 9-6t9 6';P.ribbon='M9 3q6 4 1 9t2 9M14 3q6 4 1 9t2 9M3 9l2 2M19.500 14l1.500 1.500M3.500 16.500l2 1.500';P.years='M6 21V4h12v7H6M9 7.500h6M3 21h18';P.rematch=P.duel;P.light=P.torch;P.balls='M20.500 14.500a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM12 12.500q2-2 4.500-.5M2.500 4.500 6 8M8 3l2 2.500M2.500 11 4.500 12.500';P.dark='M9 17.500a6 6 0 1 1 6 0V20H9ZM10 22.500h4M3 3l18 18';P.gaps='M2.500 8h6l-1.500 4 2 3.500-1.500 5M21.500 8h-6l-1.500 4 2 3.500-1.500 5M9 4.500q3-3.500 6 0';
export const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k]||P.run}"/></svg>`;
// contests red, work blue, side missions amber
export const sign=(o,cls='')=>`<span class="sg ${o.side?'sd':o.cold||/trial|race|jump|oly|duel|last|rescue/.test(o.k)?'ct':'wk'} ${cls}">${svg(o.k)}</span>`;
// single capital letters and the space bar as key caps
export const caps=t=>String(t||'').replace(/(^|[^A-Za-z&;])([A-Z])(?![A-Za-z])|空白鍵|スペース(?:キー)?|\bSpace\b/g,(m,a,k)=>k?`${a}<kbd>${k}</kbd>`:`<kbd>${m}</kbd>`);
const R='M0 44 38 40 66 28 88 33 130 8 154 23 176 17 206 36 238 31 266 40 306 24 330 31 366 18 394 35 434 40 478 34 560 44';
// p: how much of the ridge is lit (0 to 1); without it the line keeps drawing itself, for waiting
export const ridge=p=>`<svg class="rdg${p===undefined?' run':''}" viewBox="0 0 560 50" aria-hidden="true"><path pathLength="1" d="${R}"/><path class="f" pathLength="1" d="${R}"${p===undefined?'':` style="stroke-dasharray:${p.toFixed(4)} 2"`}/></svg>`;
export const ring=n=>`<div class="ring ${n>=80?'a':n>=50?'b':'c'}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="f" cx="60" cy="60" r="52" pathLength="100" style="--n:${n}"/></svg><b>${n}</b></div>`;
export const medal=r=>r<=3?`<span class="mdl m${r}"><b>${r}</b></span>`:'';
