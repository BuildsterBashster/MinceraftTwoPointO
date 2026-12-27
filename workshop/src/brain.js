/* ---------- the mind that all animals share ----------
   It thinks 20 times a second. Every kind of animal has a list of goals, most urgent first. A goal can need the legs (MOVE), the head (LOOK) or JUMP:
   goals that need different things run side by side, so an animal can stroll and look at you at once; for the same thing the more urgent one wins.
   Once in two thoughts new goals get a chance to begin. A new animal only needs a line in ANIMALS and a body. */
const MOVE = 1, LOOK = 2, JUMP = 4, TICK = .05, PAIRS = {horse:'donkey', donkey:'horse'};                    // these two have little ones together as well: mules
const speedOf = (m, by) => { const s = ANIMALS[m.kind].speed*by; return s*s*.98/.454*20; };             // push against the grip of the ground: .25 comes to 2.7 blocks a second
const apart = (a, b) => Math.hypot(a.x-b.x, a.z-b.z), chance = n => Math.random()<n, bodyOf = m => ANIMALS[m.kind];
const handy = (m, all, far, fit) => { let best = null, d = far; for(const q of all) if(q!==m && (q.kind===m.kind || PAIRS[m.kind]===q.kind) && !q.dying && Math.abs(q.y-m.y)<4 && fit(q)){ const a = apart(q,m); if(a<d){ d = a; best = q; } } return best; };
function sees(m, to){                                                  // no solid block between the eyes
  const a = {x:m.x, y:m.y+bodyOf(m).tall*sizeOf(m)*.85, z:m.z}, d = [to.x-a.x,to.y-a.y,to.z-a.z], n = Math.ceil(Math.hypot(...d)*4);
  for(let i=1;i<n;i++){ const b = blockAt(Math.floor(a.x+d[0]*i/n),Math.floor(a.y+d[1]*i/n),Math.floor(a.z+d[2]*i/n)); if(b && !isFluid(b) && E.FORM[b]!==5) return false; } return true;
}
const you = () => ({x:player.pos.x, y:player.pos.y+eyeHigh(), z:player.pos.z});
const holder = (m, food) => { let best = null, d = 10; for(const f of folkNear()){ const e = Math.hypot(f.x-m.x,f.y-m.y,f.z-m.z); if(e<d && food(f.held)){ d = e; best = f; } } return best; };       // who nearby holds something tasty
const onWay = m => !!m.way || !!m.spot && bodyOf(m).move==='fly';                                   // on foot, or through the air
const toYou = m => playing ? Math.hypot(player.pos.x-m.x, player.pos.y-m.y, player.pos.z-m.z) : 1e9;

const GOALS = {
  float:() => ({uses:JUMP, can:m => m.wet, stay:m => m.wet, tick(m){ m.paddle = chance(.8); }, end(m){ m.paddle = false; }}),
  // hurt: to one random spot after another, for five seconds after the last blow
  panic:by => ({uses:MOVE, can:m => m.sore>0 && !!(goThere(m, spotNear(m,5,4))), start(m){ m.pace = by; }, stay:m => onWay(m)}),
  breed:by => ({uses:MOVE|LOOK, can(m,all){ return m.love>0 && !!(m.mate = handy(m,all,8,q => q.love>0 && !small(q))); }, start(m){ m.pace = by; m.court = 0; },
    stay:m => m.love>0 && !m.mate.dying && !m.mate.gone && m.mate.love>0 && m.court<60, tick(m){ m.eye = faceOf(m.mate); m.court++; if(m.court%5===1) goThere(m,m.mate); if(m.court>=60 && apart(m,m.mate)<3) bear(m,m.mate); }, end(m){ m.mate = null; m.way = null; }}),
  tempt:(by, food) => ({uses:MOVE|LOOK, can:m => m.bored>0 ? false : !!holder(m,food), start(m){ m.pace = by; }, stay:m => !!holder(m,food),
    tick(m){ const f = holder(m,food); if(!f) return; m.eye = {x:f.x, y:f.y+1.6, z:f.z}; if(Math.hypot(f.x-m.x,f.y-m.y,f.z-m.z)<2.5){ m.way = null; if(bodyOf(m).move==='fly') m.spot = null; } else if(!m.way || m.clock%10===0) goThere(m,f); }, end(m){ m.way = null; m.bored = 100; }}),
  parent:by => ({uses:0, takes:MOVE, can(m,all){ return small(m) && !!(m.elder = handy(m,all,8,q => !small(q))) && apart(m,m.elder)>=3; }, start(m){ m.pace = by; }, stay:m => small(m) && !m.elder.gone && !m.elder.dying && apart(m,m.elder)>=3 && apart(m,m.elder)<=16,
    tick(m){ if(!m.way || m.clock%10===0) goThere(m,m.elder); }, end(m){ m.elder = null; m.way = null; }}),
  // about every six seconds, up to ten blocks away, rather onto grass; not when nobody is around
  stroll:by => ({uses:MOVE, can:m => chance(1/60) && [player.pos,...folkNear()].some(f => Math.hypot(f.x-m.x,f.z-m.z)<32) && !!goThere(m, spotNear(m,10,7,true)), start(m){ m.pace = by; }, stay:m => !!m.way, end(m){ m.way = null; }}),
  // head down for two seconds: the coat grows back, and little ones grow faster. The land itself stays as it is
  graze:() => ({uses:MOVE|LOOK|JUMP, can:m => !m.wet && m.ground && chance(small(m) ? 1/25 : 1/500) && [1,29,28].includes(blockAt(Math.floor(m.x),Math.floor(m.y-.5),Math.floor(m.z))), start(m){ m.way = null; m.bite = 40; }, stay:m => m.bite>0,
    tick(m){ if(--m.bite===4){ if(m.shorn){ m.shorn = false; save(); } if(small(m)) m.age = Math.min(0,m.age+60); } }, end(m){ m.bite = 0; }}),
  watch:far => ({uses:LOOK, can:m => chance(.02) && toYou(m)<far && sees(m,you()), start(m){ m.watch = dice(40,80); }, stay:m => m.watch>0 && toYou(m)<far, tick(m){ m.eye = you(); m.watch--; }}),
  glance:() => ({uses:MOVE|LOOK, can:() => chance(.02), start(m){ const a = dice(0,Math.PI*2); m.gaze = [Math.sin(a)*8,Math.cos(a)*8]; m.watch = dice(20,40); }, stay:m => m.watch>0, tick(m){ m.eye = {x:m.x+m.gaze[0], y:m.y+bodyOf(m).tall*.75, z:m.z+m.gaze[1]}; m.watch--; }}),
};
const ANIMALS = {
  pig:{speed:.25, tall:.9, half:.45, health:10, goals:[GOALS.float(), GOALS.panic(1.25), GOALS.breed(1), GOALS.tempt(1.2, id => id===CARROT || id===STICK), GOALS.parent(1.1), GOALS.stroll(1), GOALS.watch(6), GOALS.glance()]},
  sheep:{speed:.23, tall:1.3, half:.45, health:8, goals:[GOALS.float(), GOALS.panic(1.25), GOALS.breed(1), GOALS.tempt(1.1, id => id===WHEAT), GOALS.parent(1.1), GOALS.graze(), GOALS.stroll(1), GOALS.watch(6), GOALS.glance()]},
};
const faceOf = q => ({x:q.x, y:q.y+bodyOf(q).tall*sizeOf(q)*.8, z:q.z});

function mind(m, all){                                                 // one thought
  const list = bodyOf(m).goals, on = m.doing || (m.doing = new Set()); m.clock = (m.clock|0)+1; m.eye = null; if(m.bored>0) m.bored--; if(m.sore>0) m.sore--;
  const needs = g => g.uses|(g.takes||0), quit = g => { on.delete(g); g.end?.(m); };
  for(const g of [...on]) if(!g.stay(m,all)) quit(g);
  if(m.clock%2===0) list.forEach((g,i) => {
    if(on.has(g)) return; const rivals = [...on].filter(q => needs(q)&needs(g)); if(rivals.some(q => list.indexOf(q)<i) || !g.can(m,all)) return;
    const way = m.way; rivals.forEach(quit); m.way = needs(g)&MOVE ? way : m.way || way; on.add(g); g.start?.(m); });
  for(const g of list) if(on.has(g)) g.tick?.(m,all);
}
function calmDown(m){ for(const g of m.doing||[]) g.end?.(m); m.doing = new Set(); m.way = null; m.eye = null; }

/* ---- finding a way ----
   A* over the cells one can stand in: up one block, down three. Each kind of ground has its own extra cost: water and what lies beside it, or beside lava or a cactus, 8.
   Lava and cactus themselves are closed. At most 256 cells are looked at, and nothing farther than 16 blocks. */
const CACTUS = 45, airy = (x,y,z) => !blockAt(x,y,z);
function stand(x,y,z,high=1){ for(let h=y+1;h>=y-3;h--){ if(!airy(x,h,z)) continue; const b = blockAt(x,h-1,z); if(isHot(b)||b===CACTUS||E.SHAPE[b]===2) return -1; if(b){ for(let k=1;k<high;k++) if(!airy(x,h+k,z)) return -1; return h; } } return -1; }
// something wider than a block goes along the lines between them, two blocks at once: on the highest of the four, and none of them deep down
function standWide(x,y,z,high){ let top = -1, low = 999; for(let a=0;a<2;a++) for(let b=0;b<2;b++){ const h = stand(x+a,y,z+b,1); if(h<0) return -1; top = Math.max(top,h); low = Math.min(low,h); } if(top-low>1) return -1; for(let a=0;a<2;a++) for(let b=0;b<2;b++) for(let k=0;k<high;k++) if(!airy(x+a,top+k,z+b)) return -1; return top; }
function costOf(x,y,z){ if(isWet(blockAt(x,y-1,z))) return 8; for(let a=-1;a<2;a++) for(let b=-1;b<2;b++) if(a||b){ const k = blockAt(x+a,y,z+b), u = blockAt(x+a,y-1,z+b); if(isHot(k)||isHot(u)||k===CACTUS||isWet(u)) return 8; } return 0; }
function wayTo(p, tx, tz, most=256){
  const body = bodyOf(p), wide = body.half*sizeOf(p)>.5, mid = wide ? 1 : .5, high = Math.ceil(body.tall*sizeOf(p)-.02), on = wide ? standWide : stand; if(wide){ tx -= .5; tz -= .5; }
  const sx = wide ? Math.round(p.x)-1 : Math.floor(p.x), sy = Math.floor(p.y+.4), sz = wide ? Math.round(p.z)-1 : Math.floor(p.z), id = (x,y,z) => (x-sx+40)+(z-sz+40)*81+y*6561, open = [], got = new Map(), gap = (x,z) => Math.hypot(x+.5-tx,z+.5-tz), first = {x:sx,y:sy,z:sz,g:0,f:gap(sx,sz),d:gap(sx,sz),from:null};
  open.push(first); got.set(id(sx,sy,sz),first); let best = first, n = 0;
  while(open.length && n++<most){
    let k = 0; for(let i=1;i<open.length;i++) if(open[i].f<open[k].f) k = i; const c = open[k]; open[k] = open[open.length-1]; open.pop(); c.shut = true; if(c.d<best.d) best = c; if(c.d<.8) break;
    const flat = [false,false,false,false];
    for(let i=0;i<8;i++){ const [a,b] = AROUND[i], x = c.x+a, z = c.z+b; if(i>3 && !(flat[i-4] && flat[(i-3)%4]) || Math.hypot(x-sx,z-sz)>16) continue;
      const y = c.y>0 ? on(x,c.y,z,high) : -1; if(y<0 || y>c.y && !airy(c.x,c.y+1,c.z)) continue; if(i<4) flat[i] = y===c.y; else if(y!==c.y) continue;
      const g = c.g+Math.hypot(a,b,y-c.y)+costOf(x,y,z), key = id(x,y,z), old = got.get(key); if(old && (old.shut || old.g<=g)) continue;
      if(old){ old.g = g; old.f = g+old.d; old.from = c; continue; } const d = gap(x,z), q = {x,y,z,g,d,f:g+d,from:c}; got.set(key,q); open.push(q); }
  }
  const out = []; for(let c=best;c.from;c=c.from) out.unshift(c); return out;
}
const AROUND = [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
function goThere(m, to){ if(!to) return null; const kin = bodyOf(m); if(kin.move==='fly' && !(kin.lands && m.ground && Math.hypot(to.x-m.x,to.z-m.z)<6 && Math.abs(to.y-m.y)<1.5)) return m.perch>0 ? null : wingTo(m,to); const swims = m.wet && bodyOf(m).cruise, spot = () => { m.spot = {x:to.x, y:to.y+.1, z:to.z}; m.swimFor = 5; };
  if(swims && isWet(blockAt(Math.floor(to.x),Math.floor(to.y+.1),Math.floor(to.z)))){ m.way = null; spot(); return m.way; }                                    // in the water: straight towards it
  if(kin.climbs && (Math.abs(to.y-m.y)>1.2 || chance(.2))){ m.way = [{x:to.x,y:to.y,z:to.z}]; m.late = 0; return m.way; }                     // straight up the wall
  const w = wayTo(m,to.x,to.z); if(swims && !w.length) spot(); m.way = w.length ? w : null; m.late = 0; return m.way; }
function spotNear(m, far, high, grass){                                // ten random spots, the best of them: dry land, and grass above all
  let best = null, worth = -1; for(let i=0;i<10;i++){ const x = Math.floor(m.x)+Math.round(dice(-far,far)), z = Math.floor(m.z)+Math.round(dice(-far,far)); let y = Math.floor(m.y+.4)+Math.round(dice(-high,high)); if(y<1 || y>=H) continue;
    while(y>1 && airy(x,y-1,z)) y--; while(y<H-1 && !airy(x,y,z)) y++; const b = blockAt(x,y-1,z); if(!b || isFluid(b) || b===CACTUS) continue; const w = (b===1 || b===29 ? 10 : 1)*(grass ? 1 : .1)+(grass ? 0 : Math.random()); if(w>worth){ worth = w; best = {x:x+.5,y,z:z+.5}; } }
  return best;
}

/* ---- legs and neck ---- */
function follow(m, dt){                                                // along the way; back comes the direction to go
  if(!m.way) return null; let c = m.way[0]; const reach = bodyOf(m).half*sizeOf(m)*.6;
  const mid = bodyOf(m).half*sizeOf(m)>.5 ? 1 : .5; while(c && Math.abs(c.x+mid-m.x)<reach+.1 && Math.abs(c.z+mid-m.z)<reach+.1 && Math.abs(c.y-m.y)<1.2){ m.way.shift(); m.late = 0; c = m.way[0]; }
  if(!c || (m.late += dt)>Math.max(1.2, 4.5/speedOf(m,m.pace||1))){ m.way = null; return null; }        // three times as long as it should take: give up
  return [c.x+mid-m.x, c.z+mid-m.z];
}
const NECK = 75*RAD;
function face(m, moving, dt){                                          // the head turns ten degrees a tick at most; the body comes after it when standing
  if(m.headAt===undefined) m.headAt = m.yaw; let to = m.yaw, tilt = 0;
  if(m.eye){ const a = m.eye.x-m.x, b = m.eye.z-m.z; to = Math.atan2(-a,-b); tilt = Math.atan2(m.eye.y-(m.y+bodyOf(m).tall*sizeOf(m)*.8), Math.hypot(a,b)); }
  const d = turnTo(m.headAt,to), was = m.headAt; m.headAt += Math.sign(d)*Math.min(Math.abs(d),200*RAD*dt); const t = tilt-m.headPitch; m.headPitch += Math.sign(t)*Math.min(Math.abs(t),300*RAD*dt); m.headPitch = Math.max(-.7,Math.min(.7,m.headPitch));
  let off = turnTo(m.yaw,m.headAt);
  if(moving){ m.calm = 0; if(Math.abs(off)>NECK) m.headAt = m.yaw+Math.sign(off)*NECK; }
  else { if(Math.abs(turnTo(was,m.headAt))>.03) m.calm = 0; else m.calm = (m.calm||0)+dt;
    const limit = m.calm>.5 ? NECK*Math.max(0,1-(m.calm-.5)*2) : NECK; if(Math.abs(off)>limit) m.yaw += off-Math.sign(off)*limit; }        // half a second of looking one way, and the body lines up
  m.headYaw = turnTo(m.yaw,m.headAt);
}
