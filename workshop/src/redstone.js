/* ---------- redstone ----------
   Levers, buttons, plates, sensors, torches and blocks of redstone give power. Dust carries it on, one weaker with every step, up and down over blocks; repeaters make it strong again and hold it back
   for a moment; comparators weigh what comes from behind against what comes from the side. A whole block that something pushes on hands the power on to what is beside it. The rules are those of Java
   Edition. The phone on which something was changed works out what follows from it, and the others get to see the outcome: so nothing is counted twice */
const DUST = number('Redstone Dust'), KIND9 = new Uint8Array(MORE_THINGS), PART9 = new Uint8Array(MORE_THINGS), TORCHES = KIN.get(plantId(32+SPROUTS.findIndex(o => o.name==='Redstone Torch')));           // KIND9: how it gives power; PART9: how it takes it
for(const o of KINDS.list) if(o.on) KIND9[o.id] = o.way==='repeat' ? 3 : o.way==='compare' ? 4 : 1; KIND9[number('Block of Redstone')] = 1; TORCHES.slice(0,5).forEach(id => { KIND9[id] = 2; }); for(let k=0;k<16;k++){ KIND9[DUST+k] = 5; PART9[DUST+k] = 1; }
for(const id of TORCHES) PART9[id] = 2; for(const o of KINDS.list){ if(o.way==='repeat') PART9[o.id] = 3; else if(o.way==='compare') PART9[o.id] = 4; else if(OPENS[o.id] || o.way==='switch' || o.way==='bell' || BULB(o.id)) PART9[o.id] = 5; }
const NEAR25 = []; for(let a=-2;a<3;a++) for(let b=-2;b<3;b++) for(let c=-2;c<3;c++) if(Math.abs(a)+Math.abs(b)+Math.abs(c)<3) NEAR25.push([a,b,c]);
const wires = {of:null, fed:new Map(), due:[], out:new Map(), late:[], rested:[], lateAt:0, busy:false, auto:false}, wireKey = (x,y,z) => x+','+y+','+z, TICK9 = 100;           // fed: who had power last time; due: what happens a moment later; rested: buttons and plates that were down when the world was saved; out: how strong a comparator is
const torchHold = id => { const i = TORCHES.indexOf(id)%5; return i ? GRIPS4[i-1] : SIX[0]; }, GRIPS4 = [[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]], facing9 = id => { const l = KIN.get(itemOf(id)), i = l.indexOf(id); return WAY[id]==='repeat' ? i>>3 : i>>2; };
const linksAt = (x,y,z) => E.links((a,b,c) => whatIs(x+a,y+b,z+c)), carries = id => id<E.N && !!E.CONDUCT[id];
// what the thing at x,y,z gives to its neighbour in the direction a,b,c; hard: only what goes right through a whole block
function gives(x, y, z, a, b, c, hard){
  const id = whatIs(x,y,z), k = KIND9[id]; if(!k) return id && itemOf(id)===TRAPS && (!hard || b<0) ? lookedInto(x,y,z) : 0;
  if(k===1){ if(!hard) return 15; const h = WAY[id]==='plate' || WAY[id]==='sensor' || isPlant(id) ? SIX[0] : GRIP[id]; return h && h[0]===a && h[1]===b && h[2]===c ? 15 : 0; }
  if(k===2){ if(hard) return b>0 ? 15 : 0; const h = torchHold(id); return h[0]===a && h[1]===b && h[2]===c ? 0 : 15; }
  if(k===6){ const d = DIR6[watchOf(id)]; return d[0]===-a && d[1]===-b && d[2]===-c ? 15 : 0; }
  if(k<5){ const d = E.SIDES4[facing9(id)]; return b===0 && d[0]===a && d[1]===c ? k===3 ? 15 : wires.out.get(wireKey(x,y,z)) ?? 15 : 0; }
  const v = id-DUST; if(!v || b>0) return 0; return b<0 || linksAt(x,y,z)[E.SIDES4.findIndex(q => q[0]===a && q[1]===c)] ? v : 0;
}
function through(x, y, z, noDust){ let p = 0; for(const [a,b,c] of SIX){ if(noDust && KIND9[whatIs(x+a,y+b,z+c)]===5) continue; p = Math.max(p, gives(x+a,y+b,z+c,-a,-b,-c,true)); } return p; }          // how strongly a whole block is pushed on
function oneSide(x, y, z, a, b, c, noDust){ const i = x+a, j = y+b, k = z+c, id = whatIs(i,j,k); if(!id) return 0; let p = noDust && KIND9[id]===5 ? 0 : gives(i,j,k,-a,-b,-c); if(p<15 && carries(id)) p = Math.max(p, through(i,j,k,noDust)); return p; }
function pull(x, y, z, noDust, but){ let p = 0; for(const q of SIX){ if(but && q[0]===but[0] && q[1]===but[1] && q[2]===but[2]) continue; p = Math.max(p, oneSide(x,y,z,...q,noDust)); if(p>14) break; } return p; }
const powered = (x,y,z) => pull(x,y,z)>0;

/* ---- dust ---- everything that hangs together is worked out at once: first what each piece gets from elsewhere, then what it gets from its neighbours, one less each time */
function dustNet(p, open){
  const cells = new Map(), stack = [p]; while(stack.length && cells.size<6000){ const [x,y,z] = stack.pop(), n = wireKey(x,y,z); if(cells.has(n)) continue; const id = whatIs(x,y,z); if(PART9[id]!==1) continue; const o = {x,y,z,was:id-DUST,v:0,next:[]}; cells.set(n,o); open.delete(n); const roof = carries(whatIs(x,y+1,z));
    for(const [a,b] of E.SIDES4){ const i = x+a, k = z+b, s = whatIs(i,y,k), full = carries(s); for(const d of [0,1,-1]) if(d===0 ? PART9[s]===1 : d>0 ? full && !roof && PART9[whatIs(i,y+1,k)]===1 : !full && PART9[whatIs(i,y-1,k)]===1){ o.next.push(wireKey(i,y+d,k)); stack.push([i,y+d,k]); } } }
  const by = Array.from({length:16}, () => []); for(const o of cells.values()){ o.v = pull(o.x,o.y,o.z,true); if(o.v) by[o.v].push(o); }
  for(let v=15;v>1;v--) for(const o of by[v]) if(o.v===v) for(const n of o.next){ const q = cells.get(n); if(q && q.v<v-1){ q.v = v-1; by[v-1].push(q); } }
  return [...cells.values()].filter(o => o.v!==o.was);
}
function changeMany(list){ wires.auto = true; try{ for(const [x,y,z,id] of list){ noteChange(x,y,z,id); setEdit(x,y,z,id); tides.dry.delete(key(x,y,z)); putBlock(x,y,z,id); } } finally { wires.auto = false; } reshape(true); if(!saveTimer) save(); for(const [x,y,z] of list){ watched(x,y,z); shaken(x,y,z); } }

/* ---- what follows from a change ---- */
function stirWires(seeds){
  if(wires.of!==edits){ Object.assign(wires, {of:edits, due:[]}); wires.fed.clear(); wires.out.clear(); } if(wires.busy) return; wires.busy = true; const dusts = new Map(), things = new Map();
  const near = (x,y,z,deep) => { for(const [a,b,c] of NEAR25){ const i = x+a, j = y+b, k = z+c, q = PART9[whatIs(i,j,k)]; if(!q) continue; const n = wireKey(i,j,k); if(q>1) things.set(n,[i,j,k]); else if(deep && !dusts.has(n)){ dusts.set(n,[i,j,k]); near(i,j,k,false); } } };
  try{ for(const s of seeds) near(...s,true);
    for(let n=0;n<5000 && (dusts.size || things.size);n++){
      if(dusts.size){ const list = dustNet(dusts.values().next().value, dusts); if(list.length){ changeMany(list.map(o => [o.x,o.y,o.z,DUST+o.v])); for(const o of list) near(o.x,o.y,o.z,false); } else for(const [k,p] of dusts) if(PART9[whatIs(...p)]!==1) dusts.delete(k); continue; }
      const [k,p] = things.entries().next().value; things.delete(k); sense9(...p);
    } } finally { wires.busy = false; }
}
const later = (x, y, z, ms) => { const n = wireKey(x,y,z); if(!wires.due.some(q => q.n===n)) wires.due.push({n,x,y,z,at:performance.now()+ms}); };
function wants9(x, y, z, id){                                            // what a torch, a repeater or a comparator would like to be: on or off, and how strong
  const w = PART9[id]; if(w===2){ const h = torchHold(id), i = x+h[0], j = y+h[1], k = z+h[2], b = whatIs(i,j,k); return [!(carries(b) ? through(i,j,k) : gives(i,j,k,-h[0],-h[1],-h[2])),15]; }
  const d = facing9(id), [a,c] = E.SIDES4[d], back = whatIs(x-a,y,z-c); let p = Math.max(oneSide(x,y,z,-a,0,-c), KIND9[back]===5 ? back-DUST : 0); if(w===3) return [p>0,15];
  const holds9 = weighs(x-a,y,z-c); if(holds9>=0) p = Math.max(p,holds9); else if(p<15 && carries(back)) p = Math.max(p, weighs(x-a*2,y,z-c*2)); let side = 0; for(const s of [d+1,d+3]){ const [e,f] = E.SIDES4[s&3], id2 = whatIs(x+e,y,z+f), k2 = KIND9[id2]; side = Math.max(side, k2===5 ? id2-DUST : id2===REDBLOCK ? 15 : k2===3 || k2===4 ? gives(x+e,y,z+f,-e,0,-f) : 0); }
  const less = KIN.get(itemOf(id)).indexOf(id)>>1&1, v = less ? Math.max(0,p-side) : p>=side ? p : 0; return [v>0,v];
}
const REDBLOCK = number('Block of Redstone');
// what a comparator reads from what stands behind it: how much of a cake is left, how full a cauldron is, an eye in its frame, the light of an anchor; -1: nothing to read
function weighs(x, y, z){ const id = blockAt(x,y,z), l = KIN.get(itemOf(id)), i = l ? l.indexOf(id) : 0; switch(WAY[id]){ case 'bite': return (7-i)*2; case 'party': return 14; case 'pour': return KEEPS.get(id)?.level*(KEEPS.get(id)?.keeps==='lava' ? 3 : 1)||0; case 'eye': return i>3 ? 15 : 0; case 'charge': return [0,3,7,11,15][i]; } return -1; }
const heldBack = (x, y, z, id) => { const d = facing9(id); return [d+1,d+3].some(s => { const [e,f] = E.SIDES4[s&3], k = KIND9[whatIs(x+e,y,z+f)]; return (k===3 || k===4) && gives(x+e,y,z+f,-e,0,-f)>0; }); };          // another repeater that pushes on its side holds a repeater as it is
function sense9(x, y, z){                                                  // something near it has changed
  const id = whatIs(x,y,z), w = PART9[id]; if(w===6) return workPiston(x,y,z); if(w>7) return railSense(x,y,z,w); if(w>6) return; if(w===5){ const on = powered(x,y,z), n = wireKey(x,y,z), o = OPENS[id], was = wires.fed.has(n) ? wires.fed.get(n) : o ? !!o.open : WAY[id]==='switch' ? KIN.get(itemOf(id)).indexOf(id)===1 : false; wires.fed.set(n,on); if(on!==was) drive(x,y,z,on); return; }
  const [on,v] = wants9(x,y,z,id); if(w===4){ if(on!==!!KIND9[id] || on && v!==(wires.out.get(wireKey(x,y,z)) ?? 15)) later(x,y,z,TICK9); return; } if(on!==!!KIND9[id] && !(w===3 && heldBack(x,y,z,id))) later(x,y,z,w===3 ? TICK9*(1+(KIN.get(itemOf(id)).indexOf(id)>>1&3)) : TICK9);
}
function flip9(x, y, z){                                                 // its moment has come
  const id = whatIs(x,y,z), w = PART9[id]; if(w===7){ const l7 = KIN.get(itemOf(id)), i7 = l7.indexOf(id); changeMany([[x,y,z,l7[i7>5 ? i7-6 : i7+6]]]); if(i7<6) later(x,y,z,TICK9); return stirWires([[x,y,z]]); } if(w<2 || w>4) return; const l = w===2 ? TORCHES : KIN.get(itemOf(id)), i = l.indexOf(id), is = !!KIND9[id], [on,v] = wants9(x,y,z,id), n = wireKey(x,y,z);
  if(w===3){ if(heldBack(x,y,z,id)) return; if(is && on) return; changeMany([[x,y,z,l[i^1]]]); if(!is && !on) later(x,y,z,TICK9*(1+(i>>1&3))); return stirWires([[x,y,z]]); }          // even a short push goes through, and lasts at least as long as the delay
  if(w===4){ const old = wires.out.get(n) ?? 15; if(on) wires.out.set(n,v); else wires.out.delete(n); if(on!==is) changeMany([[x,y,z,l[i^1]]]); else if(!on || old===v) return; return stirWires([[x,y,z]]); }
  if(on!==is){ changeMany([[x,y,z,l[(i+5)%10]]]); stirWires([[x,y,z]]); }
}
function stepWires(){
  if(wires.of!==edits){ wires.due.length = 0; wires.late.length = 0; if(wires.of) { wires.of = null; } return; } const now = performance.now(); if(wires.late.length && now>wires.lateAt){ const l = wires.late.splice(0); if(!(net.on && net.mode==='w' && net.lead)) stirWires(l); }
  if(!wires.due.length || lookOnly() || busy()) return; let n = 0; for(let i=0;i<wires.due.length && n<60;i++){ const q = wires.due[i]; if(q.at>now) continue; wires.due.splice(i--,1); n++; flip9(q.x,q.y,q.z); }
}
// a piece of land with changes has come: what was running there runs on
function rouse(c){ const m = edits.get(ck(c.cx,c.cz)); if(!m) return; if(wires.of!==edits){ Object.assign(wires, {of:edits, due:[], late:[]}); wires.fed.clear(); wires.out.clear(); } const add = p => { wires.late.push(p); wires.lateAt = performance.now()+700; }; for(const [k,id] of m) if(PART9[id] && PART9[id]<5) add(k.split(',').map(Number)); for(const p of wires.rested) if(Math.floor(p[0]/CS)===c.cx && Math.floor(p[2]/CS)===c.cz) add(p); }
const nearWires = (x,y,z) => NEAR25.some(([a,b,c]) => PART9[whatIs(x+a,y+b,z+c)]);
