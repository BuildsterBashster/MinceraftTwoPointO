/* ---------- skins: what you look like for the others ----------
   You wear the colour of your team until you pick something else: one of the people of this game, or a skin of your own, painted in the game (paint.js) or loaded from a
   picture. A skin is the well-known unfolded one of 64 x 64, for arms of four points or of three. Your own ones stay on this phone; whoever plays with you gets the one
   you wear from your phone, once, piece by piece. */
const wardrobe = {list:[], at:'', got:new Map(), missed:new Map(), sent:'', fetch:null}, MOST_SKINS = 30, LONGEST = 40000;
// a figure cut out of cardboard: something to start from
OWN.skins.mate8 = (() => {
  const px = new Uint8Array(64*64*4), C = [[199,154,100],[207,163,108],[191,146,92],[203,158,104]], EDGE = [150,108,62], INK = [58,40,24]; let seed = 99; const rnd = () => (seed = Math.imul(seed,48271)%2147483647, (seed&0xffff)/65536);
  for(const box of MATE_BOXES) if(!box.grow) for(const {rect:[u,v,w,h],face} of sidesOf(box)) for(let j=0;j<h;j++) for(let i=0;i<w;i++){ let c = C[(j>>1)+(rnd()*2|0)&3]; if(i===0||j===0||i===w-1||j===h-1) c = EDGE; if(box.name==='head' && face===4){ if((i===2||i===5) && (j===3||j===4) || j===6 && i>2 && i<5) c = INK; } if(box.name==='body' && (face===4||face===5) && (i===3||i===4)) c = [232,212,168]; px.set([...c,255], ((v+j)*64+u+i)*4); }
  return {w:64, h:64, px};
})();
const PEOPLE = 9, ownSkin = id => wardrobe.list.find(s => s.id===id), nowSkin = () => ownSkin(wardrobe.at), nameOfSkin = at => at==='' ? 'By team colour' : /^c\d$/.test(at) ? at==='c8' ? 'Cardboard' : TEAM[Number(at[1])].name : ownSkin(at)?.name||'Skin';

/* ---- keeping them ---- */
async function press(bytes){ return b64(new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())); }
async function unpress(text, size){                                      // exactly that long, or nothing at all
  const r = new Blob([Uint8Array.from(atob(text), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), out = new Uint8Array(size); let n = 0;
  for(;;){ const {done:end,value} = await r.read(); if(end) break; if(n+value.length>size){ r.cancel(); throw new Error('too long'); } out.set(value,n); n += value.length; } if(n!==size) throw new Error('too short'); return out;
}
const THIN_BOXES = MATE_BOXES.map(b => b.joint===2 ? {...b, size:[3,12,4], at:[-2,-10,-2]} : b.joint===3 ? {...b, size:[3,12,4]} : b);
const [USED,USED_THIN] = [MATE_BOXES,THIN_BOXES].map(boxes => { const u = new Uint8Array(4096); for(const box of boxes) for(const {rect:[x,y,w,h]} of sidesOf(box)) for(let j=0;j<h;j++) for(let i=0;i<w;i++) u[(y+j)*64+x+i] = box.grow ? 2 : 1; return u; });       // 1: on the body, 2: on the layer above it
function tidy(px, slim){                                                       // a point is there or it is not; the body itself has no holes; places that are on nobody stay empty
  const used = slim ? USED_THIN : USED; for(let i=0;i<4096;i++){ const o = i*4, on = used[i] && (used[i]===1 || px[o+3]>127); if(!on) px[o] = px[o+1] = px[o+2] = px[o+3] = 0; else px[o+3] = 255; } return px;
}
function keepWardrobe(){ return keep('cbvr-skins', JSON.stringify({at:wardrobe.at, list:wardrobe.list.map(({id,name,slim,d}) => ({id,name,slim,d}))})); }
async function openWardrobe(){
  let v = null; try{ v = JSON.parse(localStorage.getItem('cbvr-skins')); }catch(e){} if(!v || !Array.isArray(v.list)) return; wardrobe.at = typeof v.at==='string' ? v.at : '';
  for(const s of v.list.slice(0,MOST_SKINS)) if(s && typeof s.d==='string' && s.d.length<LONGEST) try{ wardrobe.list.push({id:String(s.id).slice(0,12), name:String(s.name||'Skin').slice(0,24), slim:s.slim ? 1 : 0, d:s.d, px:tidy(await unpress(s.d,16384), s.slim)}); }catch(e){}
  if(wardrobe.at && !/^c[0-8]$/.test(wardrobe.at) && !nowSkin()) wardrobe.at = ''; wardrobe.sent = ''; drawWardrobe();
}
async function addSkin(px, slim, name){                                  // a new one, and you put it on
  if(!name){ let n = 1; for(const s of wardrobe.list){ const m = /^Skin (\d+)$/.exec(s.name); if(m) n = Math.max(n,Number(m[1])+1); } name = 'Skin '+n; }
  const s = {id:'s'+Date.now().toString(36)+(Math.random()*1296|0).toString(36), name:name.slice(0,24), slim:slim ? 1 : 0, px:tidy(px, slim), d:''}; s.d = await press(s.px); wardrobe.list.unshift(s); if(wardrobe.list.length>MOST_SKINS) wardrobe.list.pop(); wear(s.id); return s;
}
async function changeSkin(s, px, slim){ s.px = tidy(px.slice(), slim); s.slim = slim ? 1 : 0; s.d = await press(s.px); if(G.skins && G.skins['own'+s.id]){ gl.deleteTexture(G.skins['own'+s.id].tex); delete G.skins['own'+s.id]; } wardrobe.sent = ''; const ok = keepWardrobe(); soon(); return ok; }
function wear(at){ const was = wardrobe.at; wardrobe.at = at; wardrobe.sent = ''; keepWardrobe(); if(was!==at || true) title.swirl = title.t; if(title.model) doing(title.model, 'spin'); if(title.me && title.on) doing(title.me, 'cheer'); soon(); drawWardrobe(); }
function dropSkin(id){ const i = wardrobe.list.findIndex(s => s.id===id); if(i<0) return; wardrobe.list.splice(i,1); wear(wardrobe.at===id ? '' : wardrobe.at); }

// they travel along in the backup file
const skinBackup = () => ({at:wardrobe.at, list:wardrobe.list.map(({name,slim,d}) => ({name,slim,d}))});
async function skinsFrom(v){ if(!v || !Array.isArray(v.list)) return; for(const s of v.list.slice(0,MOST_SKINS)) if(s && typeof s.d==='string' && s.d.length<LONGEST && !wardrobe.list.some(q => q.d===s.d)) try{ const px = tidy(await unpress(s.d,16384), s.slim); wardrobe.list.push({id:'s'+Date.now().toString(36)+(Math.random()*46656|0).toString(36), name:String(s.name||'Skin').slice(0,24), slim:s.slim ? 1 : 0, px, d:s.d}); }catch(e){} wardrobe.list.length = Math.min(wardrobe.list.length,MOST_SKINS); keepWardrobe(); drawWardrobe(); }

/* ---- drawing ---- */
BODIES.slim = boxMesh(THIN_BOXES);
function skinFrom(name, px){ if(!G.skins[name] && px) G.skins[name] = {tex:skinTexture({w:64,h:64,px}), high:64}; return G.skins[name] ? name : null; }
function dressed(at, c){                                                 // the names of its picture and of the body that goes with it
  const s = at && at[0]==='s' ? ownSkin(at) : null; if(s && s.px) return [skinFrom('own'+s.id, s.px), s.slim ? 'slim' : 'mate']; return ['mate'+(/^c[0-8]$/.test(at) ? at[1] : c), 'mate'];
}
const myLook = () => dressed(wardrobe.at, net.on ? net.c : 0);
function looksLike(m){                                                   // another player
  if(Number.isInteger(m.k)) return ['mate'+m.k, 'mate']; if(m.k){ const g = wardrobe.got.get(m.k[0]); if(g && skinFrom('got'+m.k[0], g)) return ['got'+m.k[0], m.k[1] ? 'slim' : 'mate']; } return ['mate'+m.c, 'mate'];
}
const ownStyle = m => m.k!=null && m.k!==m.c;      // does the skin hide which colour somebody has?
function portrait(c, px, slim){                                          // seen from the front, both layers, for the menu
  const g = c.getContext('2d'), k = c.width/16, a = document.createElement('canvas'), arm = slim ? 3 : 4; a.width = a.height = 64; a.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px),64,64),0,0); g.imageSmoothingEnabled = false; g.clearRect(0,0,c.width,c.height);
  for(const [u,v,w,h,x,y] of [[8,8,8,8,4,0],[20,20,8,12,4,8],[44,20,arm,12,4-arm,8],[36,52,arm,12,12,8],[4,20,4,12,4,20],[20,52,4,12,8,20],[40,8,8,8,4,0],[20,36,8,12,4,8],[44,36,arm,12,4-arm,8],[52,52,arm,12,12,8],[4,36,4,12,4,20],[4,52,4,12,8,20]]) g.drawImage(a,u,v,w,h,x*k,y*k,w*k,h*k);
}

/* ---- from a picture ----
   The older half as high ones have one arm and one leg for both sides; the left ones are their mirror image, and the only thing of the second layer is the hat, which is
   no hat if it is painted all over. Arms of three points leave two columns free. */
async function skinFromFile(file){
  let im; try{ im = await createImageBitmap(file, {premultiplyAlpha:'none', colorSpaceConversion:'none'}); }catch(e){ throw new Error('That is not a picture this phone can open.'); }
  const half = im.height*2===im.width; if(im.width<64 || im.width>4096 || im.width%64 || !half && im.height!==im.width) throw new Error('That is '+im.width+' × '+im.height+' points. A skin is the unfolded picture of a player, 64 × 64 points.');
  const c = document.createElement('canvas'), g = c.getContext('2d', {willReadFrequently:true}), s = im.width/64; c.width = c.height = 64; g.imageSmoothingEnabled = false; g.drawImage(im,0,0,64,half ? 32 : 64);
  if(half){ const flip = (u,v,U,V,b,h) => { g.save(); g.translate(U+b,V); g.scale(-1,1); g.drawImage(im,u*s,v*s,b*s,h*s,0,0,b,h); g.restore(); };
    for(const [u,v,U,V] of [[40,16,32,48],[0,16,16,48]]){ flip(u+4,v,U+4,V,4,4); flip(u+8,v,U+8,V,4,4); flip(u,v+4,U+8,V+4,4,12); flip(u+4,v+4,U+4,V+4,4,12); flip(u+8,v+4,U,V+4,4,12); flip(u+12,v+4,U+12,V+4,4,12); }
    const hat = g.getImageData(32,0,32,16).data; let shut = true; for(let i=3;i<hat.length && shut;i+=4) if(hat[i]<128) shut = false; if(shut) g.clearRect(32,0,32,16); }
  im.close?.(); const px = new Uint8Array(g.getImageData(0,0,64,64).data), clear = (x,y,w,h) => { for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) if(px[(j*64+i)*4+3]>127) return false; return true; };
  if(clear(8,8,8,8) || clear(20,20,8,12)) throw new Error('There is no face or body where a skin has them. It needs to be the unfolded picture of a player.');
  const slim = !half && clear(54,20,2,12) && clear(50,16,2,4); return {px:tidy(px.slice(), slim), slim};
}
function armsTo(px, slim){                                               // the same skin for the other kind of arms: a column goes, or comes twice
  const out = px.slice(), at = (p,x,y) => p.subarray((y*64+x)*4,(y*64+x)*4+4), cols = slim ? [0,1,3] : [0,1,1,2];
  for(const [u,v] of [[40,16],[40,32],[32,48],[48,48]]){ for(let y=v;y<v+16;y++) for(let x=u+4;x<u+16;x++) at(out,x,y).fill(0); const [w,W] = slim ? [4,3] : [3,4];
    for(const [a,b,y0,h,side] of [[4,4,0,4],[4+w,4+W,0,4],[4,4,4,12],[4+w,4+W,4,12,1],[8+w,8+W,4,12]]) for(let y=0;y<h;y++) for(let x=0;x<(side ? 4 : W);x++) at(out,u+b+x,v+y0+y).set(at(px,u+a+(side ? x : cols[x]),v+y0+y)); }
  return tidy(out, slim);
}

/* ---- to and from the others ----
   The note of a phone says what its player wears: a number for one of the people, or the sum of a skin of his own and the kind of arms. Whoever does not have that one
   yet asks for it, in the same way as for a world. */
function skinNote(){ const at = wardrobe.at; if(!at) return null; if(at[0]==='c') return Number(at[1]); const s = nowSkin(); if(!s || !s.d || s.d.length>LONGEST) return null; return [s.sum && s.sumOf===s.d ? s.sum : (s.sumOf = s.d, s.sum = hashSeed(s.d)), s.slim]; }
const readSkinNote = k => isInt(k,0,8) ? k : Array.isArray(k) && isInt(k[0],0,4294967295) ? [k[0], k[1] ? 1 : 0] : null;
function fetchSkins(){
  const w = wardrobe, now = performance.now(), f = w.fetch; if(!f){
    if(net.load) return; for(const p of group()){ const k = p.awake && readSkinNote(p.s.x); if(!Array.isArray(k) || w.got.has(k[0]) || now-(w.missed.get(k[0])??-1e9)<8000) continue; w.fetch = {of:p.id, sum:k[0], slim:k[1], r:Math.random()*1e9|0, i:0, n:0, parts:[], at:now}; soon(); return; } return; }
  const p = group().find(q => q.id===f.of), give = () => { w.missed.set(f.sum, now); w.fetch = null; }; if(!p || !p.awake || now-f.at>7000 || net.load) return give();
  const a = [p.s.part,wire.notes.get(p.id)?.parcel].find(a => Array.isArray(a) && a[0]===net.me && a[1]===f.r && a[2]===f.i); if(!a || !isInt(a[3],1,200) || typeof a[4]!=='string') return; f.n = a[3]; f.parts.push(a[4]); f.i++; f.at = now; if(f.parts.reduce((n,s) => n+s.length,0)>LONGEST) return give(); if(f.i<f.n) return soon();
  w.fetch = null; const text = f.parts.join(''); if(hashSeed(text)!==f.sum) return give(); unpress(text,16384).then(px => { if(w.got.size>24) w.got.delete(w.got.keys().next().value); w.got.set(f.sum, tidy(px, f.slim)); }, give);
}
