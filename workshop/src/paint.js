/* ---------- painting a skin, right on the body ----------
   One finger on the body paints, beside it turns the figure; two fingers come closer. Every point of the skin knows where on the body it is: which points lie next to it,
   also around an edge, and which one lies on the other side, for painting both sides at once. */
const paint = {on:false, px:null, first:null, slim:0, of:'', tool:'pen', color:[217,74,60], over:false, both:true, apart:0, apartTo:0, zoom:1, high:0, undo:[], redo:[], stroke:null, changed:false, fingers:new Map(), hsv:[5/360,.72,.85], recent:[]};
const TOOLS = ['pen','fill','shade','pick','rub'];
HINGES.apart = HINGES.mate.slice(); const SPREAD = [[0,0,0],[0,5,0],[-4,1,0],[4,1,0],[-2.4,-4,0],[2.4,-4,0]];
/* the body as a list of points. For each: the box it is on, the side, the place of its middle */
const skinMap = slim => skinMap[slim] || (skinMap[slim] = (() => {
  const boxes = slim ? THIN_BOXES : MATE_BOXES, at = new Map(), where = new Map(), near = new Map(), other = new Map(), id = (n,f,p) => n+f+p.map(v => Math.round(v*4)).join();
  for(const box of boxes) for(const {rect:[u,v,w,h],face,corners:[a,b,,d]} of sidesOf(box)) for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const s = (i+.5)/w, t = (h-j-.5)/h, p = a.map((k,n) => k+(b[n]-k)*s+(d[n]-k)*t), n = (v+j)*64+u+i; at.set(n,{box,face,p}); where.set(id(box.name,face,p),n); }
  for(const box of boxes){ const mine = [...at].filter(([,q]) => q.box===box); for(const [n,q] of mine) near.set(n, mine.filter(([m,r]) => m!==n && Math.hypot(...r.p.map((v,i) => v-q.p[i]))<1.01).map(([m]) => m)); }
  for(const [n,q] of at){ const name = q.box.name.replace(/[LR](?=\+?$)/, c => c==='L' ? 'R' : 'L'), m = where.get(id(name, q.face<2 ? 1-q.face : q.face, [-q.p[0],q.p[1],q.p[2]])); if(m!==undefined) other.set(n,m); }
  return {boxes, sides:boxes.map(b => sidesOf(b,b.grow)), near, other};
})());
const armsOut = () => .16*(1-.875*paint.apart);                          // while it is painted the figure stands still, its arms a little away from the body
// the point of the skin under a finger: a line from the eye is turned back into the space of every part of the body
function pointUnder(cx, cy, over=paint.over){
  const m = title.model, v = title, tx = Math.tan(v.fov/2*RAD)*innerWidth/innerHeight, ty = Math.tan(v.fov/2*RAD), ray = new V3((cx/innerWidth*2-1-v.slide[0])*tx, (1-cy/innerHeight*2-v.slide[1])*ty, -1).applyQuaternion(v.q), S = MATE_SIZE*(m.size||1)/16, c = Math.cos(m.body), s = Math.sin(m.body);
  const back = (x,y,z) => [c*x-s*z, y, s*x+c*z], o = back(v.eye.x-m.x, v.eye.y-m.y, v.eye.z-m.z), d = back(ray.x,ray.y,ray.z), map = skinMap(paint.slim); let best = null;
  map.boxes.forEach((b,i) => { if(!!b.grow!==over) return; const j = b.joint, r = j===2 ? -armsOut() : j===3 ? armsOut() : j===4 ? -.05 : j===5 ? .05 : 0, C = Math.cos(r), D = Math.sin(r), h = HINGES.apart.subarray(j*3,j*3+3);
    const un = ([x,y,z]) => [C*x+D*y, C*y-D*x, z], p = un(o.map((q,k) => q/S-h[k])), w = un(d.map(q => q/S)), g = b.grow||0; let t0 = -1e9, t1 = 1e9, face = -1;
    for(let k=0;k<3;k++){ const lo = b.at[k]-g, hi = b.at[k]+b.size[k]+g; if(Math.abs(w[k])<1e-9){ if(p[k]<lo || p[k]>hi) return; continue; } let u = (lo-p[k])/w[k], q = (hi-p[k])/w[k], f = k*2; if(u>q){ [u,q] = [q,u]; f++; } if(u>t0){ t0 = u; face = f; } t1 = Math.min(t1,q); }
    if(t0>t1 || t0<0 || best && t0>=best.t) return; const side = map.sides[i].find(q => q.face===face), [A,B,,F] = side.corners, hit = p.map((q,k) => q+w[k]*t0), along = (to) => { let n = 0, l = 0; for(let k=0;k<3;k++){ n += (hit[k]-A[k])*(to[k]-A[k]); l += (to[k]-A[k])**2; } return n/l; }, [U,V,W,H2] = side.rect;
    best = {t:t0, n:(V+H2-1-Math.max(0,Math.min(H2-1,Math.floor(along(F)*H2))))*64+U+Math.max(0,Math.min(W-1,Math.floor(along(B)*W)))}; });
  return best ? best.n : -1;
}
/* While you paint, every point is a small field with a fine edge, and the empty ones of the upper layer show as a net: so you see where the points are. */
const FIELD = 8, NET = [150,205,240]; let shownPx = null;
function field(n, out, at, row){                                         // one point as 8 x 8, written to a place in a picture
  const {px} = paint, o = n*4, on = px[o+3]>127, net = !on && (paint.slim ? USED_THIN : USED)[n]===2; for(let y=0;y<FIELD;y++) for(let x=0;x<FIELD;x++){ const q = (at+y*row+x)*4, edge = !x || !y; if(on){ for(let c=0;c<3;c++) out[q+c] = edge ? px[o+c]*.84+(px[o]+px[o+1]+px[o+2]<150 ? 26 : 0) : px[o+c]; out[q+3] = 255; } else { for(let c=0;c<3;c++) out[q+c] = NET[c]; out[q+3] = net && edge ? 255 : 0; } }
}
function dabTexture(){
  const W = 64*FIELD, t = G.skins.paint, all = !t || !shownPx, list = []; if(!all) for(let n=0;n<4096;n++){ const o = n*4; if(shownPx[o]!==paint.px[o] || shownPx[o+1]!==paint.px[o+1] || shownPx[o+2]!==paint.px[o+2] || shownPx[o+3]!==paint.px[o+3]) list.push(n); } shownPx = paint.px.slice();
  if(all || list.length>160){ const out = new Uint8Array(W*W*4); for(let n=0;n<4096;n++) field(n, out, (n>>6)*FIELD*W+(n&63)*FIELD, W); if(t) gl.deleteTexture(t.tex); G.skins.paint = {tex:skinTexture({w:W, h:W, px:out}), high:64}; return; }
  gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D,t.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT,1); const out = new Uint8Array(FIELD*FIELD*4); for(const n of list){ field(n, out, 0, FIELD); gl.texSubImage2D(gl.TEXTURE_2D,0,(n&63)*FIELD,(n>>6)*FIELD,FIELD,FIELD,gl.RGBA,gl.UNSIGNED_BYTE,out); }
}
function dab(n){                                                         // one point, with the tool in hand
  const {px,stroke} = paint, one = n => { if(n===undefined || stroke.seen.has(n)) return; stroke.seen.add(n); const o = n*4, over = USED[n]===2; let c = paint.color;
    if(paint.tool==='rub') c = over ? null : [...paint.first.subarray(o,o+3)]; else if(paint.tool==='shade'){ if(!px[o+3]) return; const k = .90+Math.random()*.2; c = [0,1,2].map(i => Math.max(0,Math.min(255,Math.round(px[o+i]*k+(k-1)*18)))); }
    if(c ? px[o+3] && px[o]===c[0] && px[o+1]===c[1] && px[o+2]===c[2] : !px[o+3]) return; if(c){ px[o] = c[0]; px[o+1] = c[1]; px[o+2] = c[2]; px[o+3] = 255; } else px[o] = px[o+1] = px[o+2] = px[o+3] = 0; stroke.changed = true; };
  one(n); if(paint.both) one(skinMap(paint.slim).other.get(n));
}
function pour(n){                                                        // everything of the same colour that hangs together, around the edges too
  const {near} = skinMap(paint.slim), {px} = paint, was = px.slice(n*4,n*4+4), same = m => [0,1,2,3].every(i => px[m*4+i]===was[i]), found = new Set([n]), todo = [n]; while(todo.length) for(const m of near.get(todo.pop())||[]) if(!found.has(m) && same(m)){ found.add(m); todo.push(m); } for(const m of found) dab(m);
}
const hexOf = c => '#'+c.map(v => v.toString(16).padStart(2,'0')).join('');
function takeColor(c, fromBox){ paint.color = c.slice(0,3); if(!fromBox) paint.hsv = toHSV(paint.color, paint.hsv[0]); showColor(); }
function toHSV([r,g,b], keep=0){ r /= 255; g /= 255; b /= 255; const m = Math.max(r,g,b), d = m-Math.min(r,g,b), h = !d ? keep : m===r ? ((g-b)/d+6)%6/6 : m===g ? ((b-r)/d+2)/6 : ((r-g)/d+4)/6; return [h, m ? d/m : 0, m]; }
const fromHSV = ([h,s,v]) => [5,3,1].map(n => { const k = (n+h*6)%6; return Math.round((v-v*s*Math.max(0,Math.min(k,4-k,1)))*255); });
function startStroke(){ paint.stroke = {seen:new Set(), changed:false, was:paint.px.slice()}; }
function endStroke(){
  const s = paint.stroke; paint.stroke = null; if(!s || !s.changed) return; paint.undo.push(s.was); if(paint.undo.length>60) paint.undo.shift(); paint.redo.length = 0; paint.changed = true; showPaint();
  if(paint.tool!=='rub' && paint.tool!=='shade'){ const h = hexOf(paint.color); paint.recent = [h,...paint.recent.filter(v => v!==h)].slice(0,8); drawSwatches(); }
}
function undoPaint(way){ const from = way<0 ? paint.undo : paint.redo, to = way<0 ? paint.redo : paint.undo; if(!from.length) return; to.push(paint.px); paint.px = from.pop(); paint.changed = true; dabTexture(); showPaint(); }

/* ---- fingers ---- */
function paintDown(e){
  const f = paint.fingers; f.set(e.pointerId, {x:e.clientX, y:e.clientY}); if(f.size===2){ if(paint.stroke){ if(paint.stroke.seen.size<4){ paint.px = paint.stroke.was; dabTexture(); } else endStroke(); paint.stroke = null; } const [a,b] = [...f.values()]; paint.pinch = {d:Math.hypot(a.x-b.x,a.y-b.y), y:(a.y+b.y)/2, zoom:paint.zoom, high:paint.high}; return; } if(f.size>2) return;
  const n = pointUnder(e.clientX, e.clientY); paint.lead = e.pointerId; if(n<0){ paint.turning = true; return; } paint.turning = false;
  if(paint.tool==='pick'){ let m = n; if(paint.over && !paint.px[n*4+3]) m = Math.max(0,pointUnder(e.clientX, e.clientY, false)); if(paint.px[m*4+3]){ takeColor([...paint.px.subarray(m*4,m*4+3)]); paint.tool = 'pen'; showPaint(); } paint.turning = null; return; }
  startStroke(); if(paint.tool==='fill'){ pour(n); dabTexture(); endStroke(); paint.turning = null; return; } dab(n); dabTexture();
}
function paintMove(e){
  const f = paint.fingers, p = f.get(e.pointerId); if(!p) return; const x0 = p.x, y0 = p.y; p.x = e.clientX; p.y = e.clientY;
  if(f.size===2 && paint.pinch){ const [a,b] = [...f.values()], q = paint.pinch; paint.zoom = Math.max(1,Math.min(5,q.zoom*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(30,q.d))); title.spinTo += (e.clientX-x0)*.006; paint.high = Math.max(-.9,Math.min(.95,q.high+((a.y+b.y)/2-q.y)/innerHeight*3.4/paint.zoom)); return; }
  if(e.pointerId!==paint.lead) return; if(paint.turning){ title.spinTo += (e.clientX-x0)*.011; if(paint.zoom>1.05) paint.high = Math.max(-.9,Math.min(.95,paint.high+(e.clientY-y0)/innerHeight*3.2/paint.zoom)); return; }
  if(!paint.stroke) return; const n = Math.max(1,Math.ceil(Math.hypot(e.clientX-x0,e.clientY-y0)/4)); for(let i=1;i<=n;i++){ const q = pointUnder(x0+(e.clientX-x0)*i/n, y0+(e.clientY-y0)*i/n); if(q>=0) dab(q); } dabTexture();
}
function paintUp(e){ if(!paint.fingers.delete(e.pointerId)) return; if(e.pointerId===paint.lead || !paint.fingers.size){ endStroke(); paint.turning = null; } paint.pinch = null; }

/* ---- opening and keeping ---- */
function startPaint(){
  const s = nowSkin(), at = wardrobe.at, base = s ? s.px : art.skins[myLook()[0]].px; Object.assign(paint, {on:true, of:s ? s.id : '', px:base.slice(), first:base.slice(), slim:s ? s.slim : 0, undo:[], redo:[], changed:false, zoom:1, high:0, apartTo:0, over:false, tool:'pen', stroke:null}); paint.fingers.clear();
  shownPx = null; dabTexture(); if(!paint.recent.length){ const seen = new Map(); for(let i=0;i<4096;i++) if(paint.px[i*4+3]){ const h = hexOf([...paint.px.subarray(i*4,i*4+3)]); seen.set(h,(seen.get(h)||0)+1); } paint.recent = [...seen].sort((a,b) => b[1]-a[1]).slice(0,8).map(q => q[0]); } drawSwatches(); showPaint(); showColor();
}
async function endPaint(){                                               // what you painted is always kept: in your skin, or as a new one when you started from somebody else's
  if(!paint.on) return; endStroke(); paint.on = false; paint.fingers.clear(); paint.zoom = 1; paint.high = 0; paint.apartTo = 0; if(!paint.changed) return; const s = paint.of && ownSkin(paint.of); let ok = true; if(s){ ok = await changeSkin(s, paint.px, paint.slim); wear(s.id); } else await addSkin(paint.px.slice(), paint.slim); drawWardrobe(); tell(ok ? 'Your skin is saved' : 'This browser has no room left for the skin', 1800);
}
