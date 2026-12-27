/* ---------- bears, pandas and armadillos ----------
   Polar bears live in the snow, mostly one with its cub, and rear up when somebody comes too close to it. Pandas live in the jungle, and every one has a character of its own: some lie about, some
   tumble, some sneeze. Give one bamboo, and it sits down and eats. Armadillos dig about in the warm lands and curl up when something comes at them fast. Nobody gets hurt. */
const SHOOTS = kindsOfFood('Bamboo','Bamboo Shoot'), BUGS = kindsOfFood('Spider Eye');
const CALM = 0, BROWN = 1, LAZY = 2, WORRIED = 3, PLAYFUL = 4, WEAK = 5, GRUMPY = 6;                    // the characters of pandas; each has its own face
/* How the whole panda is turned: [nose up by, lifted by, moved down along its own back], for sitting (upright, legs in front), lying on its back, and a somersault in 1.6 seconds */
const TUMBLE = 1.6, creep = (p, key, to, rate, dt) => { const v = p[key]||0; return p[key] = v<to ? Math.min(to,v+rate*dt) : Math.max(to,v-rate*dt); };
function layOf(p){
  const now = view.time, dt = p.layAt===undefined || now<p.layAt || now-p.layAt>.5 ? 9 : now-p.layAt; p.layAt = now; if(p.ram>0){ if(!p.rolledAt) p.rolledAt = now||.001; } else p.rolledAt = 0;
  const cub = small(p) && ownBody(p), k = cub ? 1 : scaleOf(p), s = creep(p,'sitAmt',p.sit && !(p.nap>0) ? 1 : 0,3.4,dt), l = creep(p,'lieAmt',p.nap>0 ? 1 : 0,3,dt), t = p.rolledAt ? now-p.rolledAt : -1; p.rollAmt = t>=0 && t<TUMBLE ? 1 : 0;
  if(p.rollAmt){ const q = t/TUMBLE*4, i = Math.floor(q), f = Math.min(1,(q-i)*8/7), up = cub ? [0,.45,.58,.5,0] : [0,1,1.6,.8,0]; return [-(i+f)*Math.PI/2, (up[i]+(up[i+1]-up[i])*f)*k, 0]; }
  if(l>0) return [l*Math.PI, (cub ? .58 : 1.3)*l*k, 0]; if(s>0) return [s*Math.PI/2, (cub ? .5 : .8)*s*k, (cub ? .4 : 1)*s*k]; return null;
}
// how fast somebody is coming along; measured ten times a second at most
const strides = new Map();
function hasteOf(f){ const k = f.body===undefined ? 'me' : f, t = performance.now(), s = strides.get(k); if(!s || t-s.t>1500){ strides.set(k,{x:f.x,z:f.z,t,v:0}); return 0; } if(t-s.t>120){ s.v = Math.hypot(f.x-s.x,f.z-s.z)/(t-s.t)*1000; s.x = f.x; s.z = f.z; s.t = t; } return s.v; }
const FIENDS = new Set(['zombie','husk','drowned','skeleton','stray']);
function alarming(m, all){                                               // what makes an armadillo curl up: somebody running or riding towards it, the walking dead, or a blow
  if(m.sore>0) return true; for(const f of folkNear()){ const d = Math.hypot(f.x-m.x,f.z-m.z); if(Math.abs(f.y-m.y)<2.6 && d<9 && !BUGS(f.held)){ const v = hasteOf(f); if(v<40 && (d<4.8 && v>3.2 || d<8 && v>5.4)) return true; } } return all.some(q => FIENDS.has(q.kind) && !q.dying && apart(q,m)<7 && Math.abs(q.y-m.y)<2.6);
}
Object.assign(GOALS, {
  /* curled up as long as there is something to fear, and four seconds more; in between it peeps out. Then half a minute of thinking twenty times a second makes 30 thoughts to open up */
  curl:() => ({uses:MOVE|LOOK|JUMP, can:(m,all) => m.ground && !m.wet && !(m.love>0) && alarming(m,all), start(m){ m.way = null; m.puff = 1; m.balled = 0; m.fearFor = 80; m.peepIn = 60+dice(0,120)|0; m.opens = 0; }, stay:m => m.puff>0 && !m.wet,
    tick(m, all){ m.balled++; m.way = null; if(alarming(m,all)){ m.fearFor = 80; if(m.puff===3) m.puff = 1; } else m.fearFor--; if(m.puff===2 && --m.peeping<=0) m.puff = 1; if(m.puff===1 && m.balled>12 && --m.peepIn<=0 && m.fearFor>55){ m.puff = 2; m.peeping = 50; m.peepIn = 150+dice(0,300)|0; } if(m.fearFor<=0 && m.puff!==3){ m.puff = 3; m.opens = 30; } if(m.puff===3 && --m.opens<=0){ m.puff = 0; m.sore = 0; } }, end(m){ m.puff = 0; }}),
  // a bear with its cub: whoever comes closer than five blocks sees it rise to its full height, for two seconds, again and again
  tower:() => ({uses:MOVE|LOOK, can(m, all){ if(small(m) || m.wet || (m.rests = (m.rests||0)-2)>0) return false; const f = people(m,5) || (m.sore>0 ? people(m,12) : null); if(!f || !(m.sore>0) && !all.some(q => q.kind===m.kind && small(q) && !q.dying && apart(q,m)<12)) return false; m.against = f; return true; }, start(m){ m.way = null; m.rises = 44; }, stay:m => m.rises>0, tick(m){ m.rises--; m.rear = .3; m.eye = {x:m.against.x,y:m.against.y+1.4,z:m.against.z}; }, end(m){ m.rear = 0; m.rests = 70; m.against = null; }}),
  // pandas. sitting down for a meal: when they got bamboo, or found some for themselves
  dine:() => ({uses:MOVE|LOOK|JUMP, can:m => !small(m) && m.ground && !m.wet && !(m.sore>0) && (m.meal>0 || m.sit || chance(m.look===LAZY || m.look===CALM || m.look===BROWN ? 1/700 : 1/1200)), start(m){ m.way = null; m.sit = true; if(!(m.meal>0)) m.meal = dice(160,360); }, stay:m => m.meal>0 && !(m.sore>0) && !m.wet, tick(m){ m.meal--; m.beg = m.meal>12 && m.meal%60>8 ? 1 : 0; }, end(m){ m.meal = 0; m.beg = 0; m.sit = false; }}),
  laze:() => ({uses:MOVE|LOOK|JUMP, can:m => m.look===LAZY && !small(m) && m.ground && !m.wet && !(m.sore>0) && chance(1/260), start(m){ m.way = null; m.nap = dice(200,700); }, stay:m => m.nap>0 && !(m.sore>0) && !m.wet, tick(m){ m.nap--; }, end(m){ m.nap = 0; }}),
  tumble:() => ({uses:MOVE|LOOK|JUMP, can:m => (small(m) || m.look===PLAYFUL) && m.ground && !m.wet && !(m.sore>0) && chance(small(m) ? 1/340 : 1/250) && rollsFree(m), start(m){ m.way = null; m.ram = 1; m.rolls = 32; }, stay:m => m.rolls>0, tick(m){ m.rolls--; const v = m.rolls%8===7 ? small(m) ? 3 : 2 : 0; if(v){ m.vx = -Math.sin(m.yaw)*v; m.vz = -Math.cos(m.yaw)*v; if(m.rolls===31){ m.vy = 4; m.ground = false; } } }, end(m){ m.ram = 0; m.rolls = 0; }}),
  sneeze:() => ({uses:LOOK, can:m => (small(m) || m.look===WEAK) && m.ground && !m.wet && chance(m.look===WEAK ? 1/500 : 1/3000), start(m){ m.croak = 22; }, stay:m => m.croak>0, tick(m, all){ if(--m.croak===4){ puff(1,m,5); for(const q of all) if(q!==m && q.kind==='panda' && !small(q) && q.ground && !q.nap && !(q.meal>0) && apart(q,m)<8){ q.vy = 5; q.ground = false; } } }, end(m){ m.croak = 0; }}),
});
function rollsFree(m){ const x = m.x-Math.sin(m.yaw)*2.2, z = m.z-Math.cos(m.yaw)*2.2, X = Math.floor(x), Z = Math.floor(z), Y = Math.floor(m.y+.3); return airy(X,Y,Z) && airy(X,Y+1,Z) && !airy(X,Y-1,Z) && !isFluid(blockAt(X,Y-1,Z)); }
Object.assign(ANIMALS, {
  polar_bear:{speed:.25, tall:1.4, half:.7, health:30, size:1.2, kid:.5, cubs:true, goals:[GOALS.float(), GOALS.tower(), GOALS.panic(2), GOALS.parent(1.25), GOALS.chase(['fox'],1.25), GOALS.stroll(1), GOALS.watch(6), GOALS.glance()]},
  panda:{speed:.15, tall:1.25, half:.65, health:20, kid:.5, food:SHOOTS, feasts:true, goals:[GOALS.float(), GOALS.panic(2), GOALS.dine(), GOALS.breed(1), GOALS.tempt(1,SHOOTS), GOALS.laze(), GOALS.tumble(), GOALS.sneeze(), GOALS.parent(1.25), GOALS.stroll(1), GOALS.watch(6), GOALS.glance()]},
  armadillo:{speed:.14, tall:.65, half:.35, health:12, kid:.6, food:BUGS, goals:[GOALS.float(), GOALS.curl(), GOALS.panic(2), GOALS.breed(1), GOALS.tempt(1.25,BUGS), GOALS.parent(1.25), GOALS.stroll(1), GOALS.watch(6), GOALS.glance()]},
});
WILD[3].push(['polar_bear',6,1,2]); WILD[5].push(['panda',11,1,2]); WILD[2].push(['armadillo',7,2,3]); WILD[6].push(['armadillo',4,1,3]);
// brown ones are rare, and the other characters are about as frequent as calm ones
LOOKS_OF.panda = (w,r,q) => q<1/40 ? BROWN : q<.42 ? CALM : q<.56 ? LAZY : q<.68 ? WORRIED : q<.82 ? PLAYFUL : q<.93 ? WEAK : GRUMPY; HOW_MANY.panda = 7;
