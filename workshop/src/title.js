/* ---------- behind the menu: islands in the sky ----------
   Every part of the menu has an island of its own (skyIsles in the engine), and the camera flies from one to the next. On the land stand things made of loose blocks:
   the name of the game, a ring that leads into your world, a small copy of the world you are about to make, statues that put themselves together, a controller that
   moves like the one in your hand. And you: whoever wears your skin lives here. */
const title = {on:false, page:'home', fov:50, slide:[0,0], eye:new V3(0,40,30), q:new Q(), fly:null, t:0, dt:0, aim:[0,0], sway:[0,0], tilt:null, pull:[0,0], show:{}, me:null, herd:[], launch:null, poked:-9, awake:0, spin:0, spinTo:0, back:0};
const still2 = matchMedia('(prefers-reduced-motion:reduce)').matches;           // whoever has asked the phone for less movement is spared the flights and the swaying
const wideScreen = () => innerWidth>innerHeight, clamp01 = v => v<0 ? 0 : v>1 ? 1 : v, soft = t => { t = clamp01(t); return t*t*t*(t*(t*6-15)+10); }, bounce = t => { t = clamp01(t)-1; return 1+2.2*t*t*t+1.2*t*t; }, ease = (a, b, dt, s) => a+(b-a)*(1-Math.exp(-dt*s));
/* What the camera sees on each page: at what it looks, from which side (turned, tilted), what has to fit in (wide, high) and how strong the lens is. show: which of the
   things made of loose blocks are there. The menu itself covers the left of a wide screen or the bottom of a high one, so the middle of the picture is moved aside. */
const PLACES = {
  home:{at:[1.6,38.5,2], turn:0, tilt:.03, w:17, h:14, lens:50, show:'logo'}, gate:{at:[37,44.6,-54], turn:0, tilt:.03, w:17, h:15, lens:54, show:'ring'}, map:{at:[66,36.6,-6], turn:-.55, tilt:-.5, w:17, h:15, lens:44, show:'map'},
  work:{at:[47,39.4,50], turn:.6, tilt:-.2, w:14, h:12.5, lens:46, show:'statue'}, fire:{at:[-14,33.7,66], turn:.3, tilt:-.15, w:12, h:8.5, lens:46, show:'fire'}, gear:{at:[-47,42.8,-42], turn:.25, tilt:.02, w:17, h:14.5, lens:46, show:'gears'},
  pad:{at:[-47,42.4,-42], turn:.25, tilt:-.1, w:12.5, h:10.5, lens:42, show:'pad'}, pack:{at:[-47,43,-42], turn:.25, tilt:-.04, w:16, h:13, lens:46, show:'blocks'}, all:{at:[1,37,0], turn:.5, tilt:-.24, w:52, h:34, lens:46, show:'logo'}, ask:{at:[4,39.6,4], turn:-.42, tilt:-.02, w:15, h:13, lens:48, show:'ask'},
  skin:{at:[0,1.05,0], turn:0, tilt:-.08, w:3.4, h:2.9, lens:38, show:'stage', stage:true}
};
// what the open page leaves free of the picture: its middle, and its share of the width and the height
const room4menu = () => { const [l,t,r,b] = menu.room, w = innerWidth, h = innerHeight; return {sx:(l-r)/w, sy:(b-t)/h, fx:Math.max(.3,1-(l+r)/w), fy:Math.max(.3,1-(t+b)/h)}; };
const stageAt = () => title.on ? [-4,66,58] : [Math.round(player.pos.x)+.5, 150, Math.round(player.pos.z)+.5];             // skins are tried on high up in the air: over the islands, or over your own world
function viewOf(name){
  const p = PLACES[name] || PLACES.home, {sx,sy,fx,fy} = room4menu(), aspect = innerWidth/innerHeight, lens = wideScreen() ? p.lens : p.lens*1.3, ty = Math.tan(lens/2*RAD), tx = ty*aspect, s = p.stage ? stageAt() : [0,0,0], zoom = p.stage ? paint.zoom : 1;
  const d = Math.max(p.w*(wideScreen() ? 1 : 1.1)/2/(tx*fx), p.h/2/(ty*fy))*(p.stage ? 1+.32*paint.apart : 1)/zoom, q = new Q().setYXZ(p.tilt, p.turn, 0), f = new V3(0,0,-1).applyQuaternion(q), up = p.stage ? paint.high : 0;
  return {eye:new V3(p.at[0]+s[0]-f.x*d, p.at[1]+s[1]+up-f.y*d, p.at[2]+s[2]-f.z*d), q, lens, slide:[sx,sy], d, tx, ty, fx, fy};
}
/* ---- coming and going ---- */
function enterTitle(page){
  if(ar.on) leaveAR(); if(net.on) leaveGroup(true); leaveGarden(); if(!title.on){ stepOut('title'); title.on = true; player.yaw = player.pitch = 0; player.pos.set(8,8,8); } title.herd = []; title.fly = null; title.launch = null; title.show = {}; describe(); title.awake = performance.now(); flyTo(page||'home', true); lookHome();
}
function leaveTitle(){ if(!title.on) return; title.on = false; document.body.classList.remove('titled'); title.launch = null; stepBack(); E.setSeed(world.seed, world.gen); describe(); }
// does something with your own world while the islands stand in its place: a new one, a save, a backup
let still = false;
function atHome(act){
  if(!title.on) return act(); const swap = to => { const was = {world, edits, pos:player.pos.toArray(), yaw:player.yaw, pitch:player.pitch}; ({world, edits} = to); player.pos.fromArray(to.pos); player.yaw = to.yaw; player.pitch = to.pitch; lastChunk = null; return was; };
  const isles = swap(home); still = true; try{ const out = act(); saveNow(); return out; } finally { home = swap(isles); still = false; }
}
const ownWorld = () => title.on ? home.world : world;

function flyTo(name, now){
  const from = {eye:title.eye.clone(), q:title.q.clone(), lens:title.fov, slide:title.slide.slice()}, to = viewOf(name), far = from.eye.distanceTo(to.eye); title.place = name; title.awake = performance.now();
  title.fly = now || still2 ? null : {t:0, long:Math.min(1.9,.75+far*.011), from, side:Math.random()<.5 ? -1 : 1, far}; if(title.on && title.me && !PLACES[name].stage) settleMe(name);
}
const heldQ = new Q();
function cameraNow(dt){
  const to = viewOf(title.place), f = title.fly, T = title; let eye = to.eye, q = to.q, lens = to.lens, slide = to.slide;
  if(f){ f.t += dt/f.long; const k = soft(f.t), arc = Math.sin(Math.PI*k); if(f.t>=1) T.fly = null; else {
    const way = to.eye.clone().sub(f.from.eye), side = way.clone().cross(UP).normalize(), swing = Math.min(16,f.far*.2)*f.side; eye = f.from.eye.clone().lerp(to.eye,k).addScaledVector(side,arc*swing); eye.y += arc*Math.min(12,f.far*.13); q = f.from.q.clone().slerp(to.q,k); q.multiply(new Q().setFromAxisAngle(FORWARD, -arc*f.side*Math.min(.22,f.far*.004)));
    lens = f.from.lens+(to.lens-f.from.lens)*k+arc*Math.min(24,f.far*.4); slide = [0,1].map(i => f.from.slide[i]+(to.slide[i]-f.from.slide[i])*k); } }
  // the picture breathes a little, follows the finger and the way the phone is held: so you see that it has depth
  T.loose = ease(T.loose??1, paint.on ? 0 : 1, dt, paint.on ? 12 : 3); const t = T.t, near = still2 ? 0 : Math.min(1,to.d/16)*T.loose;                // but while you paint it stands still
  if(orient && !vr){ sensorQuat(heldQ); const w = T.tilt || (T.tilt = heldQ.clone()), d = w.clone().invert().multiply(heldQ), s = d.w<0 ? -8 : 8; w.slerp(heldQ, 1-Math.exp(-dt*.7)); for(const [i,v] of [[0,d.y],[1,d.x]]) T.pull[i] = ease(T.pull[i], Math.max(-1,Math.min(1,-v*s)), dt, 8); }        // as if you look into it through a window
  if(!menu.drag) for(const i of [0,1]) T.sway[i] = ease(T.sway[i], 0, dt, .5);
  const sx = T.aim[0]*.55+T.pull[0]*1.5+Math.sin(t*.31)*.35+T.sway[0], sy = T.aim[1]*.3-T.pull[1]*.8+Math.sin(t*.23+1)*.2+T.sway[1], right = new V3(1,0,0).applyQuaternion(q), up = new V3(0,1,0).applyQuaternion(q);
  eye = eye.clone().addScaledVector(right,sx*near).addScaledVector(up,sy*near); q = q.clone(); if(!f){ const a = new Q().setYXZ(-sy*near/to.d*.7, sx*near/to.d*.7, 0); q.multiply(a); }
  const L = T.launch; if(L && L.dive>0){ const k = L.dive*L.dive, [gx,gz,gy] = E.ISLES.gate; eye.lerp(new V3(gx,gy+6,gz+1.2),k); lens += 40*k; slide = slide.map(v => v*(1-k)); q.slerp(new Q(),k); }
  T.eye.copy(eye); T.q.copy(q); T.fov = lens; T.slide = slide; view.x = eye.x; view.y = eye.y; view.z = eye.z; view.q.copy(q); headQ.copy(q);
}
const titleShows = () => title.on || title.place==='skin' && !playing;
function drawTitle(now){ scene.per = 1; scene.desk = null;                                                 // instead of the look out of your own eyes
  const T = title, dt = T.dt; T.t += dt; if(title.on) player.pos.set(8,8,8); cameraNow(dt); scene.target = target = null; scene.bare = true; scene.laser = null; scene.hud = false; scene.board = null; stepIsles(dt); render(scene, now);
}
/* ---- you, and those who live there ---- */
const SPOTS = {home:[6.3,34,5.7,Math.PI*1.04], gate:[32.9,39,-51.6,Math.PI*.9], map:[59.6,33,1.4,Math.PI*1.3], work:[50.6,35,57.2,Math.PI*1.25], fire:[-14.5,32,61.7,Math.PI], gear:[-41.6,36,-36.2,Math.PI*1.1], ask:[7.4,34,5.4,Math.PI*.8]}; for(const [a,b] of [['pad','gear'],['pack','gear'],['all','home']]) SPOTS[a] = SPOTS[b];
function settleMe(name){ const m = title.me, s = SPOTS[name]; if(!s || m.spot===s) return; m.spot = s; m.x = s[0]; m.y = s[1]; m.z = s[2]; m.body = m.yaw = s[3]; m.drop = name==='home' && !m.come ? 0 : 1; m.come = true; m.gone = false; m.do = 'fall'; m.at = title.t; m.wait = title.fly ? title.fly.long*.72 : 0; m.swing = 0; }
const newGuy = (o) => ({x:0,y:0,z:0,body:0,yaw:0,tip:0,low:0,stride:0,swing:0,do:'',at:-9,own:Math.random()*900,skin:'mate0',held:0,wait:0,...o});
function doing(m, what){ m.do = what; m.at = title.t; }
function standing(m, extra){                                             // one of the people, with whatever he is doing. Movements that have no name in the game of blocks
  const t = title.t-m.at-m.wait, old = title.t*20+m.own, bob = Math.cos(old*.09)*.05+.05, lift = Math.sin(old*.067)*.05, step = Math.cos(m.stride*.6662)*m.swing; let {x,y,z,body,yaw,tip} = m, low = m.low, la = -step, ra = step, ll = step*1.4, rl = -step*1.4, lz = 0, rz = 0, waist = 0, roll = 0, size = 1;
  const end = d => { if(t>d){ m.do = ''; return true; } return false; };
  if(m.gone || m.wait && title.t-m.at<m.wait) return; if(m.do==='fall'){ const k = clamp01(t/.42), l = clamp01((t-.42)/.35); y += (1-k*k)*9; la = ra = 2.5*(1-l); lz = rz = .5*(1-l); ll = .35*(1-l); rl = -.35*(1-l); if(k>=1 && !m.landed){ m.landed = true; puff(1,{x,y,z,kind:'pig',age:0,look:0},9); } if(k<1) m.landed = false; if(t>.42) size = 1-.10*Math.sin(l*Math.PI); if(end(.8) && m===title.me) doing(m,'wave'); }
  else if(m.do==='wave'){ const k = Math.min(1,t*4,(2.3-t)*4); ra += (2.75-ra)*k; rz = (.30+.34*Math.sin(t*11))*k; tip += .08*k; yaw += .10*Math.sin(t*3)*k; end(2.3); }
  else if(m.do==='jump'){ const p = clamp01(t/.55), h = 4*p*(1-p); y += h*1.25; la = ra = h*2.7; lz = rz = h*.35; ll = h*.6; rl = -h*.4; end(.55); }
  else if(m.do==='cheer'){ const p = (t/.45)%1, n = t/.45|0, h = 4*p*(1-p); y += h*.75; if(n&1){ la = 2.9; ra = .4; } else { ra = 2.9; la = .4; } lz = rz = .3; body += Math.sin(t*4)*.12; end(1.8); }
  else if(m.do==='spin'){ const k = clamp01(t/.75), h = Math.sin(k*Math.PI); body += soft(k)*Math.PI*2; yaw += soft(k)*Math.PI*2; y += h*.55; la = ra = h*1.4; lz = rz = h*1.2; end(.75); }
  else if(m.do==='dance'){ const s = t*2.1*Math.PI, k = m.style; if(k===0){ y += Math.abs(Math.sin(s))*.14; la = 1.3+Math.sin(s)*.9; ra = 1.3-Math.sin(s)*.9; body += Math.sin(s/2)*.35; ll = Math.max(0,Math.sin(s))*.5; rl = Math.max(0,-Math.sin(s))*.5; } else if(k===1){ la = ra = 2.75; lz = .25+Math.sin(s)*.4; rz = .25-Math.sin(s)*.4; waist = Math.sin(s)*.25; y += Math.abs(Math.sin(s))*.07; roll = Math.sin(s)*.05; } else if(k===2){ body += t*2.6; yaw += t*2.6; lz = rz = 1.35+Math.sin(s*2)*.15; y += Math.abs(Math.sin(s))*.1; } else { const q = Math.floor(s/Math.PI)&3; la = [1.57,0,1.57,2.9][q]; ra = [0,1.57,2.9,1.57][q]; yaw += [-.5,0,.5,0][q]; body += [.2,0,-.2,0][q]; } }
  else if(m.do==='run'){ const h = m.leap||0; y += h; if(h>0){ la = ra = 1.9; lz = rz = .4; ll = .9; rl = -.6; } }
  else if(m.do==='build'){ const p = (t%1.1)/1.1; if(p<.3){ const q = p/.3; ra = .3142+Math.sin((1-(1-q)**4)*Math.PI)*1.2+Math.sin(q*Math.PI)*.6; waist = -Math.sin(Math.sqrt(q)*2*Math.PI)*.2; } }
  else if(m.do==='pose'){ la = ra = ll = rl = 0; lz = rz = armsOut(); }
  if(m.held) ra = ra*.5+.3142; if(low){ la += .6283*low; ra += .6283*low; ll = ll*(1-low)+1.4137*low; rl = rl*(1-low)+1.4137*low; y -= .586*low; }
  POSE.fill(0); POSE[0] = x-view.x; POSE[1] = y-view.y; POSE[2] = z-view.z; POSE[3] = MATE_SIZE*size*(m.size||1); POSE[4] = body; POSE[5] = roll; POSE[6] = Math.max(-1.1,Math.min(1.1,turnTo(body,yaw))); POSE[7] = tip; const calm = m.do==='pose' ? 0 : 1; POSE[8] = la+lift*calm; POSE[9] = ra-lift*calm; POSE[10] = ll; POSE[11] = rl;
  POSE[16] = van.on ? 250 : cine.on ? 240 : 1; POSE[17] = POSE[19] = 1; POSE[20] = POSE[24] = waist; POSE[21] = -bob*calm-lz; POSE[22] = waist*3; POSE[23] = bob*calm+rz; POSE[25] = .3142*low; POSE[26] = .0785*low+(m.do==='pose' ? .05 : 0); m.up = y-m.y;
  layer(m.body2||'mate', m.skin, m.hinge||'mate', PLAIN); if(m.held){ const n = inHand(m.held); if(G.skins[n]) layer(n, n, 'mate', PLAIN); }
}
const isleFree = (x,z) => Math.hypot(x,z)<12 && z>-3.5 && !(x>2.4 && z<4.6) && Math.hypot(x-title.me.x,z-title.me.z)>1.5 && Math.hypot(x+13,z+3)>2;
function stepIsles(dt){
  const T = title, t = T.t; if(!T.me) T.me = newGuy({skin:'me'}); const me = T.me; [me.skin,me.body2] = myLook(); for(const k in PLACES){ const s = PLACES[k].show; if(!(s in T.show)) T.show[s] = 0; } for(const s in T.show){ const on = PLACES[T.place].show===s; T.show[s] = on ? Math.min(1,T.show[s]+dt/(s==='logo' ? 1.5 : 1.15)) : Math.max(0,T.show[s]-dt/.5); }
  if(!T.on) return; if(!me.spot) settleMe('home');
  // where you look: at the finger, or at whoever sits behind the glass
  { const [ax,ay] = T.aim, v = viewOf(T.place), far = new V3((ax-v.slide[0])*v.tx, (ay-v.slide[1])*v.ty, -1).applyQuaternion(T.q).multiplyScalar(T.eye.distanceTo(new V3(me.x,me.y+1.6,me.z))*.55).add(T.eye), dx = far.x-me.x, dy = far.y-me.y-1.62, dz = far.z-me.z; const to = Math.atan2(-dx,-dz), off = Math.max(-1,Math.min(1,turnTo(me.body,to))); if(me.do!=='run'){ me.yaw += turnTo(me.yaw,me.body+off)*Math.min(1,dt*7); me.tip = ease(me.tip, Math.max(-.6,Math.min(.6,Math.atan2(dy,Math.hypot(dx,dz)))), dt, 7); } else { me.yaw = me.body; me.tip = 0; } }
  if(!me.do && t-me.at>9 && T.place==='home'){ doing(me, ['wave','jump','spin'][Math.random()*3|0]); }
  me.low = ease(me.low, T.place==='fire' && !me.do ? 1 : 0, dt, 6); me.held = T.place==='work' ? 6 : 0; if(T.place==='work' && !me.do) doing(me,'build');
  if(!T.herd.length && blockAt(0,33,3)) for(const [kind,look,x,z,age] of [['pig',0,-5,5,0],['pig',2,-7,2,0],['sheep',0,-1,2,0],['sheep',5,1,6,-1]]) T.herd.push(newPig(x,34,z,{kind,look,age,goal:null,idle:dice(0,3)}));
  world.pigs = T.herd; for(const p of T.herd){                           // the animals stroll about, and stop to graze
    if(p.hop!==undefined){ p.hop += dt; if(p.hop>.45) delete p.hop; } if(p.bite>0) p.bite = Math.max(0,p.bite-dt*20); let v = 0;
    if(!p.goal){ if((p.idle -= dt)<0){ const x = dice(-11,11), z = dice(-3,12); let free = true; for(let i=1;i<=8;i++) if(!isleFree(p.x+(x-p.x)*i/8,p.z+(z-p.z)*i/8)) free = false; if(free) p.goal = [x,z]; else p.idle = .1; } p.eyes = p.eyes||0; if(Math.random()<dt*.4) p.eyes = dice(-.8,.8); if(!p.bite && Math.random()<dt*.12) p.bite = 40; }
    else { const dx = p.goal[0]-p.x, dz = p.goal[1]-p.z, d = Math.hypot(dx,dz), to = Math.atan2(-dx,-dz), off = turnTo(p.yaw,to); p.yaw += Math.max(-dt*4,Math.min(dt*4,off)); p.eyes = 0; if(Math.abs(off)<.5){ v = 1.15; p.x += dx/d*v*dt; p.z += dz/d*v*dt; } if(d<.3){ p.goal = null; p.idle = dice(1.5,6); } }
    stride(p, v, dt); p.headYaw = ease(p.headYaw, p.eyes, dt, 5); const g = floorAt(p.x,p.y+1,p.z); if(g>0) p.g = g; p.y = ease(p.y, p.g||34, dt, 14)+(p.hop!==undefined ? 0 : 0); p.span = 0; }
  sparkle(dt); const L = T.launch; if(L) flyIn(L, dt);
}
const titleFeet = () => !title.on || !title.me ? [] : [...(title.place==='skin' ? [] : [{...title.me, y:title.me.y+(title.me.up||0), yaw:title.me.body, age:0}]), ...(title.show.fire>.5 ? pals.filter(p => !p.low).map(p => ({...p, yaw:p.body, age:0})) : [])];
function titleFolk(){                                                    // called while the animals are drawn
  if(!titleShows()) return; const T = title; if(!T.me) return; if(T.place==='skin' || T.show.stage>.02){ if(T.show.stage>.02) onStage(); if(!T.on) return; }
  if(T.place!=='skin') standing(T.me); const k = T.show.fire; if(k>.01) campers(k); for(const p of T.herd) if(p.hop!==undefined) p.y += 0;
}
