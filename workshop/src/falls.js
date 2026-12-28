/* ---------- what falls ----------
   Sand, gravel, concrete powder, anvils and the dragon's egg stay up only as long as there is something under them. A moment after something has changed beside them they come loose and fall, faster and
   faster, through air, water and grass, and become a block again where they land. If there is no room for one there, on a torch or half a slab, it breaks. Powder that touches water turns hard.
   The rules are those of Java Edition. The phone on which something was changed works it out; on the others one sees it fall, too, and the outcome comes over the line */
const FALLS9 = new Uint8Array(E.N), POWDER9 = new Map(), falling = [], falls = {due:new Map(), last:0, of:null};           // falling: x, z, y (its lower edge), was (a moment ago), v; own: this phone puts it down again
for(const n of ['Sand','Red Sand','Gravel','Suspicious Sand','Suspicious Gravel','Anvil','Chipped Anvil','Damaged Anvil','Dragon Egg']) for(const id of kinOf(n)) FALLS9[id] = 1;
for(const c of ['White','Light Gray','Gray','Black','Brown','Red','Orange','Yellow','Lime','Green','Cyan','Light Blue','Blue','Purple','Magenta','Pink']){ const id = number(c+' Concrete Powder'); FALLS9[id] = 1; POWDER9.set(id,number(c+' Concrete')); }
const SOFT9 = new Set(['Short Grass','Tall Grass','Fern','Large Fern','Dead Bush','Vines','Glow Lichen','Hanging Roots','Crimson Roots','Warped Roots','Nether Sprouts','Seagrass','Tall Seagrass','Leaf Litter','Short Dry Grass','Tall Dry Grass','Bush'].flatMap(kinOf)), SNOW9 = new Set(kinOf('Snow'));
const heavyHere = () => !still && !steady && (world.type==='hills' || world.type==='flat') && !plotOnly() && !lookOnly();
function freeFor(x, y, z){ if(y<0) return true; const p = planted(x,y,z); if(p>=0) return SOFT9.has(plantId(p)); const b = blockAt(x,y,z); return !b || isFluid(b) || SNOW9.has(b); }          // may something fall into this cell?
const wetted = (x,y,z) => [[0,1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]].some(([a,b,c]) => isWet(blockAt(x+a,y+b,z+c)));
function shaken(x, y, z){                                                // something has changed here: what is heavy beside it asks whether it still has a hold
  if(!heavyHere()) return; touched(x,y,z); if(falls.of!==edits){ falls.of = edits; falls.due.clear(); }
  for(const [a,b,c] of [[0,0,0],...SIX]){ const i = x+a, j = y+b, k = z+c, id = blockAt(i,j,k); if(!FALLS9[id]) continue; const hard = POWDER9.has(id) && wetted(i,j,k); if(hard || freeFor(i,j-1,k)){ const n = wireKey(i,j,k); if(!falls.due.has(n)) falls.due.set(n, {x:i, y:j, z:k, at:performance.now()+(hard ? 0 : 100)}); } }
}
// blocks that change by themselves, and all that follows from it
function settle9(list, soft){ inBulk++; try{ changeMany(list); const was = wires.auto; wires.auto = true; try{ for(const [x,y,z] of list){ dropOff(x,y,z); wake(x,y,z); } } finally { wires.auto = was; } stirWires(list.map(p => p.slice(0,3))); } finally { inBulk--; } if(!soft) reshape(true); }          // soft: the new pictures may take a few moments
const fallOf = (id, x, y, z, own) => { const f = {id, x, z, y, was:y, v:0, own, of:edits}; falling.push(f); return f; };
function ghost(x, y, z, id){ if(FALLS9[id] && (world.type==='hills' || world.type==='flat') && !plotOnly() && freeFor(x,y-1,z) && falling.length<200) fallOf(id,x,y,z,false); }                          // somebody else's sand has come loose
function dropNow(f){                                                     // one twentieth of a second. True: it is over
  f.was = f.y; f.v -= .04; const to = f.y+f.v; f.v *= .98; const powder = POWDER9.has(f.id);
  for(let j=Math.ceil(f.y-1e-6)-1;j>=Math.floor(to);j--){
    if(j<0) return true; if(freeFor(f.x,j,f.z) && !(powder && isWet(blockAt(f.x,j,f.z)))) continue; if(!f.own) return true;
    let at = j+1, id = f.id; if(powder && isWet(blockAt(f.x,j,f.z))){ at = j; id = POWDER9.get(id); } else { const b = blockAt(f.x,j,f.z); if(!b || planted(f.x,j,f.z)>=0 || isBit(b) && !shapeAt(b,f.x,j,f.z).some(q => q[4]>=16) || at>=H || !freeFor(f.x,at,f.z)){ for(let i=0;i<4 && sparks.length<60;i++) sparks.push({kind:1, look:0, x:f.x+dice(.1,.9), y:j+dice(.4,1), z:f.z+dice(.1,.9), up:dice(.3,.7), t:dice(.3,.7), s:dice(.14,.24)}); return true; } if(powder && wetted(f.x,at,f.z)) id = POWDER9.get(id); }
    settle9([[f.x,at,f.z,id]]); stepAside(f.x,at,f.z); return true;
  }
  f.y = to; return false;
}
function stepFalls(dt){
  if(falls.of && falls.of!==edits){ falls.of = null; falls.due.clear(); } if(!falls.due.size && !falling.length) return; const now = performance.now();
  if(falls.due.size && !lookOnly() && !busy()){ let n = 0; for(const [k,q] of falls.due){ if(q.at>now) continue; if(++n>40) break; falls.due.delete(k); const id = blockAt(q.x,q.y,q.z); if(!FALLS9[id]) continue; if(POWDER9.has(id) && wetted(q.x,q.y,q.z)){ settle9([[q.x,q.y,q.z,POWDER9.get(id)]]); continue; }
    if(!freeFor(q.x,q.y-1,q.z)) continue; settle9([[q.x,q.y,q.z,0]]); fallOf(id,q.x,q.y,q.z,true); } }
  falls.last += Math.min(dt,.25); while(falls.last>=.05){ falls.last -= .05; for(let i=0;i<falling.length;i++) if(falling[i].of!==edits || dropNow(falling[i])) falling.splice(i--,1); }
}
/* One block that is not in the grid just now: on a piston's way, or falling. x, y, z: its lower corner; grown: how large; white: how much it glares */
function poseLoose(id, x, y, z, light, grown=1, white=0){
  const name = 'mv'+id; if(!BODIES[name]) BODIES[name] = looseMesh(id, E.shape(id, () => 0), [8,8,8]); if(!skinned(name,id)) return;
  POSE.fill(0); POSE[0] = x+.5-view.x; POSE[1] = y+.5-view.y; POSE[2] = z+.5-view.z; POSE[3] = grown; POSE[15] = -white; POSE[16] = levels9() ? light : 1; POSE[17] = POSE[19] = 1; layer(name,name,'head',PLAIN);
}
function poseFalls(){ if(!falling.length || lookOnly()) return; const e = falls.last/.05; for(const f of falling){ const y = f.was+(f.y-f.was)*e, c = Math.floor(y+.5); poseLoose(f.id, f.x, y, f.z, brightAt(f.x,c,f.z)); } }
const brightAt = (x, y, z) => levels9() ? [[0,0,0],...SIX].map(([a,b,c]) => lumAt9(x+a,y+b,z+c)).reduce((a,v) => Math.max(a>>4,v>>4)*16+Math.max(a&15,v&15), 0) : 1;
