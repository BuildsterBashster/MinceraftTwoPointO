/* ---------- the other animals ----------
   What each of them is like. speed, health and size are those of Java Edition: half is half its width, tall its height, size how much the model is scaled. kid: how big a little one is;
   head: how much bigger its head is, and where it sits (height, depth). food: what it follows and what makes two of them fall in love. The order of the goals is the order of urgency.
   Shapes are in bodies.js, skins in hides.js, movements in beasts.js. */
const kindsOfFood = (...names) => { const s = new Set(names.map(n => typeof n==='string' ? number(n) : n)); return id => s.has(id); }, CLOVER = kindsOfFood('Wheat'), GRAIN = kindsOfFood('Wheat Seeds'), ROOTS = kindsOfFood('Carrot','Dandelion'), GOLD = kindsOfFood('Golden Carrot'), HAYLOFT = kindsOfFood('Hay Bale'), PRICKLY = kindsOfFood('Cactus'), FODDER = kindsOfFood('Wheat','Hay Bale','Carrot','Golden Carrot'), MEAT = kindsOfFood('Raw Beef'), CATCH = kindsOfFood('Raw Cod'), HEDGE = kindsOfFood('Sweet Berries'), TREAT = kindsOfFood('Bone','Raw Beef'), KELPY = kindsOfFood('Seagrass'), SLIMY = kindsOfFood('Slimeball');
Object.assign(GOALS, {
  // away from somebody: to a spot on the other side, faster while they are close
  shun:(far, slow, fast, who) => ({uses:MOVE, can(m,all){ const f = who(m,far,all); if(!f) return false; const s = awayFrom(m,f,16,7); if(!s || !goThere(m,s)) return false; m.scare = f; return true; }, start(m){ m.pace = slow; m.fear = m.scare; }, stay:m => !!m.way,
    tick(m){ m.pace = Math.hypot(m.fear.x-m.x,m.fear.z-m.z)<7 ? fast : slow; }, end(m){ m.way = null; m.fear = null; }}),
  // pets: stay where they were told to sit; else come along. Far behind they are suddenly beside you, like every pet in this kind of world
  stay:() => ({uses:MOVE|JUMP, can:m => m.tame && m.sit && !m.wet, stay:m => m.tame && m.sit && !m.wet, start(m){ m.way = null; m.vx = m.vz = 0; }}),
  heel:(by, far, near) => ({uses:MOVE|LOOK, can(m){ const f = m.tame && !m.sit && masterOf(m); return !!f && Math.hypot(f.x-m.x,f.y-m.y,f.z-m.z)>far; }, start(m){ m.pace = by; }, stay(m){ const f = m.tame && !m.sit && masterOf(m); return !!f && Math.hypot(f.x-m.x,f.y-m.y,f.z-m.z)>near; },
    tick(m){ const f = masterOf(m); m.eye = {x:f.x, y:f.y+1.5, z:f.z}; if(m.clock%10) return; if(Math.hypot(f.x-m.x,f.y-m.y,f.z-m.z)>=12) return void beside(m,f); goThere(m,f); }, end(m){ m.way = null; }}),
  beg:(far, food) => ({uses:LOOK, can:m => !!holderNear(m,far,food), start(m){ m.beg = dice(40,80); }, stay:m => m.beg>0 && !!holderNear(m,far,food), tick(m){ const f = holderNear(m,far,food); if(f) m.eye = {x:f.x, y:f.y+1.6, z:f.z}; m.beg--; }, end(m){ m.beg = 0; }}),
  // a chase, for fun: the other one gets away with a fright
  chase:(prey, by) => ({uses:MOVE|LOOK, can(m,all){ if(m.tame || small(m) || !chance(1/700)) return false; m.prey = all.find(q => prey.includes(q.kind) && !q.dying && !q.tame && q!==riding && apart(q,m)<14 && Math.abs(q.y-m.y)<3); return !!m.prey; }, start(m){ m.pace = by; m.hunt = 160; }, stay:m => m.hunt>0 && !m.prey.gone && !m.prey.dying && apart(m,m.prey)<20,
    tick(m){ m.hunt--; m.eye = faceOf(m.prey); if(apart(m,m.prey)<6) m.prey.sore = Math.max(m.prey.sore,30); if(apart(m,m.prey)<1.1){ puff(1,m.prey,3); m.prey.sore = 90; m.hunt = 0; return; } if(m.hunt%8===0) goThere(m,m.prey); }, end(m){ m.prey = null; m.way = null; }}),
  // foxes creep up, wiggle, and come down on it in a high arc
  pounce:prey => ({uses:MOVE|LOOK|JUMP, can(m,all){ if(small(m) || !m.ground || !chance(1/400)) return false; m.prey = all.find(q => prey.includes(q.kind) && !q.dying && apart(q,m)<12 && apart(q,m)>3 && Math.abs(q.y-m.y)<2 && sees(m,faceOf(q))); return !!m.prey; }, start(m){ m.pace = .6; m.hunt = 200; m.crouch = 0; }, stay:m => m.hunt>0 && !!m.prey && !m.prey.gone,
    tick(m){ m.hunt--; const q = m.prey; m.eye = faceOf(q); if(m.sails){ m.tip = Math.atan2(m.vy,Math.hypot(m.vx,m.vz)); return; } if(m.leapt){ q.sore = 90; puff(1,m,5); m.hunt = 0; return; } if(m.crouch>0){ if(--m.crouch===0){ const d = apart(m,q), t = .72; m.yaw = Math.atan2(m.x-q.x,m.z-q.z); m.vx = (q.x-m.x)/t; m.vz = (q.z-m.z)/t; m.vy = 7.2; m.ground = false; m.sails = m.leapt = true; } return; } if(apart(m,q)<5.5){ m.way = null; m.crouch = 30; } else if(m.hunt%8===0) goThere(m,q); }, end(m){ m.prey = null; m.way = null; m.leapt = false; m.crouch = 0; m.tip = 0; }}),
  // by day foxes curl up where nobody bothers them
  nap:() => ({uses:MOVE|LOOK|JUMP, can:m => m.ground && !m.wet && !(m.sore>0) && !m.tame && Number($('sky').value)!==2 && chance(1/900) && !people(m,14), start(m){ m.way = null; m.nap = dice(400,1600); }, stay:m => m.nap>0 && !(m.sore>0) && !m.wet && !people(m,9), tick(m){ m.nap--; }, end(m){ m.nap = 0; }}),
  /* in the water: from one spot to the next, straight through it */
  roam:(odds, by=1, air=0) => ({uses:MOVE, can:m => m.wet && chance(odds) && !!(m.spot = waterSpot(m,10,6,null,chance(air))), start(m){ m.pace = by; m.swimFor = 14; }, stay:m => !!m.spot && m.wet, end(m){ m.spot = null; }}),
  dodge:(far, by, who) => ({uses:MOVE, can(m,all){ const f = m.wet && who(m,far,all); return !!f && !!(m.spot = waterSpot(m,8,4,f)); }, start(m){ m.pace = by; m.swimFor = 6; }, stay:m => !!m.spot && m.wet, end(m){ m.spot = null; }}),
  // fish of one kind keep together: one leads, the others go where it is
  school:most => ({uses:MOVE, can(m,all){ if(!m.wet || !chance(.1)) return false; let best = null, n = 0; for(const q of all){ if(q===m || q.kind!==m.kind || q.look!==m.look || q.dying || !q.wet || apart(q,m)>8) continue; if(q.chief===m) return false; if(!q.chief) best = best || q; } if(!best || best.id===undefined && best===m) return false; for(const q of all) if(q.chief===best) n++; if(n>=most-1) return false; m.chief = best; return true; },
    start(m){ m.off = [dice(-1.2,1.2),dice(-.7,.7),dice(-1.2,1.2)]; }, stay:m => m.wet && !m.chief.gone && !m.chief.dying && m.chief.wet && !m.chief.chief && apart(m,m.chief)<11, tick(m){ if(m.clock%8) return; const c = m.chief, d = apart(m,c); m.pace = d>3 ? 1.5 : 1; const s = {x:c.x+m.off[0], y:c.y+m.off[1], z:c.z+m.off[2]}; m.spot = d>1 && isWet(blockAt(Math.floor(s.x),Math.floor(s.y),Math.floor(s.z))) ? s : c.spot || m.spot; m.swimFor = 5; }, end(m){ m.chief = null; m.spot = null; }}),
  // dolphins: they keep you company in the water, and leap out of it
  escort:() => ({uses:MOVE|LOOK, can:m => m.wet && !!swimmer(m,14), stay:m => m.wet && !!swimmer(m,18), start(m){ m.pace = 1.3; m.round = dice(0,6.28); }, tick(m){ const f = swimmer(m,18); if(!f || m.clock%6) return; m.round += .45; const s = {x:f.x+Math.sin(m.round)*3, y:f.y+.4+Math.sin(m.round*.7), z:f.z+Math.cos(m.round)*3}; if(isWet(blockAt(Math.floor(s.x),Math.floor(s.y),Math.floor(s.z)))) m.spot = s; m.swimFor = 5; }, end(m){ m.spot = null; }}),
  breach:() => ({uses:MOVE|LOOK|JUMP, can:m => m.wet && !m.sails && Math.hypot(m.vx,m.vz)>1.6 && chance(1/9) && aboveWater(m)<1.6 && clearAhead(m), start(m){ const l = Math.hypot(m.vx,m.vz)||1; m.vx = m.vx/l*7; m.vz = m.vz/l*7; m.vy = dice(8.5,11); m.sails = true; m.ground = false; puff(1,m,8); }, stay:m => !!m.sails}),
  // from land into the water
  seaward:by => ({uses:MOVE, can(m){ if(m.wet || !chance(.04)) return false; let best = null, d = 1e9; for(let i=0;i<26;i++){ const x = Math.floor(m.x+dice(-16,16)), z = Math.floor(m.z+dice(-16,16)); for(let y=Math.floor(m.y)+1;y>m.y-6;y--) if(isWet(blockAt(x,y,z))){ const e = Math.hypot(x-m.x,z-m.z); if(e<d){ d = e; best = {x:x+.5,y,z:z+.5}; } break; } } return !!best && !!goThere(m,best); }, start(m){ m.pace = by; }, stay:m => !!m.way && !m.wet, end(m){ m.way = null; }}),
  croak:() => ({uses:MOVE, can:m => m.ground && !m.wet && chance(1/260), start(m){ m.croak = 60; m.way = null; }, stay:m => m.croak>0, tick(m){ m.croak--; }, end(m){ m.croak = 0; }}),
  // frogs get about in long leaps
  spring:() => ({uses:MOVE|JUMP, can(m){ if(!m.ground || !chance(1/70)) return false; for(let i=0;i<8;i++){ const a = dice(0,6.283), r = dice(1.6,4), x = Math.floor(m.x+Math.sin(a)*r), z = Math.floor(m.z+Math.cos(a)*r); for(let y=Math.floor(m.y)+2;y>=m.y-3;y--){ const b = blockAt(x,y-1,z); if(b && airy(x,y,z)){ m.ledge = [x+.5,y,z+.5]; return true; } if(b) break; } } return false; },
    start(m){ m.way = null; m.crouch = 8; }, stay:m => m.crouch>0 || m.sails, tick(m){ if(m.crouch<=0 || --m.crouch) return; const [x,y,z] = m.ledge, up = Math.max(0,y-m.y)+.8, vy = Math.sqrt(40*up), t = (vy+Math.sqrt(Math.max(0,vy*vy-40*(y-m.y))))/20; m.yaw = Math.atan2(m.x-x,m.z-z); m.vx = (x-m.x)/t; m.vz = (z-m.z)/t; m.vy = vy; m.ground = false; m.sails = true; m.leap = .001; }, end(m){ m.crouch = 0; }}),
  // a pufferfish swells when somebody comes near: a little at first, then all the way
  swell:() => ({uses:0, takes:0, can:(m,all) => !!danger(m,all), stay:(m,all) => m.puff>0 || !!danger(m,all), start(m){ m.swells = 0; m.calmFor = 0; }, tick(m,all){ if(danger(m,all)){ m.swells++; m.calmFor = 0; m.puff = m.swells>40 ? 2 : 1; } else { m.calmFor++; m.swells = 0; if(m.calmFor>100) m.puff = 0; else if(m.calmFor>60) m.puff = 1; } }, end(m){ m.puff = 0; }}),
  // rabbits sit up now and then and look about, for four seconds
  perk:() => ({uses:MOVE|LOOK|JUMP, can:m => m.ground && !m.wet && !small(m) && !(m.sore>0) && chance(1/260) && trueBody(m), start(m){ m.perk = 78; m.way = null; m.vx = m.vz = 0; }, stay:m => m.perk>0 && !(m.sore>0) && !m.wet, tick(m){ m.perk--; }, end(m){ m.perk = 0; }}),
  // camels kneel down for a rest of twenty seconds to a minute
  kneel:() => ({uses:MOVE|JUMP, can:m => m.ground && !m.wet && chance(1/500), start(m){ m.way = null; m.sit = true; m.naps = dice(400,1200); }, stay:m => m.sit && !(m.sore>0) && !m.wet && --m.naps>0, end(m){ m.sit = false; }}),
  // goats: a leap over to another ledge, up to five blocks away and five up
  bound:() => ({uses:MOVE|JUMP, can(m){ if(!m.ground || m.wet || small(m) || !chance(1/500)) return false; for(let i=0;i<8;i++){ const a = dice(0,6.283), r = dice(2.2,5), x = Math.floor(m.x+Math.sin(a)*r), z = Math.floor(m.z+Math.cos(a)*r); for(let y=Math.floor(m.y)+4;y>=m.y-2;y--) if(!airy(x,y-1,z) && !isFluid(blockAt(x,y-1,z))){ if(airy(x,y,z) && airy(x,y+1,z)){ m.ledge = [x+.5,y,z+.5]; return true; } break; } } return false; },
    start(m){ m.way = null; m.crouch = 24; }, stay:m => m.crouch>0 || m.sails, tick(m){ const [x,y,z] = m.ledge; m.eye = {x,y:y+.6,z}; if(--m.crouch!==0) return; const up = Math.max(0,y-m.y)+1.1, vy = Math.sqrt(40*up), t = (vy+Math.sqrt(Math.max(0,vy*vy-40*(y-m.y))))/20; m.yaw = Math.atan2(m.x-x,m.z-z); m.vx = (x-m.x)/t; m.vz = (z-m.z)/t; m.vy = vy; m.ground = false; m.sails = true; }, end(m){ m.crouch = 0; }}),
  // and now and then one lowers its head and rams another animal, which flies a good way
  ram:() => ({uses:MOVE|LOOK, can(m,all){ if(small(m) || !m.ground || (m.ramIn = (m.ramIn ?? dice(300,3000))-2)>0) return false; m.foe = all.find(q => q!==m && q.kind!=='goat' && !bodyOf(q).cart && !small(q) && !q.dying && q!==riding && Math.abs(q.y-m.y)<1.2 && apart(q,m)>3 && apart(q,m)<7 && sees(m,faceOf(q))); return !!m.foe; }, start(m){ m.way = null; m.ram = 1; m.aims = 24; },
    stay:m => m.ram>0 && !m.foe.gone && !m.foe.dying, tick(m){ m.eye = faceOf(m.foe); if(m.aims>0){ if(--m.aims===0){ m.pace = 3; goThere(m,m.foe); if(!m.way) m.ram = 0; } return; } if(apart(m,m.foe)<bodyOf(m).half+bodyOf(m.foe).half+.5){ const l = apart(m,m.foe)||1; m.foe.vx = (m.foe.x-m.x)/l*13; m.foe.vz = (m.foe.z-m.z)/l*13; m.foe.vy = 5; m.foe.sails = true; m.foe.ground = false; m.foe.sore = 60; puff(1,m.foe,4); m.ram = 0; } else if(!m.way) m.ram = 0; }, end(m){ m.ram = 0; m.ramIn = dice(600,6000); m.foe = null; m.way = null; }}),
});
// whose pet it is: that of the friend who tamed it, as long as he plays along, else yours
const masterOf = m => { const f = m.of && net.mates.get(m.of); return f || (playing ? {x:player.pos.x, y:player.pos.y, z:player.pos.z} : null); };
const holderNear = (m, far, food) => folkNear().find(f => food(f.held) && Math.hypot(f.x-m.x,f.y-m.y,f.z-m.z)<far);
function beside(m, f){ for(let i=0;i<12;i++){ const x = Math.floor(f.x+dice(-3.4,3.4)), z = Math.floor(f.z+dice(-3.4,3.4)), y = stand(x,Math.floor(f.y+.1),z); if(y<0 || Math.abs(y-f.y)>1.6 || Math.hypot(x+.5-f.x,z+.5-f.z)<1.6 || isFluid(blockAt(x,y-1,z))) continue; m.x = x+.5; m.y = y+.01; m.z = z+.5; m.vx = m.vy = m.vz = 0; m.ox = undefined; m.span = 0; m.way = null; return true; } return false; }
const shy = (m, far) => m.tame || folkNear().some(f => bodyOf(m).food(f.held) && Math.hypot(f.x-m.x,f.z-m.z)<far) ? null : people(m,far), wolves = (m, far, all) => { const q = all.find(q => q.kind==='wolf' && !q.dying && apart(q,m)<far); return q || null; }, llamas = (m, far, all) => m.tame ? null : all.find(q => q.kind==='llama' && !q.dying && apart(q,m)<far) || null;
const swimmer = (m, far) => folkNear().find(f => Math.hypot(f.x-m.x,f.y-m.y,f.z-m.z)<far && isWet(blockAt(Math.floor(f.x),Math.floor(f.y+.5),Math.floor(f.z))));
const danger = (m, all) => people(m,2.6) || all.find(q => q.kind==='axolotl' && !q.dying && Math.hypot(q.x-m.x,q.y-m.y,q.z-m.z)<2.6);
// a spot in the same water that can be reached in a straight line; from: rather away from there; top: just below the surface
function waterSpot(m, far, high, from, top){
  for(let i=0;i<10;i++){ const x = m.x+dice(-far,far), z = m.z+dice(-far,far); let y = m.y+(top ? 0 : dice(-high,high)); if(top){ let k = Math.floor(y); while(k<H && isWet(blockAt(Math.floor(x),k,Math.floor(z)))) k++; if(k<Math.floor(y)+1 || blockAt(Math.floor(x),k,Math.floor(z))) continue; y = k-.75; } if(!isWet(blockAt(Math.floor(x),Math.floor(y),Math.floor(z)))) continue; if(from && Math.hypot(x-from.x,z-from.z)<Math.hypot(m.x-from.x,m.z-from.z)+1.5) continue;
    const d = Math.hypot(x-m.x,y-m.y,z-m.z), n = Math.ceil(d/.7); if(d<1.5) continue; let free = true; for(let k=1;k<n && free;k++) free = isWet(blockAt(Math.floor(m.x+(x-m.x)*k/n),Math.floor(m.y+(y-m.y)*k/n+.1),Math.floor(m.z+(z-m.z)*k/n))); if(free) return {x,y,z}; } return null;
}
function aboveWater(m){ const x = Math.floor(m.x), z = Math.floor(m.z); let y = Math.floor(m.y+.1); while(y<H && isWet(blockAt(x,y,z))) y++; return blockAt(x,y,z) ? 99 : y-m.y; }           // how much water there is above it, if there is air on top
function clearAhead(m){ const l = Math.hypot(m.vx,m.vz)||1; for(let d=1;d<9;d+=1.5){ const x = Math.floor(m.x+m.vx/l*d), z = Math.floor(m.z+m.vz/l*d), y = Math.floor(m.y+aboveWater(m)+.2); if(blockAt(x,y,z) || blockAt(x,y+1,z) || !isWet(blockAt(x,y-1,z))) return false; } return true; }
const people = (m, far) => { let best = null, d = far; for(const f of folkNear()){ const e = Math.hypot(f.x-m.x,f.y-m.y,f.z-m.z); if(e<d){ d = e; best = f; } } return best; };
function awayFrom(m, f, far, high){                                      // ten random spots on the far side of it
  const a0 = Math.atan2(m.x-f.x,m.z-f.z), now = Math.hypot(m.x-f.x,m.z-f.z); for(let i=0;i<10;i++){ const a = a0+dice(-1.5,1.5), r = Math.sqrt(Math.random())*far, x = Math.floor(m.x+Math.sin(a)*r), z = Math.floor(m.z+Math.cos(a)*r); let y = Math.floor(m.y+.4);
    while(y>1 && airy(x,y-1,z)) y--; while(y<H-1 && !airy(x,y,z)) y++; if(Math.abs(y-m.y)>high) continue; const b = blockAt(x,y-1,z); if(!b || isFluid(b) || b===CACTUS || Math.hypot(x-f.x,z-f.z)<now) continue; return {x:x+.5,y,z:z+.5}; } return null;
}
const swims = (o, goals) => ({speed:.25, kid:0, wobble:o.legs || o.cruise>4 ? 0 : 1, ...o, move:'swim', goals});
const steedGoals = (by, food, flee) => [GOALS.float(), GOALS.panic(flee), GOALS.breed(1), GOALS.tempt(by,food), GOALS.parent(1), GOALS.graze(), GOALS.stroll(.7), GOALS.watch(6), GOALS.glance()];
Object.assign(ANIMALS.pig, {seat:.28, saddles:true, food:kindsOfFood('Carrot')}); Object.assign(ANIMALS.sheep, {food:CLOVER});
Object.assign(ANIMALS, {
  cow:{speed:.2, tall:1.4, half:.45, health:10, food:CLOVER, head:[2,20,-8], goals:[GOALS.float(), GOALS.panic(2), GOALS.breed(1), GOALS.tempt(1.25,CLOVER), GOALS.parent(1.25), GOALS.stroll(1), GOALS.watch(6), GOALS.glance()]},
  // chickens beat their wings and come down slowly, so no fall hurts them
  chicken:{speed:.25, tall:.7, half:.2, health:4, food:GRAIN, head:[2,8,-4], glides:true, goals:[GOALS.float(), GOALS.panic(1.4), GOALS.breed(1), GOALS.tempt(1,GRAIN), GOALS.parent(1.1), GOALS.stroll(1), GOALS.watch(6), GOALS.glance()]},
  // rabbits get about in hops, and run from people
  /* To ride: steer (it goes where you point the stick, once it wears a saddle), seat (how high you sit), tames (it has to get to know you first, and throws you off until then) */
  horse:{speed:.225, tall:1.6, half:.698, health:24, size:1.1, food:FODDER, love:GOLD, tames:true, saddles:true, steer:true, seat:.85, head:[1.1,25.8,-11.7], goals:steedGoals(1.25,GOLD,1.2)},
  donkey:{speed:.175, tall:1.5, half:.698, health:22, size:.87, food:FODDER, love:GOLD, tames:true, saddles:true, steer:true, seat:.55, head:[1.1,25.8,-11.7], goals:steedGoals(1.25,GOLD,1.2)},
  mule:{speed:.175, tall:1.6, half:.698, health:22, size:.92, food:FODDER, tames:true, saddles:true, steer:true, seat:.62, head:[1.1,25.8,-11.7], goals:steedGoals(1.25,GOLD,1.2)},
  llama:{speed:.175, tall:1.87, half:.45, health:22, food:id => FODDER(id), love:HAYLOFT, tames:true, seat:.77, head:[1.5,12.8,-4.4], goals:[GOALS.float(), GOALS.panic(1.2), GOALS.breed(1), GOALS.tempt(1.25,HAYLOFT), GOALS.parent(1), GOALS.stroll(.7), GOALS.watch(6), GOALS.glance()]},
  goat:{speed:.2, tall:1.3, half:.45, health:10, food:CLOVER, head:[1.2,8.4,1.2], goals:[GOALS.float(), GOALS.panic(2), GOALS.breed(1), GOALS.tempt(1.25,CLOVER), GOALS.parent(1.25), GOALS.ram(), GOALS.bound(), GOALS.stroll(1), GOALS.watch(6), GOALS.glance()]},
  camel:{speed:.09, tall:2.375, half:.85, health:32, kid:.45, food:PRICKLY, saddles:true, steer:true, seat:1.65, goals:[GOALS.float(), GOALS.panic(4), GOALS.breed(1), GOALS.tempt(2.5,PRICKLY), GOALS.parent(2.5), GOALS.kneel(), GOALS.stroll(2), GOALS.watch(6), GOALS.glance()]},
  /* wins: what makes one of three a friend; pet: then it comes along, and sits when you tap it with empty hands. An ocelot only stops running from you */
  wolf:{speed:.3, tall:.85, half:.3, health:20, food:MEAT, wins:BONE, pet:true, head:[2,11,-10], goals:[GOALS.float(), GOALS.panic(1.5), GOALS.stay(), GOALS.shun(16,1.5,1.5,llamas), GOALS.heel(1,10,2.5), GOALS.breed(1), GOALS.chase(['sheep','rabbit','fox'],1.3), GOALS.stroll(1), GOALS.beg(8,TREAT), GOALS.watch(8), GOALS.glance()]},
  fox:{speed:.3, tall:.7, half:.3, health:10, food:HEDGE, head:[1.5,11.2,.5], goals:[GOALS.float(), GOALS.panic(2.2), GOALS.shun(12,1.4,1.6,shy), GOALS.shun(8,1.4,1.6,wolves), GOALS.breed(1), GOALS.tempt(1,HEDGE), GOALS.parent(1.25), GOALS.pounce(['rabbit','chicken']), GOALS.nap(), GOALS.stroll(1), GOALS.watch(12), GOALS.glance()]},
  cat:{speed:.3, tall:.7, half:.3, health:10, size:.8, food:CATCH, wins:FISH, pet:true, glides:true, head:[1.5,10.5,-7.5], goals:[GOALS.float(), GOALS.panic(1.5), GOALS.stay(), GOALS.tempt(.6,CATCH), GOALS.shun(16,.8,1.33,shy), GOALS.heel(1,10,5), GOALS.breed(.8), GOALS.parent(1), GOALS.chase(['rabbit'],1.2), GOALS.stroll(.8), GOALS.watch(10), GOALS.glance()]},
  ocelot:{speed:.3, tall:.7, half:.3, health:10, food:CATCH, wins:FISH, glides:true, head:[1.5,10.5,-7.5], shape:'cat', goals:[GOALS.float(), GOALS.panic(1.5), GOALS.tempt(.6,CATCH), GOALS.shun(16,.8,1.33,shy), GOALS.breed(.8), GOALS.parent(1), GOALS.chase(['chicken'],1.2), GOALS.stroll(.8), GOALS.watch(10), GOALS.glance()]},
  /* cruise: how fast it swims, blocks in a second; legs: it can walk as well, and how fast then */
  cod:swims({tall:.3, half:.25, health:3, cruise:1.4}, [GOALS.dodge(8,1.6,people), GOALS.school(8), GOALS.roam(1/20)]), salmon:swims({tall:.4, half:.35, health:3, cruise:1.6}, [GOALS.dodge(8,1.6,people), GOALS.school(5), GOALS.roam(1/20)]),
  tropical_fish:swims({tall:.4, half:.25, health:3, cruise:1.3}, [GOALS.dodge(8,1.6,people), GOALS.school(8), GOALS.roam(1/20)]), pufferfish:swims({tall:.7, half:.35, health:3, cruise:1.1}, [GOALS.swell(), GOALS.dodge(8,1.6,people), GOALS.roam(1/20)]),
  squid:{speed:.2, tall:.8, half:.4, health:10, move:'jet', kid:.5, goals:[]}, glow_squid:{speed:.2, tall:.8, half:.4, health:10, move:'jet', kid:.5, shape:'squid', glows:true, goals:[]},
  dolphin:swims({tall:.6, half:.45, health:10, cruise:4.4, kid:0}, [GOALS.breach(), GOALS.escort(), GOALS.roam(1/8,1,.4), GOALS.watch(6)]),
  turtle:swims({speed:.25, tall:.4, half:.6, health:30, cruise:2.2, legs:.7, food:KELPY, kid:.3, small:1/6}, [GOALS.panic(1.2), GOALS.breed(1), GOALS.tempt(1.1,KELPY), GOALS.seaward(1), GOALS.roam(1/25), GOALS.stroll(1), GOALS.watch(8), GOALS.glance()]),
  axolotl:swims({speed:.25, tall:.42, half:.375, health:14, cruise:1.8, legs:.7, food:KELPY, kid:.5, head:[1,4,-4]}, [GOALS.breed(1), GOALS.tempt(1,KELPY), GOALS.seaward(1.4), GOALS.roam(1/30), GOALS.stroll(1), GOALS.watch(6), GOALS.glance()]),
  frog:swims({speed:.25, tall:.5, half:.25, health:10, cruise:2, legs:.6, glides:true, food:SLIMY, kid:.5}, [GOALS.panic(2), GOALS.breed(1), GOALS.tempt(1.25,SLIMY), GOALS.spring(), GOALS.croak(), GOALS.roam(1/40), GOALS.stroll(1), GOALS.watch(6), GOALS.glance()]),
  rabbit:{speed:.3, tall:.6, half:.24, health:3, size:.6, kid:.5, small:2/3, food:ROOTS, head:[1.4167,6.2,1.4], move:'hop', goals:[GOALS.float(), GOALS.panic(2.2), GOALS.breed(.8), GOALS.tempt(1,ROOTS), GOALS.shun(8,2.2,2.2,people), GOALS.perk(), GOALS.stroll(.6), GOALS.watch(10), GOALS.glance()]},
});
// tropical fish: shape, pattern and two colours make thousands of looks. Nine out of ten are one of these: shape (0 slim, 1 tall), pattern, colour, colour of the pattern
const SHOALS = [[1,1,1,7],[1,0,7,7],[1,0,7,11],[1,5,0,7],[0,1,11,7],[0,0,1,0],[0,5,6,3],[1,3,10,4],[1,5,0,14],[0,5,0,4],[1,2,0,7],[1,5,0,1],[0,3,9,6],[0,4,5,3],[1,4,14,0],[0,2,7,14],[1,3,14,0],[1,0,0,4],[0,0,14,0],[0,1,7,0],[0,3,9,4],[1,0,4,4]].map(([s,p,a,b]) => s|p<<1|a<<4|b<<8);
// which of its looks one gets. where: 0 mild land, 1 warm, 2 cold; r: a random number
const LOOKS_OF = {pig:w => w, cow:w => w, chicken:w => w, sheep:(w,r) => fleece(r), rabbit:(w,r) => w===2 ? r<.8 ? 1 : 3 : w===1 ? 4 : r<.5 ? 0 : r<.9 ? 5 : 2, llama:(w,r) => r*4|0, horse:(w,r,q) => (r*7|0)|(q*5|0)<<3, wolf:(w,r) => w===2 ? r<.6 ? 0 : 2 : w===1 ? 3 : 1, fox:(w,r,q,c) => c && [3,9].includes(landAt(c.cx*CS+8,c.cz*CS+8)) ? 1 : 0, axolotl:(w,r) => r<1/1200 ? 4 : r*4|0, frog:(w,r) => w, tropical_fish:(w,r) => r<.9 ? SHOALS[r/.9*SHOALS.length|0] : dice(0,2)|0|dice(0,6)<<1|dice(0,16)<<4|dice(0,16)<<8, cat:(w,r,q,c) => c && landAt(c.cx*CS+8,c.cz*CS+8)===10 ? 1 : r*7|0}, HOW_MANY = {boat:10, wolf:4, fox:2, cat:7, axolotl:5, frog:3, pig:3, cow:3, chicken:3, rabbit:6, sheep:FLEECE.length, llama:4};
const lookFor = (kind, c, r, q=Math.random()) => LOOKS_OF[kind] ? LOOKS_OF[kind](pigLook(c), r, q, c) : 0, goodLook = (kind, l) => kind==='tropical_fish' ? l>=0 && l<4096 && (l>>1&7)<6 : kind==='horse' ? l>=0 && (l&7)<7 && l>>3<5 : l>=0 && l<(HOW_MANY[kind]||1);
// what a horse was born with, how fast and how high: two numbers from 0 to 63, most of them in the middle
const bent = () => Math.round((Math.random()+Math.random()+Math.random())*21), giftOf = kind => kind==='horse' ? bent()<<6|bent() : 0;

/* Who lives where: for every kind of land (engine.js) the animals with their weights, and how many of them stand together. Pigs and sheep have places of their own (mobs.js) */
const FARM = [['cow',8,4,4],['chicken',10,4,4]], WILD = [[...FARM,['rabbit',2,2,6],['horse',8,2,6],['donkey',2,1,3],['cat',2,1,2]], [['rabbit',2,2,6],['cow',1,2,4],['chicken',1,2,4],['fox',1,1,2],['cat',1,1,1]], [['rabbit',2,2,3],['chicken',1,2,4],['donkey',2,1,2]], [['rabbit',8,2,3],['cow',1,2,4],['fox',5,2,4],['wolf',2,2,4]], [...FARM,['rabbit',4,2,3],['wolf',9,4,4],['fox',9,2,4]], [['chicken',10,4,4],['cow',3,2,4],['ocelot',7,1,3]], [['rabbit',8,2,3],['camel',7,1,2]], [...FARM,['llama',7,4,6],['goat',6,1,3]], [...FARM,['rabbit',2,2,3],['horse',2,2,4],['wolf',4,2,4],['fox',2,1,2]], [['rabbit',3,2,3],['goat',10,1,3]], [...FARM,['cat',2,1,1],['frog',10,2,5]]], BEACH = [['turtle',5,2,5]];
const landAt = (x, z) => { if(world.type!=='hills') return 0; const k = E.column(Math.floor(x),Math.floor(z)).kind; return k>=0 && k<11 ? k : 0; };
function wildKind(c, rnd){                                               // for a chunk that may have a herd: who, and how many
  const x = c.cx*CS+8, z = c.cz*CS+8, land = landAt(x,z); let y = H-1; while(y>1 && airy(x,y,z)) y--; const l = (blockAt(x,y,z)===7 && y<SEA+3 && ![3,4,9].includes(land) ? BEACH : WILD[land]).filter(w => OUT.includes(w[0])); let r = rnd()*l.reduce((a,w) => a+w[1],0); for(const w of l) if((r -= w[1])<0) return {kind:w[0], n:w[2]+Math.floor(rnd()*(w[3]-w[2]+1))}; return null;
}

/* who lives in the water here: warm seas, cold ones, all others; rivers and ponds. Turtles bask on the beaches of the warmer seas, frogs sit in the swamps */
const SEAS = {warm:[['tropical_fish',25,6,8],['pufferfish',7,1,3],['dolphin',3,1,2],['squid',4,1,4]], cold:[['salmon',12,2,5],['cod',10,3,6],['squid',3,1,4],['glow_squid',2,1,2]], mild:[['cod',10,3,6],['squid',5,1,4],['dolphin',4,1,2],['salmon',3,2,5],['glow_squid',2,1,2]], pond:[['salmon',5,1,4],['squid',1,1,2]], lush:[['axolotl',6,1,4],['tropical_fish',5,3,5]]};
function waterKind(c, rnd){
  const x = c.cx*CS+8, z = c.cz*CS+8; let top = H-1; while(top>1 && !blockAt(x,top,z)) top--; if(!isWet(blockAt(x,top,z))) return null; let low = top; while(low>0 && isWet(blockAt(x,low,z))) low--; const deep = top-low; if(deep<2) return null; const land = landAt(x,z), warm = [2,5,6].includes(land), cold = [3,4,9].includes(land), sea = top===SEA-1 && deep>5;
  const l = (sea ? warm ? SEAS.warm : cold ? SEAS.cold : SEAS.mild : land===5 || land===1 ? SEAS.lush : SEAS.pond).filter(w => OUT.includes(w[0]) && (w[0]!=='dolphin' || deep>7) && (w[0]!=='glow_squid' || low<9)); let r = rnd()*l.reduce((a,w) => a+w[1],0); for(const w of l) if((r -= w[1])<0) return {kind:w[0], n:w[2]+Math.floor(rnd()*(w[3]-w[2]+1)), x, z, low, top}; return null;
}

/* ---- ways of getting about ---- */
const MOVERS = {
  /* swimming: towards the chosen spot, the body in the direction it goes, and never out of the water by accident. On land fish flop about, those with legs walk */
  swim(p, go, speed, dt){
    const a = bodyOf(p), x0 = p.x, y0 = p.y, z0 = p.z, tall = a.tall*sizeOf(p); p.flop = false; if(p.leap>0 && (p.leap += dt*1.6)>=1) p.leap = 0;
    if(p.sails){ p.vy = Math.max(-30,p.vy-20*dt); shift(p,p.vx*dt,p.vy*dt,p.vz*dt); if(p.wet && p.vy<-1){ p.sails = false; puff(1,p,6); } else if(p.ground) p.sails = false; lean(p,p.x-x0,p.y-y0,p.z-z0,dt); return stride(p,.4,dt); }
    if(!p.wet){ if(a.legs){ p.tip = 0; return walk(p, go, a.legs*(p.pace||1), dt); } p.flop = true; p.tip = 0; p.vy = Math.max(-30,p.vy-20*dt); if(p.ground){ const k = Math.max(0,1-dt*9); p.vx *= k; p.vz *= k; if(chance(dt*7)){ p.vy = dice(3,5); p.vx = dice(-1.3,1.3); p.vz = dice(-1.3,1.3); p.yaw += dice(-1,1); } } shift(p,p.vx*dt,p.vy*dt,p.vz*dt); return stride(p,1,dt); }
    if(go && a.legs) return walk(p, go, a.cruise*.7, dt); let wx = 0, wy = 0, wz = 0; const s = p.spot;
    if(s){ const dx = s.x-p.x, dy = s.y-p.y, dz = s.z-p.z, d = Math.hypot(dx,dy,dz); if(d<.35+a.half || (p.swimFor -= dt)<0) p.spot = null; else { const v = a.cruise*(p.pace||1)*Math.min(1,d/1.2)/d; wx = dx*v; wy = dy*v; wz = dz*v; } }
    const grip = Math.min(1,dt*(a.cruise>4 ? 2.6 : 3.2)), flow = carry(p,p,1,0,dt); p.vx += (wx-p.vx)*grip; p.vy += (wy-p.vy)*grip; p.vz += (wz-p.vz)*grip;
    const cx = Math.floor(p.x), cz = Math.floor(p.z), cy = Math.floor(p.y+tall+.06); if(!isWet(blockAt(cx,cy,cz))){ const most = cy-.08-tall; if(p.y>most) p.vy = Math.min(p.vy,(most-p.y)*5); }
    if(shift(p,(p.vx+(flow ? flow[0]*.5 : 0))*dt,p.vy*dt,(p.vz+(flow ? flow[1]*.5 : 0))*dt)) p.spot = null; const v = Math.hypot(p.vx,p.vz); if(v>.08) p.yaw += turnTo(p.yaw,Math.atan2(-p.vx,-p.vz))*(1-(a.cruise>4 ? .82 : .7)**(dt*20)); lean(p,p.vx,p.vy,p.vz,dt); stride(p, v+Math.abs(p.vy)*.5, dt);
  },
  /* squid: a push with all arms, then gliding on, mantle first */
  jet(p, go, speed, dt){
    p.beat = (p.beat===undefined ? dice(0,6.28) : p.beat)+dt*20*(p.pulse||(p.pulse = .2/(1+Math.random()))); if(p.beat>Math.PI*2){ p.beat -= Math.PI*2; p.pulse = .2/(1+Math.random()); }
    if(!p.wet){ p.arms = Math.abs(Math.sin(p.beat))*Math.PI/4; p.vx *= .9; p.vz *= .9; p.vy = Math.max(-30,p.vy-20*dt); shift(p,p.vx*dt,p.vy*dt,p.vz*dt); p.tip += (-Math.PI/2-(p.tip||0))*Math.min(1,dt*.4); return; }
    if(!p.dir || chance(dt*.4)){ const a = dice(0,6.283); p.dir = [Math.cos(a)*4,dice(-2,2),Math.sin(a)*4]; } if(p.sore>0 && !p.fled){ p.fled = true; p.dir = [p.vx,2,p.vz]; } if(!(p.sore>0)) p.fled = false;
    if(p.beat<Math.PI){ const f = p.beat/Math.PI; p.arms = Math.sin(f*f*Math.PI)*Math.PI/4; if(f>.75) p.thrust = 1; else p.thrust = (p.thrust||0)*.9**(dt*20); } else { p.arms = 0; p.thrust = (p.thrust||0)*.9**(dt*20); }
    let [x,y,z] = p.dir.map(v => v*p.thrust); if(aboveWater(p)<1.1 && y>-.4) y = -.4; const x0 = p.x, z0 = p.z; p.vx = x; p.vz = z; p.vy = y-.05; if(shift(p,x*dt,p.vy*dt,z*dt)) p.dir = null; const h = Math.hypot(x,z); if(h+Math.abs(y)>.3){ p.yaw += turnTo(p.yaw,Math.atan2(-x,-z))*Math.min(1,dt*2); p.tip = (p.tip||0)+(-Math.atan2(h,y)-(p.tip||0))*Math.min(1,dt*2); } stride(p,Math.hypot(p.x-x0,p.z-z0)/dt,dt);
  },
  // a rabbit stands still or is in the air: a hop, a rest of half a second, the next hop. Afraid, there is no rest
  hop(p, go, speed, dt){
    if(p.wet) return walk(p, go, speed+1.2, dt); const quick = p.pace>1.5, l = go ? Math.hypot(go[0],go[1])||1 : 1, x0 = p.x, z0 = p.z, held2 = p.ground;
    if(p.leap>0 && (p.leap += dt*2)>=1) p.leap = 0; if(go){ const d = turnTo(p.yaw,Math.atan2(-go[0],-go[1])); p.yaw += d*(1-.55**(dt*20)); } p.hopIn = (p.hopIn||0)-dt;
    if(go && p.ground && p.hopIn<=0){ const high = p.bumped || p.way && p.way[0] && p.way[0].y>p.y+.5, v = quick ? 5.4 : 2.5; p.vx = go[0]/l*Math.min(v,l*6+.6); p.vz = go[1]/l*Math.min(v,l*6+.6); p.vy = high ? 7 : quick ? 4.6 : 3.2; p.leap = .001; p.hopIn = quick ? .32 : .82; p.bumped = false; }
    else if(p.ground){ const k = Math.max(0,1-dt*14); p.vx *= k; p.vz *= k; }
    p.vy = Math.max(-30,p.vy-20*dt); if(shift(p,p.vx*dt,p.vy*dt,p.vz*dt) && go && held2) p.bumped = true; stride(p, Math.hypot(p.x-x0,p.z-z0)/dt, dt);
  },
};

/* ---- on horseback ----
   Whoever does not know you yet runs about wildly and throws you off; every time it gets a little more used to you, and food helps. Once tame it lets you sit, and with a saddle it goes where
   you point: forwards at full speed, sideways at half, back at a quarter, and up a step without a jump. Holding "jump" gathers strength for a leap; a camel dashes instead. */
const rein = {x:0, z:0, jump:false};
// since when it lies or stands; a fright brings a camel to its feet at once
function kneelTime(p, dt){ const s = !!p.sit; if(p.sits!==s){ if(p.sits!==undefined) p.poseT = 0; p.sits = s; } p.poseT = p.sore>0 && !s ? 9 : (p.poseT??9)+dt; }
const seatOf = p => (bodyOf(p).seat||.28)+(p.kind==='camel' ? MOVES.sunk(p) : p.kind==='boat' && p.look===9 ? .3125 : 0), mountable = p => !small(p) && (bodyOf(p).tames || bodyOf(p).steer || bodyOf(p).cart), rideSpeed = p => 43*(p.kind==='horse' ? .1125+(p.gift>>6&63)/63*.225 : bodyOf(p).speed);
function canter(p, dt){
  const a = bodyOf(p); if(p.kind==='camel' && p.saddle){ kneelTime(p,dt); if(p.sit && (Math.hypot(rein.x,rein.z)>.25 || rein.jump)){ p.sit = p.sits = false; p.poseT = 0; } if(p.sit || p.poseT<RISE){ p.vx = p.vz = p.charge = 0; p.vy = Math.max(-30,p.vy-20*dt); shift(p,0,p.vy*dt,0); return stride(p,0,dt); } } else p.sit = false; if(a.tames && !p.tame) return buck(p,dt); if(!(a.steer && p.saddle && playing)){ p.pace = .7; if(!p.way && chance(dt/6)) goThere(p, spotNear(p,10,7,true)); walk(p, follow(p,dt), speedOf(p,p.pace), dt); p.headYaw *= .9; p.headPitch *= .9; p.headAt = p.yaw+p.headYaw; return; }
  p.way = null; p.yaw += turnTo(p.yaw,yawOf(headQ))*Math.min(1,dt*9); p.headYaw *= .9; p.headPitch *= .9; p.headAt = p.yaw+p.headYaw; let f = -rein.z, s = rein.x*.5; if(f<0) f *= .25; const n = Math.min(1,Math.hypot(f,s)), c = Math.cos(p.yaw), d = Math.sin(p.yaw), x0 = p.x, z0 = p.z;
  let v = rideSpeed(p)*n; if(p.kind==='camel') v += 4.3*Math.max(0,n-.7)/.3; if(p.wet) v *= .5; const l = Math.hypot(f,s)||1, gx = (-d*f+c*s)/l*v, gz = (-c*f-d*s)/l*v, grip = Math.min(1,dt*(p.ground ? 8 : p.dash>0 ? .6 : 1.6)); p.vx += (gx-p.vx)*grip; p.vz += (gz-p.vz)*grip; p.dash = Math.max(0,(p.dash||0)-dt); p.tired = Math.max(0,(p.tired||0)-dt);
  if(rein.jump && !p.wet && p.ground && !p.tired){ p.charge = Math.min(1,(p.charge||0)+dt*2); if((p.shown = (p.shown||0)-dt)<=0){ p.shown = .08; tell((p.kind==='camel' ? 'Dash ' : 'Leap ')+Math.round(p.charge*100)+'%', 260); } }
  else if(p.charge>0){ const k = p.charge>=.9 ? 1 : .4+.4*p.charge/.9; p.charge = 0; if(p.ground && !p.wet){ p.ground = false; if(p.kind==='camel'){ p.vx = -d*21*k; p.vz = -c*21*k; p.vy = 5.6*k; p.dash = .5; p.tired = 2.75; }
    else { const x = (p.kind==='horse' ? .4+(p.gift&63)/63*.6 : .5)*k, h = -.18176*x**3+3.68971*x*x+2.1286*x-.34393; p.vy = Math.sqrt(40*Math.max(.35,h)); if(f>0){ p.vx += -d*4.5*k; p.vz += -c*4.5*k; } p.rear = .3; } buzz(); } }
  p.vy = p.wet ? Math.min(1.6,p.vy+14*dt) : Math.max(-30,p.vy-20*dt); p.steps = 1.05; const hit = shift(p,p.vx*dt,p.vy*dt,p.vz*dt); p.steps = 0; if(hit){ p.vx *= .5; p.vz *= .5; if(p.wet) p.vy = 5.5; } stride(p, Math.hypot(p.x-x0,p.z-z0)/dt, dt);
}
function buck(p, dt){                                                    // about two and a half seconds until it has made up its mind
  p.pace = 1.2; if(!p.way) goThere(p, spotNear(p,5,4)); walk(p, follow(p,dt), speedOf(p,1.2)*1.5, dt); p.headYaw = Math.sin(view.time*7)*.3; p.headPitch = .25*Math.sin(view.time*11); if(!chance(dt*.4)) return;
  if(Math.random()*100<(p.temper||0)){ if(herded()) askLead('tame',p,0); p.tame = true; p.way = null; puff(0,p,8); buzz(); save(); return tell(bodyOf(p).steer ? 'It trusts you now! Put a saddle on it, and it goes where you want' : 'It trusts you now!', 4500); }
  p.temper = (p.temper||0)+5; p.rear = .7; puff(1,p,7); getOff(); tell(p.temper<15 ? 'It threw you off. Climb on again: it has to get used to you' : 'Off again! It is getting used to you', 3200);
}


// twelve more marks for the other phones: what a horse was born with; for the rest, what it is doing
const moreOf = p => p.kind==='horse' ? p.gift|0 : (p.ram>0 ? 1 : 0)|(p.rear>0 ? 2 : 0)|(p.nap>0 ? 4 : 0)|(p.beg>0 ? 8 : 0)|(p.crouch>0 ? 16 : 0)|(p.shake>0 ? 32 : 0)|(p.perch||p.puff|0)<<6|(p.croak>0 ? 256 : 0)|(p.sails ? 512 : 0)|(p.dash>0 ? 1024 : 0)|(p.perk>0 ? 2048 : 0), readMore = (p, m) => { if(p.kind==='horse') p.gift = m; else { p.ram = m&1 ? 1 : 0; if(m&2) p.rear = .3; p.nap = m&4 ? 1 : 0; p.beg = m&8 ? 1 : 0; p.crouch = m&16 ? 1 : 0; if(m&32 && !(p.shake>0)) p.shake = 1.8; p.puff = m>>6&3; p.croak = m&256 ? 1 : 0; p.sails = !!(m&512); p.dash = m&1024 ? .3 : 0; if(!(m&2048)) p.perk = 0; else if(!(p.perk>0)) p.perk = 78; } };
// swimmers and flyers point where they go: nose up on the way up
function lean(p, x, y, z, dt){ const h = Math.hypot(x,z), to = h+Math.abs(y)<1e-4 ? 0 : Math.max(-1.1,Math.min(1.1,Math.atan2(y,h+.02))); p.tip = (p.tip||0)+(to-(p.tip||0))*Math.min(1,dt*6); }
