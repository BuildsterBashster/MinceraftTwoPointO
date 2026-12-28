/* ---------- minecarts ----------
   They live in the list of the animals (world.pigs), so they are saved and shared like those. Their movement is that of Java Edition, twenty steps a second, drawn smoothly in between: on a rail a cart
   keeps to its middle, hills make it faster or slower, a powered rail pushes it when it is on and brakes it when it is off, and it never goes faster than eight blocks a second. Off the rails it soon stands
   still. at: where it is by that count, vx and vz how far it goes in one step; was: where it was a step ago; cargo: the animal that rides in it */
const CARTMAX = .4; ANIMALS.minecart = {cart:true, speed:0, tall:.7, half:.49, health:6, kid:0, seat:-.4125, goals:[]}; EGGS[MINECART] = 'minecart';
// the two ends of each shape the way a cart sees them: where it goes down, that end lies one lower
const TRACK9 = [[[0,0,-1],[0,0,1]],[[-1,0,0],[1,0,0]],[[-1,-1,0],[1,0,0]],[[-1,0,0],[1,-1,0]],[[0,0,-1],[0,-1,1]],[[0,-1,-1],[0,0,1]],[[0,0,1],[1,0,0]],[[0,0,1],[-1,0,0]],[[0,0,-1],[-1,0,0]],[[0,0,-1],[1,0,0]]];
const cartRail = (x,y,z) => { const i = Math.floor(x), k = Math.floor(z); let j = Math.floor(y); if(railAt(i,j-1,k)) j--; const r = railAt(i,j,k); return r && {i,j,k,r}; };
function onTrack(x, y, z){                                               // the place on the rail that belongs to this one: [x, y, z], or null
  const q = cartRail(x,y,z); if(!q) return null; const {i,j,k} = q, [v,w] = TRACK9[q.r[1]], x0 = i+.5+v[0]*.5, y0 = j+.0625+v[1]*.5, z0 = k+.5+v[2]*.5, a = (w[0]-v[0])*.5, b = w[1]-v[1], c = (w[2]-v[2])*.5, t = !a ? z-k : !c ? x-i : ((x-x0)*a+(z-z0)*c)*2;
  return [x0+a*t, y0+b*t+(b<0 ? 1 : b>0 ? .5 : 0), z0+c*t];
}
function alongTrack(x, y, z, far){                                       // a little farther along the same rail
  const q = cartRail(x,y,z); if(!q) return null; const {i,j,k} = q, s = q.r[1], [v,w] = TRACK9[s], a = w[0]-v[0], c = w[2]-v[2], l = Math.hypot(a,c); let h = s>1 && s<6 ? j+1 : j; x += a/l*far; z += c/l*far;
  if(v[1] && Math.floor(x)-i===v[0] && Math.floor(z)-k===v[2]) h += v[1]; else if(w[1] && Math.floor(x)-i===w[0] && Math.floor(z)-k===w[2]) h += w[1]; return onTrack(x,h,z);
}
const limit9 = v => v<-CARTMAX ? -CARTMAX : v>CARTMAX ? CARTMAX : v;
// one step off the rails: along the ground, where it is soon slow, or through the air
function looseStep(p, c){
  const v = {kind:p.kind, age:0, x:c.x, y:c.y, z:c.z, vy:0, ground:c.ground, steps:.01}, wet = depthIn(2,Math.floor(c.x),c.y,Math.floor(c.z))-c.y; if(wet>.1) c.vy = c.vy*.8-.004; c.vx = limit9(c.vx); c.vz = limit9(c.vz); if(c.ground){ c.vx *= .5; c.vy *= .5; c.vz *= .5; }
  const x = c.x, z = c.z; shift(v,c.vx,c.vy,c.vz); if(Math.abs(v.x-x-c.vx)>1e-6) c.vx = 0; if(Math.abs(v.z-z-c.vz)>1e-6) c.vz = 0; if(v.ground) c.vy = 0; Object.assign(c,{x:v.x, y:v.y, z:v.z, ground:v.ground}); if(!v.ground){ c.vx *= .95; c.vy *= .95; c.vz *= .95; }
}
function cartStep(p, rider){                                             // rider: where somebody in it pushes, or undefined when it is empty
  const c = p.at, q = cartRail(c.x,c.y,c.z); c.vy -= .04; if(!q) return looseStep(p,c);
  const {i,j,k,r} = q, s = r[1], before = onTrack(c.x,c.y,c.z), up = s>1 && s<6, g = .0078125; c.vy = 0; if(s===2) c.vx -= g; else if(s===3) c.vx += g; else if(s===4) c.vz += g; else if(s===5) c.vz -= g;
  // its speed points along the rail, whatever pushed it
  const [v,w] = TRACK9[s]; let a = w[0]-v[0], b = w[2]-v[2]; const l = Math.hypot(a,b); if(c.vx*a+c.vz*b<0){ a = -a; b = -b; } const fast = Math.min(2,Math.hypot(c.vx,c.vz)); c.vx = fast*a/l; c.vz = fast*b/l;
  let brake = r[0]===1 && !r[2]; if(rider && Math.hypot(rider.x,rider.z)>.1 && Math.hypot(c.vx,c.vz)<.1){ c.vx += rider.x*.012; c.vz += rider.z*.012; brake = false; } if(brake){ if(Math.hypot(c.vx,c.vz)<.03) c.vx = c.vz = 0; else { c.vx *= .5; c.vz *= .5; } }
  const x0 = i+.5+v[0]*.5, z0 = k+.5+v[2]*.5, A = (w[0]-v[0])*.5, B = (w[2]-v[2])*.5, t = !A ? c.z-k : !B ? c.x-i : ((c.x-x0)*A+(c.z-z0)*B)*2; c.x = x0+A*t; c.z = z0+B*t; let y = up ? j+1 : j; const part = rider ? .75 : 1, dx = limit9(c.vx*part), dz = limit9(c.vz*part);
  // what stands in its way: straight ahead its front counts, in a curve its middle
  const bent = s>5, X = c.x+dx+(bent || Math.abs(dx)<1e-4 ? 0 : Math.sign(dx)*.49), Z = c.z+dz+(bent || Math.abs(dz)<1e-4 ? 0 : Math.sign(dz)*.49), out = Math.floor(X)!==i || Math.floor(Z)!==k; const high = v[1] && Math.floor(X)-i===v[0] && Math.floor(Z)-k===v[2] || w[1] && Math.floor(X)-i===w[0] && Math.floor(Z)-k===w[2] ? j : y;
  if(out && !cartRail(X,high+.3,Z) && inTheWay(X-.05,high+.1,Z-.05,X+.05,high+.65,Z+.05)) c.vx = c.vz = 0; else { c.x += dx; c.z += dz; }
  if(v[1] && Math.floor(c.x)-i===v[0] && Math.floor(c.z)-k===v[2]) y += v[1]; else if(w[1] && Math.floor(c.x)-i===w[0] && Math.floor(c.z)-k===w[2]) y += w[1];
  const slow = rider ? .997 : .96; c.vx *= slow; c.vz *= slow; const now = onTrack(c.x,y,c.z); if(now && before){ const d = (before[1]-now[1])*.05, f = Math.hypot(c.vx,c.vz); if(f>0){ c.vx *= (f+d)/f; c.vz *= (f+d)/f; } y = now[1]; } c.y = y; c.ground = true;
  const I = Math.floor(c.x)-i, K = Math.floor(c.z)-k; if(I || K){ const f = Math.hypot(c.vx,c.vz); c.vx = f*I; c.vz = f*K; }
  if(r[0]===1 && r[2]){ const f = Math.hypot(c.vx,c.vz); if(f>.01){ c.vx += c.vx/f*.06; c.vz += c.vz/f*.06; } else if(s===1){ if(carries(blockAt(i-1,j,k))) c.vx = .02; else if(carries(blockAt(i+1,j,k))) c.vx = -.02; } else if(s===0){ if(carries(blockAt(i,j,k-1))) c.vz = .02; else if(carries(blockAt(i,j,k+1))) c.vz = -.02; } }
  if(r[0]===3 && r[2]){ if(p===riding){ getOff(); tell('This rail lets you off',1800); } if(p.cargo) hopOut(p); }
}
// where it is drawn, and how it lies: seen from a little before and a little behind it
function showCart(p, dt=0){ if(bodyOf(p).boat) return showBoat(p,dt);
  const m = onTrack(p.x,p.y,p.z); if(!m){ p.headPitch *= .8; const v = Math.hypot(p.vx,p.vz); if(v>.6){ let d = turnTo(p.yaw,Math.atan2(-p.vz,p.vx)); if(Math.abs(d)>Math.PI/2) d -= Math.sign(d)*Math.PI; p.yaw += d*Math.min(1,dt*10); } return; }
  const a = alongTrack(p.x,p.y,p.z,.3) || m, b = alongTrack(p.x,p.y,p.z,-.3) || m, d = [a[0]-b[0],a[1]-b[1],a[2]-b[2]], h = Math.hypot(d[0],d[2]); p.y = (a[1]+b[1])/2; if(h<.01) return; let yaw = Math.atan2(-d[2],d[0]), tilt = Math.atan2(d[1],h);
  if(Math.abs(turnTo(p.yaw,yaw))>Math.PI/2){ yaw += Math.PI; tilt = -tilt; } p.yaw += turnTo(p.yaw,yaw); p.headPitch = tilt;
}
function rollCart(p, dt){
  if(!p.at || Math.hypot(p.x-p.seenX,p.z-p.seenZ)>.02 || Math.abs(p.y-p.seenY)>.3){ p.at = {x:p.x, y:p.y, z:p.z, vx:0, vy:0, vz:0, ground:false}; p.was = {...p.at}; p.beat9 = 0; } else if(p.vx!==p.gaveX || p.vz!==p.gaveZ){ p.at.vx += (p.vx-p.gaveX)/20; p.at.vz += (p.vz-p.gaveZ)/20; p.at.vy += Math.max(0,p.vy)/20; if(p.vy>1) p.at.y += .1; }          // an explosion throws it
  let push9; if(p===riding){ p.kick = Math.max(0,(p.kick||0)-dt); p.soft = Math.abs(p.soft)>.01 ? p.soft*Math.exp(-dt*8) : 0; const f = p.kick>0 ? 1 : -(rein.z||0), s = p.kick>0 ? 0 : rein.x||0, y = yawOf(headQ), S = Math.sin(y), C = Math.cos(y); push9 = {x:-S*f+C*s, z:-C*f-S*s}; } else if(p.cargo) push9 = {x:0,z:0};
  p.beat9 += dt; for(let n=0;p.beat9>=.05 && n<4;n++){ p.beat9 -= .05; p.was = {x:p.at.x, y:p.at.y, z:p.at.z}; nudged(p); cartStep(p,push9); } p.beat9 = Math.min(p.beat9,.05);
  const f = p.beat9/.05, a = p.was, b = p.at; p.x = a.x+(b.x-a.x)*f; p.y = a.y+(b.y-a.y)*f; p.z = a.z+(b.z-a.z)*f; p.ground = b.ground; p.vx = p.gaveX = b.vx*20; p.vz = p.gaveZ = b.vz*20; p.vy = 0; p.wet = false; settled9(p,dt); if(p===riding) inSeat(p);
}
const settled9 = (p, dt) => { showCart(p,dt); p.seenX = p.x; p.seenY = p.y; p.seenZ = p.z; const q = p.cargo; if(q){ if(q.gone || q.dying || q.inside!==p){ p.cargo = null; return; } q.x = p.x; q.y = p.y+.19; q.z = p.z; } };
// somebody else sits in it: it is where they are, and its speed is theirs
function cartWith(p, m, dt){ if(bodyOf(p).boat) return boatWith(p,m,dt); const x = p.x, z = p.z; p.x = m.x; p.y = m.y-seatOf(p); p.z = m.z; if(dt){ p.vx = p.gaveX = (p.x-x)/dt; p.vz = p.gaveZ = (p.z-z)/dt; } p.at = {x:p.x, y:p.y, z:p.z, vx:limit9(p.vx/20), vy:0, vz:limit9(p.vz/20), ground:true}; p.was = {...p.at}; p.beat9 = 0; settled9(p,dt); }
/* Whoever walks into a cart pushes it, and carts push each other. One that rolls along empty takes along the animal it runs into */
function nudged(p){
  const c = p.at, moves = Math.hypot(c.vx,c.vz); if(p!==riding) for(const f of [playing && !riding && !bodiless() ? player.pos : null,...(net.on && net.mode==='w' ? net.mates.values() : [])]){ if(!f || f.rides || f.y-c.y>.7 || c.y-f.y>1.8) continue; const x = c.x-f.x, z = c.z-f.z; if(Math.abs(x)>.79 || Math.abs(z)>.79) continue; const d = Math.hypot(x,z); if(d<.01) continue; const k = Math.min(1,1/d)*.05; c.vx += x/d*k; c.vz += z/d*k; }
  for(const q of herded() ? [] : close.all){ if(q===p || q.gone || q.dying || Math.abs(q.x-c.x)>1.6 || Math.abs(q.z-c.z)>1.6) continue;
    if(bodyOf(q).cart){ const o = q.at; if(!o || bodyOf(q).boat) continue; const x = o.x-c.x, z = o.z-c.z, d = Math.hypot(x,z); if(Math.abs(x)>1.18 || Math.abs(z)>1.18 || d<.01 || Math.abs(o.y-c.y)>.7 || Math.abs(x*Math.cos(p.yaw)-z*Math.sin(p.yaw))/d<.8) continue; const k = Math.min(1,1/d)*.05, mx = (c.vx+o.vx)/2, mz = (c.vz+o.vz)/2; c.vx = c.vx*.2+mx-x/d*k; c.vz = c.vz*.2+mz-z/d*k; o.vx = o.vx*.2+mx+x/d*k; o.vz = o.vz*.2+mz+z/d*k; continue; }
    const r = roomOf2(q)+.6; if(q.inside || q===riding || q.led || q.perch>0 || Math.abs(q.x-c.x)>r || Math.abs(q.z-c.z)>r || Math.abs(q.y-c.y)>.7) continue; if(moves>.1 && !p.cargo && p!==riding && !p.led && roomOf2(q)<.75 && !q.wet){ calmDown(q); p.cargo = q; q.inside = p; q.vx = q.vy = q.vz = 0; continue; } const x = c.x-q.x, z = c.z-q.z, d = Math.hypot(x,z); if(d<.01) continue; const k = Math.min(1,1/d)*.0125; c.vx += x/d*k; c.vz += z/d*k; }
}
// an animal in a cart: it only looks around. True while it sits there
function insideCart(p, dt){ const c = p.inside; if(!c) return false; if(c.gone || c.cargo!==p || !pigs().includes(c)){ p.inside = null; return false; } p.vx = p.vy = p.vz = 0; p.ground = true; p.swing *= .8; p.way = null; return true; }
function hopOut(c){ const q = c.cargo; if(!q) return; c.cargo = null; q.inside = null; for(const [a,b] of [[0,1],[0,-1],[1,0],[-1,0]]){ const C = Math.cos(c.yaw), S = Math.sin(c.yaw), d = (bodyOf(c).boat ? .75 : .55)+roomOf2(q), x = c.x+(a*C+b*S)*d, z = c.z+(-a*S+b*C)*d; for(const y of [c.y+.05,c.y+1.05]) if(!bumps(x,y,z,roomOf2(q)-.02,bodyOf(q).tall*sizeOf(q)-.02)){ q.x = x; q.y = y; q.z = z; return; } } q.y = c.y+.8; }
// where you sit in one: a little lower than you stand, softly at first
function inSeat(p){ const y = p.y+seatOf(p); if(bodyOf(p).boat) [player.pos.x,player.pos.z] = aboard(p,seatOn(p)); else{ player.pos.x = p.x; player.pos.z = p.z; } player.pos.y = y+(p.soft||0); player.vy = 0; }

/* a detector rail feels a cart that stands on it, and lets go a second after the last one. The first phone feels for all */
const felt = new Map(); let feltAt = 0;
function feelRails(){
  const now = performance.now(); if(now-feltAt<100 || lookOnly() || busy() || herded()) return; feltAt = now; const list = [];
  for(const p of nearby()) if(p.kind==='minecart' && !p.gone){ const q = cartRail(p.x,p.y,p.z); if(!q || q.r[0]!==2) continue; felt.set(wireKey(q.i,q.j,q.k),{x:q.i, y:q.j, z:q.k, t:now, of:edits}); if(!q.r[2]) list.push([q.i,q.j,q.k,RAILID9[2][q.r[1]][1]]); }
  for(const [n,f] of felt){ if(f.of!==edits){ felt.delete(n); continue; } if(now-f.t<1000) continue; felt.delete(n); const r = railAt(f.x,f.y,f.z); if(r && r[0]===2 && r[2]) list.push([f.x,f.y,f.z,RAILID9[2][r[1]][0]]); } if(list.length){ changeMany(list); stirWires(list.flatMap(([x,y,z]) => [[x,y,z],[x,y-1,z]])); }
}
function putCart(){                                                      // a minecart in the hand: onto the rail you point at
  const q = target && target.plant; if(!q || !RAILNO9.has(plantId(q.kind))) return tell('A minecart stands on rails', 2400); const at = onTrack(q.x+.5,q.y+.1,q.z+.5); if(nearby().some(p => p.kind==='minecart' && !p.gone && Math.hypot(p.x-at[0],p.z-at[2])<.6 && Math.abs(p.y-at[1])<.8)) return;
  buzz(); if(herded()) return askLead('egg',{x:at[0],y:at[1],z:at[2]},MINECART); showCart(addPig(at[0],at[1],at[2],{kind:'minecart', yaw:Math.PI/2})); save();
}
// a tap on one: get in. If an animal sits in it, that gets out first
function useCart(p){ if(acting){ if(p.cargo){ hopOut(p); save(); } return; } if(riding) return; if(behind.boat) return; if(p.led || p.taken || p.id && rowerOf(p)) return bodyOf(p).boat ? hopIn(p) : tell('Somebody sits in it'); const boat = bodyOf(p).boat; if(p.cargo && !boat){ hopOut(p); buzz(); return; } if(!boat && herded() && nearby().some(q => q!==p && !bodyOf(q).cart && Math.abs(q.x-p.x)<.1 && Math.abs(q.z-p.z)<.1)) return askLead('use',p,0); p.kick = vr && !padOn ? boat ? 1e9 : 2.5 : 0; p.soft = player.pos.y-p.y-seatOf(p); getOn(p); }
