/* ---------- the garden: a statue as somebody small sees it ----------
   The canvas of the AR mode is a plot in a garden here, at the size of every other world, and you are as small as the people who would live in it. Together with somebody
   who has the canvas on a table in AR you are the little builder that walks and flies about on it, and the other one is a giant that looks down on you.
   Places have the same numbers as on the canvas, so both build on the same statue. This is the one place where you can fly. */
const inGarden = () => world.type==='garden', plotOnly = () => ar.on || inGarden(), yard = {guest:false, fly:false, was:false, tap:0, look:0, lift:0, vx:0, vy:0, vz:0, big:0, at:-1, paint:'', busy:false}, SKY_TOP = 60, roam = () => 30+work.n/2;
function enterGarden(guest, big){                                        // guest: came along with somebody, so the own world is back as soon as that is over. big: with the plot on a table before you
  leaveTitle(); if(ar.on) openMenu(); if(net.on) leaveGroup(true); leaveGarden(); stepOut('garden'); yard.guest = !!guest; yard.big = 0; openCanvas(); big ? atTable() : atGate(); describe();
}
function atGate(){ yard.big = 0; player.pos.set(8,1.02,18.5+work.n/2); player.yaw = 0; player.pitch = .08; player.vy = yard.vx = yard.vy = yard.vz = 0; yard.fly = false; }                     // on the way in, looking at the statue
function leaveGarden(){
  if(!inGarden()) return; saveNow(); closeBag(); stepBack(); yard.guest = false; yard.big = 0; yard.at = -1; E.setSeed(world.seed, world.gen); describe(); if(net.on && net.mode==='s') leaveGroup(true);
}
// press jump twice to fly, and twice again to fall; coming down onto something ends it as well
function setFlying(on){ yard.fly = on; yard.vx = yard.vz = 0; yard.vy = on ? 3 : 0; yard.lift = on && vr && !padOn ? 2 : 0; player.vy = 0; if(on){ sitDown(false); tell(padOn ? 'Flying. Cross up, circle down, cross twice to stop' : vr ? 'Flying where you look. Look down and tap twice to stop' : 'Flying. Hold Jump to go up', 4000); } buzz(); }
function yardMove(dt, mx, mz, jump, sink){                               // true: this was a moment in the air
  const now = performance.now(), y = yard, p = player.pos; if(jump && !y.was){ if(now-y.tap<340){ y.tap = 0; setFlying(!y.fly); } else y.tap = now; } y.was = jump;
  const R = roam(); p.x = Math.max(8-R,Math.min(8+R,p.x)); p.z = Math.max(8-R,Math.min(8+R,p.z)); if(!y.fly) return false;
  fly(dt, mx, mz, jump, sink); if(player.ground && y.lift<=0 && (sink || !padOn && y.vy<0)){ y.fly = false; buzz(); } return true;
}
/* flying: the stick glides level over the ground, cross goes up and circle down. Without a controller you go where you look. There is no falling; the lawn, the
   statue and the trees are solid, and before a low edge you rise by yourself. */
function fly(dt, mx, mz, up, down){
  const p = player.pos, yaw = yawOf(headQ), s = Math.sin(yaw), c = Math.cos(yaw), y = yard; let x = mx*c+mz*s, z = -mx*s+mz*c, h = (up ? 1 : 0)-(down ? 1 : 0);
  if(!padOn && mz){ const f = new V3(0,0,-1).applyQuaternion(headQ), lift = Math.abs(f.y)<.16 ? 0 : f.y-Math.sign(f.y)*.16; x = mx*c-mz*f.x; z = -mx*s-mz*f.z; h -= mz*lift; }
  if(y.lift>0){ y.lift -= dt; if(new V3(0,0,-1).applyQuaternion(headQ).y>-.55) y.lift = 0; else { x = z = 0; h = .3; } }      // you looked down to take off: straight up, until you raise your head
  const k = Math.min(1,dt*9); y.vx += (x*6.2-y.vx)*k; y.vz += (z*6.2-y.vz)*k; y.vy += (Math.max(-1,Math.min(1,h))*4.6-y.vy)*k; player.vy = 0;
  const shut = overlaps(p), go = (axis, d) => { if(!d) return true; const was = p[axis]; p[axis] += d; if(shut || !overlaps(p)) return true; p[axis] = was; return false; };
  if(shut) p.y += 5*dt;                                                  // somebody has built where you are: up and out
  const a = go('x',y.vx*dt), b = go('z',y.vz*dt); if(!(a&&b) && Math.hypot(x,z)>.3 && !down){ p.y += 1.05; const free = !overlaps(p); p.y -= 1.05; if(free) go('y',4.6*dt); }
  if(!go('y',y.vy*dt)) y.vy = 0; p.y = Math.max(1,Math.min(SKY_TOP,p.y));
  p.y -= .06; player.ground = overlaps(p) || p.y<1; p.y += .06;
}
/* ---- big ---- the same garden, but as a model on a table: you stand before it with the plot in reach, build on it by looking at it, and walk around it. In here a metre is yard.big blocks
   long (0 while you are as small as a builder). Everything that belongs to your head (the distance of your eyes, boards, the dot) grows by as much, which is what makes the garden look small. */
const bigNow = () => yard.big>0 && inGarden(), bodiless = () => ar.on || bigNow(), perMetre = () => bigNow() ? yard.big : 1;
function atTable(){ yard.big = work.n/.76; const b = yard.big; player.pos.set(8, 1+.40*b, 8+work.n/2+.31*b); player.yaw = 0; player.pitch = -.5; player.vy = yard.vx = yard.vy = yard.vz = 0; yard.fly = false; player.sit = player.flat = false; player.low = 0; }
function toTable(){                                                      // from the menu: a plate to build on, in Cardboard, all by yourself
  if(yard.busy) return; yard.busy = true; askMotion(); lens.going = lens.on; fogUp(); setTimeout(() => { yard.busy = lens.going = false; enterGarden(false, true); enter(true); fogUntilThere(); }, 340); }
$('desk').onclick = toTable;
function changeStature(){                                                // small and walking about on the plot, or big and looking down on it
  if(!inGarden() || yard.busy) return; yard.busy = true; buzz(); fogUp(); setTimeout(() => { yard.busy = false; if(!inGarden()) return fogDown(); closeBag(); walking = false; if(yard.big) atGate(); else atTable(); recenter(); plan.stale = true; fogUntilThere(); setTimeout(() => { if(inGarden()) greet(); }, 700); }, 340); }
const greet = () => tell(bigNow() ? padOn ? 'Left stick: move\nRight stick: turn, size' : 'Look at the plate and tap\nBlocks left, tools right' : padOn ? 'Press cross twice to fly' : vr ? 'Look down + tap: walk. Twice: fly' : 'Tap Jump twice to fly', 6000);
const headRoom = p => { const r = Math.max(.8,yard.big*.06); return !inTheWay(p.x-r,p.y-r,p.z-r,p.x+r,p.y+r,p.z+r); };
function bigMove(dt, mx, mz, up, down){                                  // the stick walks you around the table, cross lifts you, circle takes you down
  const p = player.pos, b = yard.big, y = yard, yaw = yawOf(headQ), s = Math.sin(yaw), c = Math.cos(yaw), k = Math.min(1,dt*8), h = (up ? 1 : 0)-(down ? 1 : 0), R = work.n/2+1.5*b; player.vy = 0; player.ground = true; player.rise = 0;
  y.vx += ((mx*c+mz*s)*.62*b-y.vx)*k; y.vz += ((-mx*s+mz*c)*.62*b-y.vz)*k; y.vy += (h*.42*b-y.vy)*k; const old = p.clone(); p.x += y.vx*dt; p.z += y.vz*dt; p.y = Math.max(1+.1*b, Math.min(Math.max(1+2.2*b,CANVAS_TOP+6), p.y+y.vy*dt));
  const d = Math.hypot(p.x-8,p.z-8); if(d>R){ p.x = 8+(p.x-8)*R/d; p.z = 8+(p.z-8)*R/d; } if(!headRoom(p) && headRoom(old)) p.copy(old); else for(let i=0;i<60 && !headRoom(p) && p.y<H;i++) p.y += .5; return true;
}
function aroundTable(a){ const p = player.pos, x = p.x-8, z = p.z-8, c = Math.cos(a), s = Math.sin(a); p.x = 8+x*c+z*s; p.z = 8-x*s+z*c; player.yaw += a; for(let i=0;i<60 && !headRoom(p) && p.y<H;i++) p.y += .5; yard.paint = ''; buzz(); }        // you go around it, so for your eyes the plate turns
function sizeTable(k){ const b = Math.max(work.n/3, Math.min(work.n/.3, yard.big/k)), q = b/yard.big, p = player.pos; if(Math.abs(q-1)<1e-4) return; yard.big = b; p.x = 8+(p.x-8)*q; p.z = 8+(p.z-8)*q; p.y = 1+(p.y-1)*q; }          // k above 1: larger blocks
function aimBig(o, d){                                                   // only the plate and what stands on it can be aimed at
  const t = cast(o, d, 400); if(!t) return null; if(t.hit && !onCanvas(t.hit)){ if(!(t.place && onCanvas(t.place))) t.place = null; if(t.hit.y!==0 || !t.place) t.hit = null; } if(t.plant && !onCanvas(t.plant)) t.plant = null; return t.hit || t.plant ? t : null; }

/* Two signs stand left and right of the plate: your nine blocks, and the tools. So nobody needs a controller, and nobody has to look at his feet. They keep their place beside the
   line from you to the plate, wherever you go. yard.at: which field the look rests on, 0 to 8 the blocks, 9 to 17 the tools, -1 none */
const DESK = [['turnL','Turn','undo'],['turnR','Turn','redo'],['pick','Break','hack'],['less','Smaller','less'],['more','Bigger','more'],['bag','Blocks','grid'],['room','My room','eye'],['me','Walk in','face'],['menu','Menu','bars']], SIGN = {cell:128, head:50, far:.64, wide:.205, aside:44*RAD, low:-20*RAD};
function signsAt(eye){                                                   // both boards: their middle, where right and up are on them, and their size
  const b = scene.per, {cell,head,far,wide,aside,low} = SIGN, to = Math.atan2(-(8-eye.x),-(8-eye.z)); return [1,-1].map(side => { const q = new Q().setYXZ(low, to+side*aside, 0), n = new V3(0,0,1).applyQuaternion(q); return {n, mid:eye.clone().addScaledVector(n,-far*b), right:new V3(1,0,0).applyQuaternion(q), up:new V3(0,1,0).applyQuaternion(q), wide:wide*b, high:wide*b*(cell*3+head)/(cell*3), u:side<0 ? .5 : 0}; }); }
function deskLook(eye, dir){
  const both = signsAt(eye); yard.at = -1; both.forEach((q,k) => { const along = dir.dot(q.n); if(along>-.05) return; const t = q.mid.clone().sub(eye).dot(q.n)/along, p = eye.clone().addScaledVector(dir,t).sub(q.mid), high = SIGN.cell*3+SIGN.head, x = (p.dot(q.right)/q.wide+.5)*3, y = ((.5-p.dot(q.up)/q.high)*high-SIGN.head)/SIGN.cell; if(t>0 && x>=0 && x<3 && y>=0 && y<3){ yard.at = k*9+Math.floor(y)*3+Math.floor(x); yard.dist = t; } }); return both;
}
function paintDesk(){
  const key = [yard.at,breaking,ar.eyes,slot,away,bar,padOn,art.blocks.size,menu.fresh].join(); if(G.desk && key===yard.paint) return; yard.paint = key; const {cell:C,head} = SIGN, W = C*3, c = yard.pic || (yard.pic = document.createElement('canvas')); if(c.width!==W*2){ c.width = W*2; c.height = C*3+head; } const g = c.getContext('2d'); g.clearRect(0,0,c.width,c.height); g.textAlign = 'center'; g.textBaseline = 'middle';
  for(const k of [0,1]){ const X = k*W, at = yard.at>=k*9 && yard.at<k*9+9 ? yard.at-k*9 : -1, id = k ? 0 : at>=0 ? bar[at] : held(); g.fillStyle = 'rgba(9,24,38,.9)'; g.fillRect(X+4,0,W-8,c.height); g.fillStyle = '#ffd35c'; g.font = '30px Stepcut, sans-serif'; g.fillText(k ? at>=0 ? deskName(at) : 'Tools' : at<0 && breaking ? 'Break' : NAMES[id], X+W/2, head/2+3, W-28);
    for(let i=0;i<9;i++){ const x = X+(i%3)*C, y = head+(i/3|0)*C, on = i===at, own = k ? DESK[i][0]==='pick' && breaking : i===slot && !away && !breaking; g.fillStyle = own ? k ? '#cf4526' : '#2b6790' : on ? '#2b6790' : 'rgba(43,103,144,.38)'; g.fillRect(x+7,y+5,C-14,C-12); g.fillStyle = on || own ? '#79bfe6' : 'rgba(185,228,251,.18)'; g.fillRect(x+7,y+5,C-14,4); if(on || own){ g.strokeStyle = on ? '#fff3c4' : '#ffd05f'; g.lineWidth = 6; g.strokeRect(x+7,y+5,C-14,C-12); }
      if(k){ const pic = document.createElement('canvas'); drawPic(pic, DESK[i][2]); g.imageSmoothingEnabled = DESK[i][2]==='face'; g.drawImage(pic,x+C/2-26,y+16,52,52); g.imageSmoothingEnabled = true; g.fillStyle = '#f1faff'; g.font = '23px Stepcut, sans-serif'; g.fillText(deskName(i), x+C/2, y+94, C-22); } else if(bar[i]) g.drawImage(iconOf(bar[i]), x+C/2-44, y+C/2-46, 88, 88); } }
  if(!G.desk) G.desk = gl.createTexture(); picture(G.desk, c);
}
const deskName = i => DESK[i][0]==='pick' && breaking ? 'Build' : ar.eyes && DESK[i][0]==='room' ? 'Garden' : ar.eyes && DESK[i][0]==='me' ? 'Move' : DESK[i][1];
function deskPress(i){
  if(i<9){ slot = i; away = breaking = false; changed(); return buzz(); } const id = DESK[i-9][0]; if(id==='turnL' || id==='turnR'){ const a = (id==='turnL' ? -30 : 30)*RAD; if(ar.eyes){ ar.turn -= a; buzz(); } else aroundTable(a); } else if(id==='less' || id==='more'){ const k = id==='less' ? 1/1.25 : 1.25; ar.eyes ? resizeCanvas(k) : sizeTable(k); buzz(); } else if(id==='pick'){ breaking = !breaking; tell(breaking ? 'Look at a block and tap: it breaks' : 'Build', 1800); buzz(); }
  else if(id==='bag') openBag(); else if(id==='room') ar.eyes ? toGarden() : toRoom(); else if(id==='me') ar.eyes ? pickUp() : changeStature(); else openMenu();
}

