/* ---------- boats ----------
   Like the minecarts they live in the list of the animals. They move as in Java Edition, twenty steps a second, drawn smoothly in between: water carries them at two thirds of their height, a pull on the
   oars adds a little speed and the water takes a tenth of it away, so they soon go eight blocks a second. On land they hardly move, on ice they fly. at: where it is by that count, vx vy vz how far it goes
   in one step, yaw where its bow points, turn how fast it swings round (degrees a step), state: 1 floating, 2 under water, 3 under water that flows, 4 on land, 5 in the air; row: which oars are pulling */
ANIMALS.boat = {cart:true, boat:true, speed:0, tall:.5625, half:.6875, health:4, kid:0, seat:-.4125, goals:[]}; for(let i=0;i<10;i++) EGGS[BOAT+i] = 'boat';
const HULL9 = .6875-1e-4, DECK9 = .5625, SLIPPERY9 = new Map([['Ice',.98],['Packed Ice',.98],['Blue Ice',.989],['Slime Block',.8]].map(([n,v]) => [number(n),v])), PULL9 = Math.PI/8;
const wetHigh = (x, y, z, id) => isWet(blockAt(x,y+1,z)) ? 1 : E.DEEP[id];
function hullCells(c, y, see){ for(let x=Math.floor(c.x-HULL9);x<=Math.floor(c.x+HULL9);x++) for(let z=Math.floor(c.z-HULL9);z<=Math.floor(c.z+HULL9);z++) see(x,y,z,blockAt(x,y,z)); }
function boatState(c){
  const top = c.y+DECK9; let deep = 0; hullCells(c, Math.floor(top), (x,y,z,id) => { if(isWet(id) && top+.001<y+wetHigh(x,y,z,id)) deep = E.LEVEL[id] || deep===3 ? 3 : 2; }); if(deep){ c.level = top; return deep; }
  c.level = -1e9; hullCells(c, Math.floor(c.y), (x,y,z,id) => { if(isWet(id)) c.level = Math.max(c.level,y+wetHigh(x,y,z,id)); }); if(c.y<c.level) return 1;
  let f = 0, n = 0; const b = c.y-.001; hullCells(c, Math.floor(b), (x,y,z,id) => { if(inTheWay(Math.max(x,c.x-HULL9),b,Math.max(z,c.z-HULL9),Math.min(x+1,c.x+HULL9),c.y-1e-6,Math.min(z+1,c.z+HULL9))){ f += SLIPPERY9.get(id)||.6; n++; } }); if(n){ c.slip = f/n; return 4; } return 5;
}
// how high the water stands over a boat that fell in
function risenTo(c){ for(let y=Math.floor(c.y+DECK9), n=0;n<9;y++,n++){ let h = 0; hullCells(c, y, (x,j,z,id) => { if(isWet(id)) h = Math.max(h,wetHigh(x,j,z,id)); }); if(h<1) return y+h; } return c.y+DECK9; }
function boatStep(p, pull){                                              // pull: which way the one at the oars pulls, or null
  const c = p.at, old = c.state; if(!loadedAt(Math.floor(c.x),Math.floor(c.z))){ c.vx = c.vy = c.vz = c.turn = 0; return; } let s = c.state = boatState(c);
  if(s===2 || s===3){ if(++c.out===60){ if(p===riding){ getOff(); tell('Under water nobody can stay in a boat',2500); } if(p.cargo) hopOut(p); } } else c.out = 0;
  if(s<4){ const f = currentAt(c.x,c.y+.05,c.z), r = !f && c.y<SEA && E.flow(c.x,c.z); if(f){ c.vx += f[0]*.014; c.vz += f[1]*.014; } else if(r){ c.vx += r[0]*.005; c.vz += r[1]*.005; } }          // the current takes it along
  if(old===5 && s<4){ c.y = risenTo(c)-DECK9+.101; c.vy = 0; c.state = 1; }                                       // it falls onto water: there it stays
  else { let slow = .05, lift = 0, fall = -.04; if(s===1){ lift = (c.level-c.y)/DECK9; slow = .9; } else if(s===3){ fall = -.0007; slow = .9; } else if(s===2){ lift = .01; slow = .45; } else slow = s===5 ? .9 : c.slip;
    c.vx *= slow; c.vy += fall; c.vz *= slow; c.turn *= slow; if(lift>0) c.vy = (c.vy+lift*.06153846)*.75; }
  c.row = [false,false]; if(pull){ const {L,R,F,B} = pull; let f = 0; if(L) c.turn--; if(R) c.turn++; if(L!==R && !F && !B) f += .005; c.yaw -= c.turn*RAD; if(F) f += .04; if(B) f -= .005; c.vx -= Math.sin(c.yaw)*f; c.vz -= Math.cos(c.yaw)*f; c.row = [R&&!L||F,L&&!R||F]; }
  const n = Math.max(1,Math.ceil(Math.max(Math.abs(c.vx),Math.abs(c.vy),Math.abs(c.vz))/.4)), v = {kind:'boat', look:p.look, age:0, x:c.x, y:c.y, z:c.z, vy:0, ground:c.state===4, steps:.01};          // on ice it goes so fast that it would jump through walls
  for(let i=0;i<n;i++){ const {x,y,z} = v; shift(v,c.vx/n,c.vy/n,c.vz/n); if(Math.abs(v.x-x-c.vx/n)>1e-6) c.vx = 0; if(Math.abs(v.z-z-c.vz/n)>1e-6) c.vz = 0; if(Math.abs(v.y-y-c.vy/n)>1e-6) c.vy = 0; } c.x = v.x; c.y = v.y; c.z = v.z;
  hullCells(c, Math.floor(c.y+DECK9), (x,y,z) => { const q = planted(x,y,z); if(q>=0 && plantId(q)===PLANT+PAD && y+.09>c.y) changeBlock(x,y,z,0); });                                              // lily pads give way
  for(const i of [0,1]) c.oar[i] = c.row[i] ? c.oar[i]+PULL9 : 0;
}
/* what whoever sits in it wants. On the flat screen left and right turn the boat, and the view with it. In Cardboard your view must never be turned: there the boat turns by itself to where you look */
function pulls(p){
  const x = rein.x||0, z = rein.z||0, look = new V3(0,0,-1).applyQuaternion(headQ), c = p.at; let F = z<-.3, B = z>.3, L = x<-.4, R = x>.4; if(p.kick>0) F = look.y>-.6;
  if(vr && F && !L && !R){ const to = turnTo(c.yaw,yawOf(headQ))+c.turn*9*RAD; if(to>.09) L = true; else if(to<-.09) R = true; } return {L,R,F,B};          // it swings on for a while, so it stops pulling early enough
}
function rowBoat(p, dt){
  if(!p.at || p.at.oar===undefined || Math.hypot(p.x-p.seenX,p.z-p.seenZ)>.02 || Math.abs(p.y-p.seenY)>.3){ p.at = {x:p.x, y:p.y, z:p.z, vx:0, vy:0, vz:0, yaw:p.yaw, turn:0, state:0, out:0, slip:.6, level:0, row:[false,false], oar:[0,0]}; p.was = {...p.at, oar:[0,0]}; p.beat9 = 0; } else if(p.vx!==p.gaveX || p.vz!==p.gaveZ){ p.at.vx += (p.vx-p.gaveX)/20; p.at.vz += (p.vz-p.gaveZ)/20; p.at.vy += Math.max(0,p.vy)/20; if(p.vy>1) p.at.y += .1; }          // an explosion throws it
  const mine = p===riding; if(mine) p.soft = Math.abs(p.soft)>.01 ? p.soft*Math.exp(-dt*8) : 0; const before = p.yaw;
  p.beat9 += dt; for(let n=0;p.beat9>=.05 && n<4;n++){ p.beat9 -= .05; p.was = {...p.at, oar:p.at.oar.slice()}; besideBoat(p); boatStep(p, mine ? pulls(p) : null); } p.beat9 = Math.min(p.beat9,.05);
  const f = p.beat9/.05, a = p.was, b = p.at; p.x = a.x+(b.x-a.x)*f; p.y = a.y+(b.y-a.y)*f; p.z = a.z+(b.z-a.z)*f; p.yaw = a.yaw+(b.yaw-a.yaw)*f; p.oars = b.oar.map((v,i) => v ? v-PULL9*(1-f) : 0); p.ground = b.state===4; p.vx = p.gaveX = b.vx*20; p.vz = p.gaveZ = b.vz*20; p.vy = 0; p.wet = false; settledBoat(p, p.yaw-before);
  if(mine){ if(!vr) player.yaw += p.yaw-before; inSeat(p); }
}
// where everybody in it sits: one alone in the middle, two one behind the other, and an animal beside a person looks to the side
const crewed = p => p===riding || !!p.led, aboard = (p, on) => [p.x-Math.sin(p.yaw)*on, p.z-Math.cos(p.yaw)*on];
function settledBoat(p, turned=0){
  p.seenX = p.x; p.seenY = p.y; p.seenZ = p.z; if(behind.boat===p) sitBehind(p,turned); const q = p.cargo; if(!q) return; if(q.gone || q.dying || q.inside!==p){ p.cargo = null; return; } [q.x,q.z] = aboard(p, crewed(p) ? -.4 : 0); q.y = p.y+(p.look===9 ? .5 : .1875); if(crewed(p)) q.yaw = p.yaw+((q.id|0)%2 ? 1 : -1)*Math.PI/2; else q.yaw += turned;
}
/* Somebody else rows it: it is where they are. Its oars move when it does */
function boatWith(p, m, dt){
  const x = p.x, z = p.z, y0 = p.yaw; [p.x,p.z] = [m.x+Math.sin(m.rideYaw)*seatOn(p),m.z+Math.cos(m.rideYaw)*seatOn(p)]; p.y = m.y-seatOf(p); p.yaw += turnTo(p.yaw,m.rideYaw)*Math.min(1,dt*14); if(dt){ p.vx = p.gaveX = (p.x-x)/dt; p.vz = p.gaveZ = (p.z-z)/dt; oarsBy(p, Math.hypot(p.vx,p.vz), turnTo(y0,p.yaw)/dt, dt); }
  p.at = {x:p.x, y:p.y, z:p.z, vx:p.vx/20, vy:0, vz:p.vz/20, yaw:p.yaw, turn:0, state:1, out:0, slip:.6, level:0, row:[false,false], oar:[0,0]}; p.was = {...p.at}; p.beat9 = 0; settledBoat(p, turnTo(y0,p.yaw));
}
function oarsBy(p, v, w, dt){ p.oars = p.oars||[0,0]; const row = v>1.2 ? [true,true] : Math.abs(w)>.5 ? [w<0,w>0] : [false,false]; for(const i of [0,1]) p.oars[i] = row[i] ? p.oars[i]+PULL9*20*dt : 0; }
function showBoat(p, dt){ if(!dt) return; const v = p.seenAt9 ? Math.hypot(p.x-p.seenAt9[0],p.z-p.seenAt9[1])/dt : 0, w = p.seenAt9 ? turnTo(p.seenAt9[2],p.yaw)/dt : 0; p.seenAt9 = [p.x,p.z,p.yaw]; if(p.led) oarsBy(p,v,w,dt); else p.oars = [0,0]; }          // on the phones that only look on
/* Two in a boat: whoever comes second sits behind the one who rows. behind.boat: where I sit like that. If the rower gets off, the second one takes the oars */
const behind = {boat:null, alone:0}, rowerOf = p => [...net.mates.values()].find(m => m.rides===p.id && !m.guest), guestOf = p => p.id && [...net.mates.values()].find(m => m.rides===p.id && m.guest);
const seatOn = p => p.cargo || behind.boat===p || guestOf(p) ? .2 : 0;                                    // how far in front of the middle whoever rows sits
function hopIn(p){ if(p.cargo || guestOf(p) || !p.id) return tell('This boat is full', 2200); behind.boat = p; behind.alone = 0; letGo = false; walking = false; player.vy = 0; if(player.sit) sitDown(false); sitBehind(p); tell('You sit behind. '+OFF(), 4000); buzz(); soon(); }
// off the boat: onto dry land if there is some beside it, best where you look. Otherwise into the water
function stepAshore(p){
  const way = yawOf(headQ), top = Math.floor(p.y+DECK9); for(const turned of [0,.7,-.7,1.4,-1.4,2.1,-2.1,Math.PI]) for(const k of [1.3,1.7]) for(const y of [top+1,top,top-1]){ const x = p.x-Math.sin(way+turned)*k, z = p.z-Math.cos(way+turned)*k, id = blockAt(Math.floor(x),y-1,Math.floor(z)); if(!id || isFluid(id) || isFluid(blockAt(Math.floor(x),y,Math.floor(z)))) continue;
    const to = new V3(x,y+.01,z); if(!inTheWay(x-.05,y-.5,z-.05,x+.05,y-.01,z+.05) || overlaps(to)) continue; player.pos.copy(to); return true; } return false;
}
function sitBehind(p, turned=0){ [player.pos.x,player.pos.z] = aboard(p,-.6); player.pos.y = p.y+seatOf(p); player.vy = 0; if(!vr) player.yaw += turned; }
function rideBehind(jump, dt){                                            // instead of walking, while I sit there
  const p = behind.boat; if(p.gone || !pigs().includes(p)){ behind.boat = null; return false; } if(!jump) letGo = true; else if(letGo){ getOff(); return false; }
  if(rowerOf(p)) behind.alone = 0; else if((behind.alone += dt)>.8){ behind.boat = null; p.led = null; p.taken = false; p.kick = vr && !padOn ? 1e9 : 0; p.soft = 0; p.at = null; getOn(p); return true; } sitBehind(p); return true;
}
/* Whoever walks against a boat pushes it, and an animal that touches an empty one climbs in, unless it lives in the water */
function besideBoat(p){
  const c = p.at, high = c.y+DECK9, push9 = (x, z, k) => { const d = Math.max(Math.abs(x),Math.abs(z)); if(d<.01) return; const s = Math.sqrt(d), m = Math.min(1,1/s)*.05*k/s; c.vx += x*m; c.vz += z*m; }; if(crewed(p)) return;
  for(const f of [playing && !riding && !bodiless() ? player.pos : null,...(net.on && net.mode==='w' ? net.mates.values() : [])]){ if(!f || f.rides || f.y>c.y+.02 || f.y+1.7<c.y) continue; const x = c.x-f.x, z = c.z-f.z; if(Math.abs(x)<1.19 && Math.abs(z)<1.19) push9(x,z,1); }
  if(herded()) return; for(const q of close.all){ if(q===p || q.gone || q.dying || q.inside || q===riding || q.led || q.perch>0 || Math.abs(q.x-c.x)>2.6 || Math.abs(q.z-c.z)>2.6 || q.y>high || q.y+bodyOf(q).tall*sizeOf(q)<c.y) continue; const boat = bodyOf(q).boat, r = (bodyOf(q).cart ? bodyOf(q).half : roomOf2(q))+.6875+(boat ? 0 : .2), x = c.x-q.x, z = c.z-q.z; if(Math.abs(x)>r || Math.abs(z)>r) continue;
    if(bodyOf(q).cart){ if(boat && q.at) push9(x,z,.5); continue; } if(!p.cargo && !guestOf(p) && roomOf2(q)<.6875 && !/^(swim|jet)$/.test(bodyOf(q).move||'')){ calmDown(q); p.cargo = q; q.inside = p; q.vx = q.vy = q.vz = 0; continue; } if(q.y<=c.y) push9(x,z,.25); }
}
/* a boat in the hand: onto the water you point at, or onto the ground, with its bow the way you look */
function putBoat(id){
  const wet = target && target.wet, c = wet || target && target.place; if(!c || c.y>=H) return; const eye = eyeNow(), d = scene.end.clone().sub(eye), low = wet ? c.y-1+wetHigh(c.x,c.y-1,c.z,blockAt(c.x,c.y-1,c.z)) : c.y, t = d.y<-1e-3 ? (low-eye.y)/d.y : -1;
  let x = eye.x+d.x*t, z = eye.z+d.z*t; if(!(t>0) || Math.floor(x)!==c.x || Math.floor(z)!==c.z){ x = c.x+.5; z = c.z+.5; } const fits = (a,b) => !bumps(a,low+.01,b,HULL9-.02,DECK9-.02); if(!fits(x,z)){ let ok = false; for(const [a,b] of [[c.x+.5,c.z+.5],[c.x+.7,z],[c.x+.3,z],[x,c.z+.7],[x,c.z+.3],[c.x+1,c.z+1],[c.x,c.z+1],[c.x+1,c.z],[c.x,c.z]]) if(!ok && fits(a,b)){ x = a; z = b; ok = true; } if(!ok) return tell('A boat needs more room', 2200); }
  buzz(); if(herded()) return askLead('egg',{x, y:low+.01, z},id); addPig(x,low+.01,z,{kind:'boat', look:id-BOAT, yaw:yawOf(headQ)}); save();
}
