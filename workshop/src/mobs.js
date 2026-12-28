/* ---------- pigs: what they do ----------
   They live in the world itself (world.pigs), so they are saved with it and wait while you are in AR or in a statue. From the most to the least urgent:
   stay afloat, run when hurt, find a mate, follow food, stay with a parent, wander and look about. How they decide is in brain.js, shared by all animals. */
const PIGGY = {ride:2.42, grow:1200, rest:300};
/* The simulation distance, in chunks: within it animals think and move, behind it they stand as they are and cost nothing. Auto: two chunks, three when the phone has time to spare */
const simFar = () => (SIM_STEPS[$('sim').value] || (level<3 && fps>=full*.9 ? 3 : 2))*CS+4;
const sparks = [];
const pigs = () => world.pigs || (world.pigs = []), herds = () => world.herds || (world.herds = new Set());
const dice = (a,b=0) => a+Math.random()*(b-a), turnTo = (a,b) => { const d = (b-a)%(Math.PI*2); return d>Math.PI ? d-Math.PI*2 : d<-Math.PI ? d+Math.PI*2 : d; };
const EGGS = Object.fromEntries(OUT.map(k => [eggOf(k),k])); let flock = 0;
let riding = null, letGo = false, hand = null;                        // hand: what somebody else holds, while their wish is carried out here

const healthOf = (kind, look) => kind==='slime' || kind==='magma_cube' ? 4**(look|0) : ANIMALS[kind].health;
function newPig(x,y,z,o={}){
  return {kind:'pig', x, y, z, yaw:dice(-Math.PI,Math.PI), hp:healthOf(o.kind||'pig',o.look), age:0, rest:0, look:0, saddle:false, shorn:false, ...o,
    vx:0, vy:0, vz:0, ground:false, wet:false, hurt:0, sore:0, bored:0, love:0, dying:0, headYaw:0, headPitch:0, swing:0, stride:0, way:null, pace:1, late:0, eye:null, clock:Math.random()*20|0, bite:0, head:0, wait:0, boost:0, boostFor:0};
}
const small = p => p.age<0, bulk = p => p.kind==='slime' || p.kind==='magma_cube' ? 1<<(p.look|0) : 1, sizeOf = p => small(p) ? bodyOf(p).kid||.5 : bulk(p), scaleOf = p => small(p) ? bodyOf(p).small||bodyOf(p).kid||.5 : bulk(p);       // for bumping into things, and for the picture
function pigLook(c){                                                     // which skin suits the land of this chunk
  if(!c || !c.data) return 0; let cold = 0, warm = 0; for(let i=0;i<c.data.length;i+=3){ const b = c.data[i]; if(b===9||b===29||b>=30&&b<=32||b===13||b===14||b===56) cold++; else if(b===15||b===16||b>=20&&b<=26) warm++; }
  return Math.max(cold,warm)<40 ? 0 : cold>warm ? 2 : 1;
}
function addPig(x,y,z,o){ close.wait = 0; const p = newPig(x,y,z,{look:lookFor(o && o.kind || 'pig',chunkAt(x,z),Math.random()), gift:giftOf(o && o.kind), ...o}); pigs().push(p); if(close.of===world.pigs) close.list.push(p); return p; }

/* wild herds: a few chunks have one, always the same ones in the same world; each appears once */
let herdWait = 0, petWait = 0;
function wildHerds(){
  for(const [k,c] of chunks){
    if(!c.data || c.pigs) continue; c.pigs = true;
    let s = Math.imul(c.cx,73856093)^Math.imul(c.cz,19349663)^world.seed; const rnd = () => { s = s+0x6D2B79F5|0; let t = Math.imul(s^s>>>15,1|s); t = t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    const roll = rnd(); let kind = roll<.07 ? 'pig' : roll>.92 ? 'sheep' : '', most = 4; if(herds().has(k)) continue; if(!kind){ const w = roll<.23 && wildKind(c,rnd); if(!w) continue; kind = w.kind; most = w.n; }
    let n = 0; const same = rnd(); for(let i=0;i<(kind==='panda' || kind==='polar_bear' ? 18 : most*3+2) && n<most;i++){
      const x = c.cx*CS+1+(rnd()*14|0), z = c.cz*CS+1+(rnd()*14|0); let y = H-2; while(y>0 && !blockAt(x,y,z)) y--; if(kind==='panda') while(y>0 && (!blockAt(x,y,z) || /Leaves/.test(NAMES[itemOf(blockAt(x,y,z))]||''))) y--;       // under the trees
      if(!homely(blockAt(x,y,z),kind) || y>H-4 || bumps(x+.5,y+1.01,z+.5,ANIMALS[kind].half,ANIMALS[kind].tall)) continue; addPig(x+.5,y+1,z+.5,{kind, look:lookFor(kind,c,kind==='sheep' ? rnd() : same,rnd()), yaw:rnd()*6.28, age:rnd()<.05 || n>0 && ANIMALS[kind].cubs ? -PIGGY.grow : 0}); n++; }
    if(n) herds().add(k);
  }
}
// the same for the water, once for every stretch of it: its number is half a step beside that of the land
function wildWaters(){
  for(const [k,c] of chunks){
    if(!c.data || c.fish) continue; c.fish = true; if(world.type!=='hills' || herds().has(k+.5)) continue; let s = Math.imul(c.cx,83492791)^Math.imul(c.cz,29986577)^world.seed^0x51ab; const rnd = () => { s = s+0x6D2B79F5|0; let t = Math.imul(s^s>>>15,1|s); t = t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    if(rnd()>.24) continue; const w = waterKind(c,rnd); if(!w) continue; let n = 0; const same = rnd(); for(let i=0;i<w.n*4 && n<w.n;i++){ const x = w.x+rnd()*6-3, z = w.z+rnd()*6-3, y = w.low+1.2+rnd()*Math.max(.1,w.top-w.low-2.2); if(!isWet(blockAt(Math.floor(x),Math.floor(y),Math.floor(z))) || !isWet(blockAt(Math.floor(x),Math.floor(y+.8),Math.floor(z))) || bumps(x,y,z,ANIMALS[w.kind].half+.05,ANIMALS[w.kind].tall)) continue; addPig(x,y,z,{kind:w.kind, look:lookFor(w.kind,c,same,rnd()), yaw:rnd()*6.28, wet:true}); n++; }
    if(n) herds().add(k+.5);
  }
}

const HARDY = new Set([3,7,9,20,21,22,23,24,25,26,31,33,34,35,47,50]), homely = (b, kind) => kind==='polar_bear' ? b===9 || b>28 && b<33 : kind==='panda' ? b===1 || b===28 : kind==='parrot' && /Leaves|Log/.test(NAMES[itemOf(b)]||'') ? true : kind==='turtle' ? b===7 : b===1 || kind!=='pig' && kind!=='sheep' && (b===29 || ['rabbit','camel','goat','llama','donkey','armadillo'].includes(kind) && HARDY.has(b));                  // grass, or snow on it; some also live on sand, rock and snow

/* moving through the blocks */
const bumps = (x,y,z,r,h) => inTheWay(x-r,y,z-r,x+r,y+h,z+r);
function shift(p, dx, dy, dz){
  const r = bodyOf(p).half*sizeOf(p)-.02, h = bodyOf(p).tall*sizeOf(p)-.02; let hit = false; const inside = bumps(p.x,p.y,p.z,r,h);       // one that got shut in may walk out
  const up = p.steps||.5626, low = (x,z) => { if(!p.ground || bumps(x,p.y+up,z,r,h)) return false; const g = groundFor(x-r,p.y,z-r,x+r,p.y+h,z+r,p.y+up); if(g>p.y) p.y = g; return true; };          // up a slab or a stair
  if(dx){ if(!inside && bumps(p.x+dx,p.y,p.z,r,h) && !low(p.x+dx,p.z)) hit = true; else p.x += dx; } if(dz){ if(!inside && bumps(p.x,p.y,p.z+dz,r,h) && !low(p.x,p.z+dz)) hit = true; else p.z += dz; }
  p.ground = false; if(p.sails && dy<0 && !bumps(p.x,p.y+dy,p.z,r,h)===false) p.sails = false; const y = p.y; p.y += dy; if(inside && dy<0){ const k = Math.floor(y); if(p.y<k && bumps(p.x,p.y,p.z,r,k-p.y-.01)){ p.y = k; p.vy = 0; p.ground = true; } }        // but nobody sinks through the ground
  if(bumps(p.x,p.y,p.z,r,h) && !inside){ if(dy<0){ const g = groundFor(p.x-r,p.y,p.z-r,p.x+r,p.y+h,p.z+r,y); p.y = g<0 ? y : g; p.ground = true; if(p.vy<-12.5 && !bodyOf(p).glides) harm(p, Math.ceil((p.vy*p.vy/40)-3)); } else p.y = y; p.vy = 0; }
  if(p.y<0){ p.y = 0; p.vy = 0; p.ground = true; }
  return hit;
}

function harm(p, n, from){
  if(bodyOf(p).cart){ if(!from || p.gone) return false; if(p===riding) getOff(); hopOut(p); puff(1,p,7); p.gone = true; world.pigs = pigs().filter(q => q!==p); close.of = null; return true; }
  if(p.hurt>0 || p.dying) return false; p.hp -= n; p.hurt = .5; p.sore = 100; p.love = 0;
  if(from){ const a = p.x-from.x, b = p.z-from.z, l = Math.hypot(a,b)||1; p.vx = a/l*5; p.vz = b/l*5; if(p.ground) p.vy = 5; }
  if(p.hp<=0){ p.dying = .001; if(riding===p) getOff(); } return true;
}
function puff(kind, p, n){ for(let i=0;i<n && sparks.length<60;i++) sparks.push({kind, look:p.look, x:p.x+dice(-.5,.5)*sizeOf(p), y:p.y+dice(.3,1.2)*sizeOf(p), z:p.z+dice(-.5,.5)*sizeOf(p), up:kind===2 ? dice(-.9,-.2) : dice(.3,.7), t:dice(.7,1.1), s:kind ? dice(.2,.34) : dice(.18,.26)}); }

/* two in love for three seconds: a little one */
function bear(p, q){ p.love = q.love = 0; p.rest = q.rest = PIGGY.rest; const kind = p.kind===q.kind ? p.kind : 'mule', one = chance(.5) ? p : q, look = kind==='mule' ? 0 : kind==='horse' ? (chance(1/9) ? Math.random()*7|0 : one.look&7)|(chance(.2) ? Math.random()*5|0 : (chance(.5) ? p : q).look>>3)<<3 : one.look, mix = s => Math.max(0,Math.min(63,Math.round(((p.gift>>s&63)+(q.gift>>s&63)+bent())/3))); addPig((p.x+q.x)/2,Math.max(p.y,q.y),(p.z+q.z)/2,{kind, age:-PIGGY.grow, look, ...(kind==='horse' ? {gift:mix(6)<<6|mix(0)} : {})}); puff(0,p,7); save(); }

/* one pig, one moment */
function live(p, dt, all){
  if(bodyOf(p).cart) return (bodyOf(p).boat ? rowBoat : rollCart)(p,dt);
  p.hurt = Math.max(0,p.hurt-dt); if(p.age<0 && !bodyOf(p).fiend) p.age = Math.min(0,p.age+dt); p.rest = Math.max(0,p.rest-dt);
  if(p.dying){ p.dying += dt; p.vy -= 20*dt; p.vx *= .9; p.vz *= .9; shift(p,p.vx*dt,Math.max(-.4,p.vy*dt),p.vz*dt); if(p.dying>1.1){ puff(1,p,10); p.gone = true; burst(p); } return; }
  const inBlock = blockAt(Math.floor(p.x),Math.floor(p.y+(bodyOf(p).move==='swim' || bodyOf(p).move==='jet' ? .15 : .35)*sizeOf(p)),Math.floor(p.z)); p.wet = isWet(inBlock); if(p.wet) p.sails = false; else if(p.soaked && p.ground && p.kind==='wolf') p.shake = 1.8; p.soaked = p.wet; if(p.shake>0 && (p.shake -= dt)<1.4 && chance(dt*14)) puff(1,p,1); if(p.rear>0) p.rear -= dt; if(isHot(inBlock) && p.kind!=='magma_cube') harm(p,4); if(p.dying) return;
  if(p.love>0){ p.love -= dt; if(chance(dt*1.6)) puff(0,p,1); }
  if(p.inside && insideCart(p,dt)) return; if(riding===p) return ridden(p, dt);
  for(p.wait += dt; p.wait>=TICK; p.wait -= TICK) mind(p, all); if(p.kind==='camel') kneelTime(p,dt);
  const go = p.kind==='camel' && (p.sit || p.poseT<RISE) ? null : follow(p, dt), a = bodyOf(p); (MOVERS[a.move] || walk)(p, go, speedOf(p,p.pace), dt); if(a.glides) flutter(p,dt); face(p, !!go, dt);
}
function walk(p, go, speed, dt){
  if(p.wet) speed *= .5; const l = go ? Math.hypot(go[0],go[1])||1 : 1, grip = p.sails && !p.ground ? 0 : Math.min(1,dt*(p.ground ? 10 : 3)), x0 = p.x, z0 = p.z;
  p.vx += ((go ? go[0]/l*speed : 0)-p.vx)*grip; p.vz += ((go ? go[1]/l*speed : 0)-p.vz)*grip;
  if(go){ const d = turnTo(p.yaw,Math.atan2(-go[0],-go[1])); p.yaw += d*(1-.7**(dt*20)); }
  if(p.wet) p.vy = Math.min(1.6, p.vy+(p.paddle===false ? 6 : 14)*dt); else p.vy = Math.max(bodyOf(p).glides ? -2.3 : -30,p.vy-20*dt); const flow = p.wet && carry(p,p,1,0,dt), held = p.ground, hit = shift(p, (p.vx+(flow ? flow[0] : 0))*dt, p.vy*dt, (p.vz+(flow ? flow[1] : 0))*dt);
  if(go && hit && (held || p.wet)) p.vy = p.wet ? 5.5 : 7; if(go && hit && bodyOf(p).climbs && !p.wet) p.vy = Math.max(p.vy,4);
  stride(p, Math.hypot(p.x-x0,p.z-z0)/dt, dt);
}
function flutter(p, dt){ p.flap = Math.max(0,Math.min(1,(p.flap||0)+(p.ground || p.wet ? -6 : 24)*dt)); }                                   // wings: beating in the air, folded on the ground
// what the others do not send, but what follows from what they do
function shadowMoves(p, dt){ const a = bodyOf(p); p.perch = p.kind==='parrot' ? p.puff|0 : 0; if(p.perch){ const f = nearestPerson(p); if(f) return perchOn(p,f,dt); } if(p.kind==='camel') kneelTime(p,dt); if(a.move==='bounce') jellied(p,dt); if(a.move==='swim' || a.move==='jet' || a.move==='fly'){ p.wet = isWet(blockAt(Math.floor(p.x),Math.floor(p.y+.15),Math.floor(p.z))); p.flop = a.move==='swim' && !p.wet && !a.legs && !p.sails; if(a.move==='jet'){ p.beat = (p.beat||0)+dt*2.6; p.arms = p.beat%6.28<Math.PI ? Math.sin((p.beat%6.28/Math.PI)**2*Math.PI)*.785 : 0; const h = Math.hypot(p.x-p.lx,p.z-p.lz), v = p.y-p.ly; if(h+Math.abs(v)>.002) p.tip = (p.tip||0)+(-Math.atan2(h,v)-(p.tip||0))*Math.min(1,dt*2); } else if(p.wet || p.sails) lean(p,p.x-p.lx,p.y-p.ly,p.z-p.lz,dt); else p.tip = 0; p.lx = p.x; p.ly = p.y; p.lz = p.z; } if(p.rear>0) p.rear -= dt; if(a.glides) flutter(p,dt); if(a.move==='hop'){ if(p.perk>0) p.perk = Math.max(.1,p.perk-dt*20); if(!p.ground && !p.wet && !(p.leap>0)) p.leap = .001; if(p.leap>0 && (p.leap += dt*2)>=1) p.leap = 0; } }
function stride(p, v, dt){ const to = Math.min(1,v/20*4*sizeOf(p)**-.5); p.swing += (to-p.swing)*(1-.6**(dt*20)); p.stride += p.swing*dt*20/sizeOf(p)**.7; }        // the legs keep time with the ground covered

/* riding: with a saddle on it you can sit on a pig, and a carrot on a stick makes it go where you look */
function ridden(p, dt){
  if(bodyOf(p).cart) return (bodyOf(p).boat ? rowBoat : rollCart)(p,dt);
  if(mountable(p) && p.kind!=='pig') return canter(p,dt);
  const lead = held()===STICK && playing; let v = 0;
  if(lead){ if(p.boost>0){ p.boost -= dt; v = PIGGY.ride*(1+1.15*Math.sin(Math.PI*Math.max(0,p.boost)/p.boostFor)); } else v = PIGGY.ride; const to = yawOf(headQ); p.yaw += turnTo(p.yaw,to)*Math.min(1,dt*6); p.way = null; }
  else { p.pace = 1; if(!p.way && chance(dt/6)) goThere(p, spotNear(p,10,7,true)); }
  const go = lead ? [-Math.sin(p.yaw),-Math.cos(p.yaw)] : follow(p,dt); walk(p, go, lead ? v : speedOf(p,1), dt); p.headYaw *= .9; p.headPitch *= .9; p.headAt = p.yaw+p.headYaw;
  if(p.wet && isWet(blockAt(Math.floor(p.x),Math.floor(p.y+1.1),Math.floor(p.z)))) getOff();
}
function getOn(p){ riding = p; letGo = false; walking = false; player.vy = 0; const lies = p.sit && p.kind==='camel' && p.saddle; calmDown(p); p.sit = lies; const a = bodyOf(p); tell(a.boat ? (p.kick ? 'It rows where you look. Look down to stop. ' : vr ? 'Push forwards: it rows where you look. ' : 'Forwards rows, left and right turn. ')+OFF() : a.cart ? (p.kick ? 'Off you go, the way you look. ' : 'Push forwards to roll. ')+OFF() : p.kind==='pig' ? (held()===STICK ? 'It goes where you look. ' : 'Hold a carrot on a stick to steer. ')+OFF() : a.tames && !p.tame ? 'Hold on! It does not know you yet' : a.steer && p.saddle ? (p.kind==='camel' ? 'Hold jump, then let go: a dash. ' : 'Hold jump, then let go: a leap. ')+OFF() : a.steer ? 'It needs a saddle to go where you want. '+OFF() : 'It goes where it likes. '+OFF(), 4500); buzz(); }
const OFF = () => vr && !padOn ? 'Look down and tap to get off' : padOn ? 'Circle to get off' : riding && riding.kind!=='pig' ? 'Tap Get off to get off' : 'Jump to get off';
function getOff(){
  const p = riding || behind.boat; if(!p) return; riding = behind.boat = null; player.vy = 0; if(herded()){ p.path = []; p.left = performance.now()+2500; }              // it waits here until the phone that leads the animals knows
  if(bodyOf(p).boat && stepAshore(p)) return;
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[0,0]]) for(const up of [.02,1.02]){ const c = Math.cos(p.yaw), s = Math.sin(p.yaw), to = new V3(p.x+(a*c+b*s)*1.1, p.y+up, p.z+(-a*s+b*c)*1.1); if(!overlaps(to) && (a||b||up>1 || true)){ player.pos.copy(to); return; } }
  player.pos.set(p.x,p.y+1,p.z);
}
function rideAlong(jump, dt, mx=0, mz=0){                                            // called instead of walking
  const p = riding, cart = bodyOf(p).cart; if(p.gone || p.dying || !pigs().includes(p)){ if(cart) getOff(); riding = null; return false; }
  if(cart){ rein.x = mx; rein.z = mz; if(!jump) letGo = true; else if(letGo){ getOff(); return false; } inSeat(p); return true; }
  if(p.kind==='pig'){ if(!jump) letGo = true; else if(letGo){ getOff(); return false; } } else { rein.x = mx; rein.z = mz; if(!jump) letGo = true; rein.jump = jump && letGo; }
  const y = p.y+seatOf(p); player.pos.x = p.x; player.pos.z = p.z; player.pos.y += (y-player.pos.y)*Math.min(1,dt*12); if(Math.abs(y-player.pos.y)>1.5) player.pos.y = y; player.vy = 0; return true;
}

/* what your hands do to one */
function pigAlong(o, d, max){                                            // the first pig a look meets
  let hit = null; for(const p of nearby()){ if(p.dying || p===riding || p.perch>0 && Math.abs(p.x-o.x)+Math.abs(p.z-o.z)<1 || Math.abs(p.x-o.x)>max+1 || Math.abs(p.z-o.z)>max+1) continue; const r = bodyOf(p).half*sizeOf(p)+.06, t = meets(o,d,{x:p.x,y:p.y,z:p.z},[-r,0,-r,r,bodyOf(p).tall*sizeOf(p)+.06,r]); if(t!==null && t<=max && (!hit || t<hit.dist)) hit = {pig:p, dist:t}; } return hit;
}
function aim(o, d, max){
  const t = cast(o,d,max), p = pigAlong(o,d,Math.min(max,6)); if(!p || t && t.hit && t.dist<p.dist) return t;
  return {hit:null, place:null, plant:null, wet:null, dist:p.dist, pig:p.pig};
}
function usePig(p){                                                      // "place" on a pig
  if(bodyOf(p).cart) return useCart(p); const id = hand===null ? held() : hand, done = () => { buzz(); save(); };
  if(!acting && (p.saddle || mountable(p)) && (p.led || p.taken) && id!==SHEARS && EGGS[id]!==p.kind && !bodyOf(p).food?.(id)) return tell('Somebody is riding it');
  if(herded() && !(p.kind==='sheep' && !id) && !((p.saddle || mountable(p)) && ![SHEARS,SADDLE].includes(id) && !bodyOf(p).food?.(id) && !bodyOf(p).love?.(id) && !EGGS[id])) return askLead('use', p, id);
  if(EGGS[id]===p.kind && !small(p) && bodyOf(p).kid!==0){ addPig(p.x+.1,p.y,p.z+.1,{kind:p.kind, age:-PIGGY.grow, look:p.look}); return done(); }
  const eats = bodyOf(p), loves = eats.love;
  if(eats.wins===id && !p.tame && !small(p)){ if(chance(1/3)){ p.tame = true; p.sit = !!eats.pet; p.of = acting ? actor : ''; p.way = null; puff(0,p,8); done(); return acting || tell(eats.pet ? 'Yours now! It comes along. Tap it with empty hands, and it sits or gets up' : 'It trusts you now, and stops running away', 4500); } puff(1,p,6); return done(); }
  if(eats.food?.(id) || loves?.(id)){
    if(eats.feasts && !small(p) && !(p.meal>0)) p.meal = 140;                // a panda sits down with it at once
    if(small(p)){ p.age = Math.min(0,p.age*.9); puff(0,p,2); return done(); }
    if(eats.tames && !(p.tame && loves?.(id))){ p.hp = Math.min(eats.health,p.hp+2); if(!p.tame) p.temper = Math.min(100,(p.temper||0)+(loves?.(id) ? 5 : 3)); puff(0,p,2); done(); return p.tame ? 0 : tell('It likes that, and you a little more', 1800); }
    if(p.kind==='mule') return tell('Mules have no little ones');
    if(p.rest>0) return tell('It has just had a little one. Give it a few minutes', 2400); if(p.love>0) return; p.love = 30; p.hp = Math.min(bodyOf(p).health,p.hp+2); puff(0,p,6); return done();
  }
  if(id===SHEARS){                                                       // off comes the coat, or the saddle
    if(p.kind==='sheep' && !p.shorn && !small(p)){ p.shorn = true; puff(2,p,9); return done(); } if(p.saddle){ p.saddle = false; return done(); } return;
  }
  if(eats.pet && p.tame && !EGGS[id] && id!==SADDLE && id!==SHEARS){ p.sit = !p.sit; p.way = null; return done(); }
  if(p.kind==='sheep' && !id && !p.counted){ p.counted = true; const n = ++flock; return tell(n+' sheep'+(n<3 ? '…' : n<10 ? '… yawn' : n===10 ? '… time to sleep' : '… zzz'), 2600); }       // with an empty hand you can count them
  const a = bodyOf(p); if(id===SADDLE && !a.saddles) return tell('Saddles are not made for this one'); if(id===SADDLE && a.tames && !p.tame) return tell('It does not know you yet. Sit on it with empty hands first', 3200);
  if(id===SADDLE && !p.saddle){ if(small(p)) return tell('It is too small for a saddle'); p.saddle = true; return done(); }
  if(p.kind==='pig' ? p.saddle && !riding && !acting : mountable(p) && !riding && !acting) getOn(p);
}
// some things are also seeds: what grows out of them, and whether it needs a field
const plantOf = n => MORE_PLANTS+SPROUTS.findIndex(o => o.name===n), sproutOf0 = c => MORE_PLANTS+SPROUTS.findIndex(o => o.crop===c && o.age===0), GROWS = Object.fromEntries([[WEED,plantOf('Seagrass')],[BERRIES,sproutOf0('berries')],[BAMBOO,plantOf('Bamboo Shoot')],[SEEDS,sproutOf0('wheat'),1],[CARROT,sproutOf0('carrots'),1],[POTATO,sproutOf0('potatoes'),1],[BEETSEEDS,sproutOf0('beetroots'),1],[MELONSEEDS,sproutOf0('melon_stem'),1],[PUMPKINSEEDS,sproutOf0('pumpkin_stem'),1],[TORCHSEEDS,sproutOf0('torchflower'),1],[PITCHERPOD,sproutOf0('pitcher'),1]].map(([id,plant,field]) => [id,{plant, field}])), FIELDS = new Set([number('Farmland'),number('Moist Farmland')]);
function sow(id){
  const q = target && target.plant, stalk = plantOf('Bamboo Stalk'), kind = q ? plantId(q.kind) : 0; if(id===BAMBOO && q && (kind===stalk || kind===plantOf('Bamboo Shoot'))){ let y = q.y; if(kind!==stalk) changeBlock(q.x,y,q.z,stalk); while(planted(q.x,y,q.z)===kindOf(stalk)) y++; if(y<H && !blockAt(q.x,y,q.z) && planted(q.x,y,q.z)<0) changeBlock(q.x,y,q.z,stalk); return buzz(); }           // a shoot grows into a stalk, and that upwards
  const g = GROWS[id], c = g && spot(g.plant); if(!c) return; if(g.field && !FIELDS.has(blockAt(c.x,c.y-1,c.z))) return tell('This grows on farmland'); changeBlock(c.x,c.y,c.z,g.plant); buzz();
}
function useThing(id){                                                   // things that are not blocks; true if it was one
  if(id===STICK && riding){ if(riding.boost<=0){ riding.boost = riding.boostFor = dice(7,20); tell('Faster!', 1200); buzz(); } return true; }
  if(id>=BUCKET && id<=FULL_LAVA) return useBucket(id); if(id===FLINT){ strikeFire(); return true; } if(id===BONEMEAL){ boneMeal(); return true; } if(id>=HOE && id<=AXE){ useTool(id); return true; } if(id===MINECART){ putCart(); return true; } if(id>=BOAT && id<BOAT+10){ putBoat(id); return true; }
  if(!isUse(id)) return false; if(GROWS[id]){ sow(id); return true; } const c = EGGS[id] && target && target.place; if(!c || c.y>=H) return true;
  if(blockAt(c.x,c.y,c.z)){ return true; } if(herded()){ askLead('egg',{x:c.x+.5,y:c.y+.01,z:c.z+.5},id); return true; } addPig(c.x+.5,c.y+.01,c.z+.5,{kind:EGGS[id], ...(chance(.05) && ANIMALS[EGGS[id]].kid!==0 ? {age:-PIGGY.grow} : {})}); buzz(); save(); return true;
}
function hitPig(p){ if(herded()) return askLead('hit',p,0); if(harm(p,1,player.pos)){ buzz(); save(); } }
const pigIn = c => nearby().some(p => { if(p.perch>0 || Math.abs(p.x-c.x)>3 || Math.abs(p.z-c.z)>3) return false; const r = bodyOf(p).half*sizeOf(p); return !p.dying && p.x+r>c.x && p.x-r<c.x+1 && p.z+r>c.z && p.z-r<c.z+1 && p.y+bodyOf(p).tall*sizeOf(p)>c.y && p.y<c.y+1; });

/* all of them, however many there are.
   Only those within 80 blocks of a player are looked at, a list made anew four times a second. Close to you they move in every picture, farther away 20 times a second,
   and the drawing fills in between. Should even that take too long, then the rest wait for the next picture: they live a little slower, the game does not. */
const close = {list:[], of:null, wait:0, turn:0, live:0, all:[]}, nearby = () => close.of===world.pigs ? close.list : pigs();
function lookNear(folk, dt){
  if((close.wait -= dt)>0 && close.of===world.pigs) return close.list; close.wait = .25; close.of = pigs();
  return close.list = pigs().length<40 ? pigs().slice() : pigs().filter(p => folk.some(f => Math.abs(p.x-f.x)<80 && Math.abs(p.z-f.z)<80));
}
let herdDue = 0;
function stepPigs(dt){                                                   // 60 to 100 times a second is enough, however fast the screen is; only the one you sit on moves with every picture
  herdDue += dt; if(!riding && herdDue<.0105 || !dt) return; dt = Math.min(.066,herdDue); herdDue = 0;
  if(!dt || lookOnly() || world.type==='statue' || world.type==='title' || inGarden()) return; if(busy()) return; if(herded()) return shadowPigs(dt); const folk = [player.pos,...(net.on ? net.mates.values() : [])];
  if((herdWait -= dt)<=0){ herdWait = 1; wildHerds(); wildWaters(); wildCaves(); }
  nightfall(dt, folk);
  if((petWait -= dt)<=0){ petWait = 1; for(const p of pigs()) if(p.tame && !p.sit && p!==riding && bodyOf(p).pet && !p.dying){ const f = masterOf(p); if(f && Math.hypot(f.x-p.x,f.z-p.z)>26) beside(p,f); } }        // a pet that was left far behind, where nothing moves any more, is with you again
  const had = close.wait>dt && close.of===world.pigs, far = simFar(), all = had ? close.all : close.all = lookNear(folk, dt).filter(p => { if(p.gone) return false; let d = 1e9; for(const me of folk) d = Math.min(d,(p.x-me.x)**2+(p.z-me.z)**2); p.far = d; if(d>far*far && p!==riding) return false; const c = chunkAt(p.x,p.z); return c && c.data; }); if(had) close.wait -= dt; close.live = all.length;
  const t0 = performance.now(), n = all.length; let k = 0; const late = () => (++k&3)===0 && performance.now()-t0>2.5;
  for(let i=0;i<n;i++){ const p = all[i]; p.due = Math.min(.066,(p.due||0)+dt); if(p.led){ p.due = 0; if(!carried(p,dt)) p.led = null; } }
  const alive = (p, d) => { p.ox = p.x; p.oy = p.y; p.oz = p.z; p.span = d; p.due = 0; live(p,d,all); };
  for(const p of all) if(p===riding ? p.due>0 : p.far<196 && p.due>=.0155){ if(late()) break; alive(p,p.due); p.span = 0; }                   // close to you 60 times a second, a little farther off 30 times, then 20
  for(let i=0;i<n;i++){ const p = all[(i+close.turn)%n]; if(p.due<(p.far<400 ? .032 : TICK)) continue; if(late()){ close.turn = (i+close.turn)%n; break; } alive(p,p.due); }
  keepApart(all, dt); if(all.some(p => p.gone)){ world.pigs = pigs().filter(p => !p.gone); close.list = close.list.filter(p => !p.gone); close.all = all.filter(p => !p.gone); close.of = world.pigs; save(); }
  sparkle(dt);
}
function sparkle(dt){ for(let i=sparks.length-1;i>=0;i--){ const s = sparks[i]; s.y += s.up*dt; s.t -= dt; if(s.t<=0) sparks.splice(i,1); } }
// nobody stands inside anybody else: neighbours are found in a grid, the pushes are added up, and each animal is moved once
const gridOf = (all, wide) => { const cells = new Map(); for(const p of all){ if(p.dying || p.inside || bodyOf(p).cart) continue; const k = (Math.floor(p.x/wide)+32768)*65536+Math.floor(p.z/wide)+32768, c = cells.get(k); if(c) c.push(p); else cells.set(k,[p]); } return cells; };
const roomOf2 = p => bodyOf(p).half*sizeOf(p);
function keepApart(all, dt){
  const push = (p, q, room) => { const o = q || player.pos; if(Math.abs(o.y-p.y)>.9) return; let a = p.x-o.x, b = p.z-o.z; if(Math.abs(a)>=room || Math.abs(b)>=room) return; let d = Math.hypot(a,b); if(d>=room) return; if(d<.01){ a = .01; b = .007; d = .0122; }
    const f = Math.min(room-d,.5)*dt*4/d; p.px = (p.px||0)+a*f; p.pz = (p.pz||0)+b*f; if(q){ q.px = (q.px||0)-a*f; q.pz = (q.pz||0)-b*f; } };
  const cells = gridOf(all, 2); for(const [k,here] of cells){ for(let i=0;i<here.length;i++) for(let j=i+1;j<here.length;j++) push(here[i],here[j],roomOf2(here[i])+roomOf2(here[j]));
    for(const w of [65536,1,65537,65535]){ const next = cells.get(k+w); if(next) for(const p of here) for(const q of next) push(p,q,roomOf2(p)+roomOf2(q)); } }
  for(const p of all){ if(p.dying || p.inside || bodyOf(p).cart) continue; if(p.perch>0 || p.nap>0 && p.kind==='bat'){ p.px = p.pz = 0; continue; } if(playing && p!==riding) push(p,null,bodyOf(p).half*sizeOf(p)+.3); if(!p.px && !p.pz) continue; const l = Math.max(1,Math.hypot(p.px,p.pz)/(dt*2.5)), a = p.px/l, b = p.pz/l; p.px = p.pz = 0; if(p===riding) continue;
    const {y, ground, vy} = p; shift(p,a,0,b); if(p.ox!==undefined){ p.ox += a; p.oz += b; } p.y = y; p.ground = ground; p.vy = vy; }
}

/* in a save: place, direction, health, age, skin, saddle, rest */
const round = v => Math.round(v*100)/100, packPigs = () => pigs().filter(p => !p.dying && !p.roams).map(p => [round(p.x),round(p.y),round(p.z),round(p.yaw),p.hp,Math.round(p.age),p.look,p.saddle ? 1 : 0,Math.round(p.rest),kindNumber(p.kind),p.shorn ? 1 : 0,p.tame ? 1 : 0,p.gift|0]);
function unpackPigs(data){
  riding = null; sparks.length = 0; world.pigs = []; world.herds = new Set(Array.isArray(data.herds) ? data.herds.filter(Number.isFinite) : []);
  if(Array.isArray(data.pigs)) for(const q of data.pigs) if(Array.isArray(q) && q.length>8 && q.every(Number.isFinite) && q[1]>=-1 && q[1]<=H+30){ const kind = KIND_LIST[q[9]||0], a = ANIMALS[kind]; if(!a) continue;
    world.pigs.push(newPig(q[0],q[1],q[2],{kind, shorn:kind==='sheep' && !!q[10], yaw:q[3], hp:Math.max(1,Math.min(healthOf(kind,q[6]),q[4])), age:Math.max(-PIGGY.grow,Math.min(0,q[5])), look:goodLook(kind,q[6]) ? q[6]|0 : 0, saddle:!!q[7] && !!a.saddles, tame:!!q[11], gift:q[12]&4095, rest:Math.max(0,Math.min(PIGGY.rest,q[8]))})); }
}
