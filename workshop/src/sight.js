/* ---------- the menu in Cardboard ----------
   The pages are the same ones as on the flat screen. They stay in the page, laid out in one size but out of sight; what stands where is read off there and painted on a board that hangs in
   front of you. You look at something and tap; with a controller the arrows and cross work as always. So whatever comes into the menu is in Cardboard as well. Things that need the
   flat screen (files, the camera) say so, and typing is done on keys that hang on the same board. */
const LENS = {rim:14, side:58, unit:.0041, away:1.5, low:-.12, sharp:2.4}, FLAT_ONLY = '#packLoad,#packDir,#import,#export,#skinLoad,#skinSave,#skinPaint,#hid,#ar,#pNew,#pApp,#goBefore,#codeShare,[data-flat],a';
const lens = {on:false, yaw:0, pic:null, was:'', dirty:true, look:0, w:428, h:300, at:null, point:null, x:0, y:0, hinted:null, hintAt:0, type:null, going:false, wait:0, since:0, lost:0}, lensed = () => lens.on && vr && !playing;
function lensOn(putIn){                                                   // the menu that is open goes in front of your eyes. putIn: the phone still has to go into the viewer
  Object.assign(lens, {on:true, dirty:true, was:'', point:null, type:null, going:false, since:putIn===true ? performance.now() : -1e9, lost:0}); document.body.classList.add('lensed'); document.body.classList.remove('typing'); vr = menu.vr = true; menu.byPad = false; flashUntil = 0; light(null); resize();
  $('open').style.display = 'block'; $('open').textContent = 'Flat menu'; stayAwake(); if(title.on) facePorch(); else { updateHead(); lens.yaw = yawOf(headQ); }
}
function facePorch(){ title.fly = null; title.place = 'home'; title.show.stage = 0; player.yaw = player.pitch = 0; headOffset = null; updateHead(); lens.yaw = yawOf(headQ); }          // on the islands you stand on the first one and look at the name of the game
function lensShut(){ lens.on = false; lens.type = lens.point = null; document.body.classList.remove('lensed','typing'); $('open').textContent = 'Menu'; }
function lensOff(){                                                      // back to the flat screen, with the same page
  if(!lens.on) return; if(lens.type) endType(); lensShut(); if(playing) return; vr = false; $('open').style.display = 'none'; light(null); resize(); letSleep(); if(title.on) flyTo(SIGHTS[menu.page]||'home', true); measure();
}
async function intoLens(){                                               // "Cardboard mode" in the main menu
  if(lens.on || lens.going) return; lens.going = true; askMotion(); if(!shell){ try{ if(!onWhole()) await document.documentElement.requestFullscreen({navigationUI:'hide'}); }catch(e){} try{ await screen.orientation.lock('landscape'); }catch(e){} }
  fogUp(); setTimeout(() => { lensOn(true); fogDown(); tell(!orient && handheld ? 'No motion sensor found' : padOn ? 'Look at a button and press cross' : 'Look at a button and tap', 6000); }, 340);
}
$('lensIn').onclick = intoLens; $('lensOut').onclick = lensOff; $('pView').onclick = () => { if(lens.on){ lensOff(); enter(false); } else enter(true); };
function lensBack(){ if(menu.began && !title.on) start(true, true); }     // on with the game, looking where you look now

/* ---- reading a page ---- */
const lensRoot = () => lens.type ? $('keys') : shelf.open ? $('shelf') : pageOf(menu.page);
function readLens(){
  const root = lensRoot(), R = root?.getBoundingClientRect(); if(!R || R.width<20 || R.height<10) return null; const body = root.id==='shelf' ? $('cards') : root.querySelector('.body'), B = body?.getBoundingClientRect(), items = [], spots = [], box = r => ({x:Math.round((r.left-R.left)*2)/2, y:Math.round((r.top-R.top)*2)/2, w:Math.round(r.width*2)/2, h:Math.round(r.height*2)/2});
  const out = (r, clip) => r.width<1 || r.height<1 || clip && (r.bottom<B.top+3 || r.top>B.bottom-3), add = (k, r, clip, dim, o) => items.push({k, clip, dim, ...box(r), ...o});
  const words = (n, e, clip, dim) => {                                   // a text, line by line as the page has broken it
    const t = n.nodeValue; if(!/\S/.test(t)) return; const s = getComputedStyle(e), font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`, range = document.createRange(), cell = e.closest('.packrow span'), edge = cell ? cell.getBoundingClientRect().right : 0; let run = null;
    const end = () => { if(!run) return; const w = run.right-run.left, cut = edge && run.right>edge+1; if(!cut || edge>run.left) add('t', {left:run.left, top:run.top, width:cut ? edge-run.left : w, height:run.bottom-run.top}, clip, dim, {t:run.t, font, ink:s.color, cut}); run = null; };
    for(const m of t.matchAll(/\S+/g)){ range.setStart(n,m.index); range.setEnd(n,m.index+m[0].length); const r = range.getClientRects()[0]; if(!r || out(r,clip)){ end(); continue; } if(run && Math.abs(run.top-r.top)<3 && r.left>=run.right-1){ run.t += ' '+m[0]; run.right = r.right; } else { end(); run = {left:r.left, top:r.top, right:r.right, bottom:r.bottom, t:m[0]}; } } end();
  };
  const walk = (e, clip, dim) => {
    const tag = e.tagName; if(tag==='H1' || tag==='STYLE') return; const s = getComputedStyle(e); if(s.display==='none' || s.visibility==='hidden') return; const r = e.getBoundingClientRect(), v = n => s.getPropertyValue(n).trim();
    if(tag==='BUTTON'){ if(out(r,clip)) return; if(e.disabled) dim = .42; else spots.push({e, clip, ...box(r)}); add('b', r, clip, dim, {ink:['--face','--rim','--low','--side','--glint'].map(v), deep:parseFloat(v('--deep'))||0, on:e.classList.contains('on'), news:e.classList.contains('news')}); }
    else if(tag==='INPUT'){ if(e.type==='file' || out(r,clip)) return; const all = e.type==='checkbox' && e.closest('label') || e; if(!e.disabled) spots.push({e, clip, ...box(all.getBoundingClientRect())});
      if(e.type==='range') add('r', r, clip, dim, {at:(e.value-e.min)/(e.max-e.min||1), n:Math.round((e.max-e.min)/(e.step||1))}); else if(e.type==='checkbox') add('c', r, clip, dim, {on:e.checked}); else add('f', r, clip, dim, {t:e.value||e.placeholder||'', pale:!e.value}); return; }
    else if(tag==='CANVAS' || tag==='IMG'){ if(!out(r,clip) && (e.naturalWidth||e.width)) add('p', r, clip, dim, {pic:e, soft:s.imageRendering!=='pixelated'}); return; }
    else { if(tag==='A') spots.push({e, clip, ...box(r)}); if(e!==root && !e.classList.contains('box') && !/^rgba\(.*, 0\)$|transparent/.test(s.backgroundColor) && !out(r,clip)) add('g', r, clip, dim, {ink:s.backgroundColor}); }
    for(const n of e.childNodes) n.nodeType===3 ? words(n, e, clip, dim) : n.nodeType===1 && walk(n, clip||n.parentNode===body, dim);
  };
  walk(root, false, 1); const roll = body && body.scrollHeight>body.clientHeight+6 ? {up:body.scrollTop>3, down:body.scrollTop<body.scrollHeight-body.clientHeight-3, body} : null; return {items, spots, roll, ...box(R), clip:B && box(B)};
}

/* ---- painting it ---- */
function paintLens(now){
  if(!lens.dirty && G.sight && now-lens.look<1500) return; lens.dirty = false; lens.look = now; const p = readLens(); if(!p) return; lens.at = p; const {rim,side,sharp:S} = LENS, w = lens.w = p.w+rim*2+(p.roll ? side : 0), h = lens.h = p.h+rim*2;
  const said = JSON.stringify([p.items, w, h, p.roll?.up, p.roll?.down, menu.fresh], (k,v) => k==='pic' ? 0 : v); if(said===lens.was && G.sight) return; lens.was = said;
  const c = lens.pic || (lens.pic = document.createElement('canvas')), W2 = Math.round(w*S), H2 = Math.round(h*S); if(c.width!==W2 || c.height!==H2){ c.width = W2; c.height = H2; } const g = c.getContext('2d'), box = (x,y,w,h,ink) => { g.fillStyle = ink; g.fillRect(x,y,w,h); }, INK = '#07131f';
  g.setTransform(S,0,0,S,0,0); g.clearRect(0,0,w,h); g.globalAlpha = 1; box(3,0,w-6,h,'rgba(9,24,40,.94)'); box(0,3,3,h-6,'rgba(9,24,40,.94)'); box(w-3,3,3,h-6,'rgba(9,24,40,.94)'); g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  for(const pass of p.clip ? [false,true] : [false]){ g.save(); g.translate(rim,rim); if(pass){ g.beginPath(); g.rect(-rim+3, p.clip.y, p.w+rim*2-6, p.clip.h); g.clip(); }
    for(const i of p.items){ if(i.clip!==pass) continue; const {x,y,w:W,h:H2} = i; g.globalAlpha = i.dim;
      if(i.k==='b'){ const [face,rimm,low,sd,glint] = i.ink, d = i.deep; box(x-3,y,W+6,H2+d,INK); box(x,y-3,W,H2+d+6,INK); box(x,y+H2-1,W,d+1,sd); box(x,y,W,H2,face); box(x,y,W,3,rimm); box(x,y+H2-3,W,3,low); if(glint && glint!=='transparent'){ box(x+7,y+7,11,3,glint); box(x+21,y+7,3,3,glint); } if(i.on){ g.strokeStyle = '#ffd05f'; g.lineWidth = 3; g.strokeRect(x-1.5,y-1.5,W+3,H2+d+3); } if(i.news){ box(x+W-23,y+H2/2-8,16,16,INK); box(x+W-20,y+H2/2-5,10,10,'#7fe05a'); } }
      else if(i.k==='t'){ g.fillStyle = i.ink; g.font = i.font; const m = g.measureText('x'), rise = m.fontBoundingBoxAscent, all = rise+m.fontBoundingBoxDescent; let t = i.t; if(i.cut){ while(t.length>1 && g.measureText(t+'…').width>W) t = t.slice(0,-1); t += '…'; } g.fillText(t, x, y+(H2-all)/2+rise); }
      else if(i.k==='p'){ g.imageSmoothingEnabled = i.soft; try{ g.drawImage(i.pic,x,y,W,H2); }catch(e){} }
      else if(i.k==='g') box(x,y,W,H2,i.ink);
      else if(i.k==='r'){ const m = y+H2/2, a = x+14, l = W-28; box(x-3,m-6,W+6,12,INK); box(x,m-9,W,18,INK); box(x,m-6,W,12,'#1c4663'); box(x,m-6,14+l*i.at,12,'#ffbf34'); for(let n=1;n<i.n;n++) box(a+l*n/i.n-1,m-1.5,3,3,'rgba(255,255,255,.5)'); const q = a+l*i.at; box(q-17,m-14,34,32,INK); box(q-14,m-14,28,28,'#ffd05f'); box(q-14,m-14,28,3,'#fff2c4'); box(q-14,m+14,28,3,'#a85f0a'); box(q-1.5,m-5,3,10,'#8a5210'); }
      else if(i.k==='c'){ box(x-3,y,W+6,H2,INK); box(x,y-3,W,H2+6,INK); box(x,y,W,H2,i.on ? '#ffbf34' : '#1c4663'); if(i.on){ g.strokeStyle = '#3a1f02'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x+W*.2,y+H2*.52); g.lineTo(x+W*.42,y+H2*.74); g.lineTo(x+W*.82,y+H2*.27); g.stroke(); } }
      else if(i.k==='f'){ box(x-3,y,W+6,H2,INK); box(x,y-3,W,H2+6,INK); box(x,y,W,H2,'#eaf6ff'); g.fillStyle = i.pale ? '#5c7386' : '#0c2133'; g.font = '16px system-ui, sans-serif'; g.fillText(i.t, x+12, y+H2/2+5.5, W-24); } }
    g.restore(); }
  if(p.roll) for(const [k,can] of [['up',p.roll.up],['down',p.roll.down]]){ const q = rollBox(k), m = q.x+q.w/2, n = q.y+q.h/2, s = k==='up' ? -1 : 1; box(q.x,q.y,q.w,q.h,can ? 'rgba(43,103,144,.62)' : 'rgba(43,103,144,.2)'); g.fillStyle = can ? '#f1faff' : 'rgba(241,250,255,.22)'; g.beginPath(); g.moveTo(m-13,n-7*s); g.lineTo(m+13,n-7*s); g.lineTo(m,n+10*s); g.fill(); }
  if(!G.sight) G.sight = gl.createTexture(); picture(G.sight, c);
}
const rollBox = k => { const {rim,side} = LENS, h = (lens.h-rim*2-10)/2; return {x:lens.w-side-2, y:rim+(k==='down' ? h+10 : 0), w:side-10, h}; };      // the two big arrows beside a page that is longer than the board

/* ---- looking at it ---- */
function lensLook(eye, dir){                                             // what the look rests on (a thing on the page, 'up' or 'down', 'board' or nothing), and what the picture needs to show it
  const s = Math.sin(lens.yaw), c = Math.cos(lens.yaw), f = new V3(-s,0,-c), right = new V3(c,0,-s), mid = f.clone().multiplyScalar(LENS.away).add(new V3(0,LENS.low,0)), w = lens.w, h = lens.h, wide = w*LENS.unit, high = h*LENS.unit, along = dir.dot(f), dist = along>.05 ? mid.dot(f)/along : LENS.away, q = lens.at, {rim} = LENS; let at = null, spot = null;
  if(along>.05 && q){ const p = dir.clone().multiplyScalar(dist).sub(mid), x = (p.dot(right)/wide+.5)*w, y = (.5-p.y/high)*h; if(x>=0 && y>=0 && x<=w && y<=h){ at = 'board'; lens.x = x-rim; lens.y = y-rim;
    if(q.roll && x>w-LENS.side) at = y<h/2 ? 'up' : 'down'; else { let far = 8; for(const b of q.spots){ if(b.clip && (lens.y<q.clip.y-2 || lens.y>q.clip.y+q.clip.h+2)) continue; const d = Math.max(b.x-lens.x, lens.x-b.x-b.w, b.y-lens.y, lens.y-b.y-b.h, 0); if(d<far){ far = d; at = b.e; } } } } }
  if(at!==lens.point){ lens.point = at; if(at && at.nodeType) light(at); else if(!padOn || at==='up' || at==='down') light(null); }
  const marks = [], frame2 = (x,y,w2,h2,t,ink) => { for(const [a,b,c2,d] of [[x-t,y-t,x+w2+t,y],[x-t,y+h2,x+w2+t,y+h2+t],[x-t,y,x,y+h2],[x+w2,y,x+w2+t,y+h2]]) marks.push([a/w,b/h,c2/w,d/h,ink]); }, HOT = [1,.95,.76,1];
  spot = menu.lit && q && q.spots.find(b => b.e===menu.lit); if(spot){ let {x,y,w:W,h:H2} = spot; if(spot.clip){ const a = Math.max(y,q.clip.y), b = Math.min(y+H2,q.clip.y+q.clip.h); y = a; H2 = Math.max(0,b-a); } frame2(x+rim-3,y+rim-3,W+6,H2+9,3.5,HOT); if(spot.e.type==='range' && lens.point===spot.e){ const x2 = Math.max(x+14,Math.min(x+W-14,lens.x))+rim; marks.push([(x2-2)/w,(y+rim+3)/h,(x2+2)/w,(y+rim+H2-3)/h,HOT]); } }
  if(at==='up' || at==='down'){ if(q.roll[at]){ const b = rollBox(at); frame2(b.x,b.y,b.w,b.h,3.5,HOT); } }
  return {board:{f, right, mid, wide, high, tex:G.sight, marks}, dist:at ? dist : 4};
}
function lensTap(){                                                      // the button of the viewer, or a finger anywhere on the screen
  const e = lens.point; title.awake = performance.now(); if(lens.going) return; if(!e){ lens.yaw = yawOf(headQ); return buzz(); } if(e==='board') return; if(e==='up' || e==='down') return lensRoll(e==='up' ? -1 : 1);
  if(e.type==='range'){ const b = lens.at.spots.find(b => b.e===e), step2 = Number(e.step||1); if(!b) return; e.value = Number(e.min)+Math.round(clamp01((lens.x-b.x-14)/(b.w-28))*(e.max-e.min)/step2)*step2; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); lens.dirty = true; return buzz(); } lensPress(e);
}
function lensCross(){                                                    // cross on the controller: what is lit, wherever the light came from
  if(menu.lit && menu.lit===lens.point || !menu.lit && (lens.point==='up' || lens.point==='down')) return lensTap(); const e = menu.lit && pickable().includes(menu.lit) ? menu.lit : shelf.open || lens.type ? null : pageOf(menu.page).querySelector('.main'); if(e) lensPress(e); else stepTo(0,1);
}
function lensRoll(d){ const b = lens.at?.roll?.body; if(!b) return; b.scrollTop += d*Math.max(80,b.clientHeight*.6); lens.dirty = true; buzz(); }
function lensPress(e){
  if(lens.going) return; lens.dirty = true; buzz(); if(e.type==='range') return; if(e.tagName==='INPUT' && e.type!=='checkbox') return startType(e);
  if(e.matches(FLAT_ONLY)){ if(lens.hinted===e && performance.now()-lens.hintAt<6000){ lens.hinted = null; return lensOff(); } lens.hinted = e; lens.hintAt = performance.now(); return tell('This needs the flat screen.\nTap again to go there', 6000); }
  if(e.id==='flat') lensOff(); e.click(); const a = document.activeElement; if(lens.on && a && a.classList.contains('field')) startType(a);
}
{ const seen = new MutationObserver(list => { if(!lens.on || lens.dirty) return; for(const m of list) if(m.type!=='attributes' || m.attributeName!=='class' || (m.oldValue||'').replace(/\blit\b/,'').trim()!==m.target.className.replace(/\blit\b/,'').trim()){ lens.dirty = true; return; } }), what = {subtree:true, childList:true, attributes:true, attributeOldValue:true, characterData:true};
  seen.observe($('menu'), what); seen.observe($('shelf'), what); for(const t of ['input','change','scroll']) document.addEventListener(t, () => { lens.dirty = true; }, true); }

/* ---- keys, for the few things that are typed ---- */
{ const box = document.createElement('div'); box.id = 'keys'; box.append(Object.assign(document.createElement('p'),{id:'keyText'}), Object.assign(document.createElement('div'),{id:'keyRows'})); $('menu').append(box);
  for(const k of [..."1234567890qwertyuiopasdfghjkl-zxcvbnm.'_"]){ const b = document.createElement('button'); b.className = 'alt'; b.textContent = k; b.onclick = () => typeKey(k); $('keyRows').append(b); } for(const [name,k,cls] of [['Space',' ','alt'],['Delete','\b','alt'],['Done','\n','']]){ const b = document.createElement('button'); b.className = cls+' wide'; b.textContent = name; b.onclick = () => typeKey(k); $('keyRows').append(b); } }
const allCaps = f => f.getAttribute('autocapitalize')==='characters';
function startType(f){ lens.type = f; document.body.classList.add('typing'); $('keyText').textContent = f.value || f.placeholder || '…'; $('keys').classList.toggle('caps', allCaps(f)); light(null); lens.dirty = true; }
function typeKey(k){
  const f = lens.type; if(!f) return; if(k==='\n') return endType(); let v = f.value; if(k==='\b') v = v.slice(0,-1); else if(f.maxLength<1 || v.length<f.maxLength) v += allCaps(f) || f.maxLength===30 && (!v || v.endsWith(' ')) || f.maxLength===18 && !v ? k.toUpperCase() : k;
  f.value = v; f.dispatchEvent(new Event('input',{bubbles:true})); $('keyText').textContent = f.value || f.placeholder || '…'; lens.dirty = true;
}
function endType(){ const f = lens.type; if(!f) return; lens.type = null; document.body.classList.remove('typing'); light(null); lens.dirty = true; f.dispatchEvent(new Event('change',{bubbles:true})); if(document.activeElement===f) f.blur(); }

/* ---- where you are meanwhile ---- on the first island, with the name of the game over the board; or where you stand in your world */
const PORCH = [.6,34,12.4];
function lensView(now){
  const T = title, g = floorAt(PORCH[0],PORCH[1]+3,PORCH[2]); updateHead(); view.x = PORCH[0]; view.y = (g>0 ? g : PORCH[1])+1.6; view.z = PORCH[2]; view.q.copy(headQ);
  T.t += T.dt; T.place = 'home'; T.fly = null; T.awake = performance.now(); player.pos.set(8,8,8); T.eye.set(view.x,view.y,view.z); T.q.copy(headQ); T.aim[0] = T.aim[1] = 0; stepIsles(T.dt); drawLens(now);
}
function lensPaused(now){ updateHead(); const e = eyeNow(); view.x = e.x; view.y = e.y; view.z = e.z; view.q.copy(headQ); drawLens(now); }
function drawLens(now){
  const M = scene.per = title.on ? 1 : perMetre(); scene.desk = null;
  const eye = new V3(view.x,view.y,view.z), useCtrl = aimController && gyroSeen, dir = useCtrl ? ctrlRay.clone().applyQuaternion(new Q().setFromAxisAngle(UP, player.yaw).multiply(ctrlBase).multiply(ctrlQ)) : new V3(0,0,-1).applyQuaternion(headQ), t = performance.now();
  // while the phone is still on its way into the viewer, the board comes along
  if(t-lens.since<12000){ const off = Math.abs(turnTo(yawOf(headQ), lens.yaw)); if(off<.9) lens.lost = 0; else if(!lens.lost) lens.lost = t; else if(t-lens.lost>500){ lens.lost = 0; if(title.on) facePorch(); else lens.yaw = yawOf(headQ); } }
  paintLens(t); const s = lensLook(eye, dir); scene.target = target = null; scene.bare = false; scene.laser = useCtrl ? eye.clone().add(new V3(.25,-.35,-.3).multiplyScalar(M).applyAxisAngle(UP, yawOf(headQ))) : null; scene.board = G.sight ? s.board : null; scene.end.copy(eye).addScaledVector(dir, s.dist*M); scene.hud = t<flashUntil; if(scene.hud) drawHud(); render(scene, now);
}
function lensPad(b, hit, ry, dt){                                        // true: the controller did something that only means something here
  if(hit(6) || hit(7)){ lensTap(); return true; } if(hit(0)){ lensCross(); return true; } if(hit(1)){ if(lens.type) endType(); else if(shelf.open) closeShelf(); else goBack(); return true; }
  if(hit(8) || hit(9)){ if(title.on || shelf.open || lens.type) lens.yaw = yawOf(headQ); else lensBack(); return true; } if(hit(11)) lens.yaw = yawOf(headQ);
  if(Math.abs(ry)<.5) lens.wait = 0; else if((lens.wait -= dt)<=0){ lens.wait = .3; lensRoll(Math.sign(ry)); } return false;
}
