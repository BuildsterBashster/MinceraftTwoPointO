/* ---------- a line of its own, from phone to phone ----------
   For a copy of the game on a site of your own, where Claude's room and storage do not exist. There the phones talk to each other directly (WebRTC), which takes a few
   hundredths of a second. To find each other they need a meeting point: free public MQTT servers that pass small messages on. A game is known by its code; whoever has
   the code can read what is said there, for everybody else it is scrambled. Where no direct way opens, the servers pass on the notes as well, a little slower.
   For the rest of the game this looks just like Claude's room: peers(), presence() and onPeers(). */
const MEET = window.cbvrMeet || ['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt','wss://mqtt.eclipseprojects.io:443/mqtt'];          // the last one also gets through where a Wi-Fi only lets ordinary web pages pass
const STUN = [{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}], CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const line = {on:false, code:'', topic:'', key:null, epoch:0, servers:[], peers:new Map(), mine:null, j:0, n:0, seen:new Set(), order:[], hear:null, since:0, met:false, told:0, auto:false};
const cleanCode = t => String(t||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6), goodCode = t => t.length===6 && [...t].every(c => CODE.includes(c));
function myCode(){ let c = ''; try{ c = cleanCode(localStorage.getItem('cbvr-code')); }catch(e){} if(!goodCode(c)){ c = [...crypto.getRandomValues(new Uint8Array(6))].map(v => CODE[v%CODE.length]).join(''); try{ localStorage.setItem('cbvr-code',c); }catch(e){} } return c; }
const bytesOf = t => new TextEncoder().encode(t);

/* ---- the meeting point: as much of MQTT as this needs ---- */
function packet(kind, body){ const head = [kind]; let r = body.length; do{ const d = r%128; r = r>>7; head.push(r ? d|128 : d); }while(r); const out = new Uint8Array(head.length+body.length); out.set(head); out.set(body,head.length); return out; }
const named = t => { const u = bytesOf(t); return [u.length>>8,u.length&255,...u]; };
function meetAt(url, epoch){
  const s = {url, ok:false, ws:null, tries:0}; let rest = new Uint8Array(0), beat = 0;
  const take = (kind, b) => {
    if(kind>>4===2){ if(b[1]) return s.ws.close(); s.ws.send(packet(0x82,[0,1,...named(line.topic),0])); }                             // let in: listen to the topic of this code
    else if(kind>>4===9){ s.ok = line.met = true; s.tries = 0; hail(); lineNews(); }
    else if(kind>>4===3){ const n = b[0]<<8|b[1]; overheard(b.slice(2+n+(kind&6 ? 2 : 0)), s); }
  };
  const open = () => {
    if(epoch!==line.epoch) return; let ws; try{ ws = s.ws = new WebSocket(url,'mqtt'); }catch(e){ return; } ws.binaryType = 'arraybuffer'; rest = new Uint8Array(0); const slow = setTimeout(() => { if(!s.ok) ws.close(); }, 9000);
    ws.onopen = () => { ws.send(packet(0x10,[0,4,77,81,84,84,4,2,0,60,...named('cb'+wire.me+Math.random().toString(36).slice(2,6))])); beat = setInterval(() => { if(ws.readyState===1) ws.send(new Uint8Array([0xC0,0])); }, 25000); };
    ws.onmessage = e => { const more = new Uint8Array(e.data), all = new Uint8Array(rest.length+more.length); all.set(rest); all.set(more,rest.length); let at = 0;
      while(all.length-at>1){ let n = 0, k = 1, m = 1, d; do{ if(at+k>=all.length) { n = -1; break; } d = all[at+k++]; n += (d&127)*m; m *= 128; }while(d&128); if(n<0 || at+k+n>all.length) break; const kind = all[at], b = all.slice(at+k,at+k+n); at += k+n; take(kind,b); } rest = all.slice(at); };
    ws.onclose = () => { clearTimeout(slow); clearInterval(beat); s.ok = false; if(epoch===line.epoch){ setTimeout(open, Math.min(30000,1200*2**Math.min(5,s.tries++))); lineNews(); } };
  };
  open(); return s;
}
async function shout(msg, only){                                         // over the servers, scrambled with the code. only: one of them is enough
  if(!line.key || !line.servers.some(s => s.ok)) return; const epoch = line.epoch, up = line.servers.filter(s => s.ok), iv = crypto.getRandomValues(new Uint8Array(12)), topic = named(line.topic), text = bytesOf(JSON.stringify({f:wire.me, i:++line.n, ...msg}));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv}, line.key, text)); if(epoch!==line.epoch && msg.k!=='bye') return; const body = new Uint8Array(topic.length+12+sealed.length); body.set(topic); body.set(iv,topic.length); body.set(sealed,topic.length+12);
  const use = only ? [up.includes(only) ? only : up[0]] : up; for(const s of use) if(s && s.ws.readyState===1) s.ws.send(packet(0x30,body));
}
async function overheard(b, s){
  const epoch = line.epoch; let m; try{ m = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)}, line.key, b.slice(12)))); }catch(e){ return; }
  if(epoch!==line.epoch || !m || !isId(m.f) || m.f===wire.me || m.to && m.to!==wire.me) return; const id = m.f+m.i; if(line.seen.has(id)) return; line.seen.add(id); line.order.push(id); if(line.order.length>400) line.seen.delete(line.order.shift());
  let p = line.peers.get(m.f); if(m.k==='bye'){ if(p) gone(p); return; } const fresh = !p; if(!p) line.peers.set(m.f, p = {id:m.f, note:null, at:Date.now(), heard:0, j:-1, pc:null, ch:null, open:false, s:0, ice:[], tries:0, next:0, via:s, was:null}); p.heard = performance.now(); p.via = p.via && p.via.ok ? p.via : s;
  if(fresh){ shout({k:'hi', to:p.id}); tellOne(p); if(wire.me<p.id) dial(p); lineNews(); }
  if(m.k==='n') noted(p, m.j, m.n); else if(m.k==='sdp' && m.d) described(p, m); else if(m.k==='ice' && m.s===p.s && m.c){ if(p.pc && p.pc.remoteDescription) p.pc.addIceCandidate(m.c).catch(()=>{}); else p.ice.push(m.c); }
}
const hail = () => { line.told = performance.now(); shout({k:'hi'}); };

/* ---- the direct way ---- */
function newWay(p){
  shutWay(p); const pc = p.pc = new RTCPeerConnection({iceServers:STUN}); p.ice = []; p.since = performance.now();
  pc.onicecandidate = e => { if(e.candidate && p.pc===pc) shout({k:'ice', to:p.id, s:p.s, c:e.candidate.toJSON()}); };
  pc.ondatachannel = e => channel(p, pc, e.channel); pc.onconnectionstatechange = () => { if(p.pc!==pc) return; if(pc.connectionState==='failed' || pc.connectionState==='closed'){ shutWay(p); p.next = performance.now()+Math.min(30000,1500*2**p.tries++); lineNews(); } }; return pc;
}
function shutWay(p){ const pc = p.pc; p.pc = p.ch = null; p.open = false; if(pc) try{ pc.close(); }catch(e){} }
function channel(p, pc, ch){
  p.ch = ch; ch.onopen = () => { if(p.pc!==pc) return; p.open = true; p.tries = 0; tellOne(p); lineNews(); }; ch.onclose = () => { if(p.ch===ch){ p.open = false; p.next = Math.max(p.next,performance.now()+800); lineNews(); } };
  ch.onmessage = e => { if(typeof e.data!=='string' || e.data.length>200000) return; let m; try{ m = JSON.parse(e.data); }catch(q){ return; } p.heard = performance.now(); if(m && m.k==='bye') gone(p); else if(m) noted(p, m.j, m.n); };
}
async function dial(p){                                                  // the one with the smaller number calls, the other one waits
  if(!window.RTCPeerConnection) return;                                  // no straight way here (an iPhone in Lockdown Mode): the meeting points pass everything on
  const s = p.s = 1+Math.random()*1e9|0, pc = newWay(p); p.next = performance.now()+12000; channel(p, pc, pc.createDataChannel('notes',{ordered:false, maxRetransmits:0}));
  try{ await pc.setLocalDescription(await pc.createOffer()); if(p.s===s) shout({k:'sdp', to:p.id, s, d:{type:pc.localDescription.type, sdp:pc.localDescription.sdp}}); }catch(e){}
}
async function described(p, m){
  try{
    if(m.d.type==='offer'){ if(wire.me<p.id) return; p.s = m.s; const early = p.pc ? [] : p.ice, pc = newWay(p); await pc.setRemoteDescription(m.d); for(const c of [...early,...p.ice]) pc.addIceCandidate(c).catch(()=>{}); p.ice = []; await pc.setLocalDescription(await pc.createAnswer()); if(p.s===m.s) shout({k:'sdp', to:p.id, s:m.s, d:{type:pc.localDescription.type, sdp:pc.localDescription.sdp}}); }
    else if(m.s===p.s && p.pc && p.pc.signalingState==='have-local-offer'){ const pc = p.pc; await pc.setRemoteDescription(m.d); for(const c of p.ice) pc.addIceCandidate(c).catch(()=>{}); p.ice = []; }
  }catch(e){ console.warn('direct', e && e.message); }
}

/* ---- notes ---- */
function noted(p, j, n){ if(!isInt(j,0,1e12) || j<=p.j || n!==null && typeof n!=='object') return; p.j = j; p.note = n; p.at = Date.now(); lineNews(p); }
function tellOne(p){ if(!line.mine) return; const msg = {j:line.j, n:line.mine}; if(p.open && p.ch.readyState==='open') try{ p.ch.send(JSON.stringify(msg)); }catch(e){} else shout({k:'n', to:p.id, ...msg}, p.via); }
function tellAll(note){
  line.mine = note; line.j++; let text = '', far = null; const now = performance.now();
  for(const p of line.peers.values()){ if(p.open && p.ch.readyState==='open'){ if(p.ch.bufferedAmount<90000) try{ p.ch.send(text || (text = JSON.stringify({j:line.j, n:note}))); }catch(e){} } else far = p; }
  if(far && (note===null || now-(line.farAt||0)>105)){ line.farAt = now; shout({k:'n', j:line.j, n:note}, far.via); }              // no direct way there (yet)
}
function gone(p){ shutWay(p); line.peers.delete(p.id); lineNews(); }
let lineList = null; const lineRoom = {
  peers(){ return lineList || (lineList = [...line.peers.values()].map(p => p.was && p.was.presence.cb===p.note && p.was.updatedAt===p.at ? p.was : (p.was = {peer:p.id, by:null, isMe:false, sameTab:false, kind:'viewer', guest:false, presence:{cb:p.note}, updatedAt:p.at}))); },
  async presence({cb}){ tellAll(cb || null); }, onPeers(f){ line.hear = f; return () => {}; }
};
function lineNews(p){ lineList = null; const all = lineRoom.peers(); if(line.hear) line.hear({peers:all, joined:[], left:[], updated:p && line.peers.has(p.id) ? [p.was] : []}); }
const byServer = id => { const p = line.on && line.peers.get(id); return !!p && !p.open; };

/* ---- coming and going ---- */
async function meet(code){                                               // everybody with the same code meets
  code = cleanCode(code); if(!goodCode(code) || code===line.code) return; unmeet(); const epoch = line.epoch; line.code = code; line.since = performance.now(); showTeam();
  try{
    const raw = await crypto.subtle.importKey('raw', bytesOf(code), 'PBKDF2', false, ['deriveBits']), bits = new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2', hash:'SHA-256', salt:bytesOf('cardboard blocks, where we meet'), iterations:150000}, raw, 384)), key = await crypto.subtle.importKey('raw', bits.slice(16), 'AES-GCM', false, ['encrypt','decrypt']);
    if(epoch!==line.epoch) return; line.topic = 'cbvr1/'+[...bits.slice(0,16)].map(v => v.toString(16).padStart(2,'0')).join(''); line.key = key; line.servers = MEET.map(url => meetAt(url, epoch));
  }catch(e){ net.note = 'This browser cannot connect from here. Open the game over https.'; line.code = ''; showTeam(); }
}
function unmeet(){ for(const p of line.peers.values()){ if(p.open) try{ p.ch.send('{"k":"bye"}'); }catch(e){} shutWay(p); } if(line.key) shout({k:'bye'}); const old = line.servers; line.epoch++; line.peers.clear(); line.servers = []; line.key = null; line.code = ''; line.met = false; line.mine = null; line.seen.clear(); line.order = []; lineNews(); setTimeout(() => { for(const s of old) s.ws?.close(); }, 300); }
function lineTick(){                                                     // once a second: who went quiet, who has to be called again
  if(!line.code) return; const now = performance.now(); if(now-line.told>(line.peers.size ? 10000 : 4000)) hail();
  for(const p of [...line.peers.values()]){ const quiet = now-p.heard; if(quiet>(p.open ? 9000 : 25000)){ if(p.open){ shutWay(p); p.next = now; } else { gone(p); continue; } } if(!p.open && now>p.next && wire.me<p.id && (!p.pc || now-p.since>9000)) dial(p); }
}
/* Browsers keep a page for a while, so after an update a phone could go on showing the old game, and two phones could have different ones. The game asks its site for the
   number of the newest version, at the start and in the main menu, and goes there once by itself, never while somebody plays or has only opened the menu for a moment. */
let newAsked = -1e9; const coming = {v:'', news:[], said:0}, NEWS = /*NEWS*/[]/*END*/, BEFORE = /before\.html$/.test(location.pathname);        // NEWS: what each version brought, the newest first
const newsOf = (list, after, upTo) => Array.isArray(list) ? list.filter(n => n && Number(n.v)>after && Number(n.v)<=upTo && typeof n.name==='string') : [], kept = (k, v) => { try{ if(v===undefined) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); }catch(e){} return ''; };
async function newerPage(){
  if(!line.on || document.hidden || performance.now()-newAsked<45000) return; newAsked = performance.now();
  try{
    const r = await fetch('version.txt?'+Date.now(), {cache:'no-store'}), v = r.ok ? (await r.text()).trim() : ''; if(!/^\d{12}$/.test(v) || Number(v)<=BUILD || BEFORE && v===kept('cbvr-left')) return;
    if(coming.v!==v){ coming.v = v; coming.said = 0; coming.news = []; try{ const n = await fetch('news.json?'+Date.now(), {cache:'no-store'}); if(n.ok) coming.news = newsOf(await n.json(), BUILD, Number(v)); }catch(e){} }
    if(playing || lens.on || net.on || ar.on || paint.on || !title.on || menu.page!=='home' && menu.page!=='tap'){ if(playing && coming.said<2){ coming.said++; newAsked += coming.said>1 ? 0 : 240000; tell('New: '+freshName()+'\nOpen the menu to get it', 11000); buzz(); } showFresh(); return; }
    if(sessionStorage.getItem('cbvr-went')!==v) renew();
  }catch(e){}
}
const freshName = () => (coming.news.length ? coming.news.map(n => n.name).slice(0,2).join(', ')+(coming.news.length>2 ? ' and more' : '') : 'an update').slice(0,60);
function showFresh(){ const b = $('pNew'); b.hidden = !coming.v; b.textContent = 'Update: '+freshName(); }
function renew(){ saveNow(); try{ sessionStorage.setItem('cbvr-went', coming.v); }catch(e){} location.replace(location.pathname.replace(/before\.html$/,'')+'?v='+coming.v+location.hash); }
function goBefore(){ saveNow(); kept('cbvr-left', String(BUILD)); location.replace(location.pathname.replace(/[^/]*$/,'')+'before.html?v='+BUILD+location.hash); }
$('pNew').onclick = () => { if(net.on) leaveGroup(true); renew(); }; $('goBefore').onclick = $('faultBefore').onclick = goBefore; $('faultAgain').onclick = () => location.reload();
function openDirect(){
  line.on = true; wire.asked = true; document.body.classList.add('own'); newerPage(); setInterval(newerPage, 60000); openRoom(lineRoom); setInterval(lineTick, 1000); const q = cleanCode(location.hash.slice(1)); if(goodCode(q)){ line.auto = true; meet(q); openTeam(); }
  addEventListener('pagehide', () => { for(const p of line.peers.values()) if(p.open) try{ p.ch.send('{"k":"bye"}'); }catch(e){} });
  addEventListener('hashchange', () => { const c = cleanCode(location.hash.slice(1)); if(goodCode(c) && c!==line.code){ if(net.on) leaveGroup(true); line.auto = true; meet(c); openTeam(); } });
}
const lineLink = () => location.href.split('#')[0]+'#'+line.code;
async function shareLine(){ const url = lineLink(), said = t => { $('codeSay').textContent = t; }; if(shell) return shell.share('Build with me. The code is '+line.code+'\n'+url); try{ if(navigator.share && isTouch){ await navigator.share({title:'Cardboard Blocks VR', text:'Build with me. The code is '+line.code, url}); return; } await navigator.clipboard.writeText(url); said('Link copied. Send it to your friend.'); }catch(e){ if(e && e.name==='AbortError') return; said(url); } }
