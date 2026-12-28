/* ---------- signs ----------
   What is written on them is kept beside the blocks: for every sign what its front says, what its back says, the number of its colour, and whether it glows. All this belongs to the list of
   changes of a world (edits), so whoever puts another list in its place takes the words along. A sign is written on in the menu, so it works with fingers, with a controller and in Cardboard. */
const INKS = [['Black','14161a'],['Gray','5b6167'],['Light gray','a3a7ab'],['White','ffffff'],['Brown','7a4a2a'],['Red','c4302b'],['Orange','f07a1c'],['Yellow','ffd23a'],['Lime','7fd02c'],['Green','3f7f1e'],['Cyan','1b9aa2'],['Light blue','5cc4f2'],['Blue','3a4cc8'],['Purple','8a3fc0'],['Magenta','d050c4'],['Pink','ff9dc0']].map(([name,h]) => ({name, css:'#'+h, rgb:toRgb(h).map(v => v/255)}));
const wordsOf = e => e.words || (e.words = new Map()), signAt = c => { const p = c && planted(c.x,c.y,c.z), s = p>31 ? SPROUTS[p-32].sign : null; return s ? {turn:s[0]*RAD, way:s[1], id:plantId(p)} : null; };
// what comes in from a save or from somebody else: two texts of four short lines, a colour, a glow
const goodWords = w => Array.isArray(w) && [w[0],w[1]].every(t => typeof t==='string' && t.length<=100 && t.split('\n').length<=4) && Number.isInteger(w[2]) && w[2]>=0 && w[2]<16 && (w[3]===0 || w[3]===1) ? [w[0],w[1],w[2],w[3]] : null, noWords = w => !w || !/\S/.test(w[0]+w[1]);
function packWords(e=edits){ return e.words && e.words.size ? [...e.words].map(([k,w]) => [...k.split(',').map(Number),w]) : undefined; }
function unpackWords(l, down=0){ const m = new Map(); if(Array.isArray(l)) for(const q of l.slice(0,20000)){ if(!Array.isArray(q) || ![q[0],q[1],q[2]].every(Number.isInteger)) continue; const w = goodWords(q[3]); if(w && !noWords(w)) m.set(q[0]+','+(q[1]-down)+','+q[2], w); } return m; }
// in the text a statue is kept as, the words come last, behind a "!"
const wordTail = l => l && l.length ? ',!'+encodeURIComponent(JSON.stringify(l)) : '', statueWords = (d, down) => { const m = /,!(.+)$/.exec(String(d||'')); try{ return unpackWords(m ? JSON.parse(decodeURIComponent(m[1])) : null, down); }catch(e){ return new Map(); } };
function keepWords(x, y, z, id){ const m = edits.words; if(m && m.size && m.has(x+','+y+','+z) && !(isPlant(id) && sproutOf(kindOf(id))?.sign) && !boxOf(id)){ m.delete(x+','+y+','+z); written.due = 0; } }        // something else stands there now
function setWords(x, y, z, w){ w = goodWords(w); if(!w) return; journal.whole = true; const m = wordsOf(edits), k = x+','+y+','+z; if(noWords(w)) m.delete(k); else m.set(k,w); written.due = 0; }

/* ---- writing ---- */
const sheet = {c:null, of:null, side:0, was:null}, lineBoxes = () => [...$('signLines').children];
function writeOn(c){
  const s = signAt(c); if(!s || lookOnly()) return false; if(ar.on){ tell('To write on it, look at the plate in Cardboard,\nor build it in your world', 3600); return true; }
  const e = eyeNow(), dx = e.x-c.x-.5, dz = e.z-c.z-.5, front = s.way===1 || dx*Math.sin(s.turn)+dz*Math.cos(s.turn)>=0; openMenu(); Object.assign(sheet, {c:{x:c.x,y:c.y,z:c.z}, of:edits, side:front ? 0 : 1, was:null}); showPage('sign', true); return true;
}
function drawSheet(){
  const w = wordsOf(sheet.of||edits).get(sheet.c ? sheet.c.x+','+sheet.c.y+','+sheet.c.z : '') || ['','',0,0], l = w[sheet.side].split('\n'); if(!$('signLines').firstChild){
    for(let i=0;i<4;i++){ const f = document.createElement('input'); f.className = 'field'; f.maxLength = 18; f.autocomplete = 'off'; f.spellcheck = false; f.placeholder = 'Line '+(i+1); f.setAttribute('aria-label','Line '+(i+1)); f.enterKeyHint = i<3 ? 'next' : 'done'; f.oninput = fromSheet; f.onkeydown = e => { if(e.key!=='Enter') return; e.preventDefault(); if(i<3) lineBoxes()[i+1].focus(); else { f.blur(); doneWriting(); } }; $('signLines').append(f); }
    INKS.forEach((k,i) => { const b = document.createElement('button'); b.className = 'ink'; b.style.setProperty('--face',k.css); b.setAttribute('aria-label',k.name); b.onclick = () => { sheet.ink = i; fromSheet(); }; $('signInks').append(b); }); }
  lineBoxes().forEach((f,i) => { f.value = l[i]||''; if(lens.on) f.inputMode = 'none'; else f.removeAttribute('inputmode'); }); sheet.ink = w[2]; $('signGlow').checked = !!w[3]; markInk();
}
const markInk = () => [...$('signInks').children].forEach((b,i) => b.classList.toggle('on', i===sheet.ink));
// every letter shows on the sign at once; the others get it when you are done
function fromSheet(){ const {c,of} = sheet; if(!c || of!==edits || !signAt(c)) return; markInk(); const w = (wordsOf(edits).get(c.x+','+c.y+','+c.z) || ['','',0,0]).slice(); w[sheet.side] = lineBoxes().map(f => f.value).join('\n').replace(/\n+$/,''); w[2] = sheet.ink; w[3] = $('signGlow').checked ? 1 : 0; sheet.was = w; setWords(c.x,c.y,c.z,w); }
function putAway(){ const {c,of,was} = sheet; sheet.c = null; if(!c || !was || of!==edits || !signAt(c)) return; noteWords(c.x,c.y,c.z,was); save(); }
function doneWriting(){ putAway(); if(lens.on) lensBack(); else { lensShut(); start(menu.vr, true); } }
$('signDone').onclick = doneWriting; $('signGlow').onchange = fromSheet;

/* ---- the letters in the world ----
   A sheet with room for 64 signs: the nearest ones that say something towards you. What is written there stays until its place is needed for another one. */
const written = {due:0, of:null, list:[], cells:new Map(), age:0}, ROWS4 = {0:[13.333/16,.6665/16,.9375,.41667,252], 1:[8.333/16,-6.334/16,.9375,.41667,252], 2:[5/16,1/16,.84375,.50625,187]};
function inkSheet(){ if(G.letters) return; const c = written.pen = document.createElement('canvas'); c.width = 256; c.height = 128; written.cells.clear(); G.letters = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D,G.letters); gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE_ALPHA,2048,1024,0,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,null); for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MAX_LEVEL,4]]) gl.texParameteri(gl.TEXTURE_2D,k,v); }
function inkCell(text, glow){                                            // where on the sheet it is written; written there first if need be
  const id = (glow ? '*' : ' ')+text, has = written.cells.get(id); if(has){ has.age = ++written.age; return has.at; } let at = written.cells.size; if(at>=64){ let old = null; for(const [k,v] of written.cells) if(!old || v.age<written.cells.get(old).age) old = k; at = written.cells.get(old).at; written.cells.delete(old); }
  const c = written.pen, g = c.getContext('2d'); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,256,128); g.fillStyle = glow ? 'rgba(0,0,0,.004)' : 'rgba(255,255,255,.004)'; g.fillRect(0,0,256,128); g.font = '28px Stepcut, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  text.split('\n').slice(0,4).forEach((t,i) => { if(!/\S/.test(t)) return; const w = g.measureText(t).width, k = Math.min(1,(glow ? 238 : 246)/Math.max(1,w)); g.setTransform(k,0,0,1,128,8+14+i*28); if(glow){ g.strokeStyle = '#2a2a2a'; g.lineWidth = 6; g.strokeText(t,0,0); } g.fillStyle = '#fff'; g.fillText(t,0,0); });
  gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D,G.letters); gl.pixelStorei(gl.UNPACK_ALIGNMENT,1); gl.texSubImage2D(gl.TEXTURE_2D,0,(at&7)*256,(at>>3)*128,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,c); written.fresh = true; written.cells.set(id,{at, age:++written.age}); return at;
}
function readSigns(now){                                                 // four times a second: which signs near you say something to you
  if(written.of===edits && now<written.due) return written.list; written.of = edits; written.due = now+250; const m = edits.words, out = []; if(!m || !m.size || title.on) return written.list = out;
  for(const [k,w] of m){ const [x,y,z] = k.split(',').map(Number), dx = view.x-x-.5, dy = view.y-y-.5, dz = view.z-z-.5, far = Math.hypot(dx,dy,dz); if(far>(room ? 400 : 26)) continue; const s = signAt({x,y,z}); if(!s) continue; const S = Math.sin(s.turn), C = Math.cos(s.turn), side = s.way===1 || dx*S+dz*C>=0 ? 0 : 1; if(!/\S/.test(w[side]) || s.way===1 && dx*S+dz*C<-.5) continue; out.push({x,y,z,w,s,S,C,side,far}); }
  return written.list = out.sort((a,b) => a.far-b.far).slice(0,64);
}
function drawWords(now){
  const l = readSigns(now); if(!l.length) return; inkSheet(); if(!G.words) G.words = heapOf(new Float32Array([-.5,-.5,.5,-.5,.5,.5,-.5,.5]), 8, [[2,gl.FLOAT,0]], [4,4,4,3]);
  for(const q of l){ const [cy,out,wide,high,px] = ROWS4[q.s.way], back = q.side ? -1 : 1, d = (out+.004)*back, at = inkCell(q.w[q.side],q.w[3]), ink = INKS[q.w[2]].rgb, rx = q.C*wide*back, rz = -q.S*wide*back;
    onHeap(G.words, [q.x+.5+q.S*d-view.x, q.y+cy-view.y, q.z+.5+q.C*d-view.z, q.w[3] ? levels9() ? 255 : 1.42 : shadeOf({x:q.x+.5,y:q.y,z:q.z+.5}), rx,rz,high,0, (at&7)*256+(256-px)/2,(at>>3)*128+8,px,112, ...ink]); }
  gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D,G.letters); if(written.fresh){ gl.generateMipmap(gl.TEXTURE_2D); written.fresh = false; }
  const u = use(prog('word')); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D,G.letters); gl.uniform1f(u.uSee,1); gl.uniform2f(u.uSheet,2048,1024); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2,-2); drawHeap(u,G.words); gl.disable(gl.POLYGON_OFFSET_FILL);
}
