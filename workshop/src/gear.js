/* ---------- beds ----------
   You can lie down when it gets dark and no monster is about. The picture fades, and when everybody who plays in this world lies in bed, it is morning. The time of day is
   the same on every phone (ROUND in gfx.js); `ahead` says by how much the nights that were slept through have put it forward: the first of a group tells the others. */
const MORNING = 11.6*60e3, sleeper = {t:0, dark:0, shown:0, from:null, said:0}, bedtime = () => clime.storm>.5 || (levels9() ? van.T>12500 && van.T<23500 : dusk>.6);
const bedOf = p => { const x = Math.floor(p.x), y = Math.floor(p.y-.3), z = Math.floor(p.z), b = blockAt(x,y,z); return WAY[b]==='bed' ? {x, y, z, way:KIN.get(itemOf(b)).indexOf(b)>>1} : null; };       // the bed somebody lies in, by the place of the pillow
const abed = () => { const all = net.on && net.mode==='w' ? [...net.mates.values()] : []; return [all.filter(m => m.sleeps).length+(player.bed ? 1 : 0), all.length+1]; };          // how many are in bed, and how many there are
function lieDown(c){
  const b = blockAt(c.x,c.y,c.z), i = KIN.get(itemOf(b)).indexOf(b), [a,e] = E.SIDES4[i>>1], h = i&1 ? c : {x:c.x+a, y:c.y, z:c.z+e}, p = player.pos, no = (t, ms=2800) => { tell(t,ms); return true; }; if(plotOnly() || !twin(b,c.x,c.y,c.z)) return false;
  if(vr && !(bedtime() && !Number($('sky').value)) && !riding) return restOn(h,a,e) || no('Something is in the way');
  if(Number($('sky').value)) return no('It is always the same time of day here. Choose Changes under Settings, Picture', 4200); if(!bedtime()) return no('You can sleep when it gets dark'); if(riding || behind.boat) return no('Get off first');
  if(pigs().some(m => FIEND(m.kind) && !m.dying && Math.abs(m.x-p.x)<8 && Math.abs(m.z-p.z)<8 && Math.abs(m.y-p.y)<5)) return no('Not now, a monster is near'); if(net.on && [...net.mates.values()].some(m => m.sleeps && Math.hypot(m.x-h.x-.5,m.z-h.z-.5)<.6)) return no('Somebody lies in this bed');
  if(player.sit) sitDown(false); walking = false; Object.assign(sleeper, {t:0, said:0, done:false, from:p.clone()}); player.bed = {x:h.x, y:h.y, z:h.z, way:i>>1}; p.set(h.x+.5,h.y+.5625,h.z+.5); player.vy = 0; player.rise = 0; if(!vr && !sensing()){ player.yaw = Math.atan2(a,e); player.pitch = .25; }
  tell(abed()[1]>1 ? 'Good night. When everybody is in bed, it gets morning' : 'Good night', 3000); return true;
}
// by day you can lie on it all the same, in Cardboard: the head on the pillow, the feet where the foot of the bed is
function restOn(h, a, e){
  const p = player.pos, to = new V3(h.x+.5,h.y+.5625,h.z+.5); if(overlaps(to)) return false; if(player.flat && p.distanceTo(to)<.4){ sitDown(false); return true; }
  p.copy(to); player.vy = 0; player.rise = 0; player.yaw += turnTo(yawOf(headQ),Math.atan2(a,e)); updateHead(); player.sit = player.flat = false; sitDown(true,true); return true;
}
function getUp(say){ const b = player.bed; if(!b) return; player.bed = null; player.vy = 0; player.hop = true; if(sleeper.from) player.pos.copy(sleeper.from); if(say) tell(say, 2400); }
function setAhead(ms){ if(ms===ahead) return; ahead = ms; keep('cbvr-ahead', String(ms)); }
function sleepOn(dt){                                                    // once in every picture while you lie in bed
  const s = sleeper, b = player.bed, [n,all] = abed(); s.t += dt; if(!bedOf(player.pos)) return getUp();
  if(s.t>3.6 && n<all && performance.now()-s.said>6000){ s.said = performance.now(); tell(n+' of '+all+' are in bed', 2600); }
  if(s.t>3.6 && n===all && bedtime() && !s.done && !(net.on && net.mode==='w' && net.lead)){ s.done = true; const now = (Date.now()+ahead)%ROUND; setAhead(Math.round((ahead+(MORNING-now+ROUND)%ROUND)%(ROUND*64))); }
  if(s.t>1 && !bedtime()){ const at = blockAt(b.x,b.y,b.z), two = STRAW.has(at) && twin(at,b.x,b.y,b.z); getUp('Good morning'); if(two){ steady = true; changeBlock(two.x,two.y,two.z,0); steady = false; changeBlock(b.x,b.y,b.z,0); } }           // a bed of straw lasts for one night
}
function nightShade(dt){                                                 // how dark your picture gets meanwhile
  const s = sleeper, to = player.bed && playing ? 1 : 0; s.dark = to ? Math.min(1,s.dark+dt/3.2) : playing ? Math.max(0,s.dark-dt/.8) : 0; const v = Math.round(s.dark*92)/100; if(v!==s.shown){ s.shown = v; $('dark').style.opacity = v; }
  if(net.on && net.mode==='w' && net.lead && !net.load){ const v = net.lead.s.o; setAhead(isInt(v,0,1e8) ? v : 0); }                       // the first of the group has the clock
}

/* ---------- switches ----------
   Buttons, levers, pressure plates, redstone torches and blocks of redstone give power (how it spreads: redstone.js). Doors, hatches and gates open, the iron ones too, lamps light up, copper bulbs change
   over. When the power goes, doors shut and lamps go out again, unless something else still holds them. */
{ const torch = SPROUTS.findIndex(o => o.name==='Redstone Torch'); SPROUTS.forEach((o,k) => { if(k===torch || o.item===torch+32) POWER[MORE_PLANTS+k] = 1; }); POWER[number('Block of Redstone')] = 1; }
const whatIs = (x,y,z) => { const k = planted(x,y,z); return k>=0 ? plantId(k) : blockAt(x,y,z); }, SIX = [[0,-1,0],[0,1,0],[-1,0,0],[1,0,0],[0,0,-1],[0,0,1]], holdOf = id => GRIP[id] || (WAY[id]==='plate' ? SIX[0] : null), BULB = id => /Bulb$/.test(NAMES[itemOf(id)]), MOVED = id => !!OPENS[id] || WAY[id]==='switch' || WAY[id]==='bell' || NAMES[id]==='TNT';
function drive(x, y, z, on){
  const b = blockAt(x,y,z), l = KIN.get(itemOf(b)), i = l.indexOf(b), o = OPENS[b]; if(WAY[b]==='bell') return on && ring({x,y,z}); if(b===TNT9) return on && lightTnt(x,y,z,80); if(o){ if(!!o.open===on) return; const two = twin(b,x,y,z); if(!on && (powered(x,y,z) || two && powered(two.x,two.y,two.z))) return; if(two){ steady = true; changeBlock(two.x,two.y,two.z,l[i^5]); steady = false; } return changeBlock(x,y,z,l[i^1]); }
  if(BULB(b)){ if(on) changeBlock(x,y,z,l[i^1]); return; } if((i===1)!==on && (on || !powered(x,y,z))) changeBlock(x,y,z,l[on ? 1 : 0]);
}
const SLOW = new Set(KINDS.list.filter(o => o.slow).map(o => o.id));       // wooden buttons stay down half a second longer than those of stone
function pushIt(c){
  const b = blockAt(c.x,c.y,c.z), l = KIN.get(itemOf(b)), i = l.indexOf(b), here = world; if(WAY[b]==='lever'){ changeBlock(c.x,c.y,c.z,l[i^1]); return true; }
  if(!(i&1)) changeBlock(c.x,c.y,c.z,l[i^1]); setTimeout(() => { if(world===here && blockAt(c.x,c.y,c.z)===l[i|1]) changeBlock(c.x,c.y,c.z,l[i&~1]); }, SLOW.has(b) ? 1500 : 1000); return true;
}
/* A plate goes down under everybody: you, the others, animals and monsters. Each phone looks after its own feet, and the one that leads the animals after theirs */
const trodden = new Map(); let plateWait = 0;
function treadPlates(dt){
  if((plateWait -= dt)>0) return; plateWait = .1; if(lookOnly() || plotOnly() || busy()) return; const now = performance.now(), feet = playing && !player.bed ? [[player.pos.x,player.pos.y,player.pos.z,BODY[0]]] : []; if(!herded()) for(const p of nearby()) if(!p.gone && !(p.perch>0)) feet.push([p.x,p.y,p.z,bodyOf(p).half*sizeOf(p)]);
  const on = (x,y,z,r,f) => { const j = Math.floor(y+.02); for(let i=Math.floor(x-r);i<=Math.floor(x+r);i++) for(let k=Math.floor(z-r);k<=Math.floor(z+r);k++){ const b = blockAt(i,j,k); if(WAY[b]==='plate') f(i,j,k,b); } };
  for(const [x,y,z,r] of feet) on(x,y,z,r,(i,j,k,b) => { trodden.set(i+','+j+','+k, {i,j,k,until:now+900, of:world}); if(!POWER[b]) changeBlock(i,j,k,KIN.get(itemOf(b))[1]); });
  if(trodden.size && net.on && net.mode==='w') for(const m of net.mates.values()) on(m.x,m.y,m.z,BODY[0],(i,j,k) => { const t = trodden.get(i+','+j+','+k); if(t) t.until = now+900; });
  for(const [n,t] of trodden) if(t.of!==world) trodden.delete(n); else if(now>t.until){ trodden.delete(n); const b = blockAt(t.i,t.j,t.k); if(WAY[b]==='plate' && POWER[b]) changeBlock(t.i,t.j,t.k,itemOf(b)); }
}

/* ---------- bells ----------
   A bell you tap swings for a while. Meanwhile its frame stands there without it, by a number of its own, and what swings is drawn like an animal. No sound */
const BELL = KINDS.list.find(o => o.part!==undefined), ringing = new Map(), SWING = 2.6, bellWay = i => i%9===1 || i%9===3 || i%9===5 || i%9===8 ? 1 : 0;          // 1: its beam runs along z
function ring(c){
  const b = blockAt(c.x,c.y,c.z), l = KIN.get(itemOf(b)), i = l.indexOf(b), here = world, n = key(c.x,c.y,c.z), t = performance.now(); if(i<9) changeBlock(c.x,c.y,c.z,l[i+9]); else { const r = ringing.get(n); if(r) r.t = t; } const r = ringing.get(n); if(r) r.mine = t;
  setTimeout(() => { const q = ringing.get(n), b2 = blockAt(c.x,c.y,c.z), k = l.indexOf(b2); if(world===here && k>8 && (!q || !q.mine || q.mine===t)) changeBlock(c.x,c.y,c.z,l[k-9]); }, SWING*1000); return true;
}
function swinging(x, y, z, id){ const n = key(x,y,z), l = KIN.get(BELL.id), i = l.indexOf(id); if(i>8){ if(!ringing.has(n)) ringing.set(n, {x,y,z,i,t:performance.now()}); } else ringing.delete(n); }
function poseBells(){
  if(!ringing.size || lookOnly()) return; const now = performance.now(); if(!BODIES.bell) BODIES.bell = looseMesh(BELL.id, KINDS.models[BELL.part], [8,12,8]); if(!skinned('bell',BELL.id)) return;
  for(const [n,r] of ringing){ const t = (now-r.t)/1000; if(t>SWING+4){ ringing.delete(n); continue; } if(Math.hypot(r.x-view.x,r.z-view.z)>view.reach) continue; const a = t<SWING ? .30*Math.exp(-t*.6)*Math.sin(t*6.4)*(1-t/SWING) : 0;
    POSE.fill(0); POSE[0] = r.x+.5-view.x; POSE[1] = r.y+.75-view.y; POSE[2] = r.z+.5-view.z; POSE[3] = 1; POSE[4] = bellWay(r.i) ? 0 : Math.PI/2; POSE[5] = a; POSE[16] = levels9() ? lumAt(r.x+.5,r.y+.5,r.z+.5) : shadeOf({x:r.x+.5,y:r.y,z:r.z+.5}); POSE[17] = POSE[19] = 1; layer('bell','bell','head',PLAIN); }
}
// what was pressed, trodden down or swinging when a world was saved is at rest when it is opened again
const REST = new Map(); for(const o of KINDS.list) if(o.on && (o.way==='button' || o.way==='plate')) REST.set(o.id, KIN.get(o.item)[KIN.get(o.item).indexOf(o.id)-1]); else if(o.on && o.way==='sensor'){ const l = KIN.get(o.item); REST.set(o.id, l[l.indexOf(o.id)-l.length/2]); } else if(o.rings) REST.set(o.id, o.id-9); else if(o.bent===1 || o.bent===2) REST.set(o.id, o.item+(o.id-o.item&3));
const atRest = id => REST.get(id) || id;

/* ---------- big dripleaves ----------
   Whoever stands on one has half a second; then it bends, half a second later it hangs down and lets you fall, and after five seconds it is flat again */
const bending = new Map(), STRAW = new Set(KINDS.list.filter(o => o.once).map(o => o.id));
/* Brittle ice cracks under your feet, once every .9 seconds, and at the fourth time it breaks; a jump onto it breaks it at once */
let cracking = 0, fell = 0;
function crackIce(dt){
  const p = player.pos, now = player.ground, hard = now && fell<-6; fell = now ? 0 : Math.min(fell,player.vy); if(!playing || lookOnly() || plotOnly() || !now) return; let any = false; const y = Math.floor(p.y-.1), r = BODY[0]*.9;
  for(let x=Math.floor(p.x-r);x<=Math.floor(p.x+r);x++) for(let z=Math.floor(p.z-r);z<=Math.floor(p.z+r);z++){ const b = blockAt(x,y,z); if(WAY[b]!=='brittle') continue; any = true; if(hard) changeBlock(x,y,z,0); else if(cracking>.9){ const l = KIN.get(itemOf(b)); changeBlock(x,y,z,l[l.indexOf(b)+1]||0); } }
  cracking = !any || cracking>.9 ? 0 : cracking+dt;
}
function bendLeaves(){
  const now = performance.now(), p = player.pos; if(playing && !lookOnly() && !plotOnly() && player.ground){ const x = Math.floor(p.x), y = Math.floor(p.y-.1), z = Math.floor(p.z), b = blockAt(x,y,z); if(WAY[b]==='leaf' && KIN.get(itemOf(b)).indexOf(b)<4){ const n = key(x,y,z); if(!bending.has(n)) bending.set(n, {x,y,z,due:now+500,of:world}); } }
  for(const [n,t] of bending){ if(t.of!==world){ bending.delete(n); continue; } if(now<t.due) continue; const b = blockAt(t.x,t.y,t.z), l = KIN.get(itemOf(b)), i = WAY[b]==='leaf' ? l.indexOf(b) : 99; if(i>11){ bending.delete(n); continue; } changeBlock(t.x,t.y,t.z,l[i<8 ? i+4 : i&3]); if(i>7) bending.delete(n); else t.due = now+(i<4 ? 500 : 5000); }
}

/* ---------- things that answer a touch ----------
   A cake gets smaller with every piece, a dragon egg jumps away, an end portal frame opens and shuts its eye, a respawn anchor glows more with every glowstone, an old egg cracks */
const PARTY = new Map(KINDS.list.filter(o => o.way==='party').map(o => [number(o.candle),o.id]));
function touchThing(c, b, l, i, bare){
  switch(WAY[b]){
    case 'bite': changeBlock(c.x,c.y,c.z,!i && PARTY.get(held()) || (WAY[l[i+1]]==='bite' ? l[i+1] : 0)); return true; case 'party': changeBlock(c.x,c.y,c.z,l[1]); return true;          // a candle goes onto a whole cake; the first piece takes it off again
    case 'eye': if(!bare) return false; changeBlock(c.x,c.y,c.z,l[i^4]); return true; case 'crack': if(!bare) return false; changeBlock(c.x,c.y,c.z,l[(i+1)%3]); return true;
    case 'charge': if(held()!==number('Glowstone') || i>3) return false; changeBlock(c.x,c.y,c.z,l[i+1]); return true;
    case 'egg': for(let n=0;n<400;n++){ const r = () => Math.random()*15|0, x = c.x+r()-r(), z = c.z+r()-r(); let y = c.y+(Math.random()*7|0)-(Math.random()*7|0); if(y<1 || y>=H || !chunkAt(x,z)?.data || blockAt(x,y,z) || planted(x,y,z)>=0 || plotOnly() && !onCanvas({x,y,z})) continue; if(!plotOnly()) while(y>1 && !blockAt(x,y-1,z)) y--; if(!bodiless() && overlaps(player.pos,{x,y,z})) continue; const from = {x:c.x+.5,y:c.y,z:c.z+.5}; puff(1,{...from,look:0,kind:'pig',age:0},8); changeBlock(c.x,c.y,c.z,0); changeBlock(x,y,z,b); puff(1,{x:x+.5,y,z:z+.5,look:0,kind:'pig',age:0},8); return true; } return true; }
  return false;
}
// a cauldron takes water, lava and powder snow, and gives them back to an empty bucket
const KEEPS = new Map(KINDS.list.filter(o => o.keeps).map(o => [o.id,o]));
function pourIt(c, id){
  const b = blockAt(c.x,c.y,c.z); if(WAY[b]!=='pour' || plotOnly() && !onCanvas(c)) return false; const l = KIN.get(itemOf(b)), has = KEEPS.get(b), of = (k,n) => l.find(q => KEEPS.get(q)?.keeps===k && KEEPS.get(q).level===n); let to = 0;
  if(id===BUCKET) to = has && (has.keeps==='lava' || has.level===3) ? l[0] : 0; else if(id===FULL_WATER) to = of('water',3); else if(id===FULL_LAVA) to = of('lava',1); else if(id===number('Powder Snow')) to = has && has.keeps==='snow' && has.level<3 ? of('snow',has.level+1) : of('snow',1); if(!to || to===b) return id===BUCKET || id===FULL_WATER || id===FULL_LAVA; changeBlock(c.x,c.y,c.z,to); return true;
}
/* ---------- sensors and beacons ----------
   Both have to be found quickly, so their places are kept. A sculk sensor feels steps up to 8 blocks away, a calibrated one 16; it is awake for a second and a half and gives power meanwhile. Each
   phone looks after its own feet, the one that leads the animals after theirs */
const spots2 = {of:null, all:new Map()}, SENSOR = id => WAY[id]==='sensor', LIGHTS = number('Beacon');
function noticed(x, y, z, id){ if(spots2.of!==edits) return; const n = x+','+y+','+z; if(id===LIGHTS || SENSOR(id)) spots2.all.set(n, {x,y,z,id}); else if(spots2.all.size) spots2.all.delete(n); }
function lookOver(){ if(spots2.of===edits) return spots2.all; spots2.of = edits; spots2.all.clear(); for(const m of edits.values()) for(const [k,id] of m) if(id===LIGHTS || SENSOR(id)){ const [x,y,z] = k.split(',').map(Number); spots2.all.set(k, {x,y,z,id}); } return spots2.all; }
const FAR_EAR = new Set(KIN.get(number('Calibrated Sculk Sensor'))); let feelWait = 0; const lastStep = {x:0,y:0,z:0};
function feelSteps(dt){
  if((feelWait -= dt)>0) return; feelWait = .2; const all = lookOver(), p = player.pos, q = lastStep, went = playing && !player.sit && !player.bed && Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)>.12; q.x = p.x; q.y = p.y; q.z = p.z; if(!all.size || lookOnly() || plotOnly() || busy()) return;
  const now = performance.now(), feet = went ? [p] : []; if(!herded()) for(const m of nearby()) if((m.swing||0)>.12 && !m.dying) feet.push(m);
  for(const s of all.values()){ if(!SENSOR(s.id)) continue; const l = KIN.get(itemOf(s.id)), i = l.indexOf(s.id), half = l.length/2; if(i>=half){ if(!s.till) s.till = now+1500; if(now>s.till){ s.rest = now+500; const {x,y,z} = s; changeBlock(x,y,z,l[i-half]); const t = all.get(x+','+y+','+z); if(t) t.rest = now+500; } continue; }
    if(s.rest>now) continue; const far = FAR_EAR.has(s.id) ? 16 : 8; if(feet.some(f => Math.hypot(f.x-s.x-.5,f.y-s.y-.5,f.z-s.z-.5)<far)){ changeBlock(s.x,s.y,s.z,l[i+half]); const t = all.get(s.x+','+s.y+','+s.z); if(t) t.till = now+1500; } }
}
/* A beacon on nine blocks of iron, gold, emerald, diamond or netherite sends a beam into the sky, as long as nothing solid is above it. Stained glass on the way gives it its colour */
const beaming = [], METAL9 = new Set(['Iron','Gold','Emerald','Diamond','Netherite'].map(n => number('Block of '+n))), HUE = new Map(); for(const [c,h] of Object.entries({White:'f4f6f7','Light Gray':'a4a7a4',Gray:'5a6066',Black:'25272d',Brown:'8a5834',Red:'d23a33',Orange:'ff8a2a',Yellow:'ffd83a',Lime:'86d92e',Green:'5f8c22',Cyan:'22b2b8','Light Blue':'52c4f0',Blue:'4350c4',Purple:'9a48d8',Magenta:'d95fcd',Pink:'fba6c4'})) for(const n of [' Stained Glass',' Stained Glass Pane']) HUE.set(number(c+n), [0,2,4].map(i => parseInt(h.slice(i,i+2),16)/255));
function beamOf(s){
  for(let a=-1;a<2;a++) for(let c=-1;c<2;c++) if(!METAL9.has(blockAt(s.x+a,s.y-1,s.z+c))) return null; let hue = null; const steps = [{y:s.y+1,hue:PLAIN}];
  for(let y=s.y+1;y<H;y++){ const b = blockAt(s.x,y,s.z), h = HUE.get(b); if(h){ hue = hue ? hue.map((v,k) => (v+h[k])/2) : h; steps.push({y,hue}); } else if(b && E.FORM[b]===1 && !E.LEAFY[b]) return null; } return steps;
}
function poseBeams(){
  beaming.length = 0; const all = lookOver(); if(!all.size || lookOnly()) return; const now = performance.now();
  for(const s of all.values()){ if(s.id!==LIGHTS || Math.hypot(s.x-view.x,s.z-view.z)>view.reach*1.6) continue; if(!(s.look>now)){ s.look = now+700; s.beam = beamOf(s); } if(s.beam) beaming.push(s); }
  if(!beaming.length) return; if(!BODIES.beam){ const tall = (w,h,u) => { const out = []; [[-w,w,w,w],[w,w,w,-w],[w,-w,-w,-w],[-w,-w,-w,w]].forEach(([a,b,c,d],i) => { for(const [x,z,y,s,t] of [[a,b,0,0,1],[c,d,0,1,1],[c,d,h,1,0],[a,b,h,0,0]]) out.push(x,y,z,u+s*16,t*16,[5,1,4,0][i]); }); return new Float32Array(out); }; BODIES.beam = tall(.2,1,0); BODIES.beamSky = tall(.2,240,0); BODIES.beamOuter = tall(.25,1,16); BODIES.beamOuterSky = tall(.25,240,16); }
  if(!G.skins.beam){ const px = new Uint8Array(64*16*4); for(let y=0;y<16;y++) for(let x=0;x<64;x++){ const i = (y*64+x)*4, v = x<16 ? 243+((x*7+y*3)%4)*4 : 255; px[i] = px[i+1] = px[i+2] = v; px[i+3] = x<16 ? 255 : 44; } G.skins.beam = {tex:skinTexture({w:64,h:16,px}), high:16}; G.skins.beam2 = G.skins.beam; }
  for(const s of beaming) s.beam.forEach((q,k) => { const next = s.beam[k+1], h = next ? next.y-q.y : 0; if(next && h<=0) return; const at = (name, skin, turn) => { POSE.fill(0); POSE[0] = s.x+.5-view.x; POSE[1] = q.y-view.y; POSE[2] = s.z+.5-view.z; POSE[3] = 1; POSE[4] = turn; POSE[16] = levels9() ? 255 : 1.42; POSE[17] = POSE[19] = 1; layer(name,skin,'head',q.hue); if(/Outer/.test(name)) for(const g of G.heaps.values()) if(g.skin==='beam2') g.clear = true; };
    if(!next){ at('beamSky','beam',view.time*.8); at('beamOuterSky','beam2',.785); } else for(let j=0;j<h;j++){ POSE.fill(0); const y = q.y; q.y = y+j; at('beam','beam',view.time*.8); at('beamOuter','beam2',.785); q.y = y; } });
}
