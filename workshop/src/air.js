/* ---------- in the air: bees, parrots, bats ----------
   They fly from one spot to the next, straight through the air and softly. A bee looks for a flower, circles over it until it is full of pollen, and carries that to a nest if there is one.
   Parrots go from treetop to treetop, walk about on the ground, and once they are yours they come along and sit down on your shoulder. Bats hang from the ceilings of caves until somebody comes near. */
const BLOOMS = kindsOfFood(...['Dandelion','Poppy','Blue Orchid','Allium','Azure Bluet','Red Tulip','Orange Tulip','White Tulip','Pink Tulip','Oxeye Daisy','Cornflower','Lily of the Valley','Lilac','Rose Bush','Peony','Sunflower','Torchflower','Wildflowers','Pink Petals'].filter(n => number(n)!==undefined));
const BLOSSOM = new Set(); for(let id=1;id<MORE_THINGS;id++) if(isPlant(id) && BLOOMS(itemOf(id))) BLOSSOM.add(kindOf(id)); const NESTS = new Set(['Bee Nest','Beehive'].flatMap(n => KIN.get(number(n))||[]));
const openAir = (x,y,z) => !blockAt(Math.floor(x),Math.floor(y),Math.floor(z));
function freeLine(m, to, from=m){ const dx = to.x-from.x, dy = to.y-from.y, dz = to.z-from.z, n = Math.ceil(Math.hypot(dx,dy,dz)/.45), h = bodyOf(m).tall*sizeOf(m); for(let i=1;i<=n;i++){ const x = from.x+dx*i/n, y = from.y+dy*i/n, z = from.z+dz*i/n; if(y>H-2 || y<1 || !openAir(x,y+.1,z) || !openAir(x,y+h,z)) return false; } return true; }
// where to fly first to get there: straight on, or else up and then over (the rest of the way waits in m.then)
function wayUp(m, to){ m.then = null; if(freeLine(m,to)) return to; for(const [k,up] of [[.12,1.2],[.4,2.6],[.1,5]]){ const over = {x:m.x+(to.x-m.x)*k, y:Math.max(m.y,to.y)+up, z:m.z+(to.z-m.z)*k}; if(freeLine(m,over) && freeLine(m,to,over)){ m.then = to; return over; } } return null; }
const groundUnder = (x, y, z) => { let k = Math.min(H-1,Math.floor(y)); while(k>0 && !blockAt(x,k-1,z)) k--; return k; };          // the first free height over whatever is below
// a spot in the air that can be reached in a straight line, so far away and so high over the ground. from: away from there; perch: rather on top of a tree
function airSpot(m, far, low, high, from, perch){
  if(!from && m.kind==='bee'){ const c = m.hearth || (m.hearth = {x:m.x,z:m.z}); if(Math.hypot(m.x-c.x,m.z-c.z)>14) from = {x:2*m.x-c.x, z:2*m.z-c.z}; }          // bees keep to their meadow
  for(let i=0;i<(perch ? 26 : 14);i++){ const a = from ? Math.atan2(m.x-from.x,m.z-from.z)+dice(-.9,.9) : dice(0,6.283), r = from ? dice(far*.5,far) : Math.sqrt(Math.random())*far, x = m.x+Math.sin(a)*r, z = m.z+Math.cos(a)*r, X = Math.floor(x), Z = Math.floor(z); if(!chunkAt(x,z)?.data) continue;
    const g = groundUnder(X, m.y+5, Z), b = blockAt(X,g-1,Z); if(isFluid(b) && perch) continue; const tree = b && (/Leaves|Log|Wood/.test(NAMES[itemOf(b)]||'')); if(perch && i<18 && !tree) continue; const y = g+(perch ? .02 : dice(low,high)); if(Math.abs(y-m.y)>9) continue; const first = wayUp(m,{x:X+.5, y:y+.1, z:Z+.5}); if(first) return first; } return null;
}
function wingTo(m, to){                                                   // straight there, or first up and over
  const t = {x:to.x, y:to.y+(bodyOf(m).lands ? .1 : .7), z:to.z}; m.way = null; m.flyFor = 6; m.spot = wayUp(m,t) || airSpot(m,5,1,4); return !!m.spot;
}
function flowerNear(m, far){
  let best = null, d = far; for(let cx=Math.floor((m.x-far)/CS);cx<=Math.floor((m.x+far)/CS);cx++) for(let cz=Math.floor((m.z-far)/CS);cz<=Math.floor((m.z+far)/CS);cz++){ const c = chunks.get(ck(cx,cz)), l = c && c.plants; if(!l) continue;
    for(let i=0;i<l.length;i+=4) if(BLOSSOM.has(l[i+3]&8191)){ const x = cx*CS+l[i]+.5, y = l[i+1], z = cz*CS+l[i+2]+.5, e = Math.hypot(x-m.x,(y-m.y)*1.5,z-m.z); if(e<d && (d===far || chance(.5))){ d = e; best = {x,y,z}; } } } return best;
}
function nestNear(m, far){                                               // nests are always put down by somebody, so only what was built has to be searched
  let best = null, d = far; for(let cx=Math.floor((m.x-far)/CS);cx<=Math.floor((m.x+far)/CS);cx++) for(let cz=Math.floor((m.z-far)/CS);cz<=Math.floor((m.z+far)/CS);cz++) for(const [k,id] of edits.get(ck(cx,cz))||[]) if(NESTS.has(id)){ const [x,y,z] = k.split(',').map(Number), e = Math.hypot(x+.5-m.x,y+.5-m.y,z+.5-m.z); if(e<d){ d = e; best = {x:x+.5,y,z:z+.5}; } } return best;
}
const stillBlooms = f => { const p = plantAt(Math.floor(f.x),f.y,Math.floor(f.z)); return !!p && BLOSSOM.has(p.kind); };
/* ---- a bird on the shoulder ---- of you, or of a friend. m.perch: 1 on the right one, 2 on the left. Your head may turn a good way before the shoulders follow, so you can look at it */
const trunk = {yaw:0, at:-1, x:0, z:0};
function trunkNow(){ if(!vr) return trunk.yaw = yawOf(headQ); const now = performance.now(); if(now===trunk.at) return trunk.yaw; const dt = Math.min(.2,(now-trunk.at)/1000), h = yawOf(headQ), off = turnTo(trunk.yaw,h), most = 60*RAD, went = Math.hypot(player.pos.x-trunk.x,player.pos.z-trunk.z); if(now-trunk.at>1500) trunk.yaw = h; else if(Math.abs(off)>most) trunk.yaw += off-Math.sign(off)*most; else if(went>.02) trunk.yaw += off*Math.min(1,dt*3); trunk.at = now; trunk.x = player.pos.x; trunk.z = player.pos.z; return trunk.yaw; }
const isMe = f => !!f && f.x===player.pos.x && f.z===player.pos.z, shoulder = (f, side) => { const yaw = isMe(f) ? trunkNow() : f.body||0, s = side===1 ? .43 : -.43, low = isMe(f) ? player.low : f.low||0; return {x:f.x+Math.cos(yaw)*s-Math.sin(yaw)*-.04, y:f.y+1.37-.6*low, z:f.z-Math.sin(yaw)*s-Math.cos(yaw)*-.04, yaw}; };
function perchOn(p, f, dt){ const s = shoulder(f,p.perch); p.x = s.x; p.y = s.y; p.z = s.z; p.ox = undefined; p.span = 0; p.vx = p.vy = p.vz = 0; p.yaw = s.yaw; p.ground = true; p.tip = 0; p.spot = p.then = p.way = null; flutter(p,dt); stride(p,0,dt); }
const restless = f => isMe(f) ? player.vy<-5 || player.wet : isWet(blockAt(Math.floor(f.x),Math.floor(f.y+.4),Math.floor(f.z)));
const nearestPerson = p => { let best = null, d = 2.4; for(const f of [player.pos, ...net.mates.values()]){ const e = Math.hypot(f.x-p.x,f.y+1.3-p.y,f.z-p.z); if(e<d){ d = e; best = f; } } return best; };

Object.assign(GOALS, {
  amble:by => ({...GOALS.stroll(by), can:m => m.ground && chance(1/50) && !!goThere(m, spotNear(m,4,1,true))}),                       // a few steps on foot
  waft:(odds, far, low, high, perch) => ({uses:MOVE, can:m => !m.perch && chance(odds) && !!(m.spot = airSpot(m,far,low,high,null,perch && chance(.8))), start(m){ m.pace = 1; m.flyFor = 9; m.way = null; }, stay:m => !!m.spot, end(m){ m.spot = m.then = null; }}),
  // over a flower for ten seconds, in small circles, and then it is full of pollen
  gather:() => ({uses:MOVE|LOOK, can(m){ if(m.puff || small(m) || m.wet || !chance(1/110)) return false; m.flower = flowerNear(m,9); return !!m.flower; }, start(m){ m.pace = .8; m.buzz = 200; m.away = 160; }, stay:m => m.buzz>0 && m.away>0 && !(m.sore>0) && !!m.flower && stillBlooms(m.flower),
    tick(m){ const f = m.flower, near = Math.hypot(f.x-m.x,f.z-m.z)<.8 && Math.abs(f.y+.8-m.y)<.7; m.eye = {x:f.x, y:f.y+.4, z:f.z}; if(!near){ m.away--; if(m.clock%10===0) wingTo(m,{x:f.x,y:f.y+.05,z:f.z}); return; } m.buzz--; m.away = 160; if(!m.spot || m.clock%14===0){ m.spot = {x:f.x+dice(-.28,.28), y:f.y+.62+dice(0,.35), z:f.z+dice(-.28,.28)}; m.then = null; m.flyFor = 2; m.pace = .35; } if(m.buzz===0){ m.puff = 1; m.full = 1800; puff(1,m,5); } }, end(m){ m.flower = null; m.spot = null; m.pace = 1; }}),
  // with pollen: to the nest, a while in front of it, and it is delivered. Without a nest it is used up in time
  deliver:() => ({uses:MOVE, can(m){ if(!m.puff) return false; if((m.full = (m.full||1800)-2)<=0){ m.puff = 0; return false; } if(!chance(1/60)) return false; m.nest = nestNear(m,20); return !!m.nest; }, start(m){ m.pace = 1; m.buzz = 60; m.away = 240; }, stay:m => m.puff>0 && m.away>0 && !(m.sore>0), tick(m){ const n = m.nest; if(Math.hypot(n.x-m.x,n.y+.3-m.y,n.z-m.z)>1.5){ m.away--; if(m.clock%10===0) wingTo(m,{x:n.x+Math.sign(m.x-n.x)*.95,y:n.y-.4,z:n.z}); return; } m.eye = {x:n.x,y:n.y+.5,z:n.z}; if(--m.buzz<=0){ m.puff = 0; puff(0,m,4); } }, end(m){ m.nest = null; m.spot = null; }}),
  settled:() => ({uses:MOVE|LOOK|JUMP, can:m => m.perch>0, stay:m => m.perch>0, tick(m){ const f = masterOf(m); if(!f || restless(f) || m.sore>0 || chance(1/3000)){ m.perch = 0; m.restless = 160; m.vy = 3.2; m.ground = false; m.spot = airSpot(m,3,1,2.4); m.flyFor = 3; } }}),
  perch:() => ({uses:MOVE|LOOK|JUMP, can(m,all){ if((m.restless = Math.max(0,(m.restless||0)-2))>0 || !m.tame || m.sit || m.perch || small(m) || !chance(1/24)) return false; const f = masterOf(m); if(!f || restless(f) || Math.hypot(f.x-m.x,f.y-m.y,f.z-m.z)>4.5) return false; const there = all.filter(q => q.perch>0 && q!==m && Math.hypot(q.x-f.x,q.z-f.z)<1).map(q => q.perch); m.side = !there.includes(1) ? 1 : !there.includes(2) ? 2 : 0; return m.side>0; }, start(m){ m.tries = 90; m.pace = .9; }, stay:m => !m.perch && --m.tries>0 && !m.sit && !!masterOf(m), tick(m){ const f = masterOf(m), s = shoulder(f,m.side); m.spot = {x:s.x,y:s.y,z:s.z}; m.then = null; m.flyFor = 2; if(Math.hypot(s.x-m.x,s.y-m.y,s.z-m.z)<.55){ m.perch = m.side; m.spot = null; } }, end(m){ if(!m.perch) m.spot = null; }}),
  // bats: upside down under a ceiling until somebody is near, else fluttering about without a plan
  hang:() => ({uses:MOVE|LOOK|JUMP, can:m => !m.wet && !(m.sore>0) && (m.asleep || chance(1/70)) && !people(m,4) && roofed(m), start(m){ m.nap = 1; m.asleep = false; m.spot = null; m.y = Math.floor(m.y+bodyOf(m).tall+.25)-bodyOf(m).tall-.02; m.ox = undefined; m.vx = m.vy = m.vz = 0; }, stay:m => !(m.sore>0) && !people(m,4) && roofed(m), tick(m){ if(chance(1/180)) m.yaw += dice(-2,2); }, end(m){ m.nap = 0; m.vy = -1.5; }}),
});
const roofed = m => { const b = blockAt(Math.floor(m.x),Math.floor(m.y+bodyOf(m).tall+.25),Math.floor(m.z)); return !!b && !isFluid(b) && !isBit(b); };

Object.assign(MOVERS, {
  fly(p, go, speed, dt){
    const a = bodyOf(p), x0 = p.x, y0 = p.y, z0 = p.z; if(p.perch>0){ const f = masterOf(p); if(f) return perchOn(p,f,dt); p.perch = 0; }
    let s = p.spot; if(p.ground && !s && a.lands){ p.tip = 0; return walk(p, p.sit ? null : go, speed, dt); }          // on its feet
    let wx = 0, wy = a.lands ? -1.5 : 0, wz = 0; if(s){ const dx = s.x-p.x, dy = s.y-p.y, dz = s.z-p.z, d = Math.hypot(dx,dy,dz); if(d<(p.pace<.5 ? .08 : .3) || (p.flyFor -= dt)<0){ p.spot = s = p.then && p.flyFor>=0 ? p.then : null; p.then = null; if(s) p.flyFor = 7; } else { const v = a.cruise*(p.pace||1)*Math.min(1,d/1.1+.12)/d; wx = dx*v; wy = dy*v; wz = dz*v; } }
    if(p.wet) wy = Math.max(wy,2.2); const grip = Math.min(1,dt*(a.lands ? 3.4 : 4)); p.vx += (wx-p.vx)*grip; p.vz += (wz-p.vz)*grip; p.vy += (wy-p.vy)*grip; const hit = shift(p,p.vx*dt,p.vy*dt,p.vz*dt); if(hit && s){ p.bumped = (p.bumped||0)+dt; p.vy = Math.max(p.vy,1.6); if(p.bumped>.8){ p.spot = null; p.bumped = 0; } } else p.bumped = 0; if(p.ground && s && s.y>p.y+.2) p.vy = 2;
    const v = Math.hypot(p.vx,p.vz); if(v>.35) p.yaw += turnTo(p.yaw,Math.atan2(-p.vx,-p.vz))*(1-.74**(dt*20)); p.tip = 0; stride(p,Math.hypot(p.x-x0,p.z-z0)/dt,dt);
  },
  // no plan at all: now here, now there, always a little too fast for the corners
  flit(p, go, speed, dt){
    if(p.nap>0){ p.vx = p.vy = p.vz = 0; p.ground = false; return stride(p,0,dt); } const x0 = p.x, z0 = p.z; let s = p.spot; if(!s || chance(dt*.7) || Math.hypot(s.x-p.x,s.y-p.y,s.z-p.z)<1.6){ s = {x:p.x+dice(-7,7), y:p.y+dice(-3,4.4), z:p.z+dice(-7,7)}; p.spot = openAir(s.x,s.y,s.z) && s.y>2 ? s : null; } s = p.spot;
    const grip = 1-.9**(dt*20); if(s){ p.vx += (Math.sign(s.x-p.x)*4.8-p.vx)*grip; p.vy += (Math.sign(s.y-p.y)*2.2-p.vy)*grip; p.vz += (Math.sign(s.z-p.z)*4.8-p.vz)*grip; } else p.vy += (-.6-p.vy)*grip; if(p.wet) p.vy = 3; if(shift(p,p.vx*dt,p.vy*dt,p.vz*dt)) p.spot = null; if(p.ground) p.vy = 3;
    if(Math.hypot(p.vx,p.vz)>.3) p.yaw += turnTo(p.yaw,Math.atan2(-p.vx,-p.vz))*(1-.6**(dt*20)); p.tip = 0; stride(p,Math.hypot(p.x-x0,p.z-z0)/dt,dt);
  },
});
/* cruise: how fast it flies, blocks in a second; lands: its place is on the ground and on branches, the others stay in the air */
Object.assign(ANIMALS, {
  bee:{speed:.3, tall:.6, half:.35, health:10, food:BLOOMS, kid:.5, move:'fly', cruise:2.6, goals:[GOALS.panic(1.8), GOALS.breed(1), GOALS.tempt(1.1,BLOOMS), GOALS.gather(), GOALS.deliver(), GOALS.parent(1.1), GOALS.waft(1/12,8,.9,3.4), GOALS.glance()]},
  parrot:{speed:.2, tall:.9, half:.25, health:6, kid:0, wins:number('Wheat Seeds'), pet:true, move:'fly', cruise:5.2, lands:true, glides:true, head:[1,16,-2], goals:[GOALS.settled(), GOALS.panic(1.4), GOALS.stay(), GOALS.perch(), GOALS.heel(1,5,1.7), GOALS.waft(1/120,12,1,3,true), GOALS.amble(1), GOALS.watch(8), GOALS.glance()]},
  bat:{speed:.2, tall:.9, half:.25, health:6, kid:0, move:'flit', cruise:4, goals:[GOALS.hang()]},
});
WILD[0].push(['bee',4,2,3]); WILD[1].push(['bee',6,2,4]); WILD[4].push(['bee',3,2,3]); WILD[8].push(['bee',6,2,4]); WILD[10].push(['bee',2,2,3]); WILD[5].push(['parrot',12,1,3]); LOOKS_OF.parrot = (w,r,q) => q*5|0; HOW_MANY.parrot = 5;
/* Bats are never on the surface: now and then a cave has a few of them, hanging under its ceiling. The number of such a chunk is a quarter step beside that of the land */
function wildCaves(){
  if(!OUT.includes('bat')) return; for(const [k,c] of chunks){ if(!c.data || c.bats) continue; c.bats = true; if(world.type!=='hills' || herds().has(k+.25)) continue; let s = Math.imul(c.cx,49979687)^Math.imul(c.cz,67867967)^world.seed^0x2b17; const rnd = () => { s = s+0x6D2B79F5|0; let t = Math.imul(s^s>>>15,1|s); t = t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    if(rnd()>.2) continue; let n = 0; const most = 1+(rnd()*4|0); for(let i=0;i<60 && n<most;i++){ const x = c.cx*CS+1+(rnd()*14|0), z = c.cz*CS+1+(rnd()*14|0); let top = H-2; while(top>0 && !blockAt(x,top,z)) top--; if(top<9) continue; const y = 3+(rnd()*(top-9)|0); let roof = y; while(roof<top-3 && !blockAt(x,roof,z)) roof++; if(roof===y || roof-y<2 || blockAt(x,y,z) || !blockAt(x,roof+1,z) || !blockAt(x,roof+2,z) || /Leaves|Log|Wood/.test(NAMES[itemOf(blockAt(x,roof,z))]||'') || !blockAt(x,roof,z) || isFluid(blockAt(x,roof,z)) || isBit(blockAt(x,roof,z))) continue; addPig(x+.5,roof-1,z+.5,{kind:'bat', yaw:rnd()*6.28, asleep:true}); n++; }
    if(n) herds().add(k+.25); }
}
