/* ---------- player ---------- */
const player = {pos:new V3(), vy:0, yaw:0, pitch:0, ground:false, sit:false, flat:false, lay:0, low:0, hop:false, rise:0, bed:null};          // rise: how much of a step up your eyes still have to follow
/* Sitting and lying down: circle in Cardboard. Once and you sit, twice and you lie on your back, once more and you stand; or walk off. low: how far down you are (1: sitting, LYING: eyes a hand above
   the ground), lay: where your feet lie, for the others to see. How high your eyes are at that moment counts as the height for it, so whoever lies in bed can lie down here, too */
const LYING = 1.88, eyeHigh = () => bigNow() ? 0 : player.bed ? .32 : Math.max(.2, 1.6-.68*player.low-player.rise+feet.h);                 // big in the garden the place is that of the eyes
const wentDown = () => player.flat ? LYING : player.sit ? 1 : 0;
function sitDown(on, flat=false){
  flat = on && flat; if(player.sit===on && player.flat===flat) return; player.sit = on; player.flat = flat; if(flat) player.lay = yawOf(headQ); strollLevel(); feet.debt = [0,0];
  if(on){ walking = false; tell(flat ? 'Lying down. Circle gets you up' : 'Sitting. Circle again: lie down', 2600); } buzz();
}
// whoever plays in bed gets told about it once
const recline = {t:0, said:false};
function lieHint(dt){
  if(recline.said || !padOn || player.sit || riding || behind.boat || feet.h<-.5) return; const q = headQ, up = 2*(q.w*q.x-q.y*q.z), side = 2*(q.x*q.y+q.w*q.z); recline.t = up>.82 || Math.abs(side)>.87 ? recline.t+dt : 0;
  if(recline.t>6){ recline.said = true; tell('Lying in bed? Press circle twice, and you lie down in the game too', 6000); }
}
const filled = (x,y,z) => { const b = blockAt(x,y,z); return b!==0 && !isWet(b); }, solid = (x,y,z) => { const b = blockAt(x,y,z); return b!==0 && !isFluid(b); };
/* What stands in the way. A full block fills its cell; slabs, stairs and fences are boxes in it, and a fence stops you up to half a block above itself. */
const shapeAt = (b,x,y,z) => E.shape(b, k => k<4 ? blockAt(x+E.SIDES4[k][0],y,z+E.SIDES4[k][1]) : blockAt(x,k===5 ? y-1 : y+1,z));
const STOREY = E.P*E.P;                                                  // so far apart are two cells on top of each other in a chunk's list
function inTheWay(x0,y0,z0,x1,y1,z1, seen){                             // does anything solid reach into this room? seen(top) hears how high each of them is
  let hit = false; const X = Math.floor(x1), Z = Math.floor(z1), lo = Math.floor(y0), hi = Math.min(H-1,Math.floor(y1));
  if(lo<0){ if(!seen) return true; hit = true; seen(0); }                // the bottom of the world
  for(let x=Math.floor(x0);x<=X;x++) for(let z=Math.floor(z0);z<=Z;z++){
    const c = chunkAt(x,z), d = c && c.data; if(!d) continue; const at = E.idx(x-c.cx*CS, 0, z-c.cz*CS);
    for(let y=Math.max(0,c.bits ? lo-1 : lo);y<=hi;y++){                  // a fence reaches up from the cell below
      const b = d[at+y*STOREY]; if(!b || isFluid(b) || PASS[b]) continue; if(!isBit(b)){ if(y<lo) continue; if(!seen) return true; hit = true; seen(y+1); continue; }
      const fence = E.SHAPE[b]===2 || E.SHAPE[b]===3 || WAY[b]==='gate'; for(const q of shapeAt(b,x,y,z)){ if(E.SHAPE[b]===5 && (q[0]===q[3] || q[2]===q[5])) continue; const top = y+(fence ? 24 : q[4])/16; if(x+q[0]/16<x1 && x+q[3]/16>x0 && z+q[2]/16<z1 && z+q[5]/16>z0 && y+q[1]/16<y1 && top>y0){ if(!seen) return true; hit = true; seen(top); } }
    }
  }
  return hit;
}
/* What some things do to you: slime throws you up again, soul sand and honey hold your feet, a cobweb holds all of you, and ladders and vines can be climbed */
const BOUNCY = new Map([[number('Slime Block'),.96],...KINDS.list.filter(o => o.way==='bed').map(o => [o.id,.62])]), STICKY = new Set([number('Soul Sand'),number('Honey Block')]), WEB = kindOf(number('Cobweb')), CLIMBS = new Set([VINE,TIP,...['Vines','Weeping Vines','Twisting Vines'].flatMap(n => KIN.get(number(n)).map(kindOf))]);
const BODY = [.3,1.7];                                                   // half as wide as this, and this high
function overlaps(p, cell){
  const [R,T] = BODY; if(!cell) return inTheWay(p.x-R,p.y,p.z-R,p.x+R,p.y+T,p.z+R);
  return cell.x>=Math.floor(p.x-R)&&cell.x<=Math.floor(p.x+R)&&cell.y>=Math.floor(p.y)&&cell.y<=Math.floor(p.y+T)&&cell.z>=Math.floor(p.z-R)&&cell.z<=Math.floor(p.z+R);
}
function groundFor(x0,y0,z0,x1,y1,z1, from){ let top = -1; inTheWay(x0,y0,z0,x1,y1,z1, t => { if(t<=from+.001 && t>top) top = t; }); return top; }        // the highest surface at or below `from` within this room
const autoJump = () => $('autoJump').checked || vr && !padOn;               // in Cardboard without a controller there is nothing to jump with
function move(axis, d){
  if(!d) return;
  const p = player.pos, old = p[axis], [R,T] = BODY;
  p[axis] += d;
  if(!overlaps(p)) return;
  if(axis==='y'){
    if(d<0){ const g = groundFor(p.x-R,p.y,p.z-R,p.x+R,p.y+T,p.z+R,old); p.y = g<0 ? old : g; player.ground = true; const soft = player.vy<-4 && BOUNCY.get(blockAt(Math.floor(p.x),Math.floor(p.y-.05),Math.floor(p.z))); if(soft){ player.vy *= -soft; player.ground = false; return; } } else p.y = old;
    player.vy = 0;
  } else {
    if(player.ground){                                                   // up a slab or a stair in one go, up a whole block with a jump; a fence is too high for both
      const y = p.y; p.y = y+.5626; if(!overlaps(p)){ const g = groundFor(p.x-R,y,p.z-R,p.x+R,y+T,p.z+R,y+.5626); p.y = g>y ? g : y; player.rise += p.y-y; return; }
      p.y = y+1.01; const free = !overlaps(p); p.y = y; if(free && autoJump()) player.vy = 7;
    }
    p[axis] = old; player.edge = true;
  }
}
/* In water you sink slowly, rise while you hold jump, and dive where you look. Who swims against the edge of something gets lifted onto it, as long as it is no more than a
   block above the water. Speeds in blocks per second: Java Edition adds a little every twentieth of a second and takes a fifth away again, which comes to these. */
const depthIn = (f, x, y, z) => { let h = Math.floor(y), top = -1; for(let i=0;i<40;i++,h++){ const b = blockAt(x,h,z); if(E.FORM[b]!==f){ if(i) break; continue; } top = h+(E.FORM[blockAt(x,h+1,z)]===f ? 1 : E.DEEP[b]); if(top<h+1) break; } return top; };          // how high water (2) or lava (3) stands around this place, -1: there is none
function swim(dt, x, z, jump, sink, hot){                                // x, z: where you want to go
  const p = player.pos, [R,T] = BODY, forward = Math.hypot(x,z)>.1, look = new V3(0,0,-1).applyQuaternion(headQ).y, a = Math.floor(p.x), b = Math.floor(p.z), top = depthIn(hot ? 3 : 2,a,p.y,b), under = top>p.y+1.5;
  let to = jump ? hot ? .9 : 3.5 : sink ? -4.5 : hot ? -.8 : -.5; if(!jump && !sink && forward && !hot && (under ? Math.abs(look)>.15 : look<-.5)) to = look*3.4;
  player.vy += (to-player.vy)*(1-(hot ? .5 : .8)**(dt*20));
  if(!player.edge || !forward) return; const l = Math.hypot(x,z), dx = x/l*.32, dz = z/l*.32, reach = Math.min(p.y+2.4, Math.max(p.y+1.2, top+1.25)), g = groundFor(p.x-R+dx,p.y,p.z-R+dz,p.x+R+dx,reach+.05,p.z+R+dz, reach);
  if(g<=p.y+.05 || g>top+(jump || autoJump() ? 1.25 : .4) || inTheWay(p.x-R+dx,g+.01,p.z-R+dz,p.x+R+dx,g+T,p.z+R+dz) || inTheWay(p.x-R,p.y,p.z-R,p.x+R,g+T,p.z+R)) return;
  player.vy = Math.max(player.vy, Math.sqrt(40*(g-p.y+.12)));
}
