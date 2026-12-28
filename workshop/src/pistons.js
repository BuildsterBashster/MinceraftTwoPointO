/* ---------- pistons ----------
   A piston that gets power pushes up to twelve blocks one place on, and a sticky one takes the nearest of them back along. Slime and honey take their neighbours with them. What cannot be moved stops it: bedrock, obsidian, chests and other things with
   something in them, signs, pistons that are out. What is loose breaks: plants, torches, dust, doors, beds, lanterns, leaves. While things move, their new cells hold a firm nothing (number 960), and what one
   sees is drawn like an animal, a tenth of a second long. The list of changes has the outcome from the start, so the others get it at once */
const DIR6 = [[0,0,-1],[1,0,0],[0,0,1],[-1,0,0],[0,1,0],[0,-1,0]], PUSHED = 960, SLIDE = 110, kinOf = n => { const id = number(n); return id===undefined ? [] : KIN.get(id)||[id]; }, STICKY9 = number('Sticky Piston'), sliding = [];
const FIRM9 = new Set(['Bedrock','Obsidian','Crying Obsidian','Respawn Anchor','Reinforced Deepslate','End Portal Frame','Lodestone','Spawner','Trial Spawner','Vault','Beacon','Conduit','Enchanting Table','Brewing Stand','Furnace','Lit Furnace','Smoker','Blast Furnace','Campfire','Soul Campfire','Dispenser','Dropper','Hopper','Crafter','Jukebox','Lectern','Chiseled Bookshelf','Beehive','Bee Nest','Bell','Barrel','Ender Chest','Trapped Chest','Chest','Daylight Detector','Decorated Pot','Sculk Sensor','Calibrated Sculk Sensor','Sculk Shrieker','Sculk Catalyst','Creaking Heart','Grindstone'].flatMap(kinOf)); for(const o of KINDS.list) if(/Chest$|Shelf$/.test(NAMES[o.item||o.id]||'')) FIRM9.add(o.id); FIRM9.add(PUSHED);
const LOOSE9 = new Set(['Melon','Pumpkin','Carved Pumpkin',"Jack o'Lantern",'Scaffolding','Cactus','Dragon Egg','Shulker Box','Cake','Moss Carpet','Pale Moss Carpet','Ladder','Lantern','Soul Lantern','Flower Pot'].flatMap(kinOf)), GLAZED9 = new Set(); for(const o of KINDS.list){ const n = NAMES[o.item||o.id]||''; if(o.leafy || o.pot || /Shulker Box$|Lantern$|Candle$|Dripleaf$/.test(n) || /^(button|lever|plate|bed|door|dust|repeat|compare|heap|more|hang|leaf|cling)$/.test(o.way)) LOOSE9.add(o.id); if(/Glazed/.test(n)) GLAZED9.add(o.id); }
for(let i=0;i<64;i++) if(E.LEAFY[i]) LOOSE9.add(i); for(const o of KINDS.list) if(o.way==='piston') PART9[o.id] = 6; else if(o.way==='watch'){ PART9[o.id] = 7; if(o.on) KIND9[o.id] = 6; }
const pistonOf = id => { const i = KIN.get(itemOf(id)).indexOf(id); return {d:i>>1, out:i&1}; }, watchOf = id => { const i = KIN.get(itemOf(id)).indexOf(id); return i>5 ? i-6 : i; };
// what stands there, for a piston: 0 nothing, 1 it can be moved, 2 it stays, 3 it breaks
function shove(x, y, z){ if(y<1 || y>=H || !chunkAt(x,z)?.data || plotOnly() && !onCanvas({x,y,z})) return 2; const p = planted(x,y,z); if(p>=0) return p>31 && SPROUTS[p-32].sign ? 2 : 3; const b = blockAt(x,y,z); if(!b || isFluid(b)) return 0; return FIRM9.has(b) || WAY[b]==='head' || WAY[b]==='piston' && pistonOf(b).out ? 2 : LOOSE9.has(b) ? 3 : 1; }
/* Everything that moves at once: the row before the piston, and what slime and honey pull along: they stick to all that lies beside them, only not to each other. Twelve blocks at the most; null: it does not move.
   The steps are those of Java Edition: a row first, backwards as far as something sticks and forwards until there is room, then the neighbours of every sticky piece */
const SLIME9 = number('Slime Block'), HONEY9 = number('Honey Block'), glue = id => id===SLIME9 ? 1 : id===HONEY9 ? 2 : 0, sticks = (a,b) => { const p = glue(a), q = glue(b); return (p || q) && !(p && q && p!==q); };
function moving9(start, dir, piston, out, open){                          // open: where the head of the piston was, which is on its way back
  const list = [], has = p => list.findIndex(q => q[0]===p[0] && q[1]===p[1] && q[2]===p[2]), go = (p,d,n=1) => [p[0]+d[0]*n,p[1]+d[1]*n,p[2]+d[2]*n], at = p => open && String(p)===open ? 0 : blockAt(...p), stands = p => open && String(p)===open ? 0 : shove(...p), same = (a,b) => a[0]===b[0] && a[1]===b[1] && a[2]===b[2], back = dir.map(v => -v);
  const may = (p, d) => stands(p)===1 && (!GLAZED9.has(at(p)) || same(d,dir)), beside = p => DIR6.every(d => { if(Math.abs(d[0])===Math.abs(dir[0]) && Math.abs(d[1])===Math.abs(dir[1]) && Math.abs(d[2])===Math.abs(dir[2])) return true; const q = go(p,d); return !sticks(at(q),at(p)) || row(q,d); });
  const row = (p, d) => {
    if(!may(p,d) || same(p,piston) || has(p)>=0) return true; let n = 1; if(n+list.length>12) return false; for(let id=at(p);glue(id);n++){ const q = go(p,back,n), was = id; id = at(q); if(!id || !sticks(was,id) || !may(q,back) || same(q,piston)) break; if(n+1+list.length>12) return false; }
    let m = 0; for(let k=n-1;k>=0;k--){ list.push(go(p,back,k)); m++; }
    for(let k=1;;k++){ const q = go(p,dir,k), j = has(q); if(j>=0){ const a = list.slice(0,j), b = list.slice(list.length-m), c = list.slice(j,list.length-m); list.splice(0,list.length,...a,...b,...c); for(let i=0;i<=j+m && i<list.length;i++) if(glue(at(list[i])) && !beside(list[i])) return false; return true; }
      const s = stands(q); if(s===0 || s===3) return true; if(s===2 || same(q,piston) || list.length>=12) return false; list.push(q); m++; } };
  const s0 = shove(...start); if(s0!==1 || GLAZED9.has(at(start)) && !out) return out && s0!==2 ? list : null; if(!row(start,dir)) return null; for(let i=0;i<list.length;i++) if(glue(at(list[i])) && !beside(list[i])) return null; return list;
}
const onSlide = (x,y,z) => sliding.some(s => s.cells.some(c => c.x===x && c.y===y && c.z===z));
function workPiston(x, y, z){
  const id = blockAt(x,y,z); if(PART9[id]!==6 || onSlide(x,y,z)) return; const {d,out} = pistonOf(id), l = KIN.get(itemOf(id)), i = l.indexOf(id), dir = DIR6[d], [a,b,c] = dir, on = pull(x,y,z,false,dir)>0; if(on===!!out) return;
  const cells = [], go = [], put = (p,to,look) => { cells.push({x:p[0],y:p[1],z:p[2],to,look}); }, h = [x+a,y+b,z+c], move = (list, s) => { const to = list.map(p => [p[0]+a*s,p[1]+b*s,p[2]+c*s]), ids = list.map(p => blockAt(...p)), taken = new Set(to.map(String)); to.forEach((p,n) => { put(p,ids[n],PUSHED); go.push({id:ids[n], x:list[n][0], y:list[n][1], z:list[n][2], s}); }); return list.filter(p => !taken.has(String(p))); };
  if(on){ const list = moving9(h,dir,[x,y,z],true); if(!list) return; for(const p of move(list,1)) if(String(p)!==String(h)) put(p,0,0); put(h,l[12+d],PUSHED); go.push({id:l[12+d], x, y, z, s:1}); put([x,y,z],l[i|1],l[i|1]); }
  else { const is = WAY[blockAt(...h)]==='head', list = is && itemOf(id)===STICKY9 ? moving9([x+a*2,y+b*2,z+c*2],dir.map(v => -v),[x,y,z],false,String(h)) : null; if(is){ const free = list ? move(list,-1) : []; if(!cells.some(k => k.x===h[0] && k.y===h[1] && k.z===h[2])) put(h,0,0); for(const p of free) put(p,0,0); go.push({id:l[12+d], x:h[0], y:h[1], z:h[2], s:-1}); } put([x,y,z],l[i&~1],is ? id : l[i&~1]); }
  wires.auto = true; try{ for(const k of cells){ noteChange(k.x,k.y,k.z,k.to); setEdit(k.x,k.y,k.z,k.to); tides.dry.delete(key(k.x,k.y,k.z)); if(blockAt(k.x,k.y,k.z)!==k.look) putBlock(k.x,k.y,k.z,k.look); } } finally { wires.auto = false; } reshape(true); if(!saveTimer) save(); sliding.push({t0:performance.now(), of:edits, dir, cells, go});
}
function slideOn(){                                                      // things arrive, and what follows from it follows then
  if(!sliding.length) return; const now = performance.now();
  for(let i=0;i<sliding.length;i++){ const s = sliding[i]; if(s.of!==edits){ sliding.splice(i--,1); continue; } const t = Math.min(1,(now-s.t0)/SLIDE); if(!lookOnly() && !bodiless()) for(const g of s.go) nudge(g, s.dir, t);
    if(t<1) continue; sliding.splice(i--,1); for(const k of s.cells) if(blockAt(k.x,k.y,k.z)===k.look && k.look!==k.to) putBlock(k.x,k.y,k.z,k.to); reshape(true); const at = s.cells.map(k => [k.x,k.y,k.z]); for(const p of at){ if(!steady) dropOff(...p); wake(...p); } stirWires(at); for(const p of at){ watched(...p); shaken(...p); } }
}
// whoever stands in the way of what moves is pushed along; who stands on top of something that rises goes up with it, and the eyes follow softly
function nudge(g, dir, t){
  const n = dir[1] ? 1 : dir[0] ? 0 : 2, k = 'xyz'[n], up = dir[n]*g.s, lo = [g.x,g.y,g.z]; lo[n] += up*t; const hit = (p, r, tall) => p.x+r>lo[0]+.001 && p.x-r<lo[0]+.999 && p.y+tall>lo[1]+.001 && p.y<lo[1]+.999 && p.z+r>lo[2]+.001 && p.z-r<lo[2]+.999, top = g.y+2;
  const p = player.pos; if(hit(p,BODY[0],BODY[1])){ if(n!==1) p[k] = up>0 ? lo[n]+1+BODY[0]+.002 : lo[n]-BODY[0]-.002; else if(up>0){ player.rise += Math.max(0,top-p.y); p.y = top; player.vy = 0; player.ground = true; } }
  if(!herded()) for(const q of nearby()){ if(q.dying || q.perch>0) continue; const r = bodyOf(q).half*sizeOf(q); if(!hit(q,r,bodyOf(q).tall*sizeOf(q))) continue; if(n!==1) q[k] = up>0 ? lo[n]+1+r+.002 : lo[n]-r-.002; else if(up>0) q.y = top; }
}
// somebody else's piston has put a block where you stand: you step aside, the shortest way that is free
function stepAside(x, y, z){
  const p = player.pos, [R] = BODY; if(lookOnly() || bodiless() || net.mode==='s' && !inGarden() || PASS[blockAt(x,y,z)] || !solid(x,y,z) || !overlaps(p,{x,y,z}) || !overlaps(p)) return; const was = p.clone(), ways = [[0,x+1+R+.002],[0,x-R-.002],[2,z+1+R+.002],[2,z-R-.002],[1,y+1]].map(([n,v]) => ({k:'xyz'[n], v, far:Math.abs(v-p['xyz'[n]])*(n===1 ? 1.3 : 1)})).sort((a,b) => a.far-b.far);
  for(const w of ways){ p[w.k] = w.v; if(!overlaps(p)){ if(w.k==='y'){ player.rise += Math.max(0,w.v-was.y); player.vy = 0; } return; } p.copy(was); }
}
function poseSlides(){
  if(!sliding.length || lookOnly()) return; const now = performance.now(); for(const s of sliding){ const t = Math.min(1,(now-s.t0)/SLIDE); for(const g of s.go) poseLoose(g.id, g.x+s.dir[0]*t*g.s, g.y+s.dir[1]*t*g.s, g.z+s.dir[2]*t*g.s, brightAt(g.x,g.y,g.z)); }
}
const lumAt9 = (x,y,z) => levels9() ? lumAt(x+.5,y+.5,z+.5) : 240;

/* ---------- observers ---------- they look at one place; when something changes there, they give a short push out of their back */
function watched(x, y, z){ for(const [a,b,c] of DIR6){ const i = x-a, j = y-b, k = z-c, id = blockAt(i,j,k); if(PART9[id]!==7) continue; const d = DIR6[watchOf(id)]; if(d[0]===a && d[1]===b && d[2]===c && !KIND9[id]) later(i,j,k,TICK9); } }
