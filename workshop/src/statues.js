/* ---------- statues: kept on this phone, shown on a shelf, and in life size to walk in ----------
   One canvas is in use at a time and always saves itself. Save puts what stands on it on the shelf; from then on it belongs to that statue.
   A statue is kept as text, field by field from the bottom up: "kind*how many in a row", both in base 36. */
const work = {of:0, d:'', n:16}, shelf = {list:null, open:false, off:false}, WIDTHS = [8,16,24,32,48];       // n: how many blocks wide the canvas is. Statues on another than 16 say so in front: "w32;"
const goodWide = n => WIDTHS.includes(n), statueWide = d => { const m = /^w(\d+);/.exec(String(d||'')), n = m ? Number(m[1]) : 16; return goodWide(n) ? n : 16; };
function packStatue(list, n=work.n, words){
  const lo = 8-n/2, floor = n*n, d = new Uint16Array(floor*CANVAS_TOP), out = []; for(const [x,y,z,id] of list) if(x>=lo && x<lo+n && z>=lo && z<lo+n && y>0 && y<=CANVAS_TOP) d[x-lo+(z-lo)*n+(y-1)*floor] = id;
  let end = d.length; while(end && !d[end-1]) end--; for(let i=0;i<end;){ let k = 1; while(i+k<end && d[i+k]===d[i]) k++; out.push(d[i].toString(36)+(k>1 ? '*'+k.toString(36) : '')); i += k; } return end ? (n===16 ? '' : 'w'+n+';')+out.join()+wordTail(words) : '';
}
function unpackStatue(text){
  text = String(text||''); const n = statueWide(text), lo = 8-n/2, floor = n*n, out = []; let i = 0; for(const part of text.replace(/^w\d+;/,'').split(',')){ const [a,b] = part.split('*'), id = parseInt(a,36), many = b===undefined ? 1 : parseInt(b,36); if(!(many>0) || !isThing(id)) break;
    if(id) for(let k=i;k<Math.min(floor*CANVAS_TOP,i+many);k++) out.push([k%n+lo, (k/floor|0)+1, (k%floor/n|0)+lo, id]); i += many; } return out;
}
const onIt = () => { const out = []; for(const m of edits.values()) for(const [k,id] of m) if(id){ const [x,y,z] = k.split(',').map(Number); if(onCanvas({x,y,z})) out.push([x,y,z,id]); } return out; };
const keep = (name, value) => { try{ localStorage.setItem(name, value); return true; }catch(e){ return false; } };

function readShelf(){
  if(shelf.list) return shelf.list; const list = shelf.list = []; let ids = null, get = k => { try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } };
  ids = get('cbvr-shelf'); const w = get('cbvr-work'); if(w && typeof w.d==='string'){ work.of = w.of|0; work.d = w.d; work.n = goodWide(w.n) ? w.n : statueWide(w.d); }
  if(Array.isArray(ids)){ for(const id of ids){ const s = get('cbvr-st-'+id); if(s && typeof s.d==='string') list.push({id, name:String(s.name||'Statue').slice(0,30), saved:Number(s.saved)||0, d:s.d}); } return list; }
  // the three canvases there were before the shelf
  const last = Number(get('cbvr-canvas'))||1; for(const n of [1,2,3]){ const old = get('cbvr-statue'+n); if(!Array.isArray(old?.edits)) continue;
    const all = old.edits.filter(e => Array.isArray(e) && e[1] && isThing(e[1])).map(e => [...String(e[0]).split(',').map(Number), e[1]]).filter(([x,y,z]) => onCanvas({x,y,z})), d = packStatue(all,16);
    if(d){ const s = putOnShelf(d, 'Statue '+n, Number(old.saved)); if(n===last){ work.of = s.id; work.d = d; } } }
  writeShelf(); return list;
}
const writeShelf = () => keep('cbvr-shelf', JSON.stringify(shelf.list.map(s => s.id))), writeStatue = s => keep('cbvr-st-'+s.id, JSON.stringify({name:s.name, saved:s.saved, d:s.d}));
function putOnShelf(d, name, saved=Date.now()){
  const list = shelf.list; if(!name){ let n = 1; for(const s of list){ const m = /^Statue (\d+)$/.exec(s.name); if(m) n = Math.max(n, Number(m[1])+1); } name = 'Statue '+n; }
  const s = {id:list.reduce((a,q) => Math.max(a,q.id), 0)+1, name, saved:saved||Date.now(), d}; list.push(s); shelf.off = !writeStatue(s) || !writeShelf(); return s;
}
const mine = () => readShelf().find(s => s.id===work.of);

/* ---- the canvas in use ---- */
function openCanvas(){ readShelf(); edits = new Map(); for(const [x,y,z,id] of unpackStatue(work.d)) setEdit(x,y,z,id); edits.words = statueWords(work.d); inGarden() ? clearChunks() : layCanvas(); markSave(); }
function saveStatue(){ work.d = packStatue(onIt(), work.n, packWords()); keep('cbvr-work', JSON.stringify(work)); markSave(); }        // after every change
const isKept = () => !work.d || work.d===mine()?.d;
function markSave(){ const b = $('arSave'), kept = isKept(); b.textContent = kept && work.d ? 'Saved' : 'Save'; b.classList.toggle('alt', kept); }
function keepStatue(quiet){                                            // "Save"
  saveNow(); if(!work.d){ if(!quiet) tell('Build something first, then save it', 2200); return null; }
  let s = mine(); if(s){ s.d = work.d; s.saved = Date.now(); shelf.off = !writeStatue(s); } else { s = putOnShelf(work.d); work.of = s.id; keep('cbvr-work', JSON.stringify(work)); }
  markSave(); buzz(); if(!quiet) tell(shelf.off ? 'This browser has no room left. Delete a statue first' : s.name+' is saved. Find it under Statues', 3200); return s;
}
// what stands on the canvas is never lost when another statue takes its place
function changeCanvas(id, n=16){                                        // n: how wide, for a new one
  const was = isKept() ? null : keepStatue(true), s = readShelf().find(q => q.id===id); work.of = s ? s.id : 0; work.d = s ? s.d : ''; work.n = s ? statueWide(s.d) : n; keep('cbvr-work', JSON.stringify(work)); if(plotOnly()){ if(ar.show) endBig(); else openCanvas(); ar.fresh = true; }
  return was;
}

/* ---- the shelf ---- */
const stamps = new Map(); let stampsOf = null;                          // blocks in small, for the pictures
function paintStatue(c, d){                                            // seen from the front corner, back to front
  const g = c.getContext('2d'), W = c.width, H2 = c.height, all = unpackStatue(d); g.clearRect(0,0,W,H2); if(!all.length) return all;
  const at0 = (x,y,z) => x+32+(z+32)*128+y*16384, full = new Set(all.filter(q => E.FORM[q[3]]===1).map(([x,y,z]) => at0(x,y,z))), seen = all.filter(([x,y,z]) => !full.has(at0(x+1,y,z)) || !full.has(at0(x,y,z+1)) || !full.has(at0(x,y+1,z)));
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const at = ([x,y,z]) => [(x-z)*26, (x+z)*13.4-y*29.6]; for(const q of seen){ const [a,b] = at(q); x0 = Math.min(x0,a-26); x1 = Math.max(x1,a+26); y0 = Math.min(y0,b-13.4); y1 = Math.max(y1,b+43); }
  const k = Math.min((W-8)/(x1-x0), (H2-8)/(y1-y0), .5), ox = W/2-(x0+x1)/2*k, oy = H2/2-(y0+y1)/2*k, size = Math.max(2,Math.ceil(64*k));
  if(stampsOf!==art){ stamps.clear(); stampsOf = art; }
  const stands = new Map(all.some(q => isBit(q[3])) ? all.map(q => [at0(q[0],q[1],q[2]),q[3]]) : []), small = (key, pic) => { let s = stamps.get(key); if(!s){ s = document.createElement('canvas'); s.width = s.height = size; const q = s.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(pic(),0,0,size,size); stamps.set(key,s); } return s; };
  const stamp = ([x,y,z,id]) => { if(isBit(id)){ const boxes = E.shape(id, k => stands.get(k<4 ? at0(x+E.SIDES4[k][0],y,z+E.SIDES4[k][1]) : at0(x,k===5 ? y-1 : y+1,z))||0); return small(size+':'+id+':'+boxes.map(b => b.slice(0,6)).join(';'), () => { const c = document.createElement('canvas'); c.width = c.height = 64; drawBit(c.getContext('2d'),id,boxes); return c; }); }
    const n = id===81 ? 82 : id===86 ? 85 : id; return small(n+':'+size, () => { const c = document.createElement('canvas'); c.width = c.height = 64; if(NAMES[itemOf(n)] && !isBlock(n)) return iconOf(itemOf(n)); drawBit(c.getContext('2d'),E.FORM[n] ? n : 1); return c; }); };
  seen.sort((a,b) => a[0]+a[1]+a[2]-b[0]-b[1]-b[2]); for(const q of seen){ const [a,b] = at(q); g.drawImage(stamp(q), ox+(a-32)*k, oy+(b-17.6)*k, 64*k, 64*k); }
  return all;
}
function drawShelf(){
  const box = $('cards'), list = readShelf().slice().sort((a,b) => b.saved-a.saved); box.textContent = ''; $('sizes').hidden = true;
  $('shelfMsg').textContent = !list.length ? (ar.on ? 'Nothing here yet. Build something and tap Save.' : 'Nothing here yet. Build a statue in AR and tap Save.') : shelf.off ? 'This browser has no room left, so the last change was not kept.' : '';
  for(const s of list){
    const card = document.createElement('div'), c = document.createElement('canvas'), side = document.createElement('div'), name = document.createElement('b'), info = document.createElement('span'), row = document.createElement('div'); card.className = 'card'; c.width = 176; c.height = 208;
    const all = paintStatue(c, s.d), high = all.reduce((a,q) => Math.max(a,q[1]), 0); name.textContent = s.name; info.textContent = all.length+(all.length===1 ? ' block, ' : ' blocks, ')+high+' high'+(statueWide(s.d)===16 ? '' : ', canvas '+statueWide(s.d)+' × '+statueWide(s.d))+(s.id===work.of ? ', on your canvas' : '');
    const btn = (text, kind, act) => { const b = document.createElement('button'); b.textContent = text; b.className = kind; b.onclick = () => act(b); if(/^Walk in$|AR/.test(text)) b.dataset.flat = 1; row.append(b); return b; };
    btn('Walk in', '', () => visit(s.id)); btn('Edit in AR', 'alt', () => { const was = changeCanvas(s.id); if(ar.on){ closeShelf(); tell(was && was!==s ? was.name+' is saved. This is '+s.name : s.name, 2400); } else { closeShelf(); startAR(); } });
    btn('In Cardboard', 'alt', () => { changeCanvas(s.id); closeShelf(); toTable(); });
    btn('Rename', 'alt', () => {
      const i = document.createElement('input'); i.className = 'field'; i.maxLength = 30; i.value = s.name; i.setAttribute('aria-label','Name of the statue'); if(lens.on) i.inputMode = 'none'; name.replaceWith(i); i.focus(); i.select(); let over = false;
      const end = ok => { if(over) return; over = true; const t = i.value.trim(); if(ok && t){ s.name = t; writeStatue(s); } drawShelf(); }; i.onblur = () => end(true); i.onkeydown = e => { if(e.key==='Enter') end(true); if(e.key==='Escape') end(false); }; });
    btn('Delete', 'alt', b => twice(b, true, () => { shelf.list = shelf.list.filter(q => q!==s); try{ localStorage.removeItem('cbvr-st-'+s.id); }catch(e){} shelf.off = false; writeShelf(); if(work.of===s.id){ work.of = 0; keep('cbvr-work', JSON.stringify(work)); } markSave(); drawShelf(); }));
    side.append(name, info, row); card.append(c, side); box.append(card);
  }
}
function openShelf(){ closeBag(); if(ar.on) saveNow(); shelf.open = true; document.body.classList.add('shelving'); drawShelf(); $('cards').scrollTop = 0; }
function closeShelf(){ if(!shelf.open) return; shelf.open = false; document.body.classList.remove('shelving'); $('cards').textContent = ''; }
$('shelfOpen').onclick = $('arShelf').onclick = openShelf; $('shelfDone').onclick = closeShelf; $('arSave').onclick = () => keepStatue();
$('shelfNew').onclick = () => { $('sizes').hidden = !$('sizes').hidden; $('cards').scrollTop = 0; };
for(const n of WIDTHS){ const b = document.createElement('button'); b.textContent = n+' × '+n; b.onclick = () => newCanvas(n); $('sizes').append(b); }
function newCanvas(n){ const was = changeCanvas(0,n); closeShelf(); const say = () => tell((was ? was.name+' is saved. ' : '')+'An empty canvas, '+n+' × '+n+' blocks', 3200); if(ar.on) say(); else if(lens.on){ toTable(); setTimeout(say,1500); } else startAR().then(say); }

/* ---- walking in one: still in AR, in life size ---- */
const lookOnly = () => world.type==='show', flatLand = () => world.type==='title' ? 3 : world.type==='garden' ? work.n===16 ? 2 : 100+work.n : world.type==='flat' || world.type==='show';
function visit(id){
  const s = readShelf().find(q => q.id===id); if(!s || !unpackStatue(s.d).length) return; closeShelf();
  if(ar.on){ saveNow(); showBig(s); } else { ar.wish = id; startAR(); }
}

/* ---- statues travel along in the backup file ---- */
const shelfBackup = () => readShelf().map(({name,saved,d}) => ({name,saved,d}));
function shelfFrom(list){ if(!Array.isArray(list)) return 0; let n = 0; readShelf(); for(const q of list) if(q && typeof q.d==='string' && unpackStatue(q.d).length && !shelf.list.some(s => s.d===q.d)){ putOnShelf(q.d, String(q.name||'Statue').slice(0,30), Number(q.saved)); n++; } return n; }
