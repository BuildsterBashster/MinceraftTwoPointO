/* ---------- main loop ---------- */
let touchShown = false, barShown = false, offShown = false, prevButtons = [], turned = false, repeat = 0, last = performance.now(), optHeld = 0, padNow = null;
const dead = v => Math.abs(v||0) < .15 ? 0 : v;
function step(dt){
  const pad = padNow = readPad();
  updateHead();
  let mx=0, mz=0, jump=false, sink=false;
  if(pad){
    const b = pad.buttons, hit = i => b[i] && !prevButtons[i];
    mx = dead(pad.axes[0]); mz = dead(pad.axes[1]);
    const rx = dead(pad.axes[2]), ry = dead(pad.axes[3]);
    if((playing || lens.on) && b[17]) aimHere(prevButtons[17]);                       // the touchpad, for as long as it is pressed
    if(!playing) menuPad(b, hit, pad.axes, dt);
    else if(bag.open){ bagStep(b, hit, pad.axes, dt); mx = mz = 0; }
    else{
      if(Math.abs(rx)>.6 && !turned){ if(bigNow()) aroundTable(Math.sign(rx)*30*RAD); else player.yaw -= Math.sign(rx)*30*RAD; turned = true; }
      if(Math.abs(rx)<.3) turned = false;
      if(bigNow() && vr){ if(Math.abs(ry)>.25 && Math.abs(rx)<.5) sizeTable(Math.exp(-ry*1.1*dt)); } else if(!(orient && sensing())) player.pitch = Math.max(-1.5, Math.min(1.5, player.pitch - ry*2*dt));
      repeat -= dt; const build = !lookOnly() && !(bigNow() && vr && yard.at>=0 && (hit(6) || hit(7))); if(!build && !lookOnly()) deskPress(yard.at);
      if(build){
      if(hit(7) || (b[7] && repeat<=0)){ destroy(); repeat = hit(7)?.4:.2; }           // R2 breaks, L2 places and uses
      if(hit(6) || (b[6] && repeat<=0)){ place(); repeat = hit(6)?.4:.2; }
      if(hit(4)||hit(14)) turnBar(-1);
      if(hit(5)||hit(15)) turnBar(1);
      if(hit(12)) pickAimed();
      if(hit(13)){ away = !away; changed(); }
      if(b[9]){ const was = optHeld; optHeld += dt; if(was<1 && optHeld>=1){ if(inGarden()) keepStatue(); else tell(saveSlot(1) ? 'Saved to slot 1' : 'Could not save'); buzz(); } } else optHeld = 0;          // Options held down for a second: a quick save
      if(hit(3)) openBag();
      }
      if(riding || behind.boat){ if(hit(1)) getOff(); } else if(inGarden() && (yard.fly || yard.big) || player.wet) sink = b[1]; else if(hit(1) && player.bed) getUp(); else if(hit(1) && vr) sitDown(!player.flat, player.sit);
      if(hit(10) && inGarden() && vr) changeStature();
      if(hit(2)) aimController = !aimController;
      if(hit(9)||hit(11)){ recenter(); aimHere(); strollLevel(); }
      if(hit(8)) openMenu();
      jump = b[0];
    }
    prevButtons = b.slice();
  }
  padOn = !!pad;
  const showTouch = playing && !vr && isTouch && !padOn, showBar = playing && !vr && (ar.on || !lookOnly());
  if(showTouch!==touchShown){ touchShown = showTouch; $('touch').style.display = showTouch ? 'block' : 'none'; }
  const off = showTouch && (!!riding && riding.kind!=='pig' || !!behind.boat); if(off!==offShown){ offShown = off; $('bOff').style.display = off ? 'block' : 'none'; }
  if(showBar!==barShown){ barShown = showBar; $('hold').style.display = showBar ? 'block' : 'none'; }
  nightShade(dt); if(!playing){ if(!lens.on){ player.sit = player.flat = false; player.low = 0; } getUp(); return; }
  if(showTouch){
    mx += touch.x; mz += touch.y; jump = jump || touch.jump;
    touch.repeat -= dt;
    if(touch.repeat<=0 && (touch.place||touch.break)){ touch.place ? place() : destroy(); touch.repeat = .28; }
  }
  if(vr && walking && !padOn) mz = -1;
  if(player.sit && (!vr || riding || behind.boat || jump || Math.hypot(mx,mz)>.5)){ player.hop = jump; sitDown(false); } if(player.sit) mx = mz = 0;
  if(player.bed){ if(jump || Math.hypot(mx,mz)>.5) getUp(); else return sleepOn(dt); }
  if(player.hop){ if(!jump) player.hop = false; jump = false; }           // the press that got you up does not make you jump as well
  { const to = wentDown(); player.low += (to-player.low)*Math.min(1,dt*(player.flat ? 4 : 7)); if(Math.abs(player.low-to)<.004) player.low = to; } if(vr) lieHint(dt);
  player.rise = player.rise>.002 ? player.rise*Math.exp(-dt*13) : 0; const p = player.pos;
  if(riding && rideAlong(jump, dt, mx, mz) || behind.boat && rideBehind(jump, dt)) return;
  if(!blockReady()) return;                                   // wait for the ground to exist
  if(feet.on) strollMove(dt); if(inGarden() && (bigNow() ? bigMove(dt, mx, mz, jump, sink) : yardMove(dt, mx, mz, jump, sink))) return;
  const wet = depthIn(2,Math.floor(p.x),p.y,Math.floor(p.z))-p.y, hot = depthIn(3,Math.floor(p.x),p.y,Math.floor(p.z))-p.y, swimming = wet>.4 || hot>.4; player.wet = swimming; if(swimming && player.sit) sitDown(false);
  const yaw = yawOf(headQ), s = Math.sin(yaw), c = Math.cos(yaw), X = Math.floor(p.x), Z = Math.floor(p.z), on = blockAt(X,Math.floor(p.y-.1),Z), leaf = plantAt(X,Math.floor(p.y+.2),Z), web = !!leaf && leaf.kind===WEB, climb = !swimming && (WAY[blockAt(X,Math.floor(p.y+.2),Z)]==='cling' || !!leaf && CLIMBS.has(leaf.kind)), sp = (web ? .9 : hot>.02 ? 1.4 : swimming ? 2.6 : wet>.02 ? 3.2 : STICKY.has(on) ? 1.75 : 4.3)*dt;
  const tx = mx*c+mz*s, tz = -mx*s+mz*c; player.edge = false;
  move('x', tx*sp);
  move('z', tz*sp);
  const drift = carry(player, p, wet, hot, dt); if(drift){ move('x', drift[0]*dt); move('z', drift[1]*dt); }                 // rivers and currents take you along
  if(player.flung){ const f = player.flung, k = Math.exp(-dt*(swimming ? 5 : player.ground ? 11 : 1.9)); move('x', f.x*dt); move('z', f.z*dt); f.x *= k; f.z *= k; if(Math.abs(f.x)+Math.abs(f.z)<.25) player.flung = null; }          // thrown by an explosion
  if(swimming) swim(dt, tx, tz, jump, sink, hot>.4); else { player.vy = Math.max(-30, player.vy - 20*dt); if(jump && player.ground) player.vy = STICKY.has(on) ? 5 : 7; if(web) player.vy = Math.max(-1,Math.min(1.2,player.vy)); else if(climb) player.vy = jump || player.edge && Math.hypot(tx,tz)>.1 ? 2.35 : Math.max(player.vy,-3); }
  if(drift && drift[2]) player.vy += drift[2]*dt*4.46;                       // falling water presses you down
  player.ground = false;
  move('y', player.vy*dt);
}
const blockReady = () => { const c = chunkAt(player.pos.x, player.pos.z); return !!(c&&c.data); };
