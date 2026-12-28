/* ---------- playing together ----------
   Everyone who has the game's page open can reach the others, over one of the two lines in wire.js. Whoever opens a world or a canvas becomes the first of a group,
   others join it.
   Each phone shows the others one small note about itself: the way it took lately, what it aims at and the changes it made. Notes may get lost or come late. So every
   change is numbered and told again until everybody has said that he has it, the newest one on a field wins, and whoever still missed something asks another phone for
   the whole thing. Animals are led by the first of the group; the others see what that phone reports. What comes in is checked, never trusted. */
const TEAM = [['Red','#ff5a4a'],['Blue','#4aa3ff'],['Green','#5fd35a'],['Yellow','#ffd23f'],['Purple','#b57bff'],['Orange','#ff9a3d'],['Pink','#ff8fc7'],['White','#f2f5f7']].map(([name,c]) => ({name, css:c, rgb:toRgb(c.slice(1)).map(v => v/255)}));
// RING and LONG: how many changes fit in one note, over the room and over the storage. PIECE and BIG: how much of a world at once
const RING = 36, LONG = 240, PIECE = 1800, BIG = 48000, net = {state:'wait', me:wire.me, on:false, own:false, g:'', mode:'', n:0, c:0, e:0, q:0, clock:0, ops:[], opAt:[], from:0, stamps:new Map(), seen:new Map(), mates:new Map(), folk:new Map(), load:null, serve:null, part:null, acts:[], actN:0, done:new Map(),
  away:false, world:null, edits:null, dirty:true, sum:0, quietAt:0, differs:0, sent:'', key:'', lazy:'', note:'', pigN:0, turn:0, trail:[], trailAt:0, movedAt:-1, more:0, herdOf:'', back:null, jotAt:0};
let quiet = false, acting = false;                                      // while changes from elsewhere are carried out here

const isInt = (v,a,b) => Number.isInteger(v) && v>=a && v<=b, isNum = (v,m=1e7) => typeof v==='number' && Number.isFinite(v) && Math.abs(v)<m;
const SPOKEN = 6, goodNote = s => s.v===SPOKEN && typeof s.g==='string' && s.g.length<20 && (s.m==='w'||s.m==='s') && isInt(s.n,-1e6,1e6) && isInt(s.c,0,7) && isInt(s.e,0,1e9) && isInt(s.q,0,1e9) && isInt(s.T,0,1e13);
let othersAt = 0, othersOf = -1, othersAre = [], groupOf = null, groupIs = [];
function others(){                                                       // asked many times for every picture, so the answer is kept until there is news
  const now = Date.now(); if(othersOf===wire.news && now>=othersAt && now-othersAt<200) return othersAre;
  othersOf = wire.news; othersAt = now; const all = wired(); net.odd = all.some(p => isInt(p.s.v,1,99) && p.s.v!==SPOKEN && now-p.at<20000); return othersAre = all.filter(p => goodNote(p.s)).map(p => ({...p, awake:now-p.at<(p.quick ? 15000 : 25000)}));
}
function group(){ if(!net.on) return []; const all = others(), id = net.g+net.mode; if(groupOf!==all || groupIs.id!==id){ groupOf = all; groupIs = all.filter(p => p.s.g===net.g && p.s.m===net.mode); groupIs.id = id; } return groupIs; }
const before2 = (a,b) => a.s.n-b.s.n || (a.id<b.id ? -1 : 1);
const lead = () => { const l = group().filter(p => p.awake && !p.s.w).sort(before2); if(!net.load && !net.away && (!l.length || before2({id:net.me,s:{n:net.n}},l[0])<0)) return null; return l[0] || null; };     // null: that is this phone
const herded = () => net.on && net.mode==='w' && !!net.lead && !net.own, busy = () => net.on && !!net.load;

/* ---- opening, joining, leaving ---- */
function openGroup(g){
  if(net.on || net.state!=='ok') return; leaveTitle(); const mode = plotOnly() ? 's' : 'w'; if(ar.show) endBig();
  Object.assign(net, {on:true, own:mode==='w', g:g||Math.random().toString(36).slice(2,10), mode, n:0, c:0, e:1, back:null}); fresh(); take2(); showTeam(); beat();
}
function fresh(){ Object.assign(net, {q:0, clock:0, ops:[], opAt:[], from:0, load:null, serve:null, part:null, acts:[], actN:0, away:false, dirty:true, lead:null, differs:0, sent:'', key:'', lazy:'', l:null, known:null, trail:[], movedAt:-1, more:0, herdOf:''}); ar.pins = null; ar.skipped = ''; for(const m of [net.stamps,net.seen,net.mates,net.folk,net.done]) m.clear(); }
const take2 = () => { net.world = world; net.edits = edits; net.dirty = true; };
function joinGroup(g, own){                                              // own: it is this phone's own world, and somebody else has kept it going meanwhile
  const all = others().filter(p => p.s.g===g); if(!all.length){ net.note = 'That one has just closed.'; return showTeam(); }
  const used = new Set(all.map(p => p.s.c)); leaveTitle(); leaveGroup(true); Object.assign(net, {on:true, own:!!own, g, mode:all[0].s.m, n:own ? Math.min(...all.map(p => p.s.n))-1 : Math.max(...all.map(p => p.s.n))+1, c:Math.max(0,TEAM.findIndex((_,i) => !used.has(i))), e:0, back:null}); fresh(); ask2(); showTeam(); beat();
}
function leaveGroup(silent){
  if(!net.on) return; const guest = world.shared; net.on = false; jot('cbvr-together', null); net.mates.clear(); net.folk.clear(); net.load = net.serve = net.part = null; net.lead = null; net.l = null; ar.pins = null; stopMarks(); ar.skipped = ''; hush();
  if(inGarden()){ if(yard.guest) leaveGarden(); }
  else if(guest && !ar.on){ if(riding || behind.boat) getOff(); stepBack(); E.setSeed(world.seed, world.gen); describe(); if(!silent) tell('Back in your own world', 2600); }
  for(const p of pigs()){ p.led = null; p.path = null; } showTeam();
}
function comeIn(g, mode, small){                                        // from the list. small: onto somebody's canvas as a little player, in Cardboard
  if(small){ closeTeam(); enterGarden(true); joinGroup(g); if(net.on) enter(true); else leaveGarden(); }
  else if(mode==='s'){ if(ar.on){ if(ar.show) endBig(); closeTeam(); joinGroup(g); } else { leaveGroup(true); ar.join = g; closeTeam(); startAR(); } }
  else { if(ar.on) openMenu(); leaveGarden(); joinGroup(g); }
}

/* ---- the whole thing, piece by piece ---- */
const b64 = u => { let s = ''; for(let i=0;i<u.length;i+=8192) s += String.fromCharCode(...u.subarray(i,i+8192)); return btoa(s); };
async function squeeze(text){ const s = new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw')); return b64(new Uint8Array(await new Response(s).arrayBuffer())); }
async function unsqueeze(text){
  const r = new Blob([Uint8Array.from(atob(text), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []; let size = 0;
  for(;;){ const {done:end,value} = await r.read(); if(end) break; size += value.length; if(size>16e6){ r.cancel(); throw new Error('too big'); } parts.push(value); } return new Blob(parts).text();
}
function ask2(){ const tried = net.load ? net.load.tried : new Set(), l = group().filter(p => p.awake && !p.s.w && !tried.has(p.id)).sort(before2)[0]; if(!l && net.load && tried.size){ tried.clear(); } net.load = {of:l ? l.id : '', r:Math.random()*1e9|0, i:0, n:0, parts:[], at:performance.now(), tried, first:net.load ? net.load.first : net.e===0}; }
function whole(){
  const seen = [[net.me,net.q],...net.seen]; if(net.mode==='s') return {d:packStatue(onIt(), work.n, packWords()), n:work.n, seen, k:net.clock, e:net.e};
  const list = []; for(const m of edits.values()) for(const [k,id] of m){ const [x,y,z] = k.split(',').map(Number); list.push(x,y,z,id); }
  return {t:world.type, s:world.seed, w:world.gen, E:list, W:packWords(), H:[...herds()], p:player.pos.toArray().map(round), seen, k:net.clock, e:net.e};
}
function serveOne(){                                                     // one at a time; the others wait their turn
  const wants = group().filter(p => p.awake && p.s.need && p.s.need[0]===net.me && isInt(p.s.need[1],0,1e9) && isInt(p.s.need[2],0,1e5)); let s = net.serve; const w = s && wants.find(p => p.id===s.to && p.s.need[1]===s.r);
  if(s && !w) s = net.serve = null;
  if(!s){ const p = wants[0]; if(!p || net.load) return null; const mine = net.serve = {to:p.id, r:p.s.need[1], text:null, size:p.quick ? PIECE : BIG}; (p.s.need[3]==='k' ? Promise.resolve(nowSkin()?.d||'-') : squeeze(JSON.stringify(whole()))).then(t => { mine.text = t; }, () => { if(net.serve===mine) net.serve = null; }); return null; }
  if(s.text===null) return null; const n = Math.ceil(s.text.length/s.size), i = Math.min(w.s.need[2], n-1); return [s.to, s.r, i, n, s.text.slice(i*s.size,(i+1)*s.size)];
}
async function gather(){
  const l = net.load; if(!l || l.busy) return; const now = performance.now(), p = group().find(q => q.id===l.of);
  if(!p || !p.awake || now-l.at>7000){ if(l.of) l.tried.add(l.of); if(!group().some(q => !q.s.w)){ if(l.first && net.e===0){ if(now-l.at<7000) return; net.note = 'Nobody answered. Try again.'; leaveGroup(true); if(playing) tell(net.note, 3500); return showTeam(); } net.load = null; return take2(); } return ask2(); }
  const a = [p.s.part,wire.notes.get(p.id)?.parcel].find(a => Array.isArray(a) && a[0]===net.me && a[1]===l.r && a[2]===l.i); if(!a || a[0]!==net.me || a[1]!==l.r || a[2]!==l.i || !isInt(a[3],1,6000) || typeof a[4]!=='string' || a[4].length>BIG) return;
  l.n = a[3]; l.parts.push(a[4]); l.i++; l.at = now; if(l.i<l.n){ showTeam(); return; }
  l.busy = true; try{ const d = JSON.parse(await unsqueeze(l.parts.join(''))); if(net.load===l) settleIn(d, l.first); }catch(e){ console.warn('together', e); if(net.load===l){ l.busy = false; l.tried.add(l.of); ask2(); } }
}
function settleIn(d, first){
  const seen = Array.isArray(d.seen) ? d.seen.filter(q => Array.isArray(q) && typeof q[0]==='string' && isInt(q[1],0,1e9)).slice(0,300) : []; if(!isInt(d.k,0,1e12) || !isInt(d.e,1,1e9)) throw new Error('note');
  const own = net.ops.slice(), ownKnown = seen.find(q => q[0]===net.me), sameE = d.e===net.e; quiet = true;
  try{
    if(net.mode==='s'){
      if(typeof d.d!=='string' || !plotOnly()) throw new Error('canvas'); if(!sameE && !isKept()) keepStatue(true); if(first) work.of = 0; work.n = goodWide(d.n) ? d.n : statueWide(d.d); work.d = packStatue(unpackStatue(d.d), work.n, packWords({words:statueWords(d.d)})); keep('cbvr-work', JSON.stringify(work)); if(!ar.show){ openCanvas(); ar.fresh = true; } }
    else {
      const E2 = d.E; if((d.t!=='hills'&&d.t!=='flat') || !isInt(d.s,0,4294967295) || ![1,2,3,4,5].includes(d.w) || !Array.isArray(E2) || E2.length%4 || E2.length>1.6e6) throw new Error('world');
      const fine2 = i => isInt(E2[i],-1e6,1e6) && isInt(E2[i+1],0,H-1) && isInt(E2[i+2],-1e6,1e6) && isThing(E2[i+3]);
      const alike = world.type===d.t && world.seed===d.s && world.gen===d.w, mine2 = net.own = net.own && alike, same = alike && (!first || mine2); if(first && !world.shared && !mine2) stepOut(d.t); else if(!same && (riding || behind.boat)) getOff();
      const old = edits, w = same ? world : {type:d.t, seed:d.s, gen:d.w}; if(!mine2) w.shared = true; world = w; edits = new Map();
      if(!same) unpackPigs({herds:Array.isArray(d.H) ? d.H : []}); for(let i=0;i<E2.length;i+=4) if(fine2(i)) setEdit(E2[i],E2[i+1],E2[i+2],E2[i+3]); edits.words = unpackWords(d.W);
      let whole2 = !same; if(same) for(const [k,m] of old) for(const f of m.keys()) if(!edits.get(k)?.has(f)) whole2 = true;
      if(whole2) clearChunks(); else for(const [k,m] of edits) for(const [f,id] of m) if(old.get(k)?.get(f)!==id){ const [x,y,z] = f.split(',').map(Number); changeBlock(x,y,z,id); }
      if(!same){ const at = first && net.spot && net.spot.s===d.s ? net.spot.p : d.p; net.spot = null; spawn(); if(Array.isArray(at) && at.length===3 && at.every(v => isNum(v))) player.pos.set(at[0], Math.max(0,Math.min(H+8,at[1]))+.05, at[2]); player.vy = 0; describe(); } else if(mine2) save();
    }
  } finally { quiet = false; }
  net.load = null; net.lead = lead(); net.e = d.e; net.clock = Math.max(net.clock,d.k); net.stamps.clear(); net.seen.clear(); for(const [id,q] of seen) if(id!==net.me) net.seen.set(id,q); take2(); net.quietAt = performance.now();
  if(sameE){ const from = ownKnown ? ownKnown[1] : 0; own.forEach((o,i) => { if(net.from+i+1>from) carry2(o, net.me); }); } else { net.ops = []; net.opAt = []; net.from = net.q; }
  listen(); const who = lead(); net.note = ''; if(first){ const name = who ? TEAM[who.s.c].name : 'Someone'; if(inGarden()) tell('You are small on '+name+'’s canvas. '+(padOn ? 'Press cross twice to fly' : vr ? 'Look down and tap twice to fly' : 'Tap Jump twice to fly'), 7000); else if(net.mode==='s') tell('You build with '+name+'. In the same room? Tap Line up, so it stands in one spot for both', 6000); else { closeTeam(); say2me(net.own ? 'Together again in your world. Press Play.' : 'You are in '+name+'’s world. Press Play.'); if(playing) tell(net.own ? 'Together again' : 'You are in '+name+'’s world', 3000); } } showTeam();
}
const say2me = t => { $('netMsg').textContent = t; if(menu.page==='pause') $('sHere').textContent = t ? '' : placeName(); };

/* ---- single changes ---- */
const weigh = (k, id) => id || net.mode==='w' ? Math.imul(hashSeed(k),id*2+1) : 0;
const noteWords = (x,y,z,w) => { const p = planted(x,y,z); if(p>=0) noteChange(x,y,z,plantId(p),w); };          // what a sign says goes along with it
// What redstone does by itself counts one step less than what somebody does at the same moment: so a piece that is broken off does not come back because it was just blinking
function noteChange(x,y,z,id,w){                                           // called for every block that changes here
  if(!net.on || net.world!==world || net.edits!==edits) return; const at = key(x,y,z);
  if(!net.dirty){ const old = edits.get(ck(Math.floor(x/CS),Math.floor(z/CS)))?.get(at); net.sum = net.sum-(old===undefined ? 0 : weigh(at,old))+weigh(at,id)|0; }       // the number that is compared goes along
  if(quiet || net.load) return; const t = wires.busy || wires.auto ? net.clock+1 : (net.clock += 2), o = w ? [x,y,z,id,t,w] : [x,y,z,id,t], now = performance.now(); net.q++; net.ops.push(o); net.opAt.push(now); if(net.ops.length>6000){ net.ops.splice(0,2000); net.opAt.splice(0,2000); net.from += 2000; } net.stamps.set(at, [o[4],net.me]); net.quietAt = now; soon();
}
function carry2([x,y,z,id,k,w], from){
  if(!isInt(x,-1e6,1e6) || !isInt(z,-1e6,1e6) || !isInt(y,0,H-1) || !isThing(id) || !isInt(k,0,1e12) || net.mode==='s' && !onCanvas({x,y,z})) return; net.clock = Math.max(net.clock,k); const s = net.stamps.get(key(x,y,z));
  if(s && (s[0]>k || s[0]===k && s[1]>from) && from!==net.me) return; net.stamps.set(key(x,y,z), [k,from]); const was9 = id ? 0 : blockAt(x,y,z); quiet = true; try{ changeBlock(x,y,z,id); if(w) setWords(x,y,z,w); }finally{ quiet = false; } if(FALLS9[was9]) ghost(x,y,z,was9); if(id===LIT9[0] || id===LIT9[1]) prime(x,y,z,id===LIT9[0] ? 80 : 19,false); stepAside(x,y,z); net.quietAt = performance.now(); ar.fresh = true; strike(from);
}
function listen(){                                                       // takes in what the others did since last time
  if(!net.on || net.load || net.away) return; let gap = false; net.more = 0;
  for(const p of group()){ const {s} = p; if(s.w || s.e!==net.e || !Array.isArray(s.o) || s.o.length>LONG || !isInt(s.d,0,1e9)) continue; const had = net.seen.get(p.id)||0, end = s.d+s.o.length; if(s.d>had){ gap = true; continue; }
    if(end>had){ for(const o of s.o.slice(had-s.d)) if(Array.isArray(o)) carry2(o, p.id); net.seen.set(p.id, end); } if(s.q>end) net.more += end; }         // there is more where that came from: say at once that this has arrived
  const l = net.lead; if(gap || l && l.s.e!==net.e) ask2();
}
const heardBy = p => { const y = p.s.y && p.s.y[net.me]; return Array.isArray(y) && isInt(y[0],0,1e9) ? Math.min(y[0],net.q) : 0; };        // how many of this phone's changes another one has
function toTell(most){                                                   // the changes that somebody is still missing, oldest first, and those of the last moments for anyone who is just coming in
  let low = net.q, i = net.opAt.length; for(const p of group()) if(p.awake && !p.s.w && p.s.e===net.e) low = Math.min(low,heardBy(p)); const now = performance.now(); while(i>0 && now-net.opAt[i-1]<8000) i--;
  const d = Math.max(net.from, Math.min(low, Math.max(net.from+i, net.q-most))); return {d, o:net.ops.slice(d-net.from, d-net.from+most)};
}
function sumUp(){                                                        // a number that is the same on two phones when everything stands the same
  if(!net.dirty) return net.sum; let h = 0; for(const m of edits.values()) for(const [k,id] of m) h = h+weigh(k,id)|0; net.dirty = false; return net.sum = h; }

/* ---- the note about this phone ---- */
function whereAmI(){
  if(net.mode==='s' && (!inGarden() || yard.big)){ if(!yard.big && (!ar.laid || ar.show || ar.lostAt && performance.now()-ar.lostAt>900)) return null; const f = new V3(0,0,-1).applyQuaternion(view.q); return [round(view.x),round(view.y),round(view.z),round(Math.atan2(-f.x,-f.z)),round(Math.asin(Math.max(-1,Math.min(1,f.y))))]; }
  const f = new V3(0,0,-1).applyQuaternion(headQ), p = player.pos; return [round(p.x),round(p.y),round(p.z),round(yawOf(headQ)),round(Math.asin(Math.max(-1,Math.min(1,f.y))))];
}
function markTrail(now, always){ if(!always && now-net.trailAt<78) return; const t = Math.round(now); if(net.trail.length && net.trail[net.trail.length-1][0]>=t) return; net.trailAt = now; if(stepTrail(net.trail, t, whereAmI())) net.movedAt = t; }
const whatAim = () => { const t = playing && !busy() && (net.mode==='w' || inGarden() || ar.laid && !ar.show) ? target && (target.plant||target.hit) : null; return t ? [t.x,t.y,t.z] : 0; };
function compose(long, most){                                            // long: how much of the way (ms), most: how many changes
  const now = performance.now(); markTrail(now, true); const T = Math.round(now), s = {v:SPOKEN, u:net.me, g:net.g, m:net.mode, n:net.n, c:net.c, e:net.e, q:net.q, k:net.clock, ...toTell(most), T, z:packTrail(net.trail,T,long), p:whereAmI(), a:whatAim(), f:held(), y:{}};
  for(const p of group().slice(0,8)){ const f = net.folk.get(p.id); s.y[p.id] = [net.seen.get(p.id)||0, ...(f && f.T>0 ? [f.T,Math.round(now-f.came)] : [])]; }       // what has arrived here from the others, and how long ago
  if(net.l) s.l = [net.l.s, net.l.r, net.l.by, net.l.c.map(v => Math.round(v*1e4)/1e4)]; if(same2()) s.i = net.l.s; if(net.load||net.away) s.w = 1; else s.h = sumUp(); if(net.load && net.load.of) s.need = [net.load.of, net.load.r, net.load.i]; else if(wardrobe.fetch) s.need = [wardrobe.fetch.of, wardrobe.fetch.r, wardrobe.fetch.i, 'k']; const x = skinNote(); if(x!==null) s.x = x;
  if(bag.box) s.j = [bag.box.x,bag.box.y,bag.box.z]; if(inGarden() && !yard.big) s.b = yard.fly ? 2 : 1; if(player.sit) s.t = 1; if(player.flat){ s.t = 3; s.d = round(player.lay); } if(player.bed) s.t = 2; if(net.mode==='w' && !net.load){ if(ahead) s.o = ahead; if(!net.lead && Number($('weather').value)) s.rain = Number($('weather').value); if(net.lead && net.acts.length) s.act = net.acts; if(riding && riding.id) s.r = [riding.id,round(bodyOf(riding).cart && !bodyOf(riding).boat ? yawOf(headQ) : riding.yaw)]; else if(behind.boat && behind.boat.id) s.r = [behind.boat.id,round(behind.boat.yaw),1]; } return s;
}
function beat(){                                                         // about ten times a second, and right after you have built something
  if(net.state!=='ok') return; watch(); if(!net.on) return comeBack(); net.lead = lead(); beatAt = performance.now();
  { const here = group(); if(here.some(p => p.s.c===net.c && before2(p,{id:net.me,s:net})<0)){ const i = TEAM.findIndex((_,i) => !here.some(p => p.s.c===i)); if(i>=0) net.c = i; } }       // two who came at the same moment
  if(net.load) gather(); else { listen(); if(net.mode==='w' && !net.lead) runActs(); } fetchSkins();
  heal(); if(!net.on) return; alignAll(); markTrail(beatAt); net.part = net.load || net.away ? null : serveOne(); const l = net.load;
  net.key = JSON.stringify([net.g,net.q,net.e,net.c,l ? l.of+l.r+'.'+l.i : wardrobe.fetch ? wardrobe.fetch.r+'.'+wardrobe.fetch.i : net.away, skinNote(),net.l,same2(),net.actN,riding ? riding.id||1 : behind.boat ? -(behind.boat.id||1) : 0,player.sit,player.flat,!!player.bed,bag.box ? bag.box.k : 0,net.lead ? 0 : ahead,net.lead ? 0 : $('weather').value,yard.fly,yard.big>0,net.more]);          // what the others should know at once
  net.lazy = JSON.stringify([[...net.seen],held(),whatAim()]); quickNote(); keepNote(); keepParcel(); askStore(); remember();
}
let beatAt = 0, soonT = 0;
function soon(){ if(!soonT) soonT = setTimeout(() => { soonT = 0; beat(); }, Math.max(0,35-performance.now()+beatAt)); }
function beat2(){ if(!net.on) return; if(net.load || wardrobe.fetch) soon(); else { net.lead = lead(); listen(); if(net.mode==='w' && !net.lead) runActs(); if(net.load || net.more || group().some(p => p.s.need && p.s.need[0]===net.me)) soon(); } }          // news has come in
// a note has come in, by either way
function heard(id, s, quick){
  if(!net.on || !goodNote(s) || s.g!==net.g || s.m!==net.mode) return; const now = performance.now(); let f = net.folk.get(id); if(!f) net.folk.set(id, f = {T:-1, came:now, quick, walk:newPace(quick ? line.on ? 110 : 170 : 550, quick), herd:newPace(quick ? line.on ? 180 : 260 : 800, quick), path:[], HT:-1, heap:[], ms:0});
  if(s.T>f.T){
    f.T = s.T; f.came = now; f.quick = quick; const way = readTrail(s.z,s.T); if(way) keepPace(f.walk, s.T, growPath(f.path,way), now); else f.path.length = 0;
    const y = s.y && s.y[net.me]; if(Array.isArray(y) && y[1]>0 && y[2]>=0){ const ms = (now-y[1]-y[2])/2; if(ms>0 && ms<60000) f.ms = f.ms ? f.ms*.8+ms*.2 : ms; }
  }
  if(Array.isArray(s.H) && isInt(s.B,0,1e13) && s.B>f.HT){ f.HT = s.B; f.heap.push({H:s.H, T:s.B, full:!!s.F, now}); if(f.heap.length>12) f.heap.shift(); }
}
// another world or canvas took the place of the shared one
function watch(){
  if(!net.on || net.load && net.load.first) return; if(net.mode==='w'){ if(ar.on || world.type!=='hills' && world.type!=='flat') return leaveGroup(true); if(world!==net.world || edits!==net.edits) anew(); return; }
  if(!plotOnly()) return leaveGroup(true); if(ar.show){ net.away = true; return; } if(edits===net.edits) return;
  if(net.away){ net.away = false; take2(); if(group().some(p => p.awake && !p.s.w)) ask2(); return; }
  if(net.lead){ leaveGroup(true); tell('You build by yourself again', 2600); } else anew();
}
function anew(){ net.e++; net.ops = []; net.opAt = []; net.from = net.q; net.stamps.clear(); take2(); }
// two phones that have taken in exactly the same changes must show the same; if not, the first one is right
function heal(){
  const l = net.lead, y = l && l.s.y || {}; if(!l || net.load || net.away || l.s.e!==net.e || !isInt(l.s.h,-2147483648,2147483647) || heardBy(l)!==net.q || (net.seen.get(l.id)||0)!==l.s.q || group().some(p => p.id!==l.id && !p.s.w && (Array.isArray(y[p.id]) ? y[p.id][0] : 0)!==(net.seen.get(p.id)||0)) || l.s.h===sumUp()){ net.differs = 0; return; }
  if(!net.differs) net.differs = performance.now(); else if(performance.now()-net.differs>1500){ net.differs = 0; ask2(); }
}
/* When the page loads again, because the phone needed the memory for something else or the game was renewed, you are back in the same group by yourself. Whose world it
   is takes over what the others have built meanwhile. */
function remember(){
  const now = performance.now(); if(net.mode!=='w' || net.load || now-net.jotAt<1500) return; net.jotAt = now; jot('cbvr-together', {g:net.g, own:!world.shared, t:Date.now(), s:world.seed, p:player.pos.toArray().map(round)});
}
function comeBack(){
  const b = net.back, now = performance.now(); if(!b || ar.on || ar.busy) return; if(!b.from) b.from = now; if(world.type!=='hills' && world.type!=='flat' || world.shared){ net.back = null; return; }
  if(others().some(p => p.awake && !p.s.w && p.s.g===b.g && p.s.m==='w')){ if(b.own && world.seed!==b.s) b.own = false; if(!b.own) net.spot = b; joinGroup(b.g, b.own); }
  else if(b.own ? now-b.from>4000 : now-b.from>45000){ net.back = null; jot('cbvr-together', null); if(b.own && world.seed===b.s) openGroup(b.g); }
}

/* ---- animals: the first phone lives for them, the others show them ---- */
function herdNow(most){                                                  // the animals near the others, in few letters. When there are too many for one note, the nearest come every time and the rest in turns
  if(net.mode!=='w' || net.lead || net.load || !net.on) return null; const who = group().filter(p => p.awake && Array.isArray(p.s.p) && isNum(p.s.p[0]) && isNum(p.s.p[2])).map(p => ({x:p.s.p[0], z:p.s.p[2], ox:Math.round(p.s.p[0]), oz:Math.round(p.s.p[2]), text:''})); if(!who.length) return null;
  let list = []; for(const p of nearby()){ if(p.gone) continue; let best = null, d = 64*64; for(const f of who){ const e = (f.x-p.x)**2+(f.z-p.z)**2; if(e<d){ d = e; best = f; } } if(best) list.push([d,p,best]); }
  const n = list.length; if(n>most){ list.sort((a,b) => a[0]-b[0]); const sure = Math.floor(most*.6), rest = list.slice(sure), k = net.turn%rest.length; net.turn = k+most-sure; list = [...list.slice(0,sure), ...rest.slice(k,k+most-sure), ...rest.slice(0,Math.max(0,k+most-sure-rest.length))]; }
  if(!net.pigN) for(const p of pigs()) net.pigN = Math.max(net.pigN,p.id||0); for(const [,p,f] of list){ if(!p.id) p.id = net.pigN = net.pigN%262143+1;
    f.text += packAnimal(p, f.ox, f.oz, (p.ground ? 1 : 0)|(p.saddle ? 2 : 0)|(p.shorn ? 4 : 0)|(small(p) ? 8 : 0)|(p.hurt>0 ? 16 : 0)|(p.dying ? 32 : 0)|(p.love>0 ? 64 : 0)|(riding===p || p.led ? 128 : 0)|(p.bite>0 ? 256 : 0)|(p.tame ? 512 : 0)|(p.sit ? 1024 : 0)|(moreOf(p)&4095)<<12); }
  const H = who.filter(f => f.text).map(f => [f.ox,f.oz,f.text]); return {H, T:Math.round(performance.now()), n:list.length, full:n<=most ? 1 : 0, text:JSON.stringify(H)};
}
function takeHerd(f, {H, T, full, now}){
  const have = new Map(pigs().map(p => [p.id,p])), here = new Set(), was = f.heardOf||0; let moved = false;
  for(const g of H.slice(0,8)) if(Array.isArray(g) && isNum(g[0]) && isNum(g[1])) for(const q of readAnimals(g[2],g[0],g[1])){
    const m = q.marks, kind = q.kind; if(!ANIMALS[kind] || !goodLook(kind,q.look)) continue; let p = have.get(q.id); if(!p || p.kind!==kind || here.has(p)){ p = newPig(q.x,q.y,q.z,{kind, yaw:q.yaw}); p.id = q.id; have.set(q.id,p); }
    readMore(p,m>>12); Object.assign(p, {look:q.look, ground:!!(m&1), tame:!!(m&512), sit:!!(m&1024), saddle:!!(m&2), shorn:!!(m&4), age:m&8 ? Math.min(p.age,-1)||-600 : 0, taken:!!(m&128), told:T}); if(m&16) p.hurt = .3; if(m&32) p.dying = p.dying||.001; if(m&64 && !(p.love>0)) puff(0,p,4); p.love = m&64 ? 1 : 0; if(m&256 && !p.bite) p.bite = 40;
    const path = p.path || (p.path = []), a = path[path.length-1], pt = {t:T, x:q.x, y:q.y, z:q.z, yaw:q.yaw, hy:q.headYaw, hp:q.headPitch}; if(a && (a.x!==pt.x || a.y!==pt.y || a.z!==pt.z || a.yaw!==pt.yaw)) moved = true; if(a && T-a.t>900) path.push({...a, t:T-450}); if((!a || T>a.t) && !(p.left>now)) path.push(pt); if(path.length>24) path.shift(); here.add(p); }
  for(const p of pigs()) if(!here.has(p)){ if(p===riding ? (p.missing = (p.missing||0)+1)<20 : !full && T-(p.told||0)<9000) here.add(p); else if(p.dying) puff(1,p,10); } if(riding) riding.missing = here.has(riding) && riding.told===T ? 0 : riding.missing;
  world.pigs = [...here]; f.heardOf = T; keepPace(f.herd, T, moved && was ? Math.max(was,T-900) : null, now);
}
function shadowPigs(dt){                                                 // on the other phones
  const f = net.folk.get(net.lead.id); if(!f) return; if(net.herdOf!==net.lead.id){ net.herdOf = net.lead.id; for(const p of pigs()) p.path = null; } while(f.heap.length) takeHerd(f, f.heap.shift());
  const t = runPace(f.herd, performance.now(), dt, f.heardOf||0);
  for(const p of pigs()){ p.hurt = Math.max(0,p.hurt-dt); if(p.dying) p.dying += dt; if(p.bite>0) p.bite = Math.max(0,p.bite-dt*20); if(p===riding){ ridden(p,dt); continue; } if(carried(p,dt) || !p.path || !p.path.length) continue;
    const {a,b,k} = onPath(p.path,t), x0 = p.x, z0 = p.z, q = Math.hypot(b.x-a.x,b.z-a.z)>8 ? k<1 ? 0 : 1 : k; p.x = a.x+(b.x-a.x)*q; p.y = a.y+(b.y-a.y)*q; p.z = a.z+(b.z-a.z)*q; p.yaw = a.yaw+turnTo(a.yaw,b.yaw)*q; p.headYaw = a.hy+(b.hy-a.hy)*q; p.headPitch = a.hp+(b.hp-a.hp)*q; if(bodyOf(p).cart) showCart(p,dt); else if(dt){ stride(p, Math.min(9,Math.hypot(p.x-x0,p.z-z0)/dt), dt); shadowMoves(p,dt); } }
  sparkle(dt);
}
function carried(p, dt){                                                 // somebody else rides it: it is where the rider is
  let m = null; for(const q of net.mates.values()) if(q.rides===p.id && !q.guest) m = q; if(!m || !p.id) return false; if(bodyOf(p).cart){ cartWith(p,m,dt); return true; } const x0 = p.x, z0 = p.z; p.x = m.x; p.y = m.y-seatOf(p); p.z = m.z; p.yaw += turnTo(p.yaw,m.rideYaw)*Math.min(1,dt*10); p.headYaw = p.headPitch = 0; if(p.kind==='camel'){ if(p.sit && Math.hypot(p.x-x0,p.z-z0)>.03) p.sit = false; kneelTime(p,dt); } if(dt) stride(p, Math.min(9,Math.hypot(p.x-x0,p.z-z0)/dt), dt); return true;
}
function askLead(what, p, id){ if(what!=='egg' && !p.id) return; if(what==='hit') p.hurt = .3; net.acts.push([++net.actN, what, what==='egg' ? 0 : p.id, id, ...(what==='egg' ? [round(p.x),round(p.y),round(p.z)] : [])]); if(net.acts.length>8) net.acts.shift(); buzz(); soon(); }
let actor = '';                                                          // which of the others asks for something just now
function runActs(){
  const riders = new Map(); for(const p of group()){ const {s} = p, at = s.p; if(Array.isArray(s.r) && isInt(s.r[0],1,1e9) && s.r[2]!==1) riders.set(s.r[0], p.id);
    if(!Array.isArray(s.act)) continue; const had = net.done.get(p.id)||0; for(const a of s.act.slice(0,8)){ if(!Array.isArray(a) || !isInt(a[0],1,1e9) || a[0]<=(net.done.get(p.id)||0) || !isInt(a[3],0,65535)) continue; net.done.set(p.id,a[0]); strike(p.id); if(!Array.isArray(at)) continue; if(had===0 && a[0]>8) continue;
      acting = true; actor = p.id; hand = a[3]; try{ if(a[1]==='egg'){ if(EGGS[a[3]] && isNum(a[4]) && isNum(a[5],H+8) && isNum(a[6])) addPig(a[4],Math.max(0,a[5]),a[6],{kind:EGGS[a[3]], ...(EGGS[a[3]]==='boat' ? {look:a[3]-BOAT, yaw:isNum(at[3]) ? at[3] : 0} : {})}); } else { const q = pigs().find(q => q.id===a[2]); if(q && Math.hypot(q.x-at[0],q.z-at[2])<14){ if(a[1]==='hit') harm(q,1,{x:at[0],z:at[2]}); else if(a[1]==='tame'){ if(mountable(q)) q.tame = true; } else if(a[1]==='use') usePig(q); } } save(); }finally{ acting = false; hand = null; } } }
  for(const p of pigs()){ const r = p.id && riders.get(p.id); p.led = r && (p.saddle || mountable(p)) && riding!==p ? r : null; }
}
// everybody an animal could follow or be near to
const folkNear = () => { const out = playing ? [{x:player.pos.x, y:player.pos.y, z:player.pos.z, held:held()}] : []; if(net.on && net.mode==='w') for(const m of net.mates.values()) out.push(m); return out; };

/* ---- the others: how they walk, look around, build, sit and ride ----
   All of it follows the players of Java Edition, which count in steps of a twentieth of a second. */
function moveMates(dt){
  if(!net.on){ if(net.mates.size) net.mates.clear(); return; } const here = new Set(), now = performance.now(), wild = net.mode==='s' ? 40 : 5, ticks = dt*20; if(!net.load) markTrail(now);
  for(const {id,s,awake} of group()){ const f = net.folk.get(id); if(!awake || s.w || !f || !f.path.length) continue; here.add(id); let m = net.mates.get(id); const {a,b,k} = onPath(f.path, runPace(f.walk,now,dt,f.path[f.path.length-1].t)), q = Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)>wild ? k<1 ? 0 : 1 : k;
    const x = a.x+(b.x-a.x)*q, y = a.y+(b.y-a.y)*q, z = a.z+(b.z-a.z)*q; if(!m) net.mates.set(id, m = {x,y,z,yaw:a.yaw,tip:a.tip,swing:0,stride:0,body:a.yaw,low:0,hit:0,own:hashSeed(id)%1000,kind:'mate',age:0});
    m.c = s.c; m.k = readSkinNote(s.x); m.held = isInt(s.f,0,65535) && NAMES[s.f] ? s.f : 0; m.aim = Array.isArray(s.a) && s.a.length===3 && s.a.every(v => isInt(v,-1e6,1e6)) ? s.a : null; m.rides = Array.isArray(s.r) && isInt(s.r[0],1,1e9) ? s.r[0] : 0; m.rideYaw = m.rides && isNum(s.r[1],100) ? s.r[1] : m.yaw; m.guest = !!m.rides && s.r[2]===1; m.box = Array.isArray(s.j) && s.j.length===3 && s.j.every(v => isInt(v,-1e6,1e6)) ? s.j.join() : ''; m.sits = s.t===1; m.flat = s.t===3 && isNum(s.d,100); if(m.flat) m.lay = s.d; if(s.t===2 && !m.sleeps && !player.bed && net.mode==='w') tell(TEAM[m.c].name+' is in bed. When everybody is, it gets morning', 3400); m.sleeps = s.t===2; m.near = typeof s.i==='string' && s.i; m.small = s.b===1 || s.b===2; m.air = s.b===2;
    if(m.guest){ const q = pigs().find(q => q.id===m.rides); if(q && q.kind==='boat' && Math.hypot(q.x-x,q.z-z)<6){ const [a,b] = aboard(q,-.6); m.rideYaw = q.yaw; m.near2 = [a,q.y+seatOf(q),b]; } else m.near2 = null; } else m.near2 = null;          // the second one in a boat is where the boat is
    const dx = x-m.x, dz = z-m.z, v = dt ? Math.min(12,Math.hypot(dx,dz)/dt) : 0, seat = m.rides || m.sits || m.flat; if(m.near2) [m.x,m.y,m.z] = m.near2; else{ m.x = x; m.y = y; m.z = z; } m.yaw = a.yaw+turnTo(a.yaw,b.yaw)*q; m.tip = a.tip+(b.tip-a.tip)*q; if(!dt) continue;
    m.low += ((seat ? 1 : 0)-m.low)*Math.min(1,dt*7); m.swing += ((seat ? 0 : Math.min(1,v*.2))-m.swing)*(1-.6**ticks); m.stride += m.swing*ticks;          // the faster, the wider the steps
    // the trunk turns to where the feet go, or to where the eyes look when building; the head runs ahead of it by at most 50 degrees
    let to = m.body; if(!seat && v>1){ const way = Math.atan2(-dx,-dz); to = Math.abs(turnTo(m.yaw,way))>95*RAD ? way+Math.PI : way; } if(now-m.hit<300) to = m.yaw; if(m.rides) m.body = m.rideYaw; else m.body += turnTo(m.body,to)*(1-.7**ticks);
    const off = turnTo(m.body,m.yaw), most = (m.rides ? 85 : 50)*RAD; if(Math.abs(off)>most) m.body += off-Math.sign(off)*most; }
  for(const id of net.mates.keys()) if(!here.has(id)) net.mates.delete(id);
}
function strike(id){ const m = net.mates.get(id), now = performance.now(); if(m && now-m.hit>150) m.hit = now; }                                        // a blow with the arm: whenever somebody builds, breaks or touches an animal
const mateIn = c => net.on && net.mode==='w' && [...net.mates.values()].some(m => overlaps(m,c));
/* For the drawing in mobdraw.js. In a world everybody is as big as you. Around an AR canvas the phones of the others show as heads; whoever is in the garden stands on
   the canvas as a little builder, and sees those heads as giants. */
const edgeDrop = m => room && m.small ? Math.min(1,Math.max(0,edgeOf()-m.x,m.x-edgeOf()-work.n,edgeOf()-m.z,m.z-edgeOf()-work.n)/1.2) : 0;                  // beside the canvas the table is one block lower than the lawn of the garden
function poseMates(){
  if(!net.mates.size || lookOnly()) return; const plot = net.mode==='s', now = performance.now();
  for(const m of net.mates.values()){ const head = plot && !m.small; if(plot ? head && m.near && same2() && m.near===net.l.s : Math.hypot(m.x-view.x,m.z-view.z)>view.reach) continue;       // someone in the same room can be seen anyway
    const step = Math.cos(m.stride*.6662)*m.swing*(1-m.low), low = m.low, old = view.time*20+m.own, bob = Math.cos(old*.09)*.05+.05, lift = Math.sin(old*.067)*.05; let left = -step+.6283*low, right = step+.6283*low; if(m.held) right = right*.5+.3142;
    const t = Math.min(1,(now-m.hit)/300), waist = t<1 ? -Math.sin(Math.sqrt(t)*2*Math.PI)*.2 : 0, blow = Math.sin(t*Math.PI); if(t<1){ right += Math.sin((1-(1-t)**4)*Math.PI)*1.2+blow*(.7+m.tip)*.75; left += waist; }
    POSE[0] = m.x-view.x; POSE[1] = m.y-view.y-(m.rides ? 0 : low*.586)-edgeDrop(m); POSE[2] = m.z-view.z; POSE[3] = !head ? MATE_SIZE : inGarden() && !yard.big ? 10 : 2.45;
    POSE[4] = head ? m.yaw : m.body; POSE[5] = 0; POSE[6] = head ? 0 : turnTo(m.body,m.yaw); POSE[7] = m.tip; POSE[8] = left+lift; POSE[9] = right-lift; POSE[10] = step*1.4+1.4137*low; POSE[11] = -step*1.4+1.4137*low;
    POSE[15] = 0; POSE[16] = levels9() ? head ? 240 : lumAt(m.x,m.y+.6,m.z) : head || room ? 1 : shadeOf(m); POSE[17] = 1; POSE[18] = 0; POSE[19] = head ? 0 : 1;
    POSE[20] = waist; POSE[21] = -bob; POSE[22] = waist*3; POSE[23] = bob-(t<1 ? blow*.4 : 0); POSE[24] = head ? 0 : waist; POSE[25] = .3142*low; POSE[26] = .0785*low;
    const at = m.sleeps && !head ? bedOf(m) : null, bed = at ? [at.x+.5,at.y+.5625,at.z+.5,...E.SIDES4[at.way]] : m.flat && !head ? [m.x,m.y,m.z,Math.sin(m.lay),Math.cos(m.lay)] : null; if(bed){ const [x,y,z,a,b] = bed; POSE.fill(0,4,16); POSE.fill(0,20,28); POSE[0] = x-a*1.46-view.x; POSE[1] = y+.125-view.y; POSE[2] = z-b*1.46-view.z; POSE[4] = Math.atan2(a,b); POSE[5] = 10; }           // on the back: in bed, the head on the pillow, or wherever they lie
    const [skin,body] = looksLike(m); layer(body, skin, head ? 'head' : 'mate', PLAIN); if(m.held && !head && !bed){ const n = inHand(m.held); if(G.skins[n]) layer(n, n, 'mate', PLAIN); } }
}
function skinned(name, id){ if(!G.skins[name]){ const s = handSkin(id); if(s) G.skins[name] = {tex:skinTexture(s), high:64*s.h/s.w}; } return !!G.skins[name]; }
function inHand(id){ const name = 'hand'+id; if(!BODIES[name]) BODIES[name] = handMesh(id); if(!G.skins[name]){ const s = handSkin(id); if(s) G.skins[name] = {tex:skinTexture(s), high:64*s.h/s.w}; } return name; }        // made when somebody holds it for the first time
const mateAims = () => { const out = []; if(net.on && !lookOnly()) for(const m of net.mates.values()) if(m.aim && out.length<7) out.push([m.aim, TEAM[m.c].rgb]); return out; };

/* ---- the panel ---- */
const team = {open:false};
// a page of the menu; while you build it lies over everything
function openTeam(){ closeBag(); team.open = true; net.note = ''; if(!playing && !ar.on){ if(menu.page!=='team') showPage('team'); } else { document.body.append($('mates')); document.body.classList.add('teaming'); } showTeam(); }
function shutTeam(){ team.open = false; document.body.classList.remove('teaming'); }
function closeTeam(){ const was = team.open; shutTeam(); if(was && !playing && !ar.on && menu.page==='team') showPage(basePage(), true); }
let teamWas = '';
function showTeam(){
  const list = others(), here = group(), rooms = new Map(), late = p => { const ms = net.folk.get(p.id)?.ms; return !p.awake ? ' (asleep)' : ms ? ' ('+(ms<90 ? Math.max(1,Math.round(ms/10))*10+' ms' : ms<950 ? Math.round(ms/50)*50+' ms' : (ms/1000).toFixed(1)+' s')+(byServer(p.id) ? ', over a server' : '')+')' : ''; }; if(!net.on) for(const p of list) if(!p.s.w && p.awake){ const r = rooms.get(p.s.g); if(!r) rooms.set(p.s.g, {g:p.s.g, m:p.s.m, all:[p]}); else r.all.push(p); }
  for(const r of rooms.values()) r.all.sort(before2); const n = here.length+1; for(const id of ['team','team2']){ $(id).textContent = net.on ? 'Team: '+n : 'Together'; $(id).parentNode.classList.toggle('news', !net.on && rooms.size>0); } $('arTeam').textContent = net.on ? 'Together: '+n : 'Together'; document.body.classList.toggle('grouped', net.on && net.mode==='s'); $('arTeam').classList.toggle('alt', net.on || !rooms.size); if(!net.on && !team.open) say2me(net.note);
  if(line.on && line.auto && !net.on && rooms.size){ const r = [...rooms.values()][0]; line.auto = false; if(r.m==='w') return joinGroup(r.g); }                 // came along a link
  if(!team.open) return; const l = net.load, say = net.note || (net.odd && !here.length ? 'Somebody here has another version of the game. Reload the page on both phones.' : line.on ? sayLine(here.length, rooms.size) : net.state==='wait' ? 'Connecting…' : net.state==='none' ? 'This phone cannot connect. Sign in to Claude in this browser with the account that was invited, then open the game from the invitation. The public link and a downloaded copy only work for playing alone.' : net.state==='look' ? 'You were let in as a viewer, so you cannot play along yet. Ask the owner to open Share and make you an Editor, then tap Try again.' : l ? 'Fetching '+(net.mode==='s' ? 'the canvas' : 'the world')+(l.n ? ': '+Math.round(l.i/l.n*100)+' %' : '…') : net.on ? here.length ? '' : 'Open. Waiting for someone to join.' : rooms.size ? '' : 'Nobody has opened a world or a canvas yet.');
  const sig = JSON.stringify([say,line.code,line.met,net.on,!!net.l,net.mode,net.c,ar.on,net.state,lineWhy(),here.map(p => [p.id,p.s.c,late(p)]),[...rooms.values()].map(r => [r.g,r.all.length,r.all[0].s.c])]); if(sig===teamWas) return; teamWas = sig; $('teamMsg').textContent = say; $('teamWhy').textContent = net.state==='none' || net.state==='look' ? lineWhy() : ''; const box = $('teamList'); box.textContent = '';
  const row = (c, text, ...ways) => { const d = document.createElement('div'), dot = document.createElement('i'), b = document.createElement('b'); d.className = 'mate'; dot.style.background = TEAM[c].css; b.textContent = text; d.append(dot,b); for(const [btn,act] of ways){ const q = document.createElement('button'); q.textContent = btn; q.onclick = act; d.append(q); } d.classList.toggle('two', ways.length>1); box.append(d); };
  if(net.on){ row(net.c, TEAM[net.c].name+' (you)'); for(const p of here) row(p.s.c, TEAM[p.s.c].name+late(p)); } else for(const r of rooms.values()) row(r.all[0].s.c, TEAM[r.all[0].s.c].name+(r.m==='s' ? '’s AR canvas, ' : '’s world, ')+(r.all.length===1 ? '1 player' : r.all.length+' players'), ...(net.state!=='ok' ? [] : r.m==='s' ? [['Join in AR',() => comeIn(r.g,'s')], ['In Cardboard',() => comeIn(r.g,'s',true)]] : [['Join',() => comeIn(r.g,r.m)]]));
  if(line.on){ const c = net.on && line.code; $('codeMine').textContent = c ? 'Code: '+c.slice(0,3)+' '+c.slice(3) : ''; $('codeShare').style.display = c ? '' : 'none'; $('codeRow').style.display = net.on ? 'none' : ''; if(!c) $('codeSay').textContent = ''; }
  $('teamNew').style.display = net.on && ar.on && net.l && ar.way!=='plain' ? '' : 'none'; const go = $('teamGo'), out = net.state==='none' || net.state==='look'; go.style.display = net.state==='wait' ? 'none' : ''; go.textContent = out ? 'Try again' : net.on ? 'Leave' : plotOnly() ? 'Open my canvas' : 'Open my world'; go.className = net.on ? 'alt' : ''; go.onclick = () => { if(out){ saveNow(); location.reload(); return; } net.note = ''; if(line.on && !net.on && line.code!==myCode()) meet(myCode()); line.auto = false; net.on ? leaveGroup() : openGroup(); if(ar.on && net.on){ closeTeam(); tell('Open. A friend in this room? Tap Line up', 4500); } };
}
// what to say on a site of its own, where a code brings the phones together
function sayLine(n, some){
  if(net.load) return 'Fetching '+(net.mode==='s' ? 'the canvas' : 'the world')+(net.load.n ? ': '+Math.round(net.load.i/net.load.n*100)+' %' : '…'); if(line.code && !line.met && !line.peers.size) return performance.now()-line.since>14000 ? 'No connection yet. Is this phone online? I keep trying.' : 'Connecting…';
  if(net.on) return n ? '' : 'Open. Send your friend the link, or let them type the code.'; if(line.code && line.code!==myCode()) return some ? '' : 'Looking for '+line.code+'. The other phone has to have its world or canvas open.'; return 'Open your world and send a friend the link. Or type the code you got.';
}
$('codeShare').onclick = shareLine; $('codeGo').onclick = () => { const c = cleanCode($('codeField').value); if(!goodCode(c)){ $('codeSay').textContent = 'A code has six letters and numbers.'; return; } $('codeSay').textContent = ''; net.note = ''; line.auto = true; meet(c); showTeam(); };
$('codeField').onkeydown = e => { if(e.key==='Enter'){ e.target.blur(); $('codeGo').click(); } };
$('arTeam').onclick = openTeam; $('teamDone').onclick = closeTeam;
// in somebody else's world, these would throw it away
const NOT_HERE = '#make,#reset,#import'; document.addEventListener('click', e => { if(!world.shared || !net.on) return; const b = e.target.closest?.('button'); if(b && (b.matches(NOT_HERE) || b.dataset.load)){ e.stopPropagation(); e.preventDefault(); say('This world is somebody else’s. Leave it first, under Together.'); } }, true);
// news from one of the others: somebody came, went, or did something
function somebody(){
  if(net.on){ const names = new Map(group().map(p => [p.id,p.s.c])); for(const [id,c] of net.known||[]) if(!names.has(id)) tell(TEAM[c].name+' has left', 2200); for(const [id,c] of names) if(!net.known?.has(id)){ const little = ar.on && group().some(p => p.id===id && p.s.b>0); tell(TEAM[c].name+(little ? ' is on your canvas, very small' : ' is here'), little ? 4500 : 2200); } net.known = names; beat2(); } if(!teamT) teamT = setTimeout(() => { teamT = 0; showTeam(); }, 120);
}
let teamT = 0;
function startTogether(){ setInterval(() => { if(performance.now()-beatAt>45) beat(); if(team.open) showTeam(); }, 90); setInterval(() => { if(line.on && net.on && performance.now()-beatAt>30) beat(); }, 40); showTeam(); openLines(); }                       // called once everything else is there
