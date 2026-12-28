/* ---------- what grows ----------
   As in Java Edition. Every block gets a "random tick" now and then, one in 1365 steps of a twentieth of a second, about once a minute. Then a crop may take its next step: the better its bed, the sooner. Wet
   farmland around it helps, and rows help, but the same crop on all sides slows it down. It wants light. Bone Meal does in a moment what else takes a while.
   Only what somebody has planted grows, near a player, and never what the land grew by itself: a world would otherwise change (and be saved) all the time.
   growing: where all of that stands, found once for a world and kept up to date by setEdit(); sprung: saplings that have taken the first of their two steps */
const FIELD9 = number('Farmland'), WETFIELD9 = number('Moist Farmland'), PATH9 = number('Dirt Path'), SOULSAND9 = number('Soul Sand'), CROPS9 = new Map(), CROPOF9 = new Map(), SAPLING9 = new Map(), COLUMN9 = new Map(), GROWER9 = new Set([FIELD9,WETFIELD9]);
SPROUTS.forEach((o,k) => { if(o.crop===undefined) return; const id = plantId(32+k); if(!CROPS9.has(o.crop)) CROPS9.set(o.crop,[]); if(o.age!==undefined){ CROPS9.get(o.crop)[o.age] = id; CROPOF9.set(id,o); GROWER9.add(id); } });
for(const [n,w] of [['Oak Sapling','Oak'],['Spruce Sapling','Spruce'],['Birch Sapling','Birch'],['Jungle Sapling','Jungle'],['Acacia Sapling','Acacia'],['Dark Oak Sapling','Dark Oak'],['Cherry Sapling','Cherry'],['Pale Oak Sapling','Pale Oak'],['Poplar Sapling','Poplar'],['Mangrove Propagule','Mangrove'],['Azalea','Azalea'],['Flowering Azalea','Azalea']]) if(number(n)!==undefined){ SAPLING9.set(number(n),w); GROWER9.add(number(n)); }
for(const [n,most,odds] of [['Sugar Cane',3,1/16],['Cactus',3,1/16],['Bamboo Stalk',14,1/3],['Kelp',24,.14],['Twisting Vines',20,.1]]) if(number(n)!==undefined){ COLUMN9.set(number(n),{most,odds}); GROWER9.add(number(n)); }
for(const id of KIN.get(number('Cocoa Beans')).slice(0,8)) GROWER9.add(id);
const POTS9 = KIN.get(number('Cauldron')).filter(id => { const k = KEEPS.get(id); return !k || k.keeps!=='lava' && k.level<3; }); for(const id of POTS9) GROWER9.add(id);          // rain and snow fill them, about a third every minute and a half
function fillPot(x, y, z, id){ const f = fallsOn(x,y+1,z), has = KEEPS.get(id), to = f===1 ? 'water' : 'snow'; if(!f || has && has.keeps!==to || !chance(.8)) return false; const next = KIN.get(number('Cauldron')).find(q => KEEPS.get(q)?.keeps===to && KEEPS.get(q).level===(has ? has.level+1 : 1)); if(next) changeBlock(x,y,z,next); return !!next; }
const growing = {of:null, at:new Map(), wait:0}, sprung = new Set();
function growers(){
  if(growing.of!==edits){ growing.of = edits; growing.at.clear(); sprung.clear(); for(const m of edits.values()) for(const [k,id] of m) if(GROWER9.has(id)) growing.at.set(k,k.split(',').map(Number)); }
  return growing.at;
}
function noteGrower(x, y, z, id){ if(growing.of!==edits) return; const k = x+','+y+','+z; if(GROWER9.has(id)) growing.at.set(k,[x,y,z]); else if(growing.at.size) growing.at.delete(k); }
// nine levels of light are enough: the open sky above it, or a lamp close by
function lightFor(x, y, z){
  let open = true; for(let j=y+1;j<H;j++){ const b = blockAt(x,j,z); if(b && E.FORM[b]===1 && !/Leaves|Glass|Ice/.test(NAMES[itemOf(b)]||'')){ open = false; break; } } if(open) return true;
  for(let a=-5;a<=5;a++) for(let b=-5;b<=5;b++) for(let c=-3;c<=4;c++){ const far = Math.abs(a)+Math.abs(b)+Math.abs(c); if(far>6) continue; const p = planted(x+a,y+c,z+b), lamp = p>31 ? SPROUTS[p-32].lamp||0 : p===TORCH ? 14 : LAMPS9.get(blockAt(x+a,y+c,z+b))||0; if(lamp-far>=9) return true; } return false;
}
const MELON9 = number('Melon'), PUMPKIN9 = number('Pumpkin'), LAMPS9 = new Map(KINDS.list.filter(o => o.lamp).map(o => [o.id,o.lamp]));
const cropAt = (x,y,z) => { const p = planted(x,y,z); return p<32 ? '' : SPROUTS[p-32].crop||''; }, isFree = (x,y,z) => y<H && !blockAt(x,y,z) && planted(x,y,z)<0;
function bedFor(x, y, z, crop){                                          // how good its bed is: 1 at worst, 10 at best
  let f = 1; for(let a=-1;a<2;a++) for(let b=-1;b<2;b++){ const s = blockAt(x+a,y-1,z+b), q = s===WETFIELD9 ? 3 : s===FIELD9 ? 1 : 0; f += a||b ? q/4 : q; }
  const same = (a,b) => cropAt(x+a,y,z+b)===crop; return (same(-1,0) || same(1,0)) && (same(0,-1) || same(0,1)) || same(-1,-1) || same(1,-1) || same(1,1) || same(-1,1) ? f/2 : f;
}
const waterNear = (x,y,z) => { for(let b=-4;b<=4;b++) for(let a=-4;a<=4;a++) for(let c=0;c<2;c++) if(isWet(blockAt(x+a,y+c,z+b))) return true; return false; };
const dirtLike = id => /^(Dirt|Grass Block|Snowy Grass Block|Podzol|Mycelium|Coarse Dirt|Rooted Dirt|Farmland|Moist Farmland|Mud|Moss Block|Pale Moss Block|Muddy Mangrove Roots)$/.test(NAMES[itemOf(id)]||'');
// a field that is trodden down or has dried out is dirt again, and what grew on it comes loose
function unfield(x, y, z){ changeBlock(x,y,z,2); if(cropAt(x,y+1,z)) changeBlock(x,y+1,z,0); }
/* one step of one plant. meal: somebody helps with Bone Meal, so chance has less of a say. True: it has grown, or the Bone Meal was taken */
function growOne(x, y, z, id, meal){
  if(POTS9.includes(id)) return meal ? false : fillPot(x,y,z,id);
  if(id===FIELD9 || id===WETFIELD9){ if(meal) return false; const wet = waterNear(x,y,z) || rainsOn(x,y+1,z); if(wet){ if(id===FIELD9) changeBlock(x,y,z,WETFIELD9); } else if(id===WETFIELD9){ if(chance(1/7)) changeBlock(x,y,z,FIELD9); } else if(!cropAt(x,y+1,z)) unfield(x,y,z); return true; }
  const o = CROPOF9.get(id), l = o && CROPS9.get(o.crop);
  if(o){
    const last = l.length-1, c = o.crop, at = o.age, up = n => { changeBlock(x,y,z,l[Math.min(last,at+n)]); return true; };
    if(c==='nether_wart') return !meal && at<last && chance(at ? 1/20 : 1/10) ? up(1) : false;
    if(c==='berries') return at<last && (meal || lightFor(x,y,z) && chance(1/5)) ? up(1) : false;
    if(c==='torchflower') return at<last && (meal || lightFor(x,y,z) && chance(2/3) && chance(1/(Math.floor(25/bedFor(x,y,z,c))+1))) ? up(1) : false;
    if(!meal && (!lightFor(x,y,z) || !chance(1/(Math.floor(25/bedFor(x,y,z,c))+1)))) return false;
    if(c==='pitcher') return at<last && (at<2 || isFree(x,y+1,z)) ? up(1) : false;
    if(c.endsWith('_stem')){ if(at<last) return up(meal ? 2+(Math.random()*4|0) : 1); const d = Math.random()*4|0, [a,b] = E.SIDES4[d], fruit = number(c==='melon_stem' ? 'Melon' : 'Pumpkin'), base = blockAt(x+a,y-1,z+b); if(meal || !isFree(x+a,y,z+b) || !dirtLike(base)) return false; changeBlock(x+a,y,z+b,fruit); changeBlock(x,y,z,CROPLEAN9(c,d)); return true; }
    if(at>=last) return false; const steps = c==='wheat' ? 1 : c==='beetroots' ? 1 : [2,2,3][at];          // carrots and potatoes show only four of their eight steps
    if(c==='beetroots') return chance(meal ? 3/4 : 2/3) ? up(1) : !!meal; if(meal) return up(Math.max(1,Math.round((2+(Math.random()*4|0))/(c==='wheat' ? 1 : 2.4)))); return chance(1/steps) ? up(1) : false;
  }
  const k = isPlant(id) ? sproutOf(kindOf(id)) : null; if(k && k.bark && k.grows) return meal || chance(1/5) ? (changeBlock(x,y,z,plantId(kindOf(id)+k.grows)), true) : false;          // cocoa
  if(SAPLING9.has(id)){ if(meal ? !chance(.45) : !lightFor(x,y+1,z) || !chance(1/7)) return !!meal; const n = x+','+y+','+z; if(!sprung.has(n)){ sprung.add(n); return true; } if(treeAt(SAPLING9.get(id),x,y,z)) sprung.delete(n); return true; }
  const col = COLUMN9.get(id); if(col){ const under = whatIs(x,y+1,z); if(under===id) return meal ? growOne(x,y+1,z,id,meal) : false; let n = 1; while(whatIs(x,y-n,z)===id) n++; const wet = id===number('Kelp'); if(n>=col.most || !(wet ? blockAt(x,y+1,z)===WATER : isFree(x,y+1,z)) || meal && /Cane|Cactus/.test(NAMES[id]) || !meal && !chance(col.odds)) return false; changeBlock(x,y+1,z,id); return true; }
  return false;
}
const CROPLEAN9 = (crop, d) => plantId(32+SPROUTS.findIndex(o => o.crop===crop && o.lean===d));
// a stem whose fruit is gone stands up again
function stemLooks(x, y, z){ for(const [a,b] of E.SIDES4){ const p = planted(x+a,y,z+b), o = p>31 ? SPROUTS[p-32] : null; if(o && o.lean!==undefined && E.SIDES4[o.lean][0]===-a && E.SIDES4[o.lean][1]===-b && blockAt(x,y,z)!==number(o.crop==='melon_stem' ? 'Melon' : 'Pumpkin')) changeBlock(x+a,y,z+b,CROPS9.get(o.crop)[7]); } }
let touchdown = 0;
function stepGrowth(dt){
  if(!playing || lookOnly() || plotOnly() || busy()) return; const p = player.pos;                       // who jumps on a field treads it down
  if(player.ground){ if(touchdown<-5 && !player.wet && blockAt(Math.floor(p.x),Math.floor(p.y-.1),Math.floor(p.z)) && [FIELD9,WETFIELD9].includes(blockAt(Math.floor(p.x),Math.floor(p.y-.1),Math.floor(p.z))) && Math.random()<touchdown*touchdown/40-.5) unfield(Math.floor(p.x),Math.floor(p.y-.1),Math.floor(p.z)); touchdown = 0; } else touchdown = Math.min(touchdown,player.vy);
  if((growing.wait -= dt)>0) return; growing.wait = .5; if(herded()) return; const all = growers(); if(!all.size) return;
  const far = simFar()**2, folk = [p,...(net.on ? net.mates.values() : [])], now = []; for(const q of all.values()) if(Math.random()<.0073 && folk.some(f => (f.x-q[0])**2+(f.z-q[2])**2<far)) now.push(q);
  for(const [x,y,z] of now){ const c = chunkAt(x,z); if(!c || !c.data) continue; const id = whatIs(x,y,z); if(GROWER9.has(id)) growOne(x,y,z,id); }
}
const glitter = (x,y,z) => { for(let i=0;i<9 && sparks.length<120;i++) sparks.push({kind:1, look:0, tint:[.42,.95,.36], x:x+dice(.05,.95), y:y+dice(.05,.85), z:z+dice(.05,.95), up:dice(.05,.35), t:dice(.5,1.1), s:dice(.1,.18)}); };
/* Bone Meal in the hand: on a plant, on a sapling, on grass (more grass and flowers around), on a mushroom, or under water */
function boneMeal(){
  if(plotOnly()) return tell('Nothing grows on the canvas', 2200); const q = target && (target.plant || target.hit); if(!q) return; let {x,y,z} = q, id = whatIs(x,y,z); const up = whatIs(x,y+1,z);
  if([FIELD9,WETFIELD9].includes(id) && GROWER9.has(up)){ y++; id = up; }
  if(GROWER9.has(id) && growOne(x,y,z,id,true)){ glitter(x,y,z); return buzz(); }
  const n = NAMES[itemOf(id)]||'', twice = {'Short Grass':'Tall Grass','Fern':'Large Fern','Seagrass':'Tall Seagrass','Small Dripleaf':'Big Dripleaf'}[n];
  if(twice && number(twice)!==undefined && (n==='Seagrass' ? blockAt(x,y+1,z)===WATER : isFree(x,y+1,z))){ changeBlock(x,y,z,number(twice)); glitter(x,y,z); return buzz(); }
  if(/^(Pink Petals|Wildflowers|Leaf Litter)$/.test(n)){ const l = HEAPS.get(kindOf(plantId(sproutOf(kindOf(id)).item||kindOf(id)))), i = l ? l.indexOf(id) : -1; if(i>=0 && i<3){ changeBlock(x,y,z,l[i+1]); glitter(x,y,z); return buzz(); } return; }
  if(/^(Red|Brown) Mushroom$/.test(n)){ glitter(x,y,z); if(chance(.4)) treeAt(n,x,y,z); return buzz(); }
  if(target.plant) return; if(/^(Grass Block|Moss Block)$/.test(n) && isFree(x,y+1,z)){ meadow(x,y+1,z); return buzz(); }
  if(target.face && target.face[1]>0 && blockAt(x,y+1,z)===WATER){ quiet = true; for(let i=0;i<40;i++){ let a = x, c = z, b = y+1; for(let j=0;j<i/8;j++){ a += dice3(); c += dice3(); b += dice3()*(Math.random()*3|0)/2|0; } if(blockAt(a,b,c)===WATER && planted(a,b,c)<0 && solid(a,b-1,c)) changeBlock(a,b,c,chance(.12) && blockAt(a,b+1,c)===WATER ? number('Tall Seagrass') : number('Seagrass')); } quiet = false; glitter(x,y+1,z); return buzz(); }
}
const dice3 = () => (Math.random()*3|0)-1, FLOWERS9 = ['Dandelion','Poppy','Oxeye Daisy','Cornflower','Azure Bluet'].map(number).filter(Boolean), GRASS9 = number('Short Grass');
function meadow(x, y, z){                                                // grass and now and then a flower, thickest in the middle
  const list = []; for(let i=0;i<128;i++){ let a = x, b = y, c = z, ok = true; for(let j=0;j<i/16;j++){ a += dice3(); b += dice3()*(Math.random()*3|0)/2|0; c += dice3(); if(blockAt(a,b-1,c)!==1 && blockAt(a,b-1,c)!==28 || blockAt(a,b,c) && E.FORM[blockAt(a,b,c)]===1){ ok = false; break; } } if(!ok || list.some(q => q[0]===a && q[1]===b && q[2]===c)) continue;
    const is = planted(a,b,c); if(is>=0){ if(plantId(is)===GRASS9 && chance(.1) && isFree(a,b+1,c)) list.push([a,b,c,number('Tall Grass')]); continue; } if(!isFree(a,b,c)) continue; list.push([a,b,c,chance(1/8) ? FLOWERS9[Math.random()*FLOWERS9.length|0] : GRASS9]); }
  if(list.length) changeMany(list); for(const [a,b,c] of list) if(sparks.length<100) glitter(a,b,c);
}

/* ---- tools ---- the hoe makes farmland, the shovel paths, the axe takes bark off wood and the green off copper */
const MADE9 = new Map(); for(const id of KINDS.list.map(o => o.id).concat([...Array(128).keys()])){ const l = KIN.get(E.ITEM[id]||id)||[id], n = NAMES[l[0]], i = l.indexOf(id); if(!n || i<0) continue; const to = number('Stripped '+n) ?? number('Block of Stripped '+n.replace(/^Block of /,'')) ?? (/^Oxidized /.test(n) ? number(n.replace('Oxidized','Weathered')) : /^Weathered /.test(n) ? number(n.replace('Weathered','Exposed')) : /^Exposed /.test(n) ? number(n.replace('Exposed ','')) ?? (n==='Exposed Copper' ? number('Block of Copper') : undefined) : undefined); if(to!==undefined) MADE9.set(id,(KIN.get(to)||[to])[i] ?? to); }
function useTool(id){
  const c = target && target.hit; if(!c || plotOnly() && !onCanvas(c)) return; const b = blockAt(c.x,c.y,c.z), n = NAMES[itemOf(b)]||'', top = isFree(c.x,c.y+1,c.z), side = !target.face || target.face[1]>=0; let to;
  if(id===HOE) to = /^(Grass Block|Snowy Grass Block|Dirt|Dirt Path)$/.test(n) && top && side ? waterNear(c.x,c.y,c.z) ? WETFIELD9 : FIELD9 : /^(Coarse Dirt|Rooted Dirt)$/.test(n) && side ? 2 : undefined; else if(id===SHOVEL) to = /^(Grass Block|Snowy Grass Block|Dirt|Coarse Dirt|Rooted Dirt|Podzol|Mycelium)$/.test(n) && top && side ? PATH9 : undefined; else to = MADE9.get(b);
  if(to===undefined) return; if(WAY[b]==='door'){ const up = WAY[blockAt(c.x,c.y+1,c.z)]==='door' && itemOf(blockAt(c.x,c.y+1,c.z))===itemOf(b) ? 1 : -1, other = MADE9.get(blockAt(c.x,c.y+up,c.z)); steady = true; if(other!==undefined) changeBlock(c.x,c.y+up,c.z,other); changeBlock(c.x,c.y,c.z,to); steady = false; return buzz(); }          // both halves of a door at once
  if(id===AXE && /Copper|Lightning/.test(n)) for(let i=0;i<7 && sparks.length<100;i++) sparks.push({kind:1, look:0, tint:[.55,.93,.82], x:c.x+dice(-.08,1.08), y:c.y+dice(0,1.05), z:c.z+dice(-.08,1.08), up:dice(.05,.3), t:dice(.3,.8), s:dice(.1,.17)}); changeBlock(c.x,c.y,c.z,to); buzz();
}
