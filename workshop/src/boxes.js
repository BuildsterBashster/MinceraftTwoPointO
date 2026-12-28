/* ---------- chests, barrels and shulker boxes that open ----------
   What lies in one is kept like the words on a sign, beside the blocks (edits.words): 27 places, each three letters long, the number of the thing in the system of 36. So it is saved, shared with friends and
   gone with the box. Ender chests all hold the same, in every world on this phone. While somebody looks into a box its lid is up: then the land is drawn without it (chunk.hid), and in its place stands a
   model whose lid moves as in Java Edition, half a second up and half a second down. lids: the boxes that are open or closing, place -> how far */
const BOXKINDS = new Map(['Chest','Ender Chest','Trapped Chest','Copper Chest','Exposed Copper Chest','Weathered Copper Chest','Oxidized Copper Chest'].map((n,i) => [number(n),{skin:'trunk'+i, shape:'trunk'}]).concat(['','White ','Light Gray ','Gray ','Black ','Brown ','Red ','Orange ','Yellow ','Lime ','Green ','Cyan ','Light Blue ','Blue ','Purple ','Magenta ','Pink '].map((c,i) => [number(c+'Shulker Box'),{skin:'shell'+i, shape:'shell'}]),[[number('Barrel'),{}]]));
const ENDER = number('Ender Chest'), TRAPS = number('Trapped Chest'), boxOf = id => BOXKINDS.get(itemOf(id)), ROOMS = 27, lids = new Map(), turnOfBox = id => { const l = KIN.get(itemOf(id)); return l ? Math.max(0,l.indexOf(id)) : 0; };
const unpackBox = t => Array.from({length:ROOMS}, (_,i) => { const n = parseInt(String(t||'').slice(i*3,i*3+3),36); return n>0 && NAMES[n] ? n : 0; }), packBox = l => l.some(Boolean) ? l.map(n => (n||0).toString(36).padStart(3,'0')).join('') : '';
const insideOf = (x,y,z) => { if(itemOf(blockAt(x,y,z))===ENDER){ let t = ''; try{ t = localStorage.getItem('cbvr-ender'); }catch(e){} return unpackBox(t); } const w = edits.words && edits.words.get(x+','+y+','+z); return unpackBox(w && w[0]); };
function fillBox(x, y, z, l){
  if(itemOf(blockAt(x,y,z))===ENDER){ try{ localStorage.setItem('cbvr-ender', packBox(l)); }catch(e){} return; } const w = [packBox(l),'',0,0]; setWords(x,y,z,w); noteChange(x,y,z,blockAt(x,y,z),w); save();
}
/* somebody uses one: true if it was a box. A full block on a chest keeps it shut, and a shulker box needs room for its lid */
function openBox({x,y,z}){
  const id = blockAt(x,y,z), b = boxOf(id); if(!b || plotOnly() || acting) return false; const l = lids.get(x+','+y+','+z); if(b.shape==='trunk' && carries(blockAt(x,y+1,z))){ tell('Something stands on the lid', 1800); return true; }
  if(b.shape==='shell' && !l){ const [i,j,k] = SHELLWAY[turnOfBox(id)]; if(inTheWay(x+Math.max(0,i)*1+(i<0 ? -.5 : 0)+.01, y+(j>0 ? 1 : j<0 ? -.5 : 0)+.01, z+(k>0 ? 1 : k<0 ? -.5 : 0)+.01, x+(i>0 ? 1.5 : i<0 ? 0 : 1)-.01, y+(j>0 ? 1.5 : j<0 ? 0 : 1)-.01, z+(k>0 ? 1.5 : k<0 ? 0 : 1)-.01)){ tell('Its lid has no room', 1800); return true; } }
  closeBag(); bag.box = {x,y,z,id,of:edits,k:x+','+y+','+z,name:NAMES[itemOf(id)],list:insideOf(x,y,z)}; releaseTouch(); walking = false; bag.open = true; bag.point = -1; bag.wait = .3; bag.held = true; bag.at = 0; bag.paint = ''; soon9();
  if(vr){ bag.yaw = yawOf(headQ); bag.low = -.1; return true; } paintTabs(); document.body.classList.add('bagging','boxing'); $('tip').classList.remove('on'); markBox(); return true;
}
const soon9 = () => { if(net.on) soon(); };
const SHELLWAY = [[0,1,0],[0,-1,0],[0,0,1],[-1,0,0],[0,0,-1],[1,0,0]];     // the way each of the six kinds of a shulker box opens
// one tap moves a thing over: out of the box into your bar, or out of the bar into the box
function moveOver(n){
  const q = bag.box, l = q.list; if(n<0) return; if(n<ROOMS){ const id = l[n]; if(!id) return; let to = bar[slot] ? bar.indexOf(0) : slot; if(to<0) to = slot; l[n] = bar[to]; bar[to] = id; slot = to; away = breaking = false; }
  else { const i = n-ROOMS, id = bar[i]; if(!id){ slot = i; away = false; return changed(), markBox(); } const to = l.indexOf(0); if(to<0) return tell('It is full', 1500); l[to] = id; bar[i] = 0; } fillBox(q.x,q.y,q.z,l); buzz(); changed(); $('tip').classList.remove('on'); markBox();
}
function markBox(){
  const q = bag.box; if(!q || vr) return; const cells = $('cells'); if(!cells.firstChild) for(let i=0;i<ROOMS;i++){ const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 64; b.append(c); b.onclick = () => { bag.at = i; moveOver(i); }; cells.append(b); }
  [...cells.children].forEach((b,i) => { const id = q.list[i], g = b.firstChild.getContext('2d'); g.clearRect(0,0,64,64); if(id) g.drawImage(iconOf(id),0,0); b.title = id ? NAMES[id] : 'Empty'; b.setAttribute('aria-label', b.title); b.classList.toggle('on', padOn && bag.at===i); });
  slots.forEach((b,i) => b.classList.toggle('aim', padOn && bag.at===ROOMS+i)); $('bagName').textContent = padOn && (bag.at<ROOMS ? q.list[bag.at] : bar[bag.at-ROOMS]) ? NAMES[bag.at<ROOMS ? q.list[bag.at] : bar[bag.at-ROOMS]] : q.name; $('cellHint').textContent = padOn ? 'Cross moves a thing between the box and your bar. Circle closes.' : 'Tap a thing to move it between the box and your bar.';
}
// with every picture: is the box still there, did somebody else change what lies in it
function watchBox(){
  const q = bag.box; if(!q) return; if(!bag.open || q.of!==edits || blockAt(q.x,q.y,q.z)!==q.id || Math.hypot(player.pos.x-q.x-.5,player.pos.y+1-q.y,player.pos.z-q.z-.5)>9) return closeBag(); const now = insideOf(q.x,q.y,q.z); if(now.join()!==q.list.join()){ q.list = now; bag.paint = ''; markBox(); }
}
function boxStep(b, hit, axes, dt){                                      // with a controller: three rows of the box, below them the bar
  const lean = v => Math.abs(v)>.5 ? Math.sign(v) : 0, x = (b[15]?1:0)-(b[14]?1:0) || lean(axes[0]||0), y = (b[13]?1:0)-(b[12]?1:0) || lean(axes[1]||0); if(hit(1)||hit(3)) return closeBag(); if(hit(0)) return moveOver(bag.at); if(hit(4)||hit(6)) turnBar(-1); if(hit(5)||hit(7)) turnBar(1);
  if(!x && !y){ bag.wait = 0; bag.held = false; return; } if((bag.wait -= dt)>0) return; bag.wait = bag.held ? .12 : .34; bag.held = true; const c = Math.max(0,Math.min(8,bag.at%9+x)), r = Math.max(0,Math.min(3,(bag.at/9|0)+y)); bag.at = r*9+c; markBox();
}
/* the same in Cardboard, on the board of the inventory */
const BX = {x:69, y:112, cell:110, bar:560}, CLOSE9 = 2300, codeAt = n => n>=BAR0 && n<BAR0+9 ? ROOMS+n-BAR0 : n;
function boxAt(px, py){ const {x,y,cell,bar:low} = BX, i = Math.floor((px-x)/cell); if(py<90) return px>=BOARD.w-x-190 ? CLOSE9 : -1; if(i<0 || i>8) return -1; if(py>=y && py<y+cell*3) return Math.floor((py-y)/cell)*9+i; return py>=low && py<low+cell ? BAR0+i : -1; }
function boxPress(code){ if(padOn) return moveOver(codeAt(code)); if(code<0 || code===CLOSE9) return closeBag(); moveOver(codeAt(code)); }
function paintBox(){
  const q = bag.box, at = padOn ? bag.at : codeAt(bag.point), key = ['box',at,q.list,bar,slot,away,padOn,art.blocks.size].join(); if(G.bag && key===bag.paint) return; bag.paint = key; if(!bag.pic){ bag.pic = document.createElement('canvas'); bag.pic.width = BOARD.w; bag.pic.height = BOARD.h; }
  const g = bag.pic.getContext('2d'), {x,y,cell,bar:low} = BX; g.clearRect(0,0,BOARD.w,BOARD.h); g.fillStyle = 'rgba(9,24,38,.9)'; g.fillRect(30,0,BOARD.w-60,low+cell+70); g.fillRect(26,4,BOARD.w-52,low+cell+62);
  const field = (px,py,on,id,mine) => { g.fillStyle = on ? '#2b6790' : 'rgba(43,103,144,.34)'; g.fillRect(px+4,py+4,cell-8,cell-8); g.fillStyle = on ? '#79bfe6' : 'rgba(185,228,251,.16)'; g.fillRect(px+4,py+4,cell-8,3); if(on || mine){ g.strokeStyle = on ? '#ffd05f' : '#79bfe6'; g.lineWidth = 5; g.strokeRect(px+4,py+4,cell-8,cell-8); } if(id) g.drawImage(iconOf(id),px+13,py+13,cell-26,cell-26); };
  q.list.forEach((id,i) => field(x+i%9*cell, y+(i/9|0)*cell, i===at, id)); bar.forEach((id,i) => field(x+i*cell, low, at===ROOMS+i, id, i===slot && !away));
  const over = at>=0 ? at<ROOMS ? q.list[at] : bar[at-ROOMS] : 0; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '40px Stepcut, sans-serif'; g.fillStyle = '#ffd35c'; g.fillText(over ? NAMES[over] : q.name, x+8, 56, 700); g.font = '30px Stepcut, sans-serif'; g.fillStyle = 'rgba(234,246,255,.8)'; g.fillText('Your bar', x+8, low-32, 500); g.textAlign = 'center'; g.fillText(padOn ? 'Cross moves a thing over, circle closes' : 'Look at a thing and tap: it moves over', BOARD.w/2, low+cell+34, 960);
  if(!padOn){ const on = bag.point===CLOSE9, a = BOARD.w-x-180; g.fillStyle = on ? '#2b6790' : 'rgba(43,103,144,.42)'; g.fillRect(a,24,172,62); if(on){ g.strokeStyle = '#ffd05f'; g.lineWidth = 5; g.strokeRect(a,24,172,62); } g.fillStyle = '#f1faff'; g.font = '34px Stepcut, sans-serif'; g.fillText('Close',a+86,56); } g.textAlign = 'left';
  if(!G.bag) G.bag = gl.createTexture(); picture(G.bag, bag.pic);
}

/* ---- the lids ---- */
const cellNo = (c, x, y, z) => E.idx(x-c.cx*CS,y,z-c.cz*CS), chunkOf = l => chunks.get(ck(Math.floor(l.x/CS),Math.floor(l.z/CS)));
function showLid(l, own){                                                // own: the land itself shows it again
  const c = chunkOf(l); if(!c || !c.data) return; const i = cellNo(c,l.x,l.y,l.z), has = c.hid && c.hid.includes(i); if(own ? has : !has){ if(own) c.hid = c.hid.filter(q => q!==i); else (c.hid = c.hid||[]).push(i); c.stale = true; }
}
function stepLids(dt){
  watchBox(); const open = new Map(), look = k => open.set(k,(open.get(k)||0)+1); if(bag.box) look(bag.box.k); if(net.on && net.mode==='w') for(const m of net.mates.values()) if(m.box) look(m.box); if(!open.size && !lids.size) return;
  for(const k of open.keys()) if(!lids.has(k)){ const [x,y,z] = k.split(',').map(Number), id = blockAt(x,y,z), b = boxOf(id); if(b) lids.set(k,{x,y,z,id,b,of:edits,open:0,many:0}); }
  for(const [k,l] of lids){ const n = l.of===edits && blockAt(l.x,l.y,l.z)===l.id ? open.get(k)||0 : -1; if(n<0){ showLid(l,true); lids.delete(k); if(itemOf(l.id)===TRAPS && l.of===edits) stirWires([[l.x,l.y,l.z]]); continue; }
    if(n!==l.many){ l.many = n; if(itemOf(l.id)===TRAPS) stirWires([[l.x,l.y,l.z],[l.x,l.y-1,l.z]]); } l.open = Math.max(0,Math.min(1,l.open+(n ? 2 : -2)*dt)); if(l.open || n){ if(l.b.skin) showLid(l,false); } else { showLid(l,true); lids.delete(k); } }
}
const lookedInto = (x,y,z) => Math.min(15,lids.get(x+','+y+','+z)?.many||0);          // a trapped chest gives as much power as people look into it
const TURNS6 = [[1,0,0,0,1,0,0,0,1],[1,0,0,0,-1,0,0,0,-1],[1,0,0,0,0,-1,0,1,0],[0,-1,0,1,0,0,0,0,1],[1,0,0,0,0,1,0,-1,0],[0,1,0,-1,0,0,0,0,1]];          // up turned to each of the six ways: rows of a matrix
function poseLids(){
  for(const l of lids.values()){ if(!l.b.skin || !chunkOf(l)?.hid) continue; const m = BONES.mat, o = ROOT*12, s = 1/16, n = turnOfBox(l.id), X = l.x+.5-view.x, Y = l.y-view.y, Z = l.z+.5-view.z; if(X*X+Z*Z>view.reach*view.reach) continue; const shape = formOf(l.b.skin,l.b.shape), light = levels9() ? lumAt(l.x+.5,l.y+1.2,l.z+.5) : shadeOf({x:l.x+.5,y:l.y,z:l.z+.5});
    if(l.b.shape==='trunk'){ const a = [Math.PI,Math.PI/2,0,-Math.PI/2][n&3], c = Math.cos(a)*s, d = Math.sin(a)*s; m.set([c,0,d,X, 0,s,0,Y, -d,0,c,Z],o); } else { const t = TURNS6[n]||TURNS6[0]; m.set([t[0]*s,t[1]*s,t[2]*s,X-t[1]*.5, t[3]*s,t[4]*s,t[5]*s,Y+.5-t[4]*.5, t[6]*s,t[7]*s,t[8]*s,Z-t[7]*.5],o); }
    MOVES(shape,l,0); beastLayer(shape,l.b.skin,PLAIN,0,layBones(PLANS[shape]),light,0); }
}
