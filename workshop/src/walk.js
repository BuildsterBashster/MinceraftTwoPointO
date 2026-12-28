/* ---------- walking with your own feet ----------
   In Cardboard, in the app: the phone knows where it is in the room (Walk.java in the app, through Google Play Services for AR), and what you do there happens here as well, a metre for a block: steps,
   leaning round a corner, crouching, a jump. The places come thirty times a second and a little late. So the game reckons on from the last one, and softly follows.
   at: the last place of your eyes that came in, in metres, and how fast they moved; pos: where the game thinks they are now; turn: how the room lies to the direction the head turns from; debt: how far a
   wall holds you back from where you really are; stand: how high the eyes are when you stand up straight, or sit or lie after circle; h: how much lower or higher they are now; over: how much higher than
   that they are when you stand. lost: since when the camera does not know where it is. In the dark it never will, and would only make the phone hot: so after a while it rests, and looks again now and then, ever more seldom */
const feet = {on:false, raw:'', n:-1, at:null, v:[0,0,0], pos:null, turn:null, debt:[0,0], stand:0, h:0, high:0, over:0, air:-1e9, told:-1e9, said:'', seen:-1e9, warned:false, turns:[], lost:0, run:false, rest:0, naps:0, shut:0, roll:0};
const CAMEYE = [.043,-.021,.065];                                          // from the phone's camera to between your eyes, along the camera's own axes: when the head only turns, the camera swings round, but you stay
const canStroll = () => !!(shell && shell.walk && shell.where), wantStroll = () => canStroll() && $('ownFeet').checked && vr && (playing || lens.on) && !ar.on && !title.on;
function strollOff(){ Object.assign(feet, {raw:'', n:-1, at:null, pos:null, turn:null, debt:[0,0], h:0, high:0, over:0, v:[0,0,0], turns:[]}); BODY[1] = 1.7; }
const lookRound = yes => { feet.run = yes; try{ shell.walk(yes); }catch(e){} }, feetNote = t => { $('feetNow').textContent = t; $('feetNow').hidden = false; };
const WHYNOT = {camera:'Your steps need the camera. Allow it for this app in the phone’s settings', install:'Your steps need Google Play Services for AR. Get it in the Play Store', never:'This phone cannot follow your steps', INSUFFICIENT_LIGHT:'Too dark to see your steps. Switch a light on, and leave the camera free', INSUFFICIENT_FEATURES:'The camera sees too little for your steps. Does the viewer cover it?', EXCESSIVE_MOTION:'Too fast to follow your steps', CAMERA_UNAVAILABLE:'Another app uses the camera, so your steps do not count', none:'Your steps do not count yet. The camera needs light and a free view'};
const FINAL9 = /^(camera|install|never)$/;                               // here looking again would not help
function strollShell(){                                                  // with every picture, in the app
  const w = wantStroll(), now = performance.now(); if(w!==feet.on){ feet.on = w; strollOff(); feet.said = ''; feet.shut = feet.naps = 0; feet.lost = w ? now : 0; lookRound(w); return; } if(!w) return;
  if(!playing){ if(feet.lost) feet.lost = now; feet.shut = feet.shut || now; if(feet.run && now-feet.shut>30000) lookRound(false); return; } if(feet.shut){ feet.shut = 0; if(!feet.run){ feet.lost = now; lookRound(true); } }          // in the menu nobody walks
  if(!feet.lost) return; const final = FINAL9.test(feet.raw), long = now-feet.lost;
  if(feet.run && !final && long>24000){ feet.rest = now+20000*Math.min(3,++feet.naps); lookRound(false); } else if(!feet.run && now>feet.rest){ feet.lost = now-15000; lookRound(true); }
  const s = feet.raw.split(' ').pop(), why = WHYNOT[s] || (long>6000 ? WHYNOT.none : ''); if(!why || why===feet.said || riding || player.bed || !final && long<(s==='EXCESSIVE_MOTION' ? 5000 : 2000) || now-feet.told<(final && feet.warned ? 1e9 : 8000)) return;
  if(final) feet.warned = true; feet.told = now; feet.said = why; tell(why, 6500); feetNote('Last time: '+why);
}
function takePlace(now){
  const s = shell.where(); if(headOffset!==null){ feet.turns.push([now, new Q().setFromAxisAngle(UP,headOffset).multiply(rawQ)]); if(feet.turns.length>60) feet.turns.shift(); } if(s===feet.raw) return; feet.raw = s;
  if(!s.startsWith('at ')){ if(s!=='wait') feet.at = null; if(!feet.lost) feet.lost = now; return; }
  const q = s.split(' ').slice(1).map(Number); if(q.length!==9 || q[0]===feet.n || !q.every(Number.isFinite)) return; const [n,age,,,,a,b,c,w] = q, came = now-Math.max(0,Math.min(400,age));
  const Z = [2*(a*c+w*b), 2*(b*c-w*a), 1-2*(a*a+b*b)], X = [1-2*(b*b+c*c), 2*(a*b+w*c), 2*(a*c-w*b)], Y = [2*(a*b-w*c), 1-2*(a*a+c*c), 2*(b*c+w*a)], is = [0,1,2].map(i => q[2+i]+X[i]*CAMEYE[0]+Y[i]*CAMEYE[1]+Z[i]*CAMEYE[2]);
  const old = feet.at, dt = old ? (n-feet.n)/1000 : 0, far = old ? Math.hypot(is[0]-old.is[0],is[1]-old.is[1],is[2]-old.is[2]) : 0; const gone = now-feet.seen>1000; feet.n = n; feet.seen = now; feet.at = {is, came};
  if(feet.lost){ const long = now-feet.lost; feet.lost = feet.naps = 0; if(!feet.pos) tell('Your real steps count now. Make some room around you', 5000); else if(long>3000) tell('Your steps count again', 2500); feet.said = ''; feetNote('Last time it followed your steps.'); }
  if(!feet.pos){ feet.pos = is.slice(); feet.stand = is[1]; feet.v = [0,0,0]; }
  else if(!old || !(dt>0 && dt<1)){ feet.stand = gone ? is[1] : feet.stand+is[1]-feet.pos[1]; feet.pos = is.slice(); feet.v = [0,0,0]; }          // it was away for a moment: go on from here. After longer, you stand
  else if(far>Math.max(.35,3*dt)){ feet.stand += is[1]-old.is[1]; feet.pos = is.slice(); feet.v = [0,0,0]; }           // it has found itself anew somewhere else in the room, but you have not moved
  else feet.v = is.map((v,i) => feet.v[i]+((v-old.is[i])/dt-feet.v[i])*.6);
  if(feet.turns.length){                                                 // how the room lies to the head: at the same moment both are turned the same way, except about the upright, however you hold your head
    const T = feet.turns, then = T.reduce((p,y) => Math.abs(y[0]-came)<Math.abs(p[0]-came) ? y : p)[1], first = T[Math.max(0,T.length-12)], last = T[T.length-1][1], f = first[1], fast = 2*Math.acos(Math.min(1,Math.abs(f.x*last.x+f.y*last.y+f.z*last.z+f.w*last.w)))/Math.max(.05,(now-first[0])/1000);
    // the camera's picture may stand on its side or on its head: usually the latter when the phone sits the other way round in the viewer. Whoever looks at the ceiling cannot tell, so what was seen before counts
    const ways = [[0,1],[Math.SQRT1_2,Math.SQRT1_2],[1,0],[Math.SQRT1_2,-Math.SQRT1_2]].map(([z,k]) => then.clone().multiply(new Q(a,b,c,w).multiply(new Q(0,0,z,k)).invert())), tilt = ways.map(d => Math.hypot(d.x,d.z)), way = () => feet.roll+(screenAngle()===270 || screenAngle()===-90 ? 2 : 0)&3, best = tilt.indexOf(Math.min(...tilt));
    if(tilt[way()]>tilt[best]+.25){ feet.roll = feet.roll+best-way()&3; feet.turn = null; } const D = ways[way()], to = turnTo(0,2*Math.atan2(D.y,D.w));
    if(Math.hypot(D.x,D.z)<.35) feet.turn = feet.turn===null ? to : feet.turn+turnTo(feet.turn,to)*(fast<.4 ? .06 : .006);
  }
}
// how far you have moved since the last picture, in blocks: to the side, up, and back, as the game lies. Null: it does not know
function strollStep(dt){
  const now = performance.now(); takePlace(now); const a = feet.at; if(!a || feet.turn===null || now-a.came>600) return null;
  const ahead = Math.min(.1,(now-a.came)/1000+.02), k = 1-Math.exp(-dt*26), d = a.is.map((v,i) => { const step = (v+feet.v[i]*ahead-feet.pos[i])*k; feet.pos[i] += step; return step; }), w = feet.turn+player.yaw, c = Math.cos(w), s = Math.sin(w);
  return [d[0]*c+d[2]*s, d[1], -d[0]*s+d[2]*c];
}
function treadTo(axis, d){                                               // like move(), but nobody hops up a block only because they lean against it
  if(!d) return; const p = player.pos, [R,T] = BODY, old = p[axis]; p[axis] += d; if(!overlaps(p)) return;
  if(player.ground){ const y = p.y; p.y = y+.5626; if(!overlaps(p)){ const g = groundFor(p.x-R,y,p.z-R,p.x+R,y+T,p.z+R,y+.5626); p.y = g>y ? g : y; player.rise += p.y-y; return; } p.y = y; }
  for(const part of [.5,.25,.125]){ p[axis] = old+d*part; if(!overlaps(p)) return; } p[axis] = old;          // as close as it goes
}
const roomFor = tall => { const p = player.pos, R = BODY[0]; return !inTheWay(p.x-R,p.y,p.z-R,p.x+R,p.y+tall,p.z+R); };
// Sitting or lying after circle: that you sink down for real as well does not count twice, and whoever rises for real rises here, too, from lying to sitting and from there to their feet
function roseUp(up, dt){
  if(up<0){ const d = up*Math.min(1,dt*3); feet.stand += d; feet.over -= d; return up-d; } feet.high = up>(player.flat ? .36 : .4) ? feet.high+dt : 0; if(feet.high<.35) return up;
  const by = player.flat ? .68*(LYING-1) : Math.abs(up-feet.over)<.3 ? feet.over : up; feet.high = 0; if(player.flat) player.flat = false; else player.sit = false; feet.stand += by; feet.over -= by; player.low = Math.max(0,player.low-by/.68); return up-by;          // the view goes on from where it is
}
function strollMove(dt){                                                 // with every picture while you play in Cardboard
  const d = strollStep(dt), p = player.pos, now = performance.now();
  if(!d){ feet.h *= Math.exp(-dt*2); if(BODY[1]<1.7 && roomFor(1.7)) BODY[1] = 1.7; return; }
  if(bigNow()){ const m = perMetre(); p.x += d[0]*m; p.y += d[1]*m; p.z += d[2]*m; feet.h = 0; return; }              // before the plate on the table: you walk round it
  let up = feet.pos[1]-feet.stand;
  if(player.sit) up = roseUp(up, dt); else if(up>.05){ feet.high += dt; if(feet.high>1.2) feet.stand += (up-.03)*Math.min(1,dt*3); } else{ feet.high = 0; if(up>-.1) feet.stand += up*Math.min(1,dt*.05); }          // who began sitting down stands up later; and a small error fades
  if(up>.04 && feet.v[1]>.7 && player.ground && now-feet.air>700 && !riding && !behind.boat && !player.sit && player.low<.05){ player.vy = 7; player.ground = false; feet.air = now; }
  const want = Math.max(-1.3,Math.min(now-feet.air<900 ? 0 : player.sit ? .7 : .3,up)), tall = want>-.03 ? 1.7 : Math.max(.55,1.7+want); if(tall<=BODY[1] || roomFor(tall)) BODY[1] = tall;          // under a low ceiling you stay down
  let h = Math.min(want,BODY[1]-1.7+Math.max(0,want)); if(h>0 && !player.sit && inTheWay(p.x-.1,p.y+1.5,p.z-.1,p.x+.1,p.y+1.72+h,p.z+.1)) h = 0; feet.h = h;
  if(riding || behind.boat || player.bed) return; const wx = feet.debt[0]+d[0], wz = feet.debt[1]+d[2];
  if(player.sit){ feet.debt = player.flat ? [0,0] : [wx,wz]; if(Math.hypot(...feet.debt)>.6) sitDown(false); return; }                 // it takes a step to get up
  const x0 = p.x, z0 = p.z; treadTo('x',wx); treadTo('z',wz); feet.debt = [wx-(p.x-x0),wz-(p.z-z0)]; const l = Math.hypot(...feet.debt);
  if(l>.42 && player.ground && autoJump()){ const y = p.y, [a,b] = feet.debt; p.y += 1.01; p.x += a; p.z += b; const free = !overlaps(p); p.y = y; p.x -= a; p.z -= b; if(free) player.vy = 7; }          // who walks on against a step goes up it
  if(l>.6) feet.debt = feet.debt.map(v => v*.6/l);
}
// "this is how high my eyes are": with the same button that sets the view straight, and when you sit or lie down. The camera looks again at once
const strollLevel = () => { if(feet.pos){ feet.over = player.sit ? Math.max(0,feet.over+feet.stand-feet.pos[1]) : 0; feet.stand = feet.pos[1]; } feet.rest = feet.naps = 0; };
