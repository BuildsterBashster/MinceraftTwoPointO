/* ---------- what stands on the islands ----------
   Everything here is made of loose blocks (cubes.js) and drawn anew for every picture. k says how far a thing is there: on its way in the blocks fly together, on its
   way out they fly apart. */
const T1 = new Q(), T2 = new Q(), T3 = new Q(), V1 = new V3(), rndOf = (i,n) => { const v = Math.sin(i*127.1+n*311.7)*43758.5453; return v-Math.floor(v); }, turnY = (q,a) => q.set(0,Math.sin(a/2),0,Math.cos(a/2)), turnZ = (q,a) => q.set(0,0,Math.sin(a/2),Math.cos(a/2)), turnX = (q,a) => q.set(Math.sin(a/2),0,0,Math.cos(a/2));
// a frame of its own for a thing: where its middle is, how it is turned and how big it is. put places a block in it
const frameOf = (x,y,z,q,size=1) => { const f = {x,y,z,q:q.clone(),size}; f.put = (kind, a,b,c, w,h,d, turn, light, tint) => { V1.set(a*size,b*size,c*size).applyQuaternion(f.q); if(turn) T3.copy(f.q).multiply(turn); else T3.copy(f.q); cube(kind, x+V1.x, y+V1.y, z+V1.z, w*size, h*size, d*size, T3, light, tint); }; return f; };
const facing = (name, tilt=0) => new Q().setYXZ(tilt, PLACES[name].turn, 0);

/* ---- the name of the game ---- */
const GLYPHS = {C:'ehggghe',A:'ehhvhhh',R:'uhhukih',D:'uhhhhhu',B:'uhhuhhu',O:'ehhhhhe',L:'ggggggv',K:'hikokih',S:'fgge11u',V:'hhhhha4','?':'eh12404'}, OF_BLOCKS = [1,6,8,54,12,52,0,22,46];
const glyph = ch => { const out = []; [...GLYPHS[ch]].forEach((r,y) => { const b = parseInt(r,32); for(let x=0;x<5;x++) if(b>>(4-x)&1) out.push([x,6-y]); }); return out; };
const LOGO = ['CARDBOARD','BLOCKS VR'].flatMap((line,row) => [...line].flatMap((ch,i) => GLYPHS[ch] ? glyph(ch).map(([x,y]) => ({x:i*6+x-26, y:y+(row ? -7 : 1), kind:row ? OF_BLOCKS[i] : 'card'})) : []));
LOGO.forEach((c,i) => Object.assign(c, {a:rndOf(i,1), b:rndOf(i,2), c:rndOf(i,3), late:(c.x+27)/54*.42+rndOf(i,4)*.12+(c.y<0 ? .06 : 0), axis:new V3(rndOf(i,5)-.5,rndOf(i,6)-.5,rndOf(i,7)-.5).normalize()}));
const INK2 = [.045,.085,.14]; let sign = null, dents = [];                                             // where the name hangs, and where it was poked
function lookHome(){ dents = []; }
function logoFrame(){
  const D = 12, v = viewOf('home'), s = (wideScreen() ? .72 : .92)*v.fx*v.tx*D*2/54, high = 15*s/(v.ty*D), at = .95-high/2; if(menu.page!=='home' && sign) return sign;
  const f = new V3(0,0,-1).applyQuaternion(v.q), up = new V3(0,1,0).applyQuaternion(v.q), c = v.eye.clone().addScaledVector(f,D).addScaledVector(up,(at-v.slide[1])*v.ty*D); return sign = frameOf(c.x, c.y, c.z, v.q, s);
}
function showLogo(k, t){
  const F = logoFrame(), turn = t%11-.8, leaving = title.place!=='home' && title.place!=='all'; dents = dents.filter(d => t-d.t<2.4);
  for(const c of LOGO){
    const e = clamp01((k-c.late*.62)/.6); if(e<=0) continue; const b = leaving ? soft(e) : bounce(e), far = 1-b, way = Math.min(1,1-e); let x = c.x+far*(c.a-.42)*46, y = c.y+far*(10+c.b*26)*(c.c<.25 ? -1 : 1), z = far*(c.c*34-4)+Math.sin(t*1.5+c.x*.22+c.y*.12)*.13, spin = 0, size = Math.min(1,e*3.2);
    const flip = clamp01((turn-(c.x+27)*.017)/.62); if(k>=1 && flip>0 && flip<1){ spin = soft(flip)*Math.PI; z += Math.sin(flip*Math.PI)*1.3; }                 // now and then a wave runs through it
    for(const d of dents){ const r = Math.hypot(c.x-d.x,c.y-d.y), q = clamp01((t-d.t-r*.032)/.75), w = Math.exp(-r*.13); if(q>0 && q<1){ z += Math.sin(q*Math.PI)*4.2*w*(1-q*.4); spin += soft(q)*Math.PI*2*(r<9 ? 1 : 0); } }
    if(way>0) T1.setFromAxisAngle(c.axis, way*(5+c.b*7)); else turnY(T1,spin); F.put(c.kind, x,y,z, size,size,size, T1, 1, PLAIN); if(e>=1) F.put('smooth', x,y-.12,z-.66, 1.7,1.7,.2, null, .9, INK2);      // a dark edge all round, so that it stands out from whatever is behind it
  }
}
function pokeLogo(nx, ny){                                               // a finger on the name: where exactly
  if(!sign || title.show.logo<1) return false; const f = sign, d = new V3((nx-title.slide[0])*Math.tan(title.fov/2*RAD)*innerWidth/innerHeight, (ny-title.slide[1])*Math.tan(title.fov/2*RAD), -1).applyQuaternion(title.q), n = new V3(0,0,1).applyQuaternion(f.q), o = title.eye.clone().sub(new V3(f.x,f.y,f.z)), t = -o.dot(n)/d.dot(n); if(!(t>0)) return false;
  const p = o.addScaledVector(d,t).applyQuaternion(f.q.clone().invert()).divideScalar(f.size); if(Math.abs(p.x)>29 || Math.abs(p.y)>9) return false; dents.push({x:p.x, y:p.y, t:title.t}); buzz(); return true;
}

/* ---- the ring that leads into your world ---- */
function showRing(k, t){
  const [gx,gz,gy] = E.ISLES.gate, L = title.launch, go = L ? L.t : 0, a0 = t*.22+go*go*5, F = frameOf(gx,gy+6.1,gz,new Q()), e = soft(k), R = 5.1*(1+.04*Math.sin(t*1.3))+(1-e)*7; const N = 24;
  for(let i=0;i<N;i++){ const a = a0+i/N*Math.PI*2, q = clamp01(k*1.7-i/N*.7), b = bounce(q); if(q<=0) continue; turnZ(T1,a+(1-b)*6); F.put(i%4 ? i&1 ? 8 : 40 : 54, Math.cos(a)*R, Math.sin(a)*R+(1-b)*9, (1-b)*14*(rndOf(i,2)-.3), (i%4 ? 1.12 : 1.42)*b, (i%4 ? 1.12 : 1.42)*b, (i%4 ? 1.1 : 1.35)*b, T1, 1, PLAIN); }
  for(let i=0;i<14;i++){ const a = -a0*1.8+i/14*Math.PI*2, q = clamp01(k*1.6-.5); if(q<=0) continue; turnZ(T1,a*2); F.put('card', Math.cos(a)*(R-1.35), Math.sin(a)*(R-1.35), .3*Math.sin(a*3+t*2), .42*q,.42*q,.42*q, T1, 1, PLAIN); }
  const S = 90; for(let i=0;i<S;i++){                                    // a whirl of cloud inside
    const u = (rndOf(i,1)+t*(.10+.05*rndOf(i,2))+go*.9)%1, r = (R-.9)*(1-u)**.8, a = rndOf(i,3)*Math.PI*2+u*5.5+t*.35, s = (.32+.75*rndOf(i,4))*(1-u*.7)*Math.min(1,u*6)*e; if(s<.02) continue; const w = .72+.28*u; turnZ(T1,a); T1.multiply(turnY(T2,i+t)); F.put('smooth', Math.cos(a)*r, Math.sin(a)*r, -.4-u*2.4, s,s,s*.6, T1, 1.25, [w,w+.10*(1-w),1.04]); }
}
/* off you go: you turn around, run up, and jump through. The camera comes after, and in the white of the cloud your world is put in place */
function flyIn(L, dt){
  L.t += dt; const m = title.me, [gx,gz,gy] = E.ISLES.gate, run = L.t-L.wait; m.wait = 0; if(run>0){ if(m.do!=='run'){ m.do = 'run'; m.at = title.t; m.swing = 1; m.low = 0; L.from = [m.x,m.z]; m.y = gy; } const k = clamp01(run/.62), x = L.from[0]+(gx-L.from[0])*k, z = L.from[1]+(gz+.4-L.from[1])*k; m.body = m.yaw = Math.atan2(-(gx-L.from[0]),-(gz+.4-L.from[1])); m.stride += dt*20*1.05; m.x = x; m.z = z; m.leap = k>.45 ? Math.sin((k-.45)/.55*Math.PI*.5)*4.4 : 0; if(k>=1) m.gone = true; }
  L.dive = clamp01((run-.34)/.62); const land = () => { if(!L.done){ L.done = true; L.land(); } }; if(run>.62 && !L.white){ L.white = true; fogUp(); setTimeout(land, 2500); } if(run>1.02) land();
}

/* ---- the workbench: a small copy of a world, seen from above ----
   The background workers look at a real piece of it, one spot in every eight blocks, and the columns rise as their answers come in. */
const MINI = 46, mini = {key:'', cells:new Map(), wait:[], id:0, spin:0};
function surveyWorld(w, x, z, changed){                                  // changed: what was built there
  const k = [w.type,w.seed,w.gen,Math.round(x/64),Math.round(z/64),changed ? changed.size : 0].join(); if(k===mini.key) return; mini.key = k; mini.id++; const cx = Math.floor(x/CS), cz = Math.floor(z/CS), n = MINI/4+1|0; mini.wait = []; mini.of = {w, cx, cz, changed}; for(let a=-n;a<=n;a++) for(let b=-n;b<=n;b++) if(Math.hypot(a+.5,b+.5)<MINI/4+.8) mini.wait.push([cx+a,cz+b,a*a+b*b]); mini.wait.sort((p,q) => q[2]-p[2]);
}
function askSurvey(w){ const [cx,cz] = mini.wait.pop(), {w:o,changed} = mini.of, list = []; if(changed) for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){ const m = changed.get(ck(cx+a,cz+b)); if(m) for(const [k,id] of m) list.push([...k.split(',').map(Number),id]); } w.load++; w.postMessage({survey:mini.id, cx, cz, seed:o.seed, gen:o.gen, flat:o.type==='flat', edits:list}); }
function surveyed(r){ if(r.survey!==mini.id) return; const {cx,cz} = mini.of; for(let i=0;i<4;i++){ const x = (r.cx-cx)*2+(i&1), z = (r.cz-cz)*2+(i>>1), key2 = x*100+z, was = mini.cells.get(key2), to = [r.s[i*2+1], r.s[i*2]]; if(was){ was.from = heightOf(was,title.t); was.h = to[0]; was.id = to[1]; was.at = title.t; } else mini.cells.set(key2, {x, z, from:-6, h:to[0], id:to[1], at:title.t}); } }
const heightOf = (c, t) => { const e = clamp01((t-c.at)/.6); return c.from+(c.h-c.from)*bounce(e); };
const tones2 = new Map(); let tonesOf2 = null;
function toneOf(id){ if(tonesOf2!==art){ tones2.clear(); tonesOf2 = art; } let c = tones2.get(id); if(!c){ const top = E.TOP[id], {data,size} = id===WATER ? art.water : top>68 ? art.more : art.blocks, l = id===WATER ? 0 : (top>68 ? top-69 : top)*size*size*4, s = [0,0,0]; let n = 0; for(let i=0;i<size*size*4;i+=20){ s[0] += data[l+i]; s[1] += data[l+i+1]; s[2] += data[l+i+2]; n++; } c = s.map(v => Math.min(1.1,v/n/240)); if(id===WATER) c = [.20,.55,.92]; tones2.set(id,c); } return c; }
function showMap(k, t, dt){
  const [mx,mz,my] = E.ISLES.map; mini.spin += dt*.12; const F = frameOf(mx, my+3.6+.12*Math.sin(t*.9), mz, turnY(new Q(),mini.spin), .30*soft(k)), UPH = .115;
  for(const c of mini.cells.values()){ const r = Math.hypot(c.x+.5,c.z+.5); if(r>MINI/2) continue; const wave = clamp01(k*2.2-r/MINI*2.2); if(wave<=0) continue; const h = Math.max(.25,(heightOf(c,t)-14)*UPH)*bounce(wave), tone = toneOf(c.id), wet = c.id===WATER, thick = Math.min(h,wet ? .12 : .42), low = r>MINI/2-1.5 ? 1.1 : .4;
    F.put('plain', c.x+.5, h-thick/2, c.z+.5, 1,thick,1, null, 1, tone); if(!wet || r>MINI/2-1.5) F.put('plain', c.x+.5, (h-thick-low)/2, c.z+.5, .995,h-thick+low,.995, null, .92, wet ? [.16,.44,.80] : [.60,.44,.31]); }
  for(let i=0;i<10;i++){ const a = t*.35+i*.628, q = 15.5+Math.sin(i*2.4)*1.5; turnY(T1,a*3); F.put('smooth', Math.cos(a)*q*1.35, 5.5+Math.sin(t*.7+i*1.9)*.8, Math.sin(a)*q*1.35, 2.6+rndOf(i,1)*2,.55,1.5+rndOf(i,2), turnY(T1,-a), 1.1, PLAIN); }       // small clouds go around it
}

/* ---- the canvas: statues that put themselves together ---- */
const OWN_STATUES = [
  () => { const out = []; for(let y=0;y<11;y++) for(let x=-6;x<=6;x++) for(let z=-2;z<=2;z++){ const a = x/5.4, b = (y-4.6)/5.2, q = a*a+b*b-.42; if(q*q*q-a*a*b*b*b*1.1+z*z*.022<.0) out.push([x,y,z, z===2&&x<-1&&y>6&&y<9 ? 12 : 25]); } return out; },
  () => { const out = [], ball = (cx,cy,cz,rx,ry,rz,id) => { for(let y=0;y<14;y++) for(let x=-7;x<=7;x++) for(let z=-7;z<=7;z++) if(((x-cx)/rx)**2+((y-cy)/ry)**2+((z-cz)/rz)**2<=1) out.push([x,y,z,id]); }; ball(0,3,-1,3.6,3.2,5,8); ball(0,8,1.6,2.6,2.6,2.6,8); out.push([-1,8,5,22],[0,8,5,22],[1,8,5,22],[0,8,6,22],[-2,9,4,3],[2,9,4,3],[0,5,-6,8],[0,6,-7,8]); return out; },
  () => { const out = []; for(let y=0;y<10;y++) for(let x=-5;x<=5;x++) for(let z=-5;z<=5;z++){ const a = Math.max(Math.abs(x),Math.abs(z)), tower = Math.abs(x)>3&&Math.abs(z)>3; if(tower ? y<8||y===8&&(x+z&1) : a===4&&(y<5||y===5&&(x+z&1))&&!(z===4&&Math.abs(x)<2&&y<3)) out.push([x,y,z,tower&&y===7 ? 6 : y<1 ? 37 : 3]); } out.push([0,0,0,8],[0,1,0,8]); for(const [x,z] of [[-5,-5],[5,-5],[-5,5],[5,5]]) out.push([x,9,z,25]); return out; }
];
const works = {list:null, at:0, now:null, since:0}, STATUE_MOST = 900;
function nextStatue(t){
  const shelfed = readShelf(), from = shelfed.length ? shelfed : OWN_STATUES, one = from[works.at++%from.length]; let all = typeof one==='function' ? one() : unpackStatue(one.d).filter(q => q[3] && E.FORM[q[3]]); if(!all.length) all = OWN_STATUES[0]();
  const full = new Set(all.filter(q => E.FORM[q[3]]===1).map(q => q.slice(0,3).join())), open = q => [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].some(d => !full.has([q[0]+d[0],q[1]+d[1],q[2]+d[2]].join())); all = [...new Map(all.map(q => [q.slice(0,3).join(),q])).values()].filter(open); while(all.length>STATUE_MOST) all = all.filter((_,i) => i%Math.ceil(all.length/STATUE_MOST)!==0 || all.length<=STATUE_MOST);
  let lo = [1e9,1e9,1e9], hi = [-1e9,-1e9,-1e9]; for(const q of all) for(let i=0;i<3;i++){ lo[i] = Math.min(lo[i],q[i]); hi[i] = Math.max(hi[i],q[i]); } const big = Math.max(hi[0]-lo[0],hi[2]-lo[2],(hi[1]-lo[1])*1.05)+1, mid = [(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2];
  all.sort((a,b) => a[1]-b[1] || Math.hypot(a[0]-mid[0],a[2]-mid[2])-Math.hypot(b[0]-mid[0],b[2]-mid[2])); works.now = {size:Math.min(.85,8.6/big), long:Math.min(2.6,.8+all.length*.004), name:one.name||'', all:all.map(([x,y,z,id],i) => ({x:x-mid[0],y:y-mid[1]+.5,z:z-mid[2],id,late:i/all.length,a:rndOf(i,1)*6.28,b:rndOf(i,2),axis:new V3(rndOf(i,3)-.5,rndOf(i,4)-.5,rndOf(i,5)-.5).normalize(), boxes:isBit(id) ? E.shape(id,() => 0) : null}))}; works.since = t;
}
function showStatue(k, t){
  if(!works.now || t-works.since>works.now.long+6.6) nextStatue(t); const [sx,sz,sy] = E.ISLES.work, w = works.now, s = t-works.since, off = clamp01((s-w.long-5.6)/.9), F = frameOf(sx, sy+.02, sz, turnY(new Q(),PLACES.work.turn+Math.sin(t*.42)*.75), w.size); for(const c of w.all){
    const e = Math.min(clamp01((s-c.late*w.long)/.65), clamp01(k*2-c.late)); if(e<=0) continue; const b = bounce(e), far = 1-b, r = far*(9+c.b*7), o = off*off*(14+c.b*16), a = c.a+far*3+off*2, x = c.x+Math.cos(a)*(r+o), z = c.z+Math.sin(a)*(r+o), y = c.y+far*(8+c.b*6)+off*(c.b*14+c.y*.8), size = Math.min(1,e*4)*(1-off); if(size<=.01) continue; if(e<1 || off>0) T1.setFromAxisAngle(c.axis,(1-e)*8+off*7); else T1.set(0,0,0,1);
    if(c.boxes) for(const [x0,y0,z0,x1,y1,z1] of c.boxes) F.put(E.stuffOf(c.id), x+(x0+x1)/32-.5, y+(y0+y1)/32-.5, z+(z0+z1)/32-.5, (x1-x0)/16*size,(y1-y0)/16*size,(z1-z0)/16*size, T1); else F.put(c.id, x,y,z, size,size,size, T1); }
}

/* ---- the fire, and friends around it ---- */
const pals = [];
function campers(k){
  const [fx,fz,fy] = E.ISLES.fire; if(!pals.length) for(const o of [{skin:'mate1',x:fx-4.5,y:fy+1,z:fz+.5,body:-Math.PI/2,low:1},{skin:'mate4',x:fx+.6,y:fy+1,z:fz-4.4,body:Math.PI,low:1},{skin:'mate2',x:fx-3.1,y:fy,z:fz-3.2,body:Math.PI*1.2,do:'dance',style:0},{skin:'mate6',x:fx+3.4,y:fy,z:fz-2.9,body:Math.PI*.85,do:'dance',style:1}]) pals.push(newGuy({yaw:o.body,...o}));
  for(const p of pals){ if(p.low){ const look = Math.sin(title.t*.5+p.own)*.5; p.yaw = p.body+look; p.tip = Math.sin(title.t*.8+p.own)*.12; } else if(!p.do || title.t-p.at>6){ p.style = Math.random()*4|0; doing(p,'dance'); p.yaw = p.body; } standing(p); }
}
function showFire(k, t){ const [fx,fz,fy] = E.ISLES.fire; for(let i=0;i<90;i++){ const u = (rndOf(i,1)+t*(.55+.35*rndOf(i,2)))%1, a = rndOf(i,3)*6.28+t*1.2, r = (1-u)*.95*rndOf(i,4)**.6+u*.2, s = .40*(1-u)**.7*(.4+.8*rndOf(i,5))*k; T1.setFromAxisAngle(LOGO[i].axis, t*3+i); cube('smooth', fx+.5+Math.cos(a)*r, fy+.05+u*2.6*(1.25-rndOf(i,4)*.6), fz+.5+Math.sin(a)*r, s,s,s, T1, 1.7, u<.25 ? [1,.92,.45] : u<.55 ? [1,.62,.16] : u<.8 ? [.95,.30,.08] : [.32,.28,.28]); } }

/* ---- the machine: three wheels that turn each other ---- */
function showGears(k, t){
  const [gx,gz,gy] = E.ISLES.gear, F = frameOf(gx,gy+6.6,gz,facing('gear'),1.12), w = t*.45+soft(k)*2, wheels = [[-2.3,-.3,14,53],[2.6,2.9,10,8],[2.0,-3.6,8,54]], M = .5; wheels.forEach(([x,y,n,kind],g) => { const R = n*M/2, q = bounce(clamp01(k*1.8-g*.35)); if(q<=0) return; let a = w; if(g){ const [x0,y0,n0] = wheels[0], th = Math.atan2(y-y0,x-x0); a = -w*n0/n+th+Math.PI-(.5-th*n0/(2*Math.PI))*2*Math.PI/n; }
    const at = (r,b,ww,hh,dd,kind2,z=0) => { turnZ(T1,b); F.put(kind2, x+Math.cos(b)*r*q, y+Math.sin(b)*r*q+(1-q)*10, z, ww*q,hh*q,dd*q, T1); }; for(let i=0;i<n;i++){ const b = a+i/n*Math.PI*2; at(R+.02, b, .62,.62,.86, kind); at(R-.42, b+Math.PI/n, .5,Math.PI*2*(R-.42)/n*1.06,1.0, kind); } for(let i=0;i<4;i++) at((R-.5)/2, a+i*Math.PI/2, R-.5,.42,.62, 'plain'); at(0,a,1.0,1.0,1.3,kind); });
}

/* ---- the controller: it moves like the one in your hand ---- */
const model = {base:null, q:new Q(), press:{}};
function showPad(k, t, dt){
  const [gx,gz,gy] = E.ISLES.gear, p = padNow, b = p ? p.buttons : [], ax = p ? p.axes : [0,0,0,0], q = facing('pad'); let own = new Q();
  if(gyroSeen){ if(!model.base || b[17] && !model.was) model.base = turnY(new Q(),-yawOf(ctrlQ)); own = model.base.clone().multiply(ctrlQ); } else { model.base = null; own.setYXZ(Math.sin(t*.8)*.16, Math.sin(t*.55)*.4, Math.sin(t*.7)*.1); } model.was = b[17]; model.q.slerp(own, 1-Math.exp(-dt*22)); q.multiply(turnX(T1,.72)).multiply(model.q);
  const e = bounce(k), F = frameOf(gx,gy+6.6+(1-e)*8,gz,q,1.25*e), S = [.93,.94,.97], D = [.17,.19,.25], on = i => { const v = model.press[i]||0, w = v+((b[i] ? 1 : 0)-v)*Math.min(1,dt*24); return model.press[i] = w; }, glow = (c, w) => c.map(v => v*(1+w*.9)+w*.12), box = (x,y,z,w,h,d,tint,turn,kind='plain',light=1) => F.put(kind,x,y,z,w,h,d,turn,light,tint);
  box(0,0,-.1, 5.2,.86,2.5, S); for(const s of [-1,1]){ box(s*2.45,.02,-.15, 2.2,.98,2.75, S, turnY(T1,-s*.16)); T1.setYXZ(-.10,s*.20,0); box(s*2.92,-.14,1.35, 1.32,.94,1.9, S, T1); T1.setYXZ(-.34,s*.26,0); box(s*3.12,-.38,2.35, 1.18,.86,1.1, S.map(v => v*.97), T1); box(s*2.35,.30,-1.62, 1.5,.36,.5, D.map(v => v+.06), null, 'plain'); const l = on(s<0 ? 4 : 5); box(s*2.35,.34-.10*l,-1.72, 1.42,.34,.55, glow([.72,.75,.82],l)); const r = on(s<0 ? 6 : 7); turnX(T1,-.5*r); box(s*2.35,-.24-.10*r,-1.92+.10*r, 1.25,.66,.62, glow([.42,.45,.53],r), T1); }
  box(0,-.02,1.0, 2.7,.94,1.25, D); { const c = on(17), team = TEAM[net.on ? net.c : 1].rgb; box(0,.47-.07*c,-.45, 2.15,.13,1.35, glow([.97,.98,1],c*.5)); for(const s of [-1,1]) box(s*1.13,.455,-.45, .09,.14,1.36, team.map(v => v*(1.1+.25*Math.sin(t*2.4))), null, 'smooth', 1.5); }
  for(const [i,x,z] of [[12,0,-.46],[13,0,.46],[14,-.46,0],[15,.46,0]]){ const c = on(i); box(-2.42+x,.55-.09*c,-.35+z, .44,.2,.44, glow(D.map(v => v+.10),c)); } for(const [i,x,z,c] of [[0,0,.54,[.36,.62,.98]],[1,.54,0,[.98,.36,.36]],[2,-.54,0,[.98,.52,.80]],[3,0,-.54,[.30,.86,.62]]]){ const w = on(i); box(2.42+x,.56-.10*w,-.35+z, .46,.24,.46, glow(c,w), null, 'plain', 1+w*.6); }
  for(const [i,s,a,c] of [[10,-1,0,1],[11,1,2,3]]){ const w = on(i), tx = (ax[c]||0)*.42, tz = -(ax[a]||0)*.42, q2 = new Q().setYXZ(tx,0,tz), up = new V3(0,.34-.08*w,0).applyQuaternion(q2); box(s*1.12,.47,.98, 1.02,.14,1.02, D.map(v => v*.7)); box(s*1.12+up.x*.5,.47+up.y*.5,.98+up.z*.5, .30,.42,.30, D, q2); box(s*1.12+up.x,.50+up.y,.98+up.z, .82,.2,.82, glow([.34,.37,.45],w), q2); }
  for(const [i,s] of [[8,-1],[9,1]]){ const w = on(i); box(s*1.42,.52-.04*w,-.92, .13,.10,.36, glow([.5,.53,.6],w)); } box(0,.47,.62, .42,.10,.22, glow([.5,.53,.6],on(16)));
}

/* ---- the texture pack: blocks in a ring, dressed in what is in use ---- */
const RINGED = [1,4,6,3,17,8,12,37,27,53,20,30,46,55,24,51];
function showBlocks(k, t){
  const [gx,gz,gy] = E.ISLES.gear, F = frameOf(gx,gy+7.4,gz,facing('pack',.34)), fresh = clamp01((t-(title.packed??-9))/1.1); RINGED.forEach((id,i) => { const a = i/16*Math.PI*2+t*.25+soft(fresh)*Math.PI*2, q = bounce(clamp01(k*1.9-i/16*.8)); if(q<=0) return; T1.setYXZ(t*.5+i,t*.9+i*.7,0); F.put(id, Math.cos(a)*5.6*q, Math.sin(t*1.3+i*.9)*.25+(1-q)*8, Math.sin(a)*5.6*q, 1.35*q,1.35*q,1.35*q, T1); });
  const q = bounce(clamp01(k*1.5-.3)); turnY(T1,t*.5+soft(fresh)*Math.PI*4); if(q>0) F.put(RINGED[Math.floor(t/2.4)%16], 0,.2+Math.sin(t*1.1)*.2,0, 2.9*q*(1+.25*Math.sin(fresh*Math.PI)),2.9*q,2.9*q, T1);
}
const MARK = glyph('?'); function showAsk(k, t){ const F = frameOf(4.4,34+7.2+Math.sin(t*1.2)*.25,3.4,turnY(new Q(),PLACES.ask.turn+Math.sin(t*.7)*.5),.86); MARK.forEach(([x,y],i) => { const e = clamp01(k*1.8-i/MARK.length*.8), b = bounce(e); if(e<=0) return; T1.setFromAxisAngle(LOGO[i].axis,(1-e)*7); F.put(y ? 8 : 'card', x-2+(1-b)*(rndOf(i,1)-.5)*20, y-3+(1-b)*12, (1-b)*(rndOf(i,2)-.5)*16, b,b,b, T1); }); }

/* ---- where skins are tried on ---- */
function onStage(){
  const T = title, [x,y,z] = stageAt(), k = bounce(T.show.stage), t = T.t; if(!T.model) T.model = newGuy({hinge:'apart'}); const m = T.model; T.spin = ease(T.spin,T.spinTo,T.dt,14); paint.apart = ease(paint.apart,paint.apartTo,T.dt,9); for(let j=0;j<6;j++) for(let i=0;i<3;i++) HINGES.apart[j*3+i] = HINGES.mate[j*3+i]+SPREAD[j][i]*paint.apart;
  if(paint.on){ if(!G.skins.paint) dabTexture(); m.do = 'pose'; m.skin = 'paint'; m.body2 = paint.slim ? 'slim' : 'mate'; if(!paint.over) m.body2 += 'Under'; } else { if(m.do==='pose') m.do = ''; [m.skin,m.body2] = myLook(); if(!m.do && t-m.at>5.5) doing(m, ['wave','jump','spin','cheer'][Math.random()*4|0]); }
  m.x = x; m.y = y; m.z = z; m.wait = 0; const turn = Math.PI*.94+T.spin; m.body = turn; m.yaw = paint.on ? turn : turn+Math.max(-.7,Math.min(.7,-T.aim[0]*.7)); m.tip = paint.on ? 0 : T.aim[1]*.3; standing(m); void z; void k;
}
function showStage(k, t){
  const [x,y,z] = stageAt(), e = bounce(k), a = title.spin; for(const [w,h,at,kind,r] of [[2.5,.22,-.33,40,0],[2.5,.22,-.33,40,Math.PI/4],[1.95,.22,-.11,8,.0],[1.95,.22,-.11,8,Math.PI/4]]){ turnY(T1,a+r); cube(kind, x,y+at-(1-e)*4,z, w*e,h,w*e, T1); }
  const s = t-(title.swirl??-9); if(s<1.15){ const px = paint.on ? paint.px : skinPoints(); for(let i=0;i<54;i++){ const u = clamp01(s/1.05-rndOf(i,1)*.25), g = i/54*Math.PI*8+s*7, r = .55+.75*Math.sin(u*Math.PI), o = (USED1[(rndOf(i,2)*USED1.length)|0])*4, z2 = .17*Math.sin(u*Math.PI); if(z2<.01) continue; T1.setFromAxisAngle(LOGO[i].axis,s*9+i); cube('smooth', x+Math.cos(g)*r, y+.1+u*2.1, z+Math.sin(g)*r, z2,z2,z2, T1, 1.1, [px[o]/255,px[o+1]/255,px[o+2]/255]); } }
  for(let i=0;i<12;i++){ const g = i/12*Math.PI*2+t*.2; turnY(T1,g+t); cube('card', x+Math.cos(g)*2.2, y-.25+Math.sin(t*1.4+i*1.7)*.16, z+Math.sin(g)*2.2, .15*e,.15*e,.15*e, T1); }
}
const USED1 = [...Array(4096).keys()].filter(i => USED[i]===1), skinPoints = () => nowSkin()?.px || art.skins[myLook()[0]]?.px || art.skins.mate0.px;
// the body without the layer above it, for painting underneath
BODIES.mateUnder = boxMesh(MATE_BOXES.filter(b => !b.grow)); BODIES.slimUnder = boxMesh(THIN_BOXES.filter(b => !b.grow));

function looseThings(){
  const s = title.show, t = title.t, dt = title.dt; if(s.stage>0) showStage(s.stage,t); if(!title.on) return; if(s.logo>0) showLogo(s.logo,t); if(s.ring>0 || title.launch) showRing(Math.max(.02,s.ring),t); if(s.map>0) showMap(s.map,t,dt); if(s.statue>0) showStatue(s.statue,t); if(s.fire>0) showFire(s.fire,t); if(s.gears>0) showGears(s.gears,t); if(s.pad>0) showPad(s.pad,t,dt); if(s.blocks>0) showBlocks(s.blocks,t); if(s.ask>0) showAsk(s.ask,t);
}
