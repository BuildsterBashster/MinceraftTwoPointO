/* ---------- world state and chunk streaming ---------- */
let world = {type:'hills', seed:1, gen:2};
let edits = new Map();             // chunk -> Map("x,y,z" -> block id)
const chunks = new Map();          // chunk -> {cx,cz,data,tones,plants,vao,vbo,solid,water,y0,y1,rev}
let epoch = 0, queue = [], done = [], radius = 4;
const plan = {cx:0, cz:0, radius:0, stale:true};
const key = (x,y,z) => x+','+y+','+z;
const ck = (cx,cz) => (cx+32768)*65536+(cz+32768);       // one number per chunk: no text to build and throw away
function setEdit(x,y,z,id){
  const k = ck(Math.floor(x/CS), Math.floor(z/CS));
  if(!edits.has(k)) edits.set(k, new Map());
  edits.get(k).set(key(x,y,z), id); if(journal.of===edits) journal.list.push([x,y,z,id]); noteGrower(x,y,z,id);
}
const journal = {of:null, list:[], from:0, at:0, whole:false};            // what has been built since the whole world was saved last (saves.js)
function editsFor(cx,cz){
  const list = [];
  for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){
    const m = edits.get(ck(cx+a,cz+b));
    if(m) for(const [k,id] of m){ const p = k.split(',').map(Number); list.push([p[0],p[1],p[2],id]); }
  }
  return list;
}

const workers = [];
try{
  const src = 'const E=('+makeEngine+')(('+kindsOf+')());onmessage=e=>{const j=e.data;E.setSeed(j.seed,j.gen);if(j.survey){postMessage({survey:j.survey,cx:j.cx,cz:j.cz,s:E.survey(j.cx,j.cz,j.flat,j.edits)});return;}if(j.n){const g=E.distant(j.cx,j.cz,j.n,j.flat,j.edits);postMessage({n:j.n,cx:j.cx,cz:j.cz,epoch:j.epoch,g},[g.verts.buffer]);return;}const {data,tones,plants}=E.generate(j.cx,j.cz,j.flat,j.edits),g=E.mesh(data,tones,plants),lum=j.lit?E.light(data,plants):null;postMessage({cx:j.cx,cz:j.cz,rev:j.rev,epoch:j.epoch,data,tones,plants,g,lum},[data.buffer,tones.buffer,plants.buffer,g.verts.buffer,...[g.parts,g.sea,g.glass].filter(Boolean).map(a=>a.buffer)]);};';
  const url = URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
  const count = Math.max(1, Math.min(3, (navigator.hardwareConcurrency||4)-2));
  for(let i=0;i<count;i++){
    const w = new Worker(url); w.load = 0;
    w.onmessage = e => { w.load--; done.push(e.data); };
    w.onerror = () => { const i = workers.indexOf(w); if(i>=0) workers.splice(i,1); for(const [k,c] of chunks) if(!c.data) chunks.delete(k); plan.stale = true; };
    workers.push(w);
  }
}catch(e){}

function freeChunk(c){ if(c.lum) darkChunk(c); if(c.part && gl && G.bits) for(const q of c.part) if(q) giveBack(G.bits,q); c.part = null; c.bits = c.sea = c.glass = 0; if(c.slot && gl && G.land) giveBack(c.hide===undefined ? G.land : G.tiles, c.slot); c.vao = c.slot = null; coverStale = true; }
function uploadTile(t, g){                                // distant land: a new version simply takes the place of the old one
  const all = g.at[7]; t.slot = store(G.tiles, t.slot, g.verts, all); t.vao = true;          // vao: it is there
  t.at = g.at; t.solid = g.at[6]; t.water = all-g.at[6]; t.y0 = g.y0; t.y1 = g.y1; coverStale = true;
}
function upload(c, g){
  const fresh = !c.vao; c.slot = store(G.land, c.slot, g.verts, g.solid+g.water); c.vao = true;
  c.topsOld = true; c.solid = g.solid; c.water = g.water; c.y0 = g.y0; c.y1 = g.y1; c.at = g.at;
  const part = c.part || (c.part = []); [c.bits,c.sea,c.glass] = [g.parts,g.sea,g.glass].map((v,k) => {              // what is no full block, sloping water, and glass lie in lists of their own
    const n = v ? v.length/80 : 0; part[k] = store(G.bits, part[k], v, n); return n; });
  coverStale = true;
  if(fresh) shadow.fresh.push(c); else shadow.full = true;
  plantsDirty = true;
}
function job(c){ return {cx:c.cx, cz:c.cz, rev:c.rev, epoch, seed:world.seed, gen:world.gen, flat:flatLand(), edits:editsFor(c.cx,c.cz), lit:levels9()}; }
function buildNow(c){
  E.setSeed(world.seed, world.gen);
  const g = E.generate(c.cx,c.cz,flatLand(),editsFor(c.cx,c.cz));
  c.data = g.data; c.tones = g.tones; c.plants = g.plants; upload(c, E.mesh(c.data, c.tones, c.plants, c.hid)); if(levels9()) lightChunk(c); stirChunk(c); rouse(c);
}
function stream(budget){
  const pcx = Math.floor(player.pos.x/CS), pcz = Math.floor(player.pos.z/CS);
  if(plan.stale || pcx!==plan.cx || pcz!==plan.cz || radius!==plan.radius){      // only re-plan when something changed
    plan.stale = false; plan.cx = pcx; plan.cz = pcz; plan.radius = radius; plantsDirty = true;
    for(const [k,c] of chunks) if(Math.hypot(c.cx-pcx,c.cz-pcz) > radius+1.6){ freeChunk(c); chunks.delete(k); }
    lastChunk = null; queue = [];
    for(let a=-radius;a<=radius;a++) for(let b=-radius;b<=radius;b++)
      if(a*a+b*b <= radius*radius+radius && !chunks.has(ck(pcx+a,pcz+b))) queue.push([pcx+a,pcz+b,a*a+b*b]);
    queue.sort((p,q)=>p[2]-q[2]);                        // nearest first
    planFar();
  }
  while(done.length && budget>0){                        // limit uploads per frame to avoid stutter
    const r = done.shift(); if(r.survey){ surveyed(r); continue; } if(r.epoch!==epoch) continue;
    if(r.n){ const t = tiles.get(ck(r.cx,r.cz)); if(t && t.asked===r.n){ t.asked = 0; t.n = r.n; uploadTile(t, r.g); budget -= 2; } continue; }
    const c = chunks.get(ck(r.cx,r.cz));
    if(!c || r.rev!==c.rev) continue;
    c.data = r.data; c.tones = r.tones; c.plants = r.plants; upload(c, r.g); if(levels9()) lightChunk(c, r.lum); stirChunk(c); rouse(c); budget--;
  }
  const add = (cx,cz) => { const c = {cx,cz,data:null,plants:null,vao:null,solid:0,water:0,rev:0}; chunks.set(ck(cx,cz), c); lastChunk = null; return c; };
  if(workers.length){
    for(const w of workers) while(w.load<2 && queue.length){
      const [cx,cz] = queue.shift();
      if(chunks.has(ck(cx,cz))) continue;
      w.load++; w.postMessage(job(add(cx,cz)));
    }
    if(!queue.length) for(const w of workers) while(w.load<2 && mini.wait.length) askSurvey(w);
    if(!queue.length) for(const w of workers) while(w.load<2 && farQueue.length) askFar(w, farQueue.shift());
  } else if(queue.length){ const [cx,cz] = queue.shift(); if(!chunks.has(ck(cx,cz))) buildNow(add(cx,cz)); }
}
function clearChunks(){ if(still) return; for(const c of chunks.values()) freeChunk(c); chunks.clear(); for(const t of tiles.values()) freeChunk(t); tiles.clear(); farQueue = []; lastChunk = null; queue = []; done = []; tides.due.clear(); tides.dry.clear(); shadow.fresh.length = 0; shadow.full = plantsDirty = plan.stale = true; epoch++; }

/* ---------- distant land: tiles of 64 x 64 blocks beyond the chunks, so other lands show long before you get there ----------
   Up to "fine" blocks away every single block is there; after that cubes of 2, and near the end of the view, deep in the haze, cubes of 4.
   Tiles reach under the chunks; the sixteenths of a tile that chunks cover are switched off. */
const tiles = new Map();                                 // number -> {cx,cz,n,vao,at,solid,water,hide,asked,old}
let vista = 0, fine = 0, farQueue = [], wanted = [], coverStale = true, clearTo = 0;
const gapTo = (tx,tz) => { const a = tx*TILE-player.pos.x, b = tz*TILE-player.pos.z; return Math.hypot(Math.max(a,-a-TILE,0), Math.max(b,-b-TILE,0)); };
function planFar(){
  farQueue = []; wanted = [];
  const on = vista && workers.length, R = Math.ceil(vista/TILE), px = Math.floor(player.pos.x/TILE), pz = Math.floor(player.pos.z/TILE), four = TILE/CS;
  for(const [k,t] of tiles) if(!on || gapTo(t.cx,t.cz) > vista*.95+40){ freeChunk(t); tiles.delete(k); }
  if(!on) return;
  const exact = Math.max(fine, radius*CS+10), half = Math.max(exact*1.75, vista*.7);
  for(let a=-R;a<=R;a++) for(let b=-R;b<=R;b++){
    const tx = px+a, tz = pz+b, near = gapTo(tx,tz); if(near>vista*.93) continue;
    if(near<radius*CS){ let all = true; for(let i=0;i<16&&all;i++) if((tx*four+(i&3)-plan.cx)**2+(tz*four+(i>>2)-plan.cz)**2 > radius*radius+radius) all = false; if(all) continue; }      // chunks cover all of it
    const t = tiles.get(ck(tx,tz)), have = t && t.vao ? t.n : 0, keep = have ? 14 : 0;      // a little slack, or tiles on a border would be rebuilt with every step
    const n = near<exact+(have===1?keep:0) ? 1 : near<half+(have===2?keep:0) ? 2 : 4; wanted.push([tx,tz,near]);
    if(!t || t.asked ? !t : have!==n || t.old) farQueue.push([n,tx,tz,near+(have?160:0)]);
  }
  farQueue.sort((p,q)=>p[3]-q[3]); coverStale = true;
}
function askFar(w, [n,tx,tz]){
  const k = ck(tx,tz), list = [], four = TILE/CS; let t = tiles.get(k);
  if(!t) tiles.set(k, t = {n, cx:tx, cz:tz, vao:null, solid:0, water:0, hide:65535});
  t.asked = n; t.old = false;
  if(edits.size) for(let b=0;b<four;b++) for(let a=0;a<four;a++) list.push(editsFor(tx*four+a, tz*four+b));
  w.load++; w.postMessage({n, cx:tx, cz:tz, epoch, seed:world.seed, gen:world.gen, flat:flatLand(), edits:list});
}
// which parts of each tile lie under chunks, and how far the view is complete
function coverFar(){
  if(!coverStale) return; coverStale = false;
  for(const t of tiles.values()){
    if(!t.vao) continue; t.hide = 0; if(gapTo(t.cx,t.cz) > radius*CS+40) continue;
    for(let q=0;q<16;q++){ const c = chunks.get(ck(t.cx*4+(q&3), t.cz*4+(q>>2))); if(c && c.vao) t.hide |= 1<<q; }
    if(t.n===4 && t.hide) t.hide = 65535;
  }
  clearTo = vista; for(const [tx,tz,near] of wanted){ const t = tiles.get(ck(tx,tz)); if(!t || !t.vao) clearTo = Math.min(clearTo, near/.93); }          // the last bit is all haze
}

// most look-ups hit the same chunk as the one before
let lastChunk = null, lastX = 0, lastZ = 0;
function chunkAt(x,z){
  const cx = Math.floor(x/CS), cz = Math.floor(z/CS);
  if(lastChunk && cx===lastX && cz===lastZ) return lastChunk;
  lastX = cx; lastZ = cz;
  return lastChunk = chunks.get(ck(cx,cz)) || null;
}
function blockAt(x,y,z){
  if(y<0) return 3;
  if(y>=H) return 0;
  const c = chunkAt(x,z);
  return c && c.data ? c.data[E.idx(x-c.cx*CS, y, z-c.cz*CS)] : 0;
}
const planted = (x,y,z) => { const m = edits.get(ck(Math.floor(x/CS),Math.floor(z/CS))), id = m ? m.get(key(x,y,z)) : 0; return isPlant(id) ? kindOf(id) : -1; };      // what the player put up there
// plants and fittings near the look: the picture and place in the list, or null
function plantAt(x,y,z){
  const c = chunkAt(x,z), p = c && c.plants; if(!p) return null; const a = x-c.cx*CS, b = z-c.cz*CS;
  for(let i=0;i<p.length;i+=4) if(p[i]===a && p[i+1]===y && p[i+2]===b) return {kind:p[i+3]&8191, own:p[i+3]>=E.OWN};
  return null;
}
// what each of them needs: water below, something to hang from, or firm ground
function holds(kind,x,y,z){
  if(kind===PAD) return E.FORM[blockAt(x,y-1,z)]===2;
  if(kind===VINE||kind===TIP){ const up = plantAt(x,y+1,z); return filled(x,y+1,z) || !!up && (up.kind===VINE||up.kind===TIP); }
  const o = sproutOf(kind), more = d => o.more && plantAt(x,y+d,z)?.kind===kind;
  if(o){ if(o.free) return true; if(o.rests) return o.rests.some(([a,b,c]) => solid(x+a,y+b,z+c) || !!sproutOf(plantAt(x+a,y+b,z+c)?.kind)?.sign); if(o.floats) return E.FORM[blockAt(x,y-1,z)]===2; if(o.grip) return gripped(o.grip,x,y,z) && (!o.bark || JUNGLE9.has(blockAt(x+o.grip[0],y,z+o.grip[2]))); if(o.look==='|' || o.look==='w'){ const [a,b] = E.SIDES4[o.way]; return !!(E.JOINS[blockAt(x+a,y,z+b)]>>(o.way^2)&1); } if(o.look==='^') return solid(x,y+1,z) || more(1); if(more(-1)) return true; }
  if(o && o.rises && !solid(x+o.rises[0],y,z+o.rises[1])) return false; const under = blockAt(x,y-1,z); return solid(x,y-1,z) && (flatTop(under) || (kind===TORCH || o && o.look==='i') && (E.SHAPE[under]===2 || E.SHAPE[under]===3));      // a torch also stands on a fence and on a wall
}
const flatTop = b => !isBit(b) || !!(E.SHUT[b]&8) || E.SHUT[b]===55;       // flat and full on top: also the upper half of a slab, paths and fields
// what is made of boxes and needs something to stand on or to hold on to
const JUNGLE9 = new Set(['Jungle Log','Jungle Wood','Stripped Jungle Log','Stripped Jungle Wood'].flatMap(n => KIN.get(number(n))||[number(n)]));          // what cocoa grows on
function gripped(g, x, y, z){ const b = blockAt(x+g[0],y+g[1],z+g[2]); return g[1]<0 ? solid(x,y-1,z) && flatTop(b) : g[1]>0 ? solid(x,y+1,z) && (!isBit(b) || !!(E.SHUT[b]&4)) : !!(E.JOINS[b]>>(E.SIDES4.findIndex(([a,c]) => a===g[0] && c===g[2])^2)&1); }           // is there something on that side that holds it?
function firm(id, x, y, z){
  const way = WAY[id], g = GRIP[id]; if(g) return gripped(g,x,y,z); if(way==='leaf'){ const l = KIN.get(itemOf(id)), up = blockAt(x,y+1,z), down = blockAt(x,y-1,z); return (E.FORM[down]===1 || l.includes(down)) && (l.indexOf(id)<12 || WAY[up]==='leaf'); } if(way==='bed' || way==='head') return steady || !!twin(id,x,y,z); if(way==='cling'){ const d = KIN.get(itemOf(id)).indexOf(id)^2, [a,b] = E.SIDES4[d]; return !!(E.JOINS[blockAt(x+a,y,z+b)]>>(d^2)&1); }
  if(way==='door') return OPENS[id].half ? itemOf(blockAt(x,y-1,z))===itemOf(id) || steady : solid(x,y-1,z); if(way==='hang') return KIN.get(itemOf(id)).indexOf(id) ? solid(x,y+1,z) : solid(x,y-1,z);
  return !LOOSE[id] || solid(x,y-1,z);
}
let steady = false;                                                     // while the two halves of a door are put up, one after the other
const LOOSE = new Uint8Array(E.N); for(const o of KINDS.list) if(o.form===4 && (/^(heap|more|dust|repeat|compare)$/.test(o.way) || o.id>=3328 && o.id<3360 || /Pressure Plate|^Cake/.test(o.name||''))) LOOSE[o.id] = 1;
/* doors and beds take two cells: where the other half stands, or null if it is not there */
function twin(id, x, y, z){
  const way = WAY[id], l = KIN.get(itemOf(id)), i = l ? l.indexOf(id) : -1; let to = null, k = 0; if(way==='head' || way==='piston' && i<12 && i&1){ const d = way==='head' ? i-12 : i>>1, [a,b,c] = DIR6[d], s = way==='head' ? -1 : 1, q = {x:x+a*s, y:y+b*s, z:z+c*s}; return blockAt(q.x,q.y,q.z)===l[way==='head' ? d*2+1 : 12+d] ? q : null; } if(way==='door'){ to = {x, y:y+(OPENS[id].half ? -1 : 1), z}; k = i^4; } else if(way==='bed'){ const [a,b] = E.SIDES4[i>>1], s = i&1 ? -1 : 1; to = {x:x+a*s, y, z:z+b*s}; k = i^1; } else return null;
  const b = blockAt(to.x,to.y,to.z); return way==='bed' ? b===l[k] ? to : null : itemOf(b)===itemOf(id) ? to : null;
}
function dropOff(x, y, z){                                                 // something has changed here: what stood on it, hung from it or clung to it falls
  for(const [a,b,c] of [[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]]){ const i = x+a, j = y+b, k = z+c, p = planted(i,j,k); if(p>=0){ if((b || p>31 && (SPROUTS[p-32].grip || SPROUTS[p-32].rests || SPROUTS[p-32].rises || /[|w]/.test(SPROUTS[p-32].look))) && !holds(p,i,j,k)) changeBlock(i,j,k,SPROUTS[p-32]?.wet ? WATER : 0); continue; } const id = blockAt(i,j,k); if(isBit(id) && (WAY[id] || LOOSE[id]) && !firm(id,i,j,k)) changeBlock(i,j,k,0); }
}
function putBlock(x,y,z,id){                                             // into the cells and plants of the chunks it touches; the pictures follow in reshape()
  if(WAY[id]==='bell' || ringing.size) swinging(x,y,z,id); noticed(x,y,z,id); keepWords(x,y,z,id);
  const full = E.cellOf(id), own = isPlant(id);                           // plants leave their cell open
  const cx = Math.floor(x/CS), cz = Math.floor(z/CS);
  const seenFromAfar = tiles.get(ck(Math.floor(x/TILE),Math.floor(z/TILE))); if(seenFromAfar) seenFromAfar.old = true;          // rebuilt once you walk on
  for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){
    const c = chunks.get(ck(cx+a,cz+b)); if(!c) continue;
    const lx = x-c.cx*CS, lz = z-c.cz*CS;
    if(lx<-1||lx>CS||lz<-1||lz>CS) continue;
    c.rev++;
    if(!c.data){ buildNow(c); continue; }
    c.data[E.idx(lx,y,lz)] = full;
    // plants go when their spot or their soil changes, wild ones also when a roof is built above them
    if(c.plants && lx>=0 && lx<CS && lz>=0 && lz<CS){ const p = c.plants, keep = []; let gone = false;
      for(let i=0;i<p.length;i+=4){ const k = p[i+3], at = p[i+1];
        if(p[i]===lx && p[i+2]===lz && (at===y || (k===VINE||k===TIP ? y>at && y<=at+5 : k<E.OWN && (at===y+1 || k<TORCH && full && !E.LEAFY[full] && y>at)))){ gone = true; continue; }          // wild vines fall when what they hang from goes
        keep.push(p[i],at,p[i+2],k);
      }
      if(own) keep.push(lx,y,lz,E.OWN+kindOf(id)); if(gone || own){ c.plants = new Uint16Array(keep); plantsDirty = true; }
    }
    c.stale = true;
  }
  if(levels9()) relight(x,y,z);
}
let inBulk = 0;                                                          // while many things change at once, they are drawn anew only at the end
function reshape(all){ if(inBulk) return;                                                  // draws anew what has changed; after a flood only as much at a time as fits
  const t0 = performance.now(); for(const c of chunks.values()) if(c.stale && c.data){ c.stale = false; upload(c, E.mesh(c.data, c.tones, c.plants, c.hid)); if(!all && performance.now()-t0>5) return; }
}
function changeBlock(x,y,z,id){
  const was = quiet ? 0 : whatIs(x,y,z); noteChange(x,y,z,id); setEdit(x,y,z,id); tides.dry.delete(key(x,y,z)); putBlock(x,y,z,id); wake(x,y,z);
  if(!quiet && !steady) dropOff(x,y,z); if(quiet){ if(wires.fed.size && PART9[id]===5) wires.fed.delete(wireKey(x,y,z)); } else if(was!==id){ watched(x,y,z); shaken(x,y,z); if(was===MELON9 || was===PUMPKIN9) stemLooks(x,y,z); if(!wires.busy && nearWires(x,y,z)) stirWires([[x,y,z]]); }
  reshape(true); save();
}
