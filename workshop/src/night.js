/* ---------- the walking dead, spiders and slimes ----------
   The well-known monsters of old tales. By night and in dark caves they come out by themselves; put down from the inventory they stay. They come up to you, lift their arms and aim at you,
   but nobody can hurt anybody here. A slime that is beaten falls apart into smaller ones. The switch "Monsters" in the menu keeps them away. */
const UNDEAD = new Set(['zombie','husk','drowned','skeleton','stray']), CRAWLERS = new Set(['spider','cave_spider']), BLOBS = new Set(['slime','magma_cube']), FIEND = k => UNDEAD.has(k) || CRAWLERS.has(k) || BLOBS.has(k) || k==='silverfish';
const isNight = () => levels9() && (van.T>13200 && van.T<22600 || clime.storm>.9), monstersOn = () => $('fiends').checked;
const prey = (m, far) => { if(!monstersOn()) return null; let best = null, d = far; for(const f of folkNear()){ const e = Math.hypot(f.x-m.x,(f.y-m.y)*1.5,f.z-m.z); if(e<d){ d = e; best = f; } } return best; };
const eyesOf = f => ({x:f.x, y:f.y+1.5, z:f.z});

Object.assign(GOALS, {
  /* after somebody: up to "near" blocks, and there it strikes at the air once a second. No more than three at a time go for the same person */
  stalk:(by, far, near, when) => ({uses:MOVE|LOOK, can(m, all){ if(when && !when(m) || (m.lost = Math.max(0,(m.lost||0)-2))>0) return false; const f = prey(m,far); if(!f || !sees(m,eyesOf(f)) || all.filter(q => q!==m && q.after && Math.hypot(q.after.x-f.x,q.after.z-f.z)<1).length>2) return false; m.after = f; return true; }, start(m){ m.pace = by; m.unseen = 0; m.ram = 1; },
    stay(m){ const f = m.after = prey(m,far*1.3); if(!f || when && !when(m)) return false; m.unseen = sees(m,eyesOf(f)) ? 0 : m.unseen+1; return m.unseen<60; },
    tick(m){ const f = m.after; if(!f) return; m.eye = eyesOf(f); const d = Math.hypot(f.x-m.x,f.z-m.z); if(d<near && Math.abs(f.y-m.y)<(bodyOf(m).climbs ? 1.6 : 2.5) && (m.ground || !bodyOf(m).climbs)){ m.way = null; if(d<near*.55){ const s = awayFrom(m,f,3,2); if(s) goThere(m,s); } m.strikes = (m.strikes||0)+1; m.croak = m.strikes%20<7 ? 1 : 0; } else { m.croak = 0; if(!m.way || m.clock%10===0) goThere(m,f); } }, end(m){ m.after = null; m.way = null; m.ram = 0; m.croak = 0; m.lost = 40; }}),
  // with a bow: from a distance, now to the left, now to the right, and it takes aim without ever letting go
  aim:(by, far) => ({uses:MOVE|LOOK, can(m){ const f = prey(m,far); if(!f || !sees(m,eyesOf(f))) return false; m.after = f; return true; }, start(m){ m.pace = by; m.side = chance(.5) ? 1 : -1; m.unseen = 0; m.draws = 0; }, stay(m){ const f = m.after = prey(m,far*1.2); if(!f) return false; m.unseen = sees(m,eyesOf(f)) ? 0 : m.unseen+1; return m.unseen<60; },
    tick(m){ const f = m.after; if(!f) return; m.eye = eyesOf(f); m.draws++; m.ram = m.draws%70>22 ? 1 : 0; if(m.clock%12) return; const a = Math.atan2(m.x-f.x,m.z-f.z), d = Math.hypot(m.x-f.x,m.z-f.z); if(chance(.12)) m.side *= -1; const r = d<6 ? d+3 : d>11 ? d-3 : d, b = a+m.side*.35, x = f.x+Math.sin(b)*r, z = f.z+Math.cos(b)*r, X = Math.floor(x), Z = Math.floor(z); let y = Math.floor(m.y+.5)+1; while(y>1 && airy(X,y-1,Z)) y--; if(Math.abs(y-m.y)<2.5) goThere(m,{x:X+.5,y,z:Z+.5}); }, end(m){ m.after = null; m.ram = 0; m.way = null; }}),
});
const byNight = m => !levels9() || van.T>12600 || clime.storm>.9 || (m.y<landTop(m)-4), landTop = m => { let y = H-1; const x = Math.floor(m.x), z = Math.floor(m.z); while(y>0 && !blockAt(x,y,z)) y--; return y; };

/* Slimes and magma cubes: a hop, a pause, the next hop. In the air they stretch, on landing they go flat */
MOVERS.bounce = (p, go, speed, dt) => {
  const b = bulk(p), hot = p.kind==='magma_cube', x0 = p.x, z0 = p.z, was = p.ground; p.squish = (p.squish||0)+((p.want||0)-(p.squish||0))*(1-.5**(dt*20)); p.want = (p.want||0)*(hot ? .9 : .6)**(dt*20);
  const f = p.goal2 = prey(p,14), to = f && sees(p,eyesOf(f)) ? Math.atan2(p.x-f.x,p.z-f.z) : null; if(to===null){ if((p.veer = (p.veer||0)-dt)<=0){ p.veer = dice(2,5); p.heads = dice(-Math.PI,Math.PI); } } else p.heads = Math.hypot(f.x-p.x,f.z-p.z)<1+b*.3 ? to+Math.PI*.6 : to; p.yaw += turnTo(p.yaw,p.heads??p.yaw)*Math.min(1,dt*(p.ground ? 3 : 1)); p.headAt = p.yaw;
  if(p.wet){ p.vy = Math.min(1.8,p.vy+14*dt); p.vx += (-Math.sin(p.yaw)-p.vx)*dt; p.vz += (-Math.cos(p.yaw)-p.vz)*dt; } else p.vy = Math.max(-30,p.vy-20*dt);
  if(p.ground && !p.wet){ const k = Math.max(0,1-dt*12); p.vx *= k; p.vz *= k; p.hopIn = (p.hopIn??dice(.5,1.5))-dt; if(p.hopIn<=0){ const v = 1.7+b*.5; p.vy = 8.4+(hot ? b*1.4 : 0); p.vx = -Math.sin(p.yaw)*v; p.vz = -Math.cos(p.yaw)*v; p.want = 1; p.ground = false; p.hopIn = dice(.5,1.5)*(to!==null ? .4 : 1)*(hot ? 3 : 1); } }
  shift(p,p.vx*dt,p.vy*dt,p.vz*dt); if(p.ground && !was){ p.want = -.5; if(b>1 && p.fell>2.5) puff(1,p,b*2); p.fell = 0; } else if(!p.ground) p.fell = Math.max(p.fell||0,-p.vy); stride(p,Math.hypot(p.x-x0,p.z-z0)/dt,dt);
};
// how far one is squashed, on the other phones: seen from how it goes up and down
function jellied(p, dt){ if(!dt) return; const v = (p.y-(p.ly??p.y))/dt; if(v>2 && !(p.rise>2)) p.want = 1; else if(v>-.6 && p.rise<-2) p.want = -.5; p.rise = v; p.ly = p.y; p.squish = (p.squish||0)+((p.want||0)-(p.squish||0))*(1-.5**(dt*20)); p.want = (p.want||0)*(p.kind==='magma_cube' ? .9 : .6)**(dt*20); }
// a beaten one falls apart into two to four of half the size
function burst(p){ if(!BLOBS.has(p.kind) || !(p.look>0)) return; const n = 2+(Math.random()*3|0), r = bulk(p)*.13; for(let i=0;i<n;i++) addPig(p.x+(i%2-.5)*2*r,p.y+.3,p.z+((i>>1)-.5)*2*r,{kind:p.kind, look:p.look-1, yaw:dice(-3,3), roams:p.roams}); }

const HUNTER = (by, near) => [GOALS.float(), GOALS.stalk(by,22,near), GOALS.stroll(1), GOALS.watch(8), GOALS.glance()];
Object.assign(ANIMALS, {
  zombie:{speed:.23, tall:1.95, half:.3, health:20, fiend:true, goals:HUNTER(1,2)}, husk:{speed:.23, tall:1.95, half:.3, health:20, size:1.0625, shape:'zombie', fiend:true, goals:HUNTER(1,2)},
  drowned:swims({speed:.23, tall:1.95, half:.3, health:20, cruise:2, legs:.95, kid:.5, wobble:0, fiend:true}, [GOALS.stalk(1,18,2), GOALS.roam(1/50), GOALS.seaward(1), GOALS.stroll(1), GOALS.watch(8), GOALS.glance()]),
  skeleton:{speed:.25, tall:1.99, half:.3, health:20, kid:0, fiend:true, goals:[GOALS.float(), GOALS.shun(6,1,1.2,wolves), GOALS.aim(1,16), GOALS.stroll(1), GOALS.watch(8), GOALS.glance()]},
  stray:{speed:.25, tall:1.99, half:.3, health:20, kid:0, shape:'skeleton', fiend:true, goals:[GOALS.float(), GOALS.shun(6,1,1.2,wolves), GOALS.aim(1,16), GOALS.stroll(1), GOALS.watch(8), GOALS.glance()]},
  // spiders go up walls, and are only after you in the dark
  spider:{speed:.3, tall:.9, half:.7, health:16, kid:0, climbs:true, fiend:true, goals:[GOALS.float(), GOALS.stalk(1,16,2.2,byNight), GOALS.stroll(.8), GOALS.watch(8), GOALS.glance()]},
  cave_spider:{speed:.3, tall:.5, half:.35, health:12, kid:0, size:.7, shape:'spider', climbs:true, fiend:true, goals:[GOALS.float(), GOALS.stalk(1,16,1.7,byNight), GOALS.stroll(.8), GOALS.watch(8), GOALS.glance()]},
  slime:{speed:.2, tall:.52, half:.26, health:1, kid:0, squash:true, move:'bounce', fiend:true, goals:[]}, magma_cube:{speed:.2, tall:.52, half:.26, health:1, kid:0, squash:true, glows:true, move:'bounce', fiend:true, goals:[]},
  silverfish:{speed:.25, tall:.3, half:.2, health:8, kid:0, fiend:true, goals:[GOALS.float(), GOALS.shun(5,1.2,1.6,people), GOALS.stroll(1), GOALS.glance()]},
});
LOOKS_OF.slime = LOOKS_OF.magma_cube = (w,r,q) => q*3|0; HOW_MANY.slime = HOW_MANY.magma_cube = 3;

/* ---- when it gets dark ---- once a second, on the phone that leads: somewhere between 20 and 44 blocks away from everybody, on the ground by night or in a cave at any time, where no lamp shines.
   They are not kept in the save, go away at sunrise, and when nobody is near */
let darkWait = 0;
const SURFACE = land => land===10 ? ['zombie','skeleton','spider','slime','slime'] : land===6 ? ['husk','husk','skeleton','spider'] : land===2 ? ['husk','zombie','skeleton','spider'] : land===3 || land===9 ? ['stray','stray','zombie','spider'] : ['zombie','zombie','skeleton','spider'], BELOW = ['zombie','skeleton','cave_spider','silverfish','spider'];
function lampNear(x, y, z){ for(let a=-5;a<6;a++) for(let c=-5;c<6;c++){ const p = chunkAt(x+a,z+c); if(!p?.data) continue; for(let b=-3;b<4;b++){ const q = blockAt(x+a,y+b,z+c); if(q && E.GLOW[q] || isHot(q)) return true; } } for(let cx=Math.floor((x-6)/CS);cx<=Math.floor((x+6)/CS);cx++) for(let cz=Math.floor((z-6)/CS);cz<=Math.floor((z+6)/CS);cz++){ const c = chunks.get(ck(cx,cz)), l = c && c.plants; if(l) for(let i=0;i<l.length;i+=4) if(E.lampOf(l[i+3]) && Math.abs(cx*CS+l[i]-x)<7 && Math.abs(l[i+1]-y)<6 && Math.abs(cz*CS+l[i+2]-z)<7) return true; } return false; }
function nightfall(dt, folk){
  if((darkWait -= dt)>0) return; darkWait = 1; if(world.type!=='hills' && world.type!=='flat') return; const night = isNight(), on = monstersOn(), mine2 = pigs().filter(p => p.roams && !p.dying);
  for(const p of mine2){ const d = Math.min(...folk.map(f => Math.hypot(f.x-p.x,f.z-p.z))); if(!on || d>64 || !night && p.above && chance(.12)){ if(d<40) puff(1,p,8); p.gone = true; } } if(mine2.some(p => p.gone)){ world.pigs = pigs().filter(p => !p.gone); close.of = null; }
  if(!on || mine2.length>=6+4*folk.length || !chance(.4)) return; for(let k=0;k<12;k++) if(comeOut(folk, night)) return;
}
function comeOut(folk, night){                                           // one place is tried; true when somebody came out there
  const f = folk[Math.random()*folk.length|0], a = dice(0,6.283), reach = Math.min(44,simFar()-4), r = dice(Math.min(20,reach*.75),reach), x = Math.floor(f.x+Math.sin(a)*r), z = Math.floor(f.z+Math.cos(a)*r); if(!chunkAt(x,z)?.data || folk.some(q => Math.hypot(q.x-x,q.z-z)<Math.min(18,reach*.7))) return false;
  let top = H-2; while(top>0 && !blockAt(x,top,z)) top--; if(top<2) return false; let y = top+1, list = null, above = false; const b = blockAt(x,top,z), land = landAt(x,z), wet = isWet(b);
  if(night && (wet ? chance(.3) : chance(.8))){ above = true; if(wet){ if(blockAt(x,top-2,z)!==WATER && !isWet(blockAt(x,top-2,z))) return false; y = top-1.5; list = ['drowned']; } else { if(isFluid(b) || /Leaves/.test(NAMES[itemOf(b)]||'')) return false; list = SURFACE(land); } }
  else { if(top<9) return false; y = 3+(Math.random()*(top-8)|0); if(blockAt(x,y,z)) return false; while(y>1 && !blockAt(x,y-1,z)) y--; let roof = y; while(roof<top && !blockAt(x,roof,z)) roof++; if(roof>=top-2 || roof-y<2 || isFluid(blockAt(x,y-1,z)) || !blockAt(x,roof+1,z)) return false; list = BELOW; }
  if(list[0]!=='drowned' && lampNear(x,Math.floor(y),z)) return false; const kind = list[Math.random()*list.length|0], n = kind==='slime' || kind==='drowned' ? 1 : 1+(Math.random()*2.4|0), A = ANIMALS[kind], look = kind==='slime' ? Math.random()*3|0 : 0, s = BLOBS.has(kind) ? 1<<look : 1;
  for(let i=0;i<n;i++){ const X = x+.5+(i ? dice(-2,2) : 0), Z = z+.5+(i ? dice(-2,2) : 0); if(bumps(X,y+.02,Z,A.half*s,A.tall*s) || i && !above && landTop({x:X,z:Z})<y+3) continue; addPig(X,y+.02,Z,{kind, look, yaw:dice(-3,3), roams:true, above, age:chance(.05) && A.kid!==0 ? -PIGGY.grow : 0}); }
  return true;
}
