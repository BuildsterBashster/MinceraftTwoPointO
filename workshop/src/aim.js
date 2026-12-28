/* ---------- aiming and editing ---------- */
let target = null;                                       // {hit, place, dist, wet, plant}: the block aimed at, the free cell before it, water or a plant on the way
// the room a plant or fitting takes up in its cell, for aiming at it
const roomBy = new Map(), roomOf = k => { const o = sproutOf(k); if(!o) return roomOf0(k); const turn = (b,n) => { for(;n>0;n--) b = [1-b[5],b[1],b[0],1-b[2],b[4],b[3]]; return b; };                     // the new ones: by the way they look
  if(o.look==='m') return roomBy.get(k) || (roomBy.set(k, KINDS.models[o.model].map(spread).reduce((a,b) => a.map((v,i) => i<3 ? Math.min(v,b[i]) : Math.max(v,b[i]))).map((v,i) => i<3 ? Math.max(0,v-.6)/16 : Math.min(i===4 ? 32 : 16,v+.6)/16)), roomBy.get(k));
  return o.look==='_' || o.look==='=' ? [0,0,0,1,.12,1] : o.look==='|' ? turn([0,0,0,1,1,.12],o.way) : o.look==='i' ? [.38,0,.38,.62,.64,.62] : o.look==='w' ? turn([.36,.18,0,.64,.84,.34],o.way) : o.look==='#' ? [0,0,0,1,.8,1] : [.14,0,.14,.86,.92,.86]; };
const roomOf0 = k => k===PAD||k===RAIL||k===RAIL+1 ? [0,0,0,1,.12,1] : k===VINE||k===TIP ? [.15,0,.15,.85,1,.85] : k===TORCH ? [.36,0,.36,.64,.74,.64] : k===13||k===19||k>3&&k<8 ? [.14,0,.14,.86,.92,.86] : [.22,0,.22,.78,.62,.78];
function meets(o, d, c, box){                            // how far the look travels to that room, or null
  let a = 0, b = 1e9;
  for(const [axis,i] of [['x',0],['y',1],['z',2]]){
    const lo = c[axis]+box[i], hi = c[axis]+box[i+3];
    if(Math.abs(d[axis])<1e-9){ if(o[axis]<lo||o[axis]>hi) return null; continue; }
    let p = (lo-o[axis])/d[axis], q = (hi-o[axis])/d[axis]; if(p>q) [p,q] = [q,p];
    a = Math.max(a,p); b = Math.min(b,q); if(a>b) return null;
  }
  return a;
}
// a box that leans: the room it takes up all in all
const leansOver = new Map(), spread = q => { if(!q[7]) return q.slice(0,6); let r = leansOver.get(q); if(!r){ r = [99,99,99,-99,-99,-99]; for(let i=0;i<8;i++) E.leaned(q[7],[q[i&1 ? 3 : 0],q[i&2 ? 4 : 1],q[i&4 ? 5 : 2]]).forEach((v,k) => { r[k] = Math.min(r[k],v); r[k+3] = Math.max(r[k+3],v); }); leansOver.set(q,r); } return r; };
function touchBit(o, d, c, b, max){                                      // where a look meets a slab, stairs or a fence, and on which side
  let best = null; for(const q of shapeAt(b,c.x,c.y,c.z)){ const box = spread(q).map(v => v/16), at = meets(o,d,c,box); if(at===null || at>max || best && at>=best.dist) continue;
    let face = [0,1,0], near = 1e9; ['x','y','z'].forEach((k,i) => { const v = o[k]+d[k]*at-c[k], side = d[k]>0 ? box[i] : box[i+3], off = Math.abs(v-side); if(d[k] && off<near){ near = off; face = [0,0,0]; face[i] = d[k]>0 ? -1 : 1; } }); best = {dist:at, face}; }
  return best;
}
const WHOLE = [[0,0,0,1,1,1]], outlineOf = c => { const b = blockAt(c.x,c.y,c.z); return isBit(b) ? shapeAt(b,c.x,c.y,c.z).map(q => spread(q).map(v => v/16)) : WHOLE; };
/* How things end up where you point. Slabs and stairs lie below or above, a trunk along the side you point at, a furnace looks at you, a door stands on your side of its cell and has its
   hinge where there is a wall. The variants stand in KIN in the order in which kinds.js makes them; directions: 0 -z, 1 +x, 2 +z, 3 -x */
const lookSide = () => { const f = new V3(0,0,-1).applyQuaternion(plotOnly() && ar.on ? view.q : headQ); return Math.abs(f.x)>Math.abs(f.z) ? f.x>0 ? 1 : 3 : f.z>0 ? 2 : 0; }, wallOf = n => n[2]>0 ? 0 : n[0]<0 ? 1 : n[2]<0 ? 2 : n[0]>0 ? 3 : -1;       // wallOf: which side of the new cell touches the face you point at
const look16 = (n=16) => { const f = new V3(0,0,-1).applyQuaternion(plotOnly() && ar.on ? view.q : headQ); return Math.round(Math.atan2(f.x,-f.z)*n/6.283185)&(n-1); };          // the way you look in so many steps, turning to the right
// a hanging sign: from a bar beside a block, on straight chains under a whole one or in line with another sign, on slanting ones under something narrow
function hangs(l, c, wall){ const f = new V3(0,0,-1).applyQuaternion(plotOnly() && ar.on ? view.q : headQ); if(wall>=0) return l[20+(wall&1 ? f.z<0 ? 0 : 2 : f.x>0 ? 1 : 3)]; if(!c) return l[0]; const s = sproutOf(plantAt(c.x,c.y+1,c.z)?.kind)?.sign, k = s ? Math.round(-s[0]/22.5)&15 : 0, up = blockAt(c.x,c.y+1,c.z); if(s) return k&3 ? l[4+k] : l[k>>2]; return !isBit(up) || E.SHUT[up]&4 ? l[look16(4)] : l[4+look16()]; }
const look6 = () => { const f = new V3(0,0,-1).applyQuaternion(plotOnly() && ar.on ? view.q : headQ); return Math.abs(f.y)>.7071 ? f.y>0 ? 4 : 5 : lookSide(); };          // the way you look, up and down as well
function laid(id, t){
  const n = t.face || [0,1,0], high = n[1]<0 || !n[1] && t.point && t.point[1]-Math.floor(t.point[1])>.5, look = lookSide(), wall = wallOf(n), l = KIN.get(id), to = wall<0 ? look : wall;
  if(isPlant(id)){ const o = sproutOf(kindOf(id)), pool = t.place && blockAt(t.place.x,t.place.y,t.place.z)===WATER; if(o && o.lay) switch(o.lay){ case 'six': return l[n[1]>0 ? 0 : n[1]<0 ? 1 : 2+to]; case 'fan': return l[(wall<0 ? 0 : 1+wall)+(pool && l.length>5 ? 5 : 0)]; case 'four': return l[look^2]; case 'spike': return l[n[1]<0 ? 1 : 0]; case 'side': return wall<0 ? id : l[wall]; case 'edge': return l[wall>=0 ? wall : n[1]>0 ? 4 : 5]; case 'heap': { const h = HEAPS.get(kindOf(id)); return h[pool && h.length>4 ? 4 : 0]; } case 'soak': return l[pool ? 1 : 0]; case 'sign': return wall<0 ? l[look16()] : l[16+wall]; case 'hang': return hangs(l, t.place, wall); }
    return id===PLANT+TORCH || o && o.look==='i' ? wall<0 ? id : l[1+wall] : o && o.look==='|' ? l[to] : o && o.look==='=' ? l[look&1] : id; }
  if(E.SHAPE[id]===1){ const base = id-bitOf(id); return bitOf(id)<2 ? base+(high ? 1 : 0) : base+2+look+(high ? 4 : 0); }
  if(!l || l.length<2) return id;
  switch(WAY[id]){
    case 'axis': return l[n[1] ? 0 : n[0] ? 1 : 2]; case 'face': case 'turn': case 'leaf': return l[look^2]; case 'cling': return l[to^2]; case 'across': return l[look&1]; case 'cross': return l[look&1^1]; case 'hang': return l[n[1]<0 ? 1 : 0]; case 'six': return l[n[1]>0 ? 0 : n[1]<0 ? 1 : 2+to]; case 'bell': { const [a,b] = E.SIDES4[to^2], c = t.place; return l[n[1]>0 ? look&1 : n[1]<0 ? 2 : c && E.JOINS[blockAt(c.x+a,c.y,c.z+b)]===15 ? to&1 ? 7 : 8 : 3+to]; }
    case 'gate': case 'bed': return l[look*2]; case 'repeat': return l[look*8]; case 'compare': return l[look*4]; case 'dust': return id; case 'piston': return l[(look6()^(look6()<4 ? 2 : 1))*2]; case 'watch': return l[look6()]; case 'button': return l[(n[1]>0 ? look&1 : n[1]<0 ? 2+(look&1) : 4+to)*2]; case 'lever': return l[(n[1]>0 ? look : n[1]<0 ? 4+look : 8+to)*2]; case 'lid': return l[to*4+(high ? 2 : 0)]; case 'door': return l[(look^2)*8+(hingeAt(t.place,look,t.point) ? 2 : 0)]; }
  return l[0];
}
function hingeAt(c, look, p){                                            // true: on the right. Beside a wall, away from another door, or where you point
  const at = (s,up) => { const [a,b] = E.SIDES4[(look+s)&3]; return blockAt(c.x+a,c.y+up,c.z+b); }, full = b => E.FORM[b]===1, door = b => WAY[b]==='door', i = full(at(1,0))+full(at(1,1))-full(at(3,0))-full(at(3,1)), left = door(at(3,0)), right = door(at(1,0));
  if(left && !right || i>0) return true; if(right && !left || i<0) return false; if(!p) return false; const [a,b] = E.SIDES4[(look+1)&3]; return (p[0]-c.x-.5)*a+(p[2]-c.z-.5)*b>0;
}
// two halves make a whole: a slab onto its other half; snow on snow, a candle beside a candle. What stands there then, and where
function closeSlab(id, t){
  if(isPlant(id) && t.plant){ const o = sproutOf(t.plant.kind); if(o && (o.grows || o.shows) && plantId(o.item||t.plant.kind)===id) return {x:t.plant.x, y:t.plant.y, z:t.plant.z, id:plantId(t.plant.kind+(o.grows||0))}; }            // a small mushroom becomes a large one, a pod grows until it is ripe
  if(isPlant(id) && t.plant){ const h = HEAPS.get(kindOf(id)), i = h ? h.indexOf(plantId(t.plant.kind)) : -1; if(i>=0) return {x:t.plant.x, y:t.plant.y, z:t.plant.z, id:h[(i&3)<3 ? i+1 : i]}; }
  if(!t.hit) return null; const c = t.hit, b = blockAt(c.x,c.y,c.z), way = WAY[id];
  if((way==='heap' || way==='more') && itemOf(b)===id && (way==='more' || t.face[1]>0)){ const l = KIN.get(id), i = l.indexOf(b); return i<l.length-1 ? {...c, id:l[i+1]} : way==='heap' ? {...c, id:9} : null; }
  if(E.SHAPE[id]!==1 || bitOf(id)>1) return null; const base = id-bitOf(id), half = c => { const b = blockAt(c.x,c.y,c.z); return b===base || b===base+1 ? b-base : -1; }, a = half(c), whole = c => ({...c, id:E.stuffOf(id)});
  if(a===0 && t.face[1]>0 || a===1 && t.face[1]<0) return whole(c); const d = t.place, e = d ? half(d) : -1; return e>=0 && e!==laid(id,t)-base ? whole(d) : null;
}
// doors, hatches and gates open and shut; lamps go on and off with an empty hand
function turnOver(c, bare){
  const b = blockAt(c.x,c.y,c.z), o = OPENS[b], l = KIN.get(itemOf(b)), i = l ? l.indexOf(b) : -1; if(plotOnly() && !onCanvas(c)) return false;
  if(WAY[b]==='bed') return lieDown(c); if(WAY[b]==='button' || WAY[b]==='lever') return pushIt(c); if(WAY[b]==='bell') return ring(c); if(WAY[b]==='repeat'){ changeBlock(c.x,c.y,c.z,l[i&25|i+2&6]); return true; } if(WAY[b]==='compare'){ changeBlock(c.x,c.y,c.z,l[i^2]); return true; } if(touchThing(c,b,l,i,bare)) return true; if(bare && o && o.iron) tell('Iron opens with a button, a lever or a pressure plate', 2600); if(bare && WAY[b]==='switch'){ changeBlock(c.x,c.y,c.z,l[i^1]); return true; } if(!o || o.iron || i<0) return false;
  let to = i^1; if(WAY[b]==='gate' && !o.open){ const look = lookSide(); if((look&1)===(i>>1&1)) to = look*2+1; }                     // a gate opens away from you
  if(WAY[b]==='door'){ const y = c.y+(o.half ? -1 : 1), other = blockAt(c.x,y,c.z); steady = true; if(itemOf(other)===itemOf(b)) changeBlock(c.x,y,c.z,l[to^4]); steady = false; } changeBlock(c.x,c.y,c.z,l[to]); return true;
}
function cast(o, d, max){
  const c = {x:Math.floor(o.x), y:Math.floor(o.y), z:Math.floor(o.z)}, step={}, tMax={}, tDelta={};
  for(const a of ['x','y','z']){
    step[a] = d[a]>0?1:-1;
    tDelta[a] = d[a] ? Math.abs(1/d[a]) : Infinity;
    tMax[a] = d[a] ? (d[a]>0 ? c[a]+1-o[a] : o[a]-c[a]) * tDelta[a] : Infinity;
  }
  let prev = {...c}, t = 0, plant = null, wet = null, pool = null;
  while(t<=max){
    const b = blockAt(c.x,c.y,c.z);
    if(b && !isFluid(b)){
      const on = isBit(b) ? touchBit(o,d,c,b,max) : {dist:t, face:[prev.x-c.x,prev.y-c.y,prev.z-c.z]};       // past a slab, over a fence or between its rails the look goes on
      if(on) return {hit:{...c}, place:{x:c.x+on.face[0], y:c.y+on.face[1], z:c.z+on.face[2]}, dist:on.dist, face:on.face, point:[o.x+d.x*on.dist,o.y+d.y*on.dist,o.z+d.z*on.dist], plant:plant && plant.dist<on.dist ? plant : null, wet, pool};
    }
    if(isWet(b) && !wet && c.y<prev.y && !blockAt(prev.x,prev.y,prev.z)) wet = prev; if(!pool && (b===WATER || b===LAVA)) pool = {...c, id:b};           // wet: the free cell above the water; pool: the first cell a bucket could empty
    if(!plant){
      const p = plantAt(c.x,c.y,c.z);                    // wild grass lets you reach through it; everything else can be picked
      if(p && (p.own || p.kind>7)){ const box = roomOf(p.kind), at = meets(o,d,c,box); if(at!==null) plant = {...c, kind:p.kind, box, dist:at}; }
    }
    prev = {...c};
    const a = tMax.x<tMax.y ? (tMax.x<tMax.z?'x':'z') : (tMax.y<tMax.z?'y':'z');
    t = tMax[a]; tMax[a] += tDelta[a]; c[a] += step[a];
  }
  return plant||wet||pool ? {hit:null, place:null, dist:plant ? plant.dist : max, plant, wet, pool} : null;
}
// the cell where the thing in your hand would go, or null if it cannot go there
function spot(id){
  if(!target || !id || isUse(id)) return null;
  const floats = isPlant(id) && sproutOf(kindOf(id))?.floats; let c = id===PLANT+PAD || floats ? target.wet : target.place;
  if(id===PLANT+TIP && target.plant && (target.plant.kind===VINE||target.plant.kind===TIP)) c = target.plant;             // a vine grows longer
  if(id===PLANT+TIP) while(c && plantAt(c.x,c.y,c.z)?.kind>=VINE && plantAt(c.x,c.y,c.z).kind<=TIP) c = {x:c.x, y:c.y-1, z:c.z};
  if(!c || c.y<0 || c.y>=H || solid(c.x,c.y,c.z) || plotOnly() && !onCanvas(c)) return null;
  const way = WAY[id], here = blockAt(c.x,c.y,c.z);
  if(isPlant(id)){ const to = laid(id,{...target, place:c}), o = sproutOf(kindOf(to)); return holds(kindOf(to),c.x,c.y,c.z) && (o && o.wet ? here===WATER : id===PLANT+PAD || !isFluid(here)) ? c : null; }
  if(way==='door' && (c.y+1>=H || solid(c.x,c.y+1,c.z) || !solid(c.x,c.y-1,c.z)) || way!=='bed' && !firm(laid(id,{...target, place:c}),c.x,c.y,c.z)) return null;
  if(way==='bed'){ const [a,b] = E.SIDES4[lookSide()], d = {x:c.x+a, y:c.y, z:c.z+b}, p = blockAt(d.x,d.y,d.z); if(p && !isFluid(p) || plotOnly() && !onCanvas(d) || !bodiless() && (pigIn(d) || mateIn(d))) return null; }          // its head needs a cell as well
  if(isBit(id)){ if(bodiless()) return c; const p = player.pos, [R,T] = BODY; if(PASS[id]) return c; return pigIn(c) || mateIn(c) || shapeAt(laid(id,target),c.x,c.y,c.z).some(q => c.x+q[0]/16<p.x+R && c.x+q[3]/16>p.x-R && c.z+q[2]/16<p.z+R && c.z+q[5]/16>p.z-R && c.y+q[1]/16<p.y+T && c.y+q[4]/16>p.y+.01) ? null : c; }
  return !bodiless() && !isFluid(id) && (overlaps(player.pos,c) || pigIn(c) || mateIn(c)) ? null : c;
}
const needOf = id => { const o = isPlant(id) ? sproutOf(kindOf(id)) : null; return NEEDS[isPlant(id) ? kindOf(id) : -1] || (WAY[id]==='door' ? 'A door needs a floor and two free blocks' : WAY[id]==='cling' ? 'A ladder leans on a block' : WAY[id]==='bed' ? 'A bed needs two free blocks in a row' : !o ? 'Plants stand on a block' : o.lay==='sign' ? (o.sign ? 'A sign' : /Banner/.test(NAMES[itemOf(id)]||'') ? 'A banner' : 'A head')+' stands on a block or sits on its side' : o.lay==='hang' ? 'This hangs under a block or beside one' : o.bark ? 'Cocoa grows on the sides of jungle wood' : o.lay==='side' ? 'This clings to the side of a block' : o.wet ? 'This grows under water' : o.look==='^' ? 'This hangs from a block above it' : o.look==='|' ? 'This clings to the side of a block' : o.look==='=' ? 'Rails lie on a block' : o.look==='i' ? 'A torch stands on a block or hangs on a wall' : 'Plants stand on a block'); };
const NEEDS = {[PAD]:'A lily pad floats on water', [TIP]:'A vine hangs from a block above it', [TORCH]:'A torch stands on a block', [RAIL]:'Rails lie on a block'};
// what grows in rows goes on at the end of the row you point at: cane, kelp, vines, spikes
function rowOn(id){
  const o = isPlant(id) && sproutOf(kindOf(id)), p = target && target.plant, q = p && sproutOf(p.kind); if(!o || !o.more || !q || !q.more || plantId(q.item||p.kind)!==itemOf(id)) return false;
  const d = q.look==='^' ? -1 : 1; let y = p.y; while(planted(p.x,y,p.z)===p.kind) y += d; if(y<1 || y>=H || (q.wet ? blockAt(p.x,y,p.z)!==WATER : blockAt(p.x,y,p.z)) || planted(p.x,y,p.z)>=0 || plotOnly() && !onCanvas({x:p.x,y,z:p.z}) || !holds(p.kind,p.x,y,p.z)) return true; changeBlock(p.x,y,p.z,plantId(p.kind)); buzz(); return true;
}
// a flower into an empty pot, and with an empty hand out of it again
function potIt(c, id){ const b = blockAt(c.x,c.y,c.z); if(itemOf(b)!==POT || plotOnly() && !onCanvas(c)) return false; const to = b===POT ? POTS.get(id) : id ? 0 : POT; if(!to) return false; changeBlock(c.x,c.y,c.z,to); return true; }
// one hanging sign under another
function hangBelow(id, s){ const o = isPlant(id) && sproutOf(kindOf(id)); if(!o || o.lay!=='hang' || sproutOf(s.kind).lay!=='hang') return false; const c = {x:s.x, y:s.y-1, z:s.z}; if(c.y<1 || blockAt(c.x,c.y,c.z) || planted(c.x,c.y,c.z)>=0 || plotOnly() && !onCanvas(c)) return false; changeBlock(c.x,c.y,c.z,hangs(KIN.get(id),c,-1)); if(!ar.on) writeOn(c); return true; }
function place(){
  let id = held(); if(lookOnly()) return; if(busy()) return tell('One moment…'); { const s = target && !target.pig && target.plant && sproutOf(target.plant.kind)?.sign ? target.plant : null; if(s && (!plotOnly() || onCanvas(s))) return hangBelow(id,s) || writeOn(s) ? buzz() : undefined; } if(target && target.hit && !target.pig && (potIt(target.hit,id) || pourIt(target.hit,id))) return buzz();
  if(plotOnly()){ if(id>=BUCKET && id<=FULL_LAVA) return useBucket(id); if(id===FLINT) return strikeFire(); if(id===BONEMEAL) return boneMeal(); if(id>=HOE && id<=AXE) return useTool(id); if(isUse(id)) return tell(id===MINECART || id>=BOAT && id<BOAT+10 ? 'You ride in your worlds, not on the canvas' : 'Animals stay in your worlds, not on the canvas', 2200); } else { if(target && target.pig) return usePig(target.pig); if(useThing(id)) return; }
  if(target && target.hit && !target.pig && (openBox(target.hit) || turnOver(target.hit,!id))) return buzz();
  if(!id || rowOn(id)) return; const joint = target && closeSlab(id,target); if(joint && (!plotOnly() || onCanvas(joint)) && (bodiless() || isBit(joint.id) || isPlant(joint.id) || !overlaps(player.pos,joint))){ changeBlock(joint.x,joint.y,joint.z,joint.id); return buzz(); }
  const c = spot(id);
  if(!c){ if(target && (isPlant(id) || /^(cling|door|bed)$/.test(WAY[id]))) tell(needOf(id)); return; }
  if(id===PLANT+RAIL && Math.abs(Math.sin(yawOf(headQ)))>.7071) id++;                                 // rails run the way you look
  if(id===PLANT+TIP && planted(c.x,c.y+1,c.z)===TIP) changeBlock(c.x,c.y+1,c.z,PLANT+VINE);
  let put = laid(id,{...target, place:c}); const drives = MOVED(put); if(WAY[id]==='leaf'){ const l = KIN.get(id), i = l.indexOf(blockAt(c.x,c.y-1,c.z)); if(i>=0){ put = l[i&3]; changeBlock(c.x,c.y-1,c.z,l[12+(i&3)]); } }          // on top of another one: that becomes its stem
 if(WAY[id]==='door'){ steady = true; changeBlock(c.x,c.y+1,c.z,put+4); steady = false; } else if(WAY[id]==='bed'){ const [a,b] = E.SIDES4[lookSide()]; steady = true; changeBlock(c.x+a,c.y,c.z+b,put+1); steady = false; } changeBlock(c.x,c.y,c.z,put); if(RAILNO9.has(put)) joinRail(c.x,c.y,c.z); if(drives && powered(c.x,c.y,c.z)) drive(c.x,c.y,c.z,true); buzz(); if(isPlant(put) && sproutOf(kindOf(put))?.sign && !ar.on) writeOn(c);
}
function destroy(){
  if(!target || lookOnly()) return; if(busy()) return tell('One moment…');
  if(target.pig) return hitPig(target.pig);
  const p = target.plant; if(inGarden() && !onCanvas(p || target.hit || {})) return;                 // the garden itself stays as it is
  if(p){ const o = sproutOf(p.kind); changeBlock(p.x,p.y,p.z,o && o.wet ? WATER : 0); if(planted(p.x,p.y+1,p.z)===VINE) changeBlock(p.x,p.y+1,p.z,PLANT+TIP); buzz(); return; }
  if(!target.hit) return;
  const {x,y,z} = target.hit;
  if(y<1) return;
  const b = blockAt(x,y,z), two = twin(b,x,y,z); if(two){ steady = true; changeBlock(two.x,two.y,two.z,0); steady = false; }           // both halves of a door or a bed
  changeBlock(x,y,z,0); buzz();                                         // water next to the hole flows in by itself (tides.js)
}
function buzz(){ if(acting) return;
  try{ const p=[...navigator.getGamepads()].find(p=>p&&p.vibrationActuator);
    if(p && !hidDev) p.vibrationActuator.playEffect('dual-rumble',{duration:40,weakMagnitude:.6,strongMagnitude:.2}); }catch(e){}
}
