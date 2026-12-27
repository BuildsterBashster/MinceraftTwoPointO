/* ---------- the two lines between the phones ----------
   The quick one is Claude's live room: everybody who has this page open, about ten notes a second. It does not take in everyone; people from outside can be left out
   of it, even when they were invited. For them there is the page's shared storage: each phone keeps a few notes there while it plays, and takes them away when it stops.
   Writing one takes a few tenths of a second, so there are three that are renewed in turns: a block you place does not have to wait until the note about your last
   step has gone through. A phone with both lines uses both, so everybody sees everybody. The storage can be written by the owner and by people who were invited as Editor. */
const LANES = 3, wire = {me:Math.random().toString(36).slice(2,9)+Math.random().toString(36).slice(2,7), room:null, store:null, may:null, asked:false, code:'', news:0, notes:new Map(), junk:[],
  lanes:[], parcel:null, turn:0, rate:4, top:4, left:8, at:0, wait:0, no:0, sentAt:-1e9, sentT:-1, key:'', lazy:'', g:'', herdAt:-1e9, lookAt:-1e9, herdWas:'', toldAt:-1e9, told:'', beasts:null, beastsAt:-1e9, deaf:0, asking:false, askedAt:0};
const isId = v => typeof v==='string' && /^[a-z0-9]{4,14}$/.test(v), laneOf = id => /^([a-z0-9]{4,14})-([0-9p])$/.exec(id);
// what this tab remembers when the page loads again
const recall = name => { try{ return JSON.parse(sessionStorage.getItem(name)); }catch(e){ return null; } }, jot = (name, v) => { try{ v===null ? sessionStorage.removeItem(name) : sessionStorage.setItem(name, JSON.stringify(v)); }catch(e){} };
const before = recall('cbvr-line'); jot('cbvr-line', {me:wire.me});
// everybody else's newest note. quick: it came through the room
function wired(){
  const all = new Map();
  if(wire.room) for(const p of wire.room.peers()){ const s = p.presence && p.presence.cb; if(p.sameTab || p.kind!=='viewer' || !s || !isId(s.u) || s.u===wire.me) continue; all.set(s.u, {id:s.u, s, at:p.updatedAt, quick:true}); }
  for(const [id,q] of wire.notes){ if(!q.s) continue; const have = all.get(id); if(!have || have.at<q.at-12000) all.set(id, {id, s:q.s, at:q.at, quick:false}); }
  return [...all.values()];
}
const lineState = () => wire.room || wire.store && wire.may ? 'ok' : !wire.asked || wire.store && wire.may===null ? 'wait' : wire.store ? 'look' : 'none';
const lineWhy = () => 'Live link: '+(wire.room ? 'yes' : 'no')+'. Storage: '+(!wire.store ? 'no' : wire.may===false ? 'read only' : 'yes')+(wire.code ? ' ('+wire.code+')' : '')+'.';

/* ---- sending ---- */
function quickNote(){                                                    // over the room, which takes 4 KB at most
  const w = wire; if(!w.room) return; const now = performance.now(), near = wired().some(p => p.quick && p.s.g===net.g), part = net.part && net.part[4].length<=PIECE ? net.part : null, sign = net.key+net.lazy+(part ? part.slice(0,3) : '');
  // straight from phone to phone there is room for more, and what has not arrived is soon told again
  const own = line.on, wide = own && ![...line.peers.values()].some(p => !p.open) ? 14000 : 3800, due = near && group().some(p => p.quick && p.awake && !p.s.w && p.s.e===net.e && heardBy(p)<net.q); let news = false;
  if(near && now-w.beastsAt>(own ? 110 : 170)){ w.beastsAt = now; const h = herdNow(wide>9000 ? 800 : 190); if((h && h.text)!==(w.beasts && w.beasts.text)){ w.beasts = h; news = true; w.told = ''; } }
  if(w.told===sign && net.sent && now-w.toldAt<(near && now-net.movedAt<500 ? 0 : due ? 130 : near && (net.load || wardrobe.fetch || part) ? 170 : 3000)) return; w.told = net.sent = sign; w.toldAt = now;
  const s = compose(700, RING); if(part) s.part = part; else if(near && w.beasts && (!own || news || now-(w.herdTold||0)>900)){ w.herdTold = now; const fit = Math.floor((wide-JSON.stringify(s).length)/HERD_WIDE), h = w.beasts.n<=fit ? w.beasts : fit>5 ? herdNow(fit) : null; if(h){ s.H = h.H; s.B = h.T; s.F = h.full; } }
  w.room.presence({cb:s}).catch(() => { net.sent = ''; });
}
function keepNote(){                                                     // over the storage; asked at every beat, but only writes when it is worth it
  const w = wire; if(!w.store || w.may===false) return; const now = performance.now(), ago = now-w.sentAt; w.left = Math.min(8, w.left+(now-w.at)/1000*w.rate); w.at = now;
  const alone = !group().length, slow = !alone && (!w.room || wired().some(p => !p.quick && Date.now()-p.at<30000)); let why = 0, h = null;                       // 3: at once, 2: as soon as it is time again, 1: a sign of life
  if(slow && now-w.herdAt>=450 && now-w.lookAt>=170 && group().some(p => !p.quick)){ w.lookAt = now; h = herdNow(400); if(h && h.text===w.herdWas && now-w.herdAt<3000) h = null; }
  if(!slow) why = w.g!==net.g || ago>(alone ? 4000 : 8000) ? 1 : 0;                           // nobody there yet: only a sign that the door is open
  else if(w.key!==net.key) why = ago>=60 ? 3 : 0; else if(net.movedAt>w.sentT ? ago>=250 : h && ago>=250) why = 2; else if(w.lazy!==net.lazy ? ago>=800 : ago>=4000) why = 1;
  const free = w.lanes.filter(l => !l.busy).sort((a,b) => a.at-b.at); if(!why || now<w.wait || w.left<(why===3 ? 1 : 2) || free.length<(why===3 ? 1 : 2)) return;       // one way is always kept free for what cannot wait
  const s = compose(2600, LONG); if(h){ s.H = h.H; s.B = h.T; s.F = h.full; w.herdAt = now; w.herdWas = h.text; }
  Object.assign(w, {key:net.key, lazy:net.lazy, g:net.g, sentAt:now, sentT:s.T, left:w.left-1}); write(free[0], {cb:s, t:Date.now(), j:++w.turn});
}
function keepParcel(){                                                   // a piece of the world for somebody who comes in has a note of its own
  const l = wire.parcel, p = net.part; if(!p || !l || l.busy || wire.may===false || performance.now()<wire.wait) return; const id = p.slice(0,3).join(); if(l.id!==id && group().some(q => q.id===p[0] && !q.quick)){ l.id = id; write(l, {cb:p, t:Date.now(), j:0}); }
}
async function write(l, data){                                           // one thing at a time on each of them
  const w = wire; l.busy = true; l.at = performance.now();
  try{ await l.doc.set(data); l.kept = true; w.no = 0; w.rate = Math.min(w.top,w.rate*1.03); w.top = Math.min(4,w.top*1.002); if(w.may!==true){ w.may = true; settleLine(); } }
  catch(e){ w.key = l.id = ''; w.sentT = -1; w.herdAt = -1e9; refused(e); }finally{ l.busy = false; } if(!net.on) sweep(); else if(w.key!==net.key) soon();
}
function refused(e){
  const w = wire, c = e && e.code || 'error', now = performance.now(); w.code = c;
  if(c==='invalid_argument' || c==='quota_exceeded'){ if(w.may!==true || c==='quota_exceeded' || ++w.no>5){ w.may = false; settleLine(); } else w.wait = now+500; }
  else if(c==='resource_exhausted'){ if(now>=w.wait){ w.top = Math.max(.6,Math.min(w.top,w.rate)*.8); w.rate = Math.max(.3,w.rate*.5); w.left = 1; } w.wait = now+800; }          // too much at once: slower from now on, and only little by little faster again
  else if(c==='revoked' || c==='not_granted' || c==='capability_disabled' || c==='capability_removed') loseStore(c); else w.wait = now+400;
}
function sweep(){ for(const l of [...wire.lanes,wire.parcel]) if(l && l.kept && !l.busy){ l.kept = false; l.id = ''; l.busy = true; l.doc.delete().catch(()=>{}).then(() => { l.busy = false; }); } }
function hush(){ wire.room?.presence({cb:null}).catch(()=>{}); Object.assign(wire, {key:'', lazy:'', g:'', sentT:-1, sentAt:-1e9, herdAt:-1e9, herdWas:'', told:'', beasts:null}); sweep(); }       // this phone stops
addEventListener('pagehide', () => { for(const l of [...wire.lanes,wire.parcel]) if(l && l.kept) try{ l.doc.delete().catch(()=>{}); }catch(e){} });

/* ---- hearing ---- */
function newsFrom(snap){                                                 // what lies in the storage now. Says how much of it is new
  const w = wire, now = Date.now(), here = new Set(); let n = 0; w.junk = [];
  for(const d of snap.docs){
    const m = laneOf(d.id), v = d.data(); if(m && m[1]===w.me) continue; if(!m){ if(!(now-Number(v && v.t)<600000)) w.junk.push(d.id); continue; } const [,id,lane] = m; here.add(id);
    let q = w.notes.get(id); const known = !!q; if(!q) w.notes.set(id, q = {s:null, j:-1, at:0, docs:new Map(), parcel:null}); const was = q.docs.get(lane); if(!v || was && (was.d===d || was.t===v.t && was.j===v.j)) continue;
    q.docs.set(lane, {d, t:v.t, j:v.j}); q.at = Math.max(q.at, known ? now : Math.min(now, Number(v.t)||0)); n++;                    // seen for the first time: it may have been lying there since yesterday
    if(lane==='p') q.parcel = v.cb; else if(v.cb && typeof v.cb==='object' && isInt(v.j,0,1e12)){ if(v.j>q.j){ q.j = v.j; q.s = v.cb; } heard(id, v.cb, false); }
  }
  for(const id of [...w.notes.keys()]) if(!here.has(id)){ w.notes.delete(id); n++; } if(n) w.news++; return n;
}
/* The storage tells what is new by itself. Some networks do not let that through; then it is asked, again and again. */
async function askStore(){
  const w = wire, now = Date.now(); if(!net.on || !w.store || w.asking) return; const far = group().filter(p => !p.quick && now-p.at<120000); if(!far.length) return;
  if(w.deaf<2 ? now-Math.max(...far.map(p => p.at))<6500 || now-w.askedAt<3000 : now-w.askedAt<700) return; w.askedAt = now; w.asking = true;
  try{ const c = w.store.collection('players'); if(c.get && newsFrom(await c.get())){ w.deaf = Math.min(3,w.deaf+1); somebody(); } }catch(e){ w.askedAt = now+3000; }finally{ w.asking = false; }
}

/* ---- opening the lines ---- */
function settleLine(){ wire.news++; const s = lineState(); if(s===net.state) return; net.state = s; if(s!=='ok' && net.on){ leaveGroup(true); if(playing) tell('The connection is gone', 3500); } teamWas = ''; showTeam(); }
function openRoom(r){
  wire.room = r; r.onPeers(c => { wire.news++; for(const p of [...c.joined,...c.updated]){ const s = p.presence && p.presence.cb; if(!p.sameTab && p.kind==='viewer' && s && isId(s.u) && s.u!==wire.me) heard(s.u, s, true); } somebody(); },
    e => { wire.code = e && e.code || ''; wire.room = null; wire.sentT = -1; tryStore(); settleLine(); }); settleLine(); }
function loseStore(code){ wire.store = null; wire.code = code; wire.notes.clear(); settleLine(); }
function openStore(db){
  const w = wire, lane = n => ({doc:db.doc('players/'+w.me+'-'+n), busy:false, kept:false, at:0, id:''}); w.store = db; w.lanes = [...Array(LANES).keys()].map(lane); w.parcel = lane('p');
  db.collection('players').onSnapshot(snap => { if(newsFrom(snap)){ w.deaf = Math.max(0,w.deaf-.3); somebody(); } }, e => loseStore(e && e.code || 'error'));
  if(before && isId(before.me)) for(const n of [...Array(LANES).keys(),'p']) db.doc('players/'+before.me+'-'+n).delete().catch(()=>{});              // this phone's own notes from before the page loaded again
  setInterval(() => { if(!w.store || !w.may) return; for(const [id,q] of w.notes) if(Date.now()-q.at>90000) for(const n of q.docs.keys()) w.store.doc('players/'+id+'-'+n).delete().catch(()=>{}); for(const id of w.junk.slice(0,5)) w.store.doc('players/'+id).delete().catch(()=>{}); }, 30000);      // notes of phones that went away without a word
}
async function tryStore(){                                               // may this phone write there? Only asked where there is no room
  const w = wire, l = w.lanes[0]; if(!w.store || w.may!==null || !l || l.busy) return; l.busy = true; try{ await l.doc.set({cb:null, t:Date.now(), j:-1}); w.may = true; await l.doc.delete(); }catch(e){ const c = e && e.code || 'error'; w.code = c; if(w.may!==true) w.may = c==='unavailable' || c==='resource_exhausted' ? null : false; if(w.may===null) setTimeout(tryStore, 3000); }finally{ l.busy = false; } settleLine();
}
async function openLines(){
  if(!window.claude) return openDirect(); const get = async n => { try{ return await window.claude.use(n); }catch(e){ return null; } };
  const a = get('room').then(r => { if(r) openRoom(r); }), b = get('db').then(d => { if(d) openStore(d); setTimeout(() => { if(!wire.room) tryStore(); }, 2500); });     // a room that does not open can take a minute to say so
  await Promise.all([a,b]); wire.asked = true; if(!wire.room) await tryStore(); settleLine();
}
