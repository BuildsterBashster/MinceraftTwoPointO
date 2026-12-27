/* ---------- water and lava that flow ----------
   The rules are those of Java Edition. A source stays; from it water runs seven blocks far, lava three. Every cell that flows asks again and again how strong it should be: one less
   than the strongest beside it (lava: two less), full strength if more of the same comes from above, nothing if nobody feeds it any more. It runs downwards if it can; if not, it
   spreads to those sides from which the way to a hole is shortest. Two sources side by side make a third one between them, but only of water. Water thinks every 5 ticks, lava
   every 30, twenty ticks being a second. Where they meet, stone comes about.
   Only one phone works this out, the one that leads a shared world. The others see it as changes, like everything else. */
const tides = {due:new Map(), at:0, last:0, dry:new Set(), list:[]};           // due: place -> the tick at which it thinks; dry: cells that were air before water came
const flows = () => !still && (world.type==='hills' || world.type==='flat') && !herded() && !busy(), PACE2 = {2:5, 3:30}, LESS = {2:1, 3:2}, SEEKS = {2:4, 3:2}, STILL = {2:WATER, 3:LAVA}, RUNS = {2:WATERS-1, 3:LAVAS-1};
const strength = id => E.LEVEL[id] ? E.LEVEL[id]===8 ? 8 : 8-E.LEVEL[id] : 8, runs = (f, n, falls) => falls ? RUNS[f]+8 : RUNS[f]+8-n;      // how strong it is, 1 to 8, and the number of a cell that flows with that strength
const loadedAt = (x, z) => { const c = chunkAt(x,z); return !!(c && c.data); };
// may it run into this cell? Into air, plants and torches, which it washes away; never into anything that stands in its way
const openTo = (id, x, y, z) => y>=0 && y<H && (id===0 || isFluid(id) || !!WASHED[id]), WASHED = LOOSE;
function wake(x, y, z, now){                                             // something has changed here: whatever flows here or beside it thinks again
  if(!flows()) return; for(const [a,b,c] of [[0,0,0],[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]]){ const i = x+a, j = y+b, k = z+c, id = blockAt(i,j,k), f = E.FORM[id]; if(j<0 || f!==2 && f!==3) continue; if(f===3 && harden(i,j,k,id)) continue; soon2(i,j,k,PACE2[f]+(now ? -PACE2[f]+1 : 0)); }
}
function soon2(x, y, z, ticks){ const k = key(x,y,z); if(!tides.due.has(k)) tides.due.set(k, [x,y,z,tides.at+ticks]); }
function flood(x, y, z, id){                                             // one cell becomes id, now
  const k = key(x,y,z), m = ck(Math.floor(x/CS),Math.floor(z/CS)), had = edits.get(m)?.get(k); if(id && had===undefined && !blockAt(x,y,z)) tides.dry.add(k);
  noteChange(x,y,z,id); if(!id && !net.on && tides.dry.has(k)){ edits.get(m)?.delete(k); tides.dry.delete(k); if(journal.of===edits) journal.list.push([x,y,z,-1]); } else setEdit(x,y,z,id); putBlock(x,y,z,id); wake(x,y,z); dropOff(x,y,z); shaken(x,y,z);
}
// lava that touches water: a source becomes obsidian, what flows cobblestone; over soul soil and beside blue ice it becomes basalt
function harden(x, y, z, id){
  let to = 0; for(const [a,b,c] of [[0,1,0],[0,0,-1],[0,0,1],[-1,0,0],[1,0,0]]){ const n = blockAt(x+a,y+b,z+c); if(isWet(n)){ to = E.LEVEL[id] ? 37 : OBSIDIAN; break; } if(n===32 && blockAt(x,y-1,z)===SOULSOIL && SOULSOIL){ to = BASALT; break; } }
  if(!to) return false; flood(x,y,z,to); hiss(x,y,z); return true;
}
const OBSIDIAN = number('Obsidian'), SOULSOIL = number('Soul Soil'), BASALT = number('Basalt');
function hiss(x, y, z){ for(let i=0;i<6 && sparks.length<60;i++) sparks.push({kind:1, look:0, x:x+dice(.1,.9), y:y+1.05, z:z+dice(.1,.9), up:dice(.5,1.1), t:dice(.5,1), s:dice(.18,.3)}); }
const ALONG = [[0,-1],[0,1],[-1,0],[1,0]];
function should(f, x, y, z){                                             // what a cell ought to be: 0, a source, or something that flows
  let most = 0, springs = 0; for(const [a,b] of ALONG){ const id = blockAt(x+a,y,z+b); if(E.FORM[id]!==f) continue; if(!E.LEVEL[id]) springs++; most = Math.max(most,strength(id)); }
  if(f===2 && springs>=2){ const u = blockAt(x,y-1,z); if(u===WATER || u && !isFluid(u) && !WASHED[u]) return WATER; }
  if(E.FORM[blockAt(x,y+1,z)]===f) return runs(f,8,true); const n = most-LESS[f]; return n>0 ? runs(f,n) : 0;
}
const isHole = (f, x, y, z) => { const u = blockAt(x,y-1,z); return y>0 && (E.FORM[u]===f || openTo(u,x,y-1,z) && !isFluid(u)); };
const mayPass = (f, id, x, y, z) => openTo(id,x,y,z) && !(E.FORM[id]===f && !E.LEVEL[id]);
function wayDown(f, x, y, z, far, from){                                 // how many steps to the nearest hole
  let best = 1000; for(let i=0;i<4;i++){ if(i===from) continue; const a = x+ALONG[i][0], b = z+ALONG[i][1]; if(!loadedAt(a,b) || !mayPass(f,blockAt(a,y,b),a,y,b)) continue; if(isHole(f,a,y,b)) return far; if(far<SEEKS[f]) best = Math.min(best, wayDown(f,a,y,b,far+1,i^1)); } return best;
}
function aside(f, id, x, y, z){
  if((E.LEVEL[id]===8 ? 7 : strength(id)-LESS[f])<=0) return; let best = 1000, to = [];
  for(let i=0;i<4;i++){ const a = x+ALONG[i][0], b = z+ALONG[i][1]; if(!loadedAt(a,b)) continue; const n = blockAt(a,y,b); if(!mayPass(f,n,a,y,b)) continue; const w = isHole(f,a,y,b) ? 0 : wayDown(f,a,y,b,1,i^1); if(w<best){ best = w; to = []; } if(w<=best) to.push([a,b,n]); }
  for(const [a,b,n] of to){ if(isFluid(n)) continue; const v = should(f,a,y,b); if(v) flood(a,y,b,v); }
}
function think(x, y, z){
  let id = blockAt(x,y,z); const f = E.FORM[id]; if(f!==2 && f!==3) return; if(f===3 && harden(x,y,z,id)) return;
  if(E.LEVEL[id]){                                                       // does somebody still feed it?
    const v = should(f,x,y,z); if(v!==id){ let slow = PACE2[f]; if(f===3 && v && E.LEVEL[id]!==8 && E.LEVEL[v]!==8 && E.DEEP[v]>E.DEEP[id] && Math.random()<.75) slow *= 4; flood(x,y,z,v); if(!v) return; id = v; tides.due.delete(key(x,y,z)); soon2(x,y,z,slow); }
  }
  const u = blockAt(x,y-1,z);
  if(y>0 && openTo(u,x,y-1,z) && (!isFluid(u) || E.FORM[u]!==f)){
    if(isFluid(u)){ if(f===3){ flood(x,y-1,z,3); hiss(x,y-1,z); } else flood(x,y-1,z,E.LEVEL[u] ? 37 : OBSIDIAN); }           // lava runs down into water: stone
    else { flood(x,y-1,z,should(f,x,y-1,z)||runs(f,8,true)); let n = 0; for(const [a,b] of ALONG){ const q = blockAt(x+a,y,z+b); if(E.FORM[q]===f && !E.LEVEL[q]) n++; } if(n>=3) aside(f,id,x,y,z); }
  } else if(!E.LEVEL[id] || !isHole(f,x,y,z)) aside(f,id,x,y,z);
}
function stepTides(dt){                                                  // twenty times a second
  const t = tides; if(!flows()){ return; } t.last += Math.min(dt,.25); let n = 0; while(t.last>=.05){ t.last -= .05; t.at++; if(!t.due.size) continue;
    for(const [k,q] of t.due){ if(q[3]>t.at) continue; if(n>420){ q[3] = t.at+1; continue; } const [x,y,z] = q; t.due.delete(k); let near = loadedAt(x,z); for(const [a,b] of ALONG) near = near && loadedAt(x+a*5,z+b*5); if(!near){ if(Math.hypot(x-player.pos.x,z-player.pos.z)<radius*CS+40){ q[3] = t.at+20; t.due.set(k,q); } continue; } n++; think(x,y,z); } }
  if(n) save();
}
function stirChunk(c){                                                   // a chunk with changes has come: whatever was flowing there goes on. Sources stay calm until something moves beside them, so what was built with still water in older versions stays as it is
  if(!flows()) return; const m = edits.get(ck(c.cx,c.cz)); if(!m) return; for(const [k,id] of m) if(isFluid(id) && E.LEVEL[id]){ const [x,y,z] = k.split(',').map(Number); soon2(x,y,z,PACE2[E.FORM[id]]+(Math.random()*8|0)); }
}
/* ---- what the current does to those who stand in it ---- blocks per second: to the side, and downwards in a fall */
function currentAt(x, y, z){
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), c = chunkAt(X,Z); if(!c || !c.data || Y<0 || Y>=H) return null; const d = c.data, p = E.idx(X-c.cx*CS,Y,Z-c.cz*CS); if(!isFluid(d[p])) return null;
  const v = E.currentIn(d,p), falls = E.LEVEL[d[p]]===8; return v || falls ? [v ? v[0] : 0, v ? v[1] : 0, falls] : null;
}
function carry(m, p, wet, hot, dt){                                      // m keeps how fast it is being carried
  if(!(wet>.02) && !(hot>.02)){ m.cx = m.cz = 0; return null; } const f = currentAt(p.x,p.y+.05,p.z) || currentAt(p.x,p.y+.9,p.z), river = !f && wet>0 && p.y<SEA && E.flow(p.x,p.z), top = hot>.02 ? .1 : 1.4, k = 1-.8**(dt*20);
  m.cx = (m.cx||0)+((f ? f[0]*top : river ? river[0] : 0)-(m.cx||0))*k; m.cz = (m.cz||0)+((f ? f[1]*top : river ? river[1] : 0)-(m.cz||0))*k; return Math.abs(m.cx)+Math.abs(m.cz)>.002 || f && f[2] ? [m.cx,m.cz,f && f[2] && wet>.02 ? -1.4 : 0] : null;
}
/* ---- buckets ---- an empty one takes a source away, a full one makes one where you point. As everything is free here, a full one stays full */
function useBucket(id){
  if(id===BUCKET){ const c = target && target.pool; if(!c || plotOnly() && !onCanvas(c)){ tell('Point it at water or lava that stands still', 1800); return true; } changeBlock(c.x,c.y,c.z,0); buzz(); return true; }
  const c = target && target.place; if(!c || c.y<0 || c.y>=H || !openTo(blockAt(c.x,c.y,c.z),c.x,c.y,c.z) || plotOnly() && !onCanvas(c)) return true; changeBlock(c.x,c.y,c.z,id===FULL_WATER ? WATER : LAVA); buzz(); return true;
}
