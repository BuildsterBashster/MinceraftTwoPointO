/* ---------- fire and TNT ----------
   Flint and Steel sets a small fire on the ground, or on the side of wood and other things that burn. It never burns anything down, and goes out after a while; on netherrack and magma it burns for ever,
   on soul sand and soul soil in blue. TNT that is lit, by hand, by fire, by power or by another explosion, falls and rolls for four seconds, swells up and goes off. What it breaks follows from 1352 rays
   that go out from its middle, each losing strength in every block it goes through, as in Java Edition: water swallows them all, obsidian holds. Nobody gets hurt, but who stands near flies through the air.
   The one who lit it works out what breaks; the others see it blink and burst as well */
const TNT9 = number('TNT'), LIT9 = [969,970], FIRES = kinOf('Fire'), SOULFIRE = number('Soul Fire'), isFire = id => id===SOULFIRE || FIRES.includes(id), primed = [], embers = new Map(), hot = {last:0, at:0, of:null};          // LIT9: what stands in the list of changes when it is lit, with a long and with a short fuse; primed: x, y, z (the middle below), v (blocks a twentieth), left (twentieths)
const SOUL9 = new Set([...kinOf('Soul Sand'),...kinOf('Soul Soil')]), EVER9 = new Set([...SOUL9,...kinOf('Netherrack'),...kinOf('Magma Block')]), BURN9 = new Map(); for(const id of [...FIRES,SOULFIRE]) SOFT9.add(id); PART9[TNT9] = 5;
const WOODY = /^(Stripped )?(Oak|Spruce|Birch|Jungle|Acacia|Dark Oak|Mangrove|Cherry|Pale Oak|Poplar|Bamboo)\b(?!.*(Leaves|Sapling|Button|Sign|Door|Trapdoor|Pressure))|^Block of (Stripped )?Bamboo/;
const burnsWell = id => { let v = BURN9.get(id); if(v===undefined){ const n = NAMES[itemOf(id)]||''; v = !!id && isBlock(id) && (WOODY.test(n) || /Leaves$|Wool$|Carpet$|Bookshelf$|^Hay|^TNT$|^Lectern|^Composter|^Beehive|^Bee Nest|^Target|^Scaffolding|Coal/.test(n) && !/Moss/.test(n)); BURN9.set(id,v); } return v; };
function fireFor(x, y, z){                                               // which fire can burn here: 0 none
  if(SOUL9.has(blockAt(x,y-1,z))) return SOULFIRE; if(holds(kindOf(FIRES[0]),x,y,z)) return FIRES[0]; const k = E.SIDES4.findIndex(([a,c]) => burnsWell(blockAt(x+a,y,z+c))); return k>=0 ? FIRES[1+k] : burnsWell(blockAt(x,y+1,z)) ? FIRES[5] : 0;
}
function strikeFire(){                                                   // Flint and Steel in the hand
  if(plotOnly()){ tell('Fire and TNT belong into your worlds, not onto the canvas', 2200); return; } const h = target && target.hit, c = target && target.place; if(!h) return; if(blockAt(h.x,h.y,h.z)===TNT9){ lightTnt(h.x,h.y,h.z,80); return buzz(); }
  if(!c || c.y<1 || c.y>=H || blockAt(c.x,c.y,c.z)) return; const p = planted(c.x,c.y,c.z); if(p>=0 && !SOFT9.has(plantId(p))) return; const id = fireFor(c.x,c.y,c.z); if(!id) return tell('Fire burns on firm ground, or on wood beside it', 2200); changeBlock(c.x,c.y,c.z,id); buzz();
}
function kindle(x, y, z, loaded){                                        // a fire has come up here: when does it go out, and does it light anything?
  const n = wireKey(x,y,z), now = performance.now(); if(!EVER9.has(blockAt(x,y-1,z)) || blockAt(x,y,z)) embers.set(n, {x,y,z, until:now+([...SIX].some(([a,b,c]) => burnsWell(blockAt(x+a,y+b,z+c))) ? 12e3 : 4500)*dice(.7,1.4)*(rainsOn(x,y,z) ? .3 : 1)}); if(loaded) return;
  for(const [a,b,c] of SIX) if(blockAt(x+a,y+b,z+c)===TNT9){ const w = world; setTimeout(() => { if(world===w && isFire(whatIs(x,y,z))) lightTnt(x+a,y+b,z+c,80); }, dice(500,1100)); }
}
function touched(x, y, z){ const id = whatIs(x,y,z); if(isFire(id)) kindle(x,y,z); else if(id===TNT9){ const f = SIX.find(([a,b,c]) => isFire(whatIs(x+a,y+b,z+c))); if(f) kindle(x+f[0],y+f[1],z+f[2]); } }

/* ---- TNT that is lit ---- */
function lightTnt(x, y, z, left, short){
  if(blockAt(x,y,z)!==TNT9 || plotOnly() || lookOnly()) return; const id = LIT9[short ? 1 : 0], was = wires.auto; wires.auto = true; try{ noteChange(x,y,z,id); setEdit(x,y,z,id); } finally { wires.auto = was; }          // the others read it from the list of changes
  settle9([[x,y,z,0]]); prime(x,y,z,left,true);
}
function prime(x, y, z, left, own){ const a = Math.sin(x*12.9898+y*4.1414+z*78.233)*43758.5453*TURN; if(primed.length<600) primed.push({x:x+.5, y, z:z+.5, ox:x+.5, oy:y, oz:z+.5, vx:-Math.sin(a)*.02, vy:.2, vz:-Math.cos(a)*.02, left, own, of:edits}); }
function roll(t){                                                        // one twentieth of a second
  const R = .485, T = .97; t.ox = t.x; t.oy = t.y; t.oz = t.z; t.vy -= .04; let ground = false; const n = Math.max(1,Math.ceil(Math.max(Math.abs(t.vx),Math.abs(t.vy),Math.abs(t.vz))/.4)), inside = bumps(t.x,t.y+.01,t.z,R,T);
  for(let i=0;i<n;i++){
    let y = t.y+t.vy/n; if(!inside && bumps(t.x,y,t.z,R,T)){ if(t.vy<0){ let lo = y, hi = t.y; for(let k=0;k<7;k++){ const m = (lo+hi)/2; if(bumps(t.x,m,t.z,R,T)) lo = m; else hi = m; } y = hi; ground = true; } else y = t.y; t.vy = 0; } t.y = y;
    if(t.vx){ const x = t.x+t.vx/n; if(!inside && bumps(x,t.y+.01,t.z,R,T)) t.vx = 0; else t.x = x; } if(t.vz){ const z = t.z+t.vz/n; if(!inside && bumps(t.x,t.y+.01,z,R,T)) t.vz = 0; else t.z = z; }
  }
  t.vx *= .98; t.vy *= .98; t.vz *= .98; if(ground){ t.vx *= .7; t.vz *= .7; } const f = currentAt(t.x,t.y+.1,t.z); if(f){ t.vx += f[0]*.014; t.vz += f[1]*.014; } if(t.y<-8) t.left = 0;
}
/* How much a ray loses in a block: the well-known order, from grass that is nothing to obsidian that holds everything */
const TOUGH = new Map(), TOUGH_BY = [[/^Bedrock|^End Portal Frame/,1e6],[/Obsidian|Anvil|Netherite|^Ancient Debris|^Respawn Anchor|^Enchanting Table|^Reinforced|^Heavy Core/,1200],[/^Ender Chest/,600],[/^End Stone|^Dragon Egg/,9],[/^TNT/,0],[/Glazed Terracotta/,1.4],[/Concrete Powder/,.5],[/Concrete/,1.8],[/Terracotta/,4.2],[/Leaves$|Bed$|Snow|Mushroom Block|Mushroom Stem/,.2],[/Glass|Glowstone|Sea Lantern|Froglight|Lamp$/,.3],[/Netherrack|Nylium|Cactus|Ladder/,.4],
  [/Wool|Quartz|Sandstone|Carpet/,.8],[/^(Dirt|Coarse Dirt|Rooted Dirt|Sand|Red Sand|Suspicious|Soul|Mud$|Hay|Ice|Packed Ice|Magma|Farmland|Moist|Dirt Path|Powder)/,.5],[/^(Grass Block|Snowy Grass|Podzol|Mycelium|Gravel|Clay|Moss|Pale Moss|Sponge|Wet Sponge|Honey)/,.6],[/Bookshelf/,1.5],[/ (Log|Wood|Stem|Hyphae)$|^Block of (Stripped )?Bamboo|^Bone|^Blue Ice/,2],[/Chest$|Crafting Table|Barrel|Lectern|Loom|Fletching|Cartography|Smithing/,2.5],[/Furnace|Smoker|Dispenser|Dropper|Observer|Lodestone|Stonecutter|Lantern$/,3.5],[/Piston/,1.5],[/Rail|Torch|Button|Lever|Redstone (Dust|Repeater|Comparator)|Candle|Cake|Slime/,0]];
function tough(id){ let v = TOUGH.get(id); if(v===undefined){ if(isPlant(id)) v = 0; else if(isFluid(id)) v = 100; else { const n = NAMES[itemOf(id)]||'', q = TOUGH_BY.find(([re]) => re.test(n)); v = q ? q[1] : WOODY.test(n) || /^(Crimson|Warped)/.test(n) ? 3 : 6; } TOUGH.set(id,v); } return v; }
function blown(X, Y, Z, power){                                          // the cells it breaks
  const out = new Map(); for(let i=0;i<16;i++) for(let j=0;j<16;j++) for(let k=0;k<16;k++){ if(i%15 && j%15 && k%15) continue; let a = i/7.5-1, b = j/7.5-1, c = k/7.5-1; const l = Math.hypot(a,b,c); a *= .3/l; b *= .3/l; c *= .3/l; let x = X, y = Y, z = Z;
    for(let h=power*dice(.7,1.3);h>0;h-=.225){ const p = Math.floor(x), q = Math.floor(y), r = Math.floor(z), id = q<0 || q>=H ? 0 : whatIs(p,q,r); if(id){ h -= (tough(id)+.3)*.3; if(h>0 && q>0){ const n = p+','+q+','+r; if(!out.has(n)) out.set(n,[p,q,r,id]); } } x += a; y += b; z += c; } } return [...out.values()];
}
function openWay(X, Y, Z, x, y, z){ const n = Math.max(1,Math.ceil(Math.hypot(x-X,y-Y,z-Z)/.3)); for(let i=1;i<n;i++){ const t = i/n; if(solid(Math.floor(X+(x-X)*t),Math.floor(Y+(y-Y)*t),Math.floor(Z+(z-Z)*t))) return false; } return true; }
function thrown(X, Y, Z, p, eye, r, tall){                               // the push somebody gets, in blocks a twentieth
  const d = Math.hypot(p.x-X,p.y-Y,p.z-Z)/8; if(d>1) return null; let a = p.x-X, b = p.y+eye-Y, c = p.z-Z; const l = Math.hypot(a,b,c)||1; let seen = 0, all = 0; for(const h of [.1,.5,.95]) for(const [u,v] of [[0,0],[r,r],[-r,r],[r,-r],[-r,-r]]){ all++; if(openWay(X,Y,Z,p.x+u,p.y+tall*h,p.z+v)) seen++; } const k = (1-d)*seen/all; return k>.01 ? [a/l*k,b/l*k,c/l*k] : null;
}
function knock(X, Y, Z){
  const p = player.pos; if(playing && !lookOnly() && !bodiless() && !player.bed && !riding){ const q = thrown(X,Y,Z,p,1.62,BODY[0],BODY[1]); if(q){ const k = vr ? 4 : 15; player.vy += q[1]*k; player.flung = {x:(player.flung ? player.flung.x : 0)+q[0]*k, z:(player.flung ? player.flung.z : 0)+q[2]*k}; player.ground = false; if(player.sit) sitDown(false); } }          // in Cardboard only a nudge: nobody should get dizzy
  if(!herded()) for(const m of nearby()){ if(m.dying || m.gone || m.perch>0 || m.taken) continue; const r = bodyOf(m).half*sizeOf(m), t = bodyOf(m).tall*sizeOf(m), q = thrown(X,Y,Z,m,t*.85,r,t); if(!q) continue; m.vx += q[0]*13; m.vy += q[1]*13; m.vz += q[2]*13; m.ground = false; }
  for(const t of primed){ const q = thrown(X,Y,Z,t,0,.485,.97); if(q){ t.vx += q[0]; t.vy += q[1]; t.vz += q[2]; } }
}
function burstAt(x, y, z){                                               // what one sees of it
  const n = primed.length>12 ? 7 : 20; for(let i=0;i<n && sparks.length<190;i++){ const a = dice(0,TURN), r = Math.random()**.5*2.9, u = dice(-1,1), k = Math.sqrt(1-u*u), g = dice(.62,1); sparks.push({kind:1, look:0, tint:[g,g,g*1.02], x:x+Math.cos(a)*k*r, y:y+u*r*.8+.4, z:z+Math.sin(a)*k*r, up:dice(.3,1.5), t:dice(.35,1.1), s:dice(.7,2)}); }
  for(let i=0;i<4 && sparks.length<200;i++) sparks.push({kind:1, look:0, tint:[1,.93,.6], x:x+dice(-.8,.8), y:y+dice(-.4,.9), z:z+dice(-.8,.8), up:.2, t:dice(.12,.24), s:dice(3,4.6)});
}
function goOff(list){                                                    // everything that goes off in the same twentieth of a second is worked out in one go
  const gone = new Map(), more = []; for(const t of list){ const y = t.y+.06; burstAt(t.x,y,t.z); knock(t.x,y,t.z); if(!t.own || t.of!==edits) continue;
    if($('boomOn').checked) for(const q of blown(t.x,y,t.z,4)) if(!gone.has(q[0]+','+q[1]+','+q[2])) gone.set(q[0]+','+q[1]+','+q[2],q); }
  const cells = []; for(const [n,[x,y,z,id]] of gone){ if(id===TNT9){ more.push([x,y,z]); continue; } if(plotOnly() && !onCanvas({x,y,z})) continue; cells.push([x,y,z,isPlant(id) && sproutOf(kindOf(id))?.wet ? WATER : 0]); const two = twin(id,x,y,z); if(two && !gone.has(two.x+','+two.y+','+two.z)) cells.push([two.x,two.y,two.z,0]); }
  if(cells.length) settle9(cells,true); for(const [x,y,z] of more) lightTnt(x,y,z,10+Math.floor(Math.random()*20),true);
}
function stepBoom(dt){
  if(hot.of!==edits){ hot.of = edits; primed.length = 0; embers.clear(); } if(!primed.length && !embers.size) return; hot.last += Math.min(dt,.25);
  while(hot.last>=.05){ hot.last -= .05; hot.at++; const off = []; for(let i=0;i<primed.length;i++){ const t = primed[i]; roll(t); if(--t.left<=0 && off.length<6){ off.push(t); primed.splice(i--,1); } else if((t.left&3)===0 && sparks.length<60) sparks.push({kind:1, look:0, tint:[.42,.42,.44], x:t.x, y:t.y+1.08, z:t.z, up:.7, t:.5, s:.17}); } if(off.length) goOff(off);
    if(hot.at%5===0 && embers.size && !lookOnly() && !busy()){ const now = performance.now(), out = []; for(const [k,f] of embers){ if(!isFire(whatIs(f.x,f.y,f.z))) embers.delete(k); else if(now>f.until){ embers.delete(k); out.push([f.x,f.y,f.z,0]); } } if(out.length) settle9(out,true); } }
}
function posePrimed(){ const e = hot.last/.05; for(const t of primed){ const left = t.left-e, x = t.ox+(t.x-t.ox)*e, y = t.oy+(t.y-t.oy)*e, z = t.oz+(t.z-t.oz)*e, h = left<10 ? Math.min(1,Math.max(0,1-left/10))**4 : 0; poseLoose(TNT9, x-.5, y, z-.5, brightAt(Math.floor(x),Math.floor(y+.5),Math.floor(z)), 1+h*.3, Math.floor(left/5)%2===0 ? .72 : 0); } }
