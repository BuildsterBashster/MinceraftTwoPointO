/* ---------- save slots and backups ---------- */
const snapshot = () => ({game:'cardboard-blocks', v:2, type:world.type, seed:world.seed, gen:world.gen, saved:Date.now(),
  edits:[...edits.values()].flatMap(m=>[...m]), words:packWords(), pos:player.pos.toArray(), yaw:player.yaw, pigs:packPigs(), herds:[...herds()]});
const countOf = d => (d.edits||d.blocks).length;
function readSlot(n){ try{ return JSON.parse(localStorage.getItem('cbvr-slot'+n)); }catch(e){ return null; } }
function saveSlot(n){
  try{ localStorage.setItem('cbvr-slot'+n, JSON.stringify(atHome(snapshot))); }catch(e){ return false; }
  drawSlots(); return true;
}
let saveTimer = 0;
function saveNow(){ clearTimeout(saveTimer); saveTimer = 0; if(world.type==='statue' || inGarden()) return saveStatue(); if(lookOnly() || world.shared || world.type==='title') return; try{ const s = snapshot(); localStorage.setItem('cbvr2', JSON.stringify(s)); Object.assign(journal, {of:edits, from:s.saved, at:performance.now(), whole:false}); journal.list.length = 0; localStorage.removeItem('cbvr2+'); }catch(e){} }
/* Writing down a large world takes a moment, and the picture would stand still for it. So while you play only what is new goes into a small note beside the last whole save, and the whole world follows
   when you open the menu, put the phone away, or after some minutes */
function saveNew(){
  saveTimer = 0; if(!playing || journal.of!==edits || journal.whole || journal.list.length>2500 || performance.now()-journal.at>150e3 || world.type==='statue' || inGarden() || lookOnly() || world.shared) return saveNow();
  try{ localStorage.setItem('cbvr2+', JSON.stringify({from:journal.from, seed:world.seed, list:journal.list, pos:player.pos.toArray(), yaw:player.yaw})); }catch(e){ saveNow(); }
}
function save(){ clearTimeout(saveTimer); saveTimer = setTimeout(saveNew, 600); }
function newest(d){                                                      // a saved world, with the note beside it
  try{ const j = JSON.parse(localStorage.getItem('cbvr2+')); if(!j || !d || j.from!==d.saved || j.seed!==d.seed || !Array.isArray(j.list)) return d; const m = new Map(d.edits); for(const [x,y,z,id] of j.list) if([x,y,z,id].every(Number.isInteger)) id<0 ? m.delete(key(x,y,z)) : m.set(key(x,y,z),id); return {...d, edits:[...m], pos:j.pos, yaw:j.yaw}; }catch(e){ return d; }
}
addEventListener('pagehide', saveNow);
document.addEventListener('touchstart', ()=>{}, {passive:true});        // lets iPhones show buttons as pushed in
document.addEventListener('visibilitychange', ()=>{ if(document.hidden) saveNow(); });
function restore(data){
  if(!data || data.game!=='cardboard-blocks') return false;
  const old = data.v!==2, list = old ? data.blocks : data.edits;
  if(!Array.isArray(list)) return false;
  for(const item of list){
    if(!Array.isArray(item) || !/^-?\d+,\d+,-?\d+$/.test(item[0]) || !isThing(item[1])) return false;
  }
  // worlds from before the new terrain keep the terrain they were built on
  world = old ? {type:'flat', seed:1, gen:1} : {type:data.type==='flat'?'flat':'hills', seed:data.seed>>>0, gen:[2,3,4,5].includes(data.gen)?data.gen:1};
  edits = new Map(); unpackPigs(data); wires.rested = [];
  // old saves were built on a floor at height 0; the floor is now at sea level
  for(const [k,id] of list){ const [x,y,z] = k.split(',').map(Number); setEdit(x, old?y+SEA:y, z, old?id+1:atRest(id)); if(!old && atRest(id)!==id) wires.rested.push([x,y,z]); }
  edits.words = unpackWords(data.words); clearChunks(); spawn();
  if(Array.isArray(data.pos) && data.pos.every(Number.isFinite)){ player.pos.fromArray(data.pos); if(old) player.pos.y += SEA; }
  player.yaw = Number(data.yaw)||0; player.vy = 0;
  describe(); save(); return true;
}
function landing(world){                                                 // where you arrive in a world
  E.setSeed(world.seed, world.gen);
  let x=0, z=0;
  const view = world.gen>2 && world.type!=='flat' && E.start();
  if(view) return {x:view.x, z:view.z, yaw:view.yaw};
  if(world.type!=='flat') for(let i=0;i<900;i++){
    const a = i*2.39996, r = 5*Math.sqrt(i), px = Math.round(r*Math.cos(a)), pz = Math.round(r*Math.sin(a));
    const c = E.column(px,pz,false);
    if(c.h>SEA+1 && c.h<36 && c.water<=c.h){ x=px; z=pz; break; }
  }
  return {x, z};
}
function spawn(){
  const {x, z, yaw} = landing(world); if(yaw!==undefined) player.yaw = yaw;
  player.pos.set(x+.5, E.column(x,z,world.type==='flat').h + 8, z+.5);   // drop in from just above
  player.vy = 0;
}
function describe(){ document.body.classList.toggle('plot', inGarden()); for(const id of ['sWorld','sWorld2']) $(id).textContent = inGarden() ? 'statue garden' : worldName(ownWorld()); }
function hashSeed(t){ let h=2166136261; for(const ch of t) h=Math.imul(h^ch.charCodeAt(0),16777619); return h>>>0; }
function newWorld(type, seed){
  if(title.on && !still) return atHome(() => newWorld(type, seed)); const t = $('seed').value.trim();
  world = {type:type==='flat'?'flat':'hills', gen:type==='isles'?5:2, seed: seed!==undefined ? seed : t ? seedOf(t) : Math.random()*4294967296>>>0};
  edits = new Map(); unpackPigs({}); clearChunks(); player.yaw = 0; spawn(); describe(); save();
}
const say = t => { for(const id of ['msg','msg2','resetMsg']) $(id).textContent = t; };
// buttons that overwrite something ask for a second tap
function twice(btn, needed, action){
  if(!needed || btn.dataset.armed){ delete btn.dataset.armed; return action(); }
  const label = btn.textContent; btn.dataset.armed = 1; btn.textContent = 'Tap again';
  setTimeout(()=>{ if(btn.dataset.armed){ delete btn.dataset.armed; btn.textContent = label; } }, 3000);
}
function drawSlots(){
  $('slots').textContent = '';
  for(const n of [1,2,3]){
    const data = readSlot(n), row = document.createElement('div'), label = document.createElement('p'), s = document.createElement('button'), l = document.createElement('button'), many = data ? countOf(data) : 0;
    row.className = 'slot'; label.innerHTML = '<b></b><span></span>'; label.firstChild.textContent = 'Slot '+n; label.lastChild.textContent = data ? many+(many===1 ? ' change, ' : ' changes, ')+new Date(data.saved).toLocaleDateString(undefined,{day:'numeric',month:'short'})+' '+new Date(data.saved).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'}) : 'empty';
    s.textContent = 'Save'; l.textContent = 'Load'; s.className = l.className = 'alt'; l.disabled = !data; l.dataset.load = 1;
    s.onclick = () => twice(s, !!data, () => say(saveSlot(n) ? 'Saved to slot '+n : 'This browser would not save'));
    l.onclick = () => twice(l, true, () => { const ok = atHome(() => restore(readSlot(n))); drawSlots(); say(ok ? 'Loaded slot '+n : 'That save is damaged'); if(ok && title.on) surveyWorld(home.world, home.pos[0], home.pos[2], home.edits); });
    row.append(label, s, l); $('slots').append(row);
  }
}

