/* ---------- the same statue in the same spot, for everyone in the room ----------
   Every phone measures the room in its own way: from another place, another direction, another size. Two points on the table that all of them have marked
   settle all three. The group shares where the two points lie on the canvas (net.l: which pair, how new, and the four numbers); each phone remembers where they are in
   its own room (ar.pins). When somebody moves, turns or resizes the canvas, the four numbers change, and on the other phones it goes along. */
const same2 = () => !!(net.on && net.mode==='s' && net.l && ar.pins && ar.pins.s===net.l.s && ar.laid && !ar.show);       // is this phone lined up?
const toCanvas = ([x,z]) => { const c = Math.cos(ar.turn), n = Math.sin(ar.turn), k = across()/ar.size, a = x-ar.at[0], b = z-ar.at[2]; return [(a*c-b*n)*k, (a*n+b*c)*k]; };       // measured in blocks from its middle
function fitCanvas([a,b,c,d], [P,Q]){                                    // lay the canvas so that its two points fall on the two in the room
  const u = c-a, v = d-b, x = Q[0]-P[0], z = Q[1]-P[1], far = Math.hypot(u,v), long = Math.hypot(x,z); if(!(far>.01) || !(long>.001)) return false;
  const k = long/far; ar.turn = Math.atan2(v,u)-Math.atan2(z,x); ar.size = k*across(); const [p,q] = inBlocks((a+c)/2,(b+d)/2); moveCanvas([(P[0]+Q[0])/2-p*k, ar.at[1], (P[1]+Q[1])/2-q*k]); ar.fresh = true; return true;
}
/* where the middle of the picture meets the table, evened out over the last moments because hands tremble */
const aimed = [];
function whereOnTable(){ const {R,t} = ar.pose, f = [-R[2],-R[5],-R[8]], now = performance.now(); if(f[1]>-.12 || ar.mode==='lost'){ aimed.length = 0; return; } const k = (t[1]-ar.at[1])/-f[1]; aimed.push([t[0]+f[0]*k, t[2]+f[2]*k, now]); while(aimed.length>40 || aimed.length && now-aimed[0][2]>280) aimed.shift(); }
function startMarks(fresh){
  if(ar.way==='plain') return tell('Lining up needs the camera', 2400); if(!ar.laid) return tell('First tap the table to put the canvas down', 2600); closeBag(); closeTeam(); if(ar.show) return;
  ar.marking = {got:[], fresh:fresh || !net.l, s:net.l ? net.l.s : ''}; aimed.length = 0; markSay();
}
function markSay(){ const m = ar.marking; document.body.classList.toggle('marking', !!m); arButtons(); if(!m) return; $('arMark').textContent = 'Mark '+(m.got.length+1);
  m.text = m.got.length ? 'Now the second one. Put the cross on it and tap Mark 2' : m.fresh ? 'Choose two things on the table that stay where they are, like two corners of a book. Put the cross on the first and tap Mark 1' : 'Mark the same two points as the others, in the same order. Put the cross on the first and tap Mark 1'; }
function stopMarks(skip){ if(!ar.marking) return; if(skip && !ar.marking.fresh) ar.skipped = ar.marking.s; ar.marking = null; markSay(); }
function markHere(){
  const m = ar.marking; if(!m) return; if(!aimed.length) return tell('Point the phone at the table', 1800); const n = aimed.length, p = [0,1].map(i => aimed.reduce((s,q) => s+q[i],0)/n);
  if(m.got.length && Math.hypot(p[0]-m.got[0][0],p[1]-m.got[0][1])<.1*Math.max(.05,ar.pose.t[1]-ar.at[1])) return tell('Those two are too close together. Choose one farther away', 2800);
  m.got.push(p); buzz(); navigator.vibrate?.(20); aimed.length = 0; if(m.got.length<2) return markSay();
  const P = m.got; ar.marking = null; markSay(); ar.pinsAt = performance.now();
  if(!m.fresh && net.l && net.l.s===m.s){ ar.pins = {s:m.s, P}; fitCanvas(net.l.c, P); tell('Lined up. Is it crooked? Tap Line up and mark again', 4200); }
  else { ar.pins = {s:Math.random().toString(36).slice(2,8), P}; net.l = {s:ar.pins.s, r:(net.l ? net.l.r : 0)+1, by:net.me, c:P.flatMap(toCanvas)}; tell(group().length ? 'Now the others mark the same two points' : 'Done. Whoever joins marks the same two points', 4200); }
  net.sent = '';
}
const goodLine = l => Array.isArray(l) && l.length===4 && typeof l[0]==='string' && l[0].length<12 && isInt(l[1],1,1e9) && typeof l[2]==='string' && l[2].length<80 && Array.isArray(l[3]) && l[3].length===4 && l[3].every(v => isNum(v,2000)) && Math.hypot(l[3][2]-l[3][0],l[3][3]-l[3][1])>.05;
function alignAll(){                                                     // about ten times a second
  if(net.mode!=='s' || !ar.on){ return; } const here = group();
  if(same2() && !ar.marking){ const c = ar.pins.P.flatMap(toCanvas), off = Math.max(...c.map((v,i) => Math.abs(v-net.l.c[i]))); if(off>.03) net.l = {s:net.l.s, r:net.l.r+1, by:net.me, c}; }       // moved, turned or resized here
  let best = null; for(const p of here){ const l = p.s.l; if(goodLine(l) && (!best || l[1]>best[1] || l[1]===best[1] && l[2]>best[2])) best = l; }
  if(best && (!net.l || best[1]>net.l.r || best[1]===net.l.r && best[2]>net.l.by)){ net.l = {s:best[0], r:best[1], by:best[2], c:best[3]}; if(same2()) fitCanvas(net.l.c, ar.pins.P); if(ar.marking && ar.marking.fresh && here.length) ar.marking = {got:[], fresh:false, s:net.l.s}, markSay(); }
  if(net.l && !same2() && ar.laid && !ar.show && !ar.marking && ar.way!=='plain' && ar.skipped!==net.l.s && !net.load && !team.open && !shelf.open && !bag.open) startMarks();
}
const pinList = () => { const m = ar.marking, P = m ? m.got : same2() && performance.now()-(ar.pinsAt||0)<9000 ? ar.pins.P : []; return P.map(p => { const [x,z] = toCanvas(p); return [x+8,z+8]; }); };
$('arMark').onclick = markHere; $('arSkip').onclick = () => stopMarks(true); $('arLine').onclick = () => startMarks(); $('teamNew').onclick = () => startMarks(true);
