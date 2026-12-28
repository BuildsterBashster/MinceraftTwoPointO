/* ---------- the block bar, the inventory and what you hold ---------- */
let bar = [1,2,3,4,5,6,7,8,9], slot = 0, away = false;                 // nine places, each with something or nothing; away: hand empty for now
try{ const b = JSON.parse(localStorage.getItem('cbvr-bar')); if(b) setBar(b); }catch(e){}
function setBar(b){ if(Array.isArray(b.bar) && b.bar.length===9 && b.bar.every(id=>NAMES[id])) bar = b.bar.slice(); if(b.slot>=0 && b.slot<9) slot = b.slot|0; }
const held = () => away ? 0 : bar[slot];

let tipTimer = 0, flashText = '', flashUntil = 0;
function tell(text, ms=1500){ if(acting) return;                                          // a line of text that goes by itself
  flashText = text; flashUntil = performance.now()+(vr ? Math.max(ms,1200+text.length*62) : ms); if(vr) return;          // in Cardboard one reads slower
  const t = $('tip'); t.textContent = text; t.classList.add('on'); clearTimeout(tipTimer); tipTimer = setTimeout(() => t.classList.remove('on'), ms);
}
const slots = bar.map((_,n) => { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 64; b.append(c); b.onpointerdown = () => tapSlot(n); $('bar').insertBefore(b, $('more')); return b; });
function markBar(){
  slots.forEach((b,n) => { const g = b.firstChild.getContext('2d'); g.clearRect(0,0,64,64); if(bar[n]) g.drawImage(iconOf(bar[n]),0,0);
    b.title = NAMES[bar[n]]; b.setAttribute('aria-label', NAMES[bar[n]]); b.classList.toggle('on', n===slot && !away); });
  $('bPlace').classList.toggle('idle', !held());
}
function changed(){ markBar(); if(playing) tell(NAMES[held()]); if(bag.open && !bag.box) markGoods(); try{ localStorage.setItem('cbvr-bar', JSON.stringify({bar, slot})); }catch(e){} }
function tapSlot(n){ if(bag.box) return moveOver(ROOMS+n); if(n===slot && !bag.open) away = !away; else { slot = n; away = false; } breaking = false; changed(); }       // a second tap empties the hand
function turnBar(d){ slot = (slot+9+d)%9; away = false; breaking = false; changed(); }
function take(id){                                                      // into the place in use, unless the bar has it already
  const n = bar.indexOf(id); if(n>=0) slot = n; else bar[slot] = id;
  away = false; breaking = false; changed();
}
function pickAimed(){                                                   // the block you look at
  if(target && target.pig) return take(target.pig.kind==='boat' ? BOAT+target.pig.look : bodyOf(target.pig).cart ? MINECART : eggOf(target.pig.kind));
  const p = target && target.plant, k = p ? p.kind : 0, h = target && target.hit;
  const id = p ? plantId(k===VINE ? TIP : k===RAIL+1 ? RAIL : k<4 ? 1 : k<8 ? 7 : k) : h ? blockAt(h.x,h.y,h.z) : 0, one = E.ITEM[id] || id;
  if(one && NAMES[one]) take(one);
}

/* the inventory: a sheet of buttons on the flat screen, a board in front of you in Cardboard. Both show one category at a time (CATS in items.js) */
const bag = {open:false, box:null, cat:0, at:0, top:0, point:-1, wait:0, held:false, yaw:0, paint:'', pic:null, find:''}, SEEK = CATS.length-1;
let goods = [], shown = CATS[0].list;                                   // the buttons on the sheet, and what they stand for
const goodOf = new Map(), good = id => { let b = goodOf.get(id); if(!b){ b = document.createElement('button'); b.append(iconSoon(id)); b.title = NAMES[id]; b.setAttribute('aria-label', NAMES[id]); b.onclick = () => { bag.at = shown.indexOf(id); take(id); }; goodOf.set(id,b); } return b; };
const tabs = CATS.map(({name,icon},k) => { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 64; b.className = 'tab alt'; b.append(c); b.title = name; b.setAttribute('aria-label', name); b.onclick = () => { openCat(k); $('bagName').textContent = name; }; $('tabs').append(b); return b; });
function paintTabs(){ tabs.forEach((b,k) => { const g = b.firstChild.getContext('2d'); g.clearRect(0,0,64,64); if(k===SEEK) glass(g,0,0,64); else g.drawImage(iconOf(CATS[k].icon),0,0); }); }
function glass(g, x, y, w){ g.strokeStyle = '#f1faff'; g.lineWidth = w*.11; g.beginPath(); g.arc(x+w*.42,y+w*.42,w*.24,0,7); g.stroke(); g.beginPath(); g.moveTo(x+w*.6,y+w*.6); g.lineTo(x+w*.82,y+w*.82); g.stroke(); }         // for the category with everything in it
function openCat(k, id){                                              // one category; id: the thing the mark should stand on
  bag.cat = (k+CATS.length)%CATS.length; const all = CATS[bag.cat].list, word = bag.cat===SEEK && !vr ? bag.find.trim().toLowerCase() : ''; shown = word ? all.filter(id => NAMES[id].toLowerCase().includes(word)) : all;
  bag.at = Math.max(0, shown.indexOf(id===undefined ? held() : id)); bag.top = 0; tabs.forEach((b,i) => { b.classList.toggle('on', i===bag.cat); b.setAttribute('aria-pressed', i===bag.cat); }); $('find').hidden = bag.cat!==SEEK; bag.paint = '';
  if(!vr){ goods = shown.map(good); $('goods').replaceChildren(...goods); $('goods').scrollTop = 0; markGoods(); if(bag.open && goods[bag.at]) goods[bag.at].scrollIntoView({block:'nearest'}); }
}
$('find').oninput = () => { bag.find = $('find').value; openCat(SEEK); }; $('find').onkeydown = e => { if(e.key==='Enter') $('find').blur(); };
function markGoods(){ goods.forEach((b,i) => { b.classList.toggle('on', padOn && i===bag.at); b.classList.toggle('mine', shown[i]===held()); }); $('bagName').textContent = NAMES[padOn ? shown[bag.at] : held()] || ''; }
function openBag(){
  if(lookOnly()) return; if(bag.box) closeBag(); releaseTouch(); walking = false; bag.open = true; bag.point = -1; bag.wait = .3; bag.held = true;
  const id = held(), here = CATS[bag.cat].list.includes(id) ? bag.cat : CATS.findIndex(c => c.list.includes(id)); openCat(id ? here : bag.cat, id);          // opens where the thing in your hand belongs
  if(vr){ bag.yaw = yawOf(headQ); bag.low = bigNow() || ar.eyes ? -.4 : -.1;             // before a plate one looks down anyway
    bag.paint = ''; return; }
  paintTabs(); document.body.classList.add('bagging'); $('tip').classList.remove('on'); markGoods();
}
function closeBag(){ if(!bag.open) return; bag.open = false; if(bag.box){ bag.box = null; bag.paint = ''; slots.forEach(b => b.classList.remove('aim')); soon9(); } document.body.classList.remove('bagging','boxing'); if(document.activeElement===$('find')) $('find').blur(); }
$('more').onclick = () => bag.open && !bag.box ? closeBag() : openBag();
$('bagDone').onclick = closeBag;

// controller: stick or arrows move the mark, cross takes, L1 and R1 turn to another category, L2 and R2 choose the place in the bar, triangle or circle closes
function bagStep(b, hit, axes, dt){ if(bag.box) return boxStep(b, hit, axes, dt);
  const lean = v => Math.abs(v)>.5 ? Math.sign(v) : 0, x = (b[15]?1:0)-(b[14]?1:0) || lean(axes[0]||0), y = (b[13]?1:0)-(b[12]?1:0) || lean(axes[1]||0);
  if(hit(4)) return openCat(bag.cat-1); if(hit(5)) return openCat(bag.cat+1);
  if(hit(6)) turnBar(-1); if(hit(7)) turnBar(1);
  if(hit(1)||hit(3)) return closeBag();
  if(hit(0)){ const id = shown[bag.at]; if(id!==undefined) take(id); return; }
  if(!x && !y){ bag.wait = 0; bag.held = false; return; }
  if((bag.wait -= dt)>0) return;
  bag.wait = bag.held ? .1 : .34; bag.held = true;
  const n = shown.length; let wide = 12; if(!vr && n){ const top = goods[0].offsetTop; wide = goods.findIndex(g => g.offsetTop!==top); if(wide<1) wide = n; } if(!n) return;
  const to = Math.min(bag.at,n-1) + x + y*wide; if(to>=0 && to<n) bag.at = to; else if(y>0) bag.at = n-1;
  if(!vr){ markGoods(); goods[bag.at].scrollIntoView({block:'nearest'}); } else { const row = bag.at/12|0; if(row<bag.top) bag.top = row; if(row>=bag.top+BOARD.rows) bag.top = row-BOARD.rows+1; }
}

/* the board in Cardboard: a row of categories, below it rows of twelve fields, and at the bottom the nine places of the bar and, without a controller, the tool to break blocks */
const BOARD = {w:1128, h:76+92+90*6+18+90+16, rows:6, cell:90, x:24, y:168, tabs:72, tab:108, wide:2, away:1.5};
const BAR0 = 2000, BREAKS = 2009, TAB0 = 2100, UPWARD = 2200, DOWNWARD = 2201, TO_MENU = 2202, TO_TABLE = 2203, rowsOf = () => Math.ceil(shown.length/12);
function boardAt(px, py){ if(bag.box) return boxAt(px,py);                                              // which field: first the goods, from BAR0 on the bar, BREAKS, from TAB0 on the categories, UPWARD and DOWNWARD, -1 none
  const {cell,x,y,tab} = BOARD, i = Math.floor((px-x)/cell), j = Math.floor((py-y)/cell), low = y+cell*BOARD.rows+18, n = i+(j+bag.top)*12;
  if(py<BOARD.tabs) return px>=BOARD.w-x-172 ? TO_MENU : px>=BOARD.w-x-352 && inGarden() && !yard.big ? TO_TABLE : -1;
  if(py<y){ const k = Math.floor((px-x)/tab); return k<0 || px>=x+cell*12 ? -1 : k<CATS.length ? TAB0+k : rowsOf()>BOARD.rows ? k===CATS.length ? UPWARD : DOWNWARD : -1; }
  if(i>=0 && i<12 && j>=0 && j<BOARD.rows && n<shown.length) return n;
  if(py>=low && py<low+cell && i>=0 && i<9) return BAR0+i;
  return py>=low && py<low+cell && px>=x+cell*9+18 && px<x+cell*12 && !padOn ? BREAKS : -1;
}
function boardAxes(){ const s = Math.sin(bag.yaw), c = Math.cos(bag.yaw), f = new V3(-s,0,-c); return {f, right:new V3(c,0,-s), mid:f.clone().multiplyScalar(BOARD.away).add(new V3(0,bag.low||-.1,0)), high:BOARD.wide*BOARD.h/BOARD.w}; }
function boardLook(o, d){                                              // where a look or a pointer meets the board; o is measured from the eyes
  const {f,right,mid,high} = boardAxes(), along = d.dot(f); if(along<.05) return {code:-1, dist:BOARD.away};
  const t = mid.clone().sub(o).dot(f)/along, p = o.clone().addScaledVector(d,t).sub(mid);
  return {code:boardAt((p.dot(right)/BOARD.wide+.5)*BOARD.w, (.5-p.y/high)*BOARD.h), dist:t};
}
function bagPress(code){ if(bag.box) return boxPress(code);
  if(code<0) return closeBag();
  if(code===TO_MENU){ closeBag(); return openMenu(); } if(code===TO_TABLE) return changeStature();
  if(code===BREAKS){ breaking = true; closeBag(); tell('Break'); return; }
  if(code===UPWARD || code===DOWNWARD){ bag.top = Math.max(0,Math.min(rowsOf()-BOARD.rows, bag.top+(code===UPWARD ? -3 : 3))); buzz(); return; }
  if(code>=TAB0){ buzz(); return openCat(code-TAB0); }
  if(code>=BAR0){ slot = code-BAR0; away = false; breaking = false; return changed(); }
  take(shown[code]); if(!padOn) closeBag();
}
function paintBoard(){ if(bag.box) return paintBox();
  const key = [bag.at,bag.cat,bag.top,slot,away,bar,padOn,breaking,art.blocks.size,inGarden() && !yard.big].join(); if(G.bag && key===bag.paint) return; bag.paint = key;
  if(!bag.pic){ bag.pic = document.createElement('canvas'); bag.pic.width = BOARD.w; bag.pic.height = BOARD.h; }
  const g = bag.pic.getContext('2d'), {w,h,cell,x,y,tab} = BOARD, low = y+cell*BOARD.rows+18; g.clearRect(0,0,w,h);
  g.fillStyle = 'rgba(9,24,38,.9)'; g.fillRect(4,0,w-8,h); g.fillRect(0,4,w,h-8);
  const field = (px,py,pw,on,pic,lit=on) => { g.fillStyle = on ? '#2b6790' : 'rgba(43,103,144,.34)'; g.fillRect(px+4,py+4,pw-8,cell-8); g.fillStyle = on ? '#79bfe6' : 'rgba(185,228,251,.16)'; g.fillRect(px+4,py+4,pw-8,3);
    if(lit){ g.strokeStyle = '#ffd05f'; g.lineWidth = 5; g.strokeRect(px+4,py+4,pw-8,cell-8); } if(pic) g.drawImage(pic,px+pw/2-cell/2+12,py+12,cell-24,cell-24); };
  CATS.forEach((c,k) => { const px = x+k*tab; field(px, BOARD.tabs, tab, k===bag.cat, k===SEEK ? null : iconOf(c.icon), bag.at===TAB0+k); if(k===SEEK) glass(g, px+tab/2-33, BOARD.tabs+12, 66); });
  if(rowsOf()>BOARD.rows) for(const [k,code] of [[CATS.length,UPWARD],[CATS.length+1,DOWNWARD]]){ const px = x+k*tab, can = code===UPWARD ? bag.top>0 : bag.top<rowsOf()-BOARD.rows, m = px+tab/2, s = code===UPWARD ? -1 : 1; field(px, BOARD.tabs, tab, false, null, bag.at===code); g.fillStyle = can ? '#f1faff' : 'rgba(241,250,255,.28)'; g.beginPath(); g.moveTo(m-20,BOARD.tabs+cell/2-9*s); g.lineTo(m+20,BOARD.tabs+cell/2-9*s); g.lineTo(m,BOARD.tabs+cell/2+15*s); g.fill(); }
  shown.slice(bag.top*12,(bag.top+BOARD.rows)*12).forEach((id,i) => field(x+i%12*cell, y+(i/12|0)*cell, cell, i+bag.top*12===bag.at, iconOf(id)));
  bar.forEach((id,i) => field(x+i*cell, low, cell, bag.at===BAR0+i || i===slot && !away && !breaking, id ? iconOf(id) : null));
  g.font = '36px Stepcut, sans-serif'; g.textBaseline = 'middle'; g.fillStyle = '#ffd35c'; const a = bag.at;
  g.fillText(a===BREAKS ? 'Break blocks' : a===TO_MENU ? 'Menu' : a===TO_TABLE ? 'Back to the table' : a===UPWARD ? 'Up' : a===DOWNWARD ? 'Down' : a>=TAB0 ? CATS[a-TAB0].name : a>=BAR0 ? NAMES[bar[a-BAR0]] : NAMES[shown[a]] || CATS[bag.cat].name, x+8, 38, 620);
  g.textAlign = 'right'; g.font = '24px Stepcut, sans-serif'; g.fillStyle = 'rgba(234,246,255,.8)'; const table = inGarden() && !yard.big; g.fillText(padOn ? 'L1 and R1: categories' : 'Look at one and tap', w-x-190-(table ? 180 : 0), 38, table ? 230 : 330);
  for(const [code,name,q] of [[TO_MENU,'Menu',w-x-172],...(table ? [[TO_TABLE,'Table',w-x-352]] : [])]){ const on = a===code; g.fillStyle = on ? '#2b6790' : 'rgba(43,103,144,.42)'; g.fillRect(q,8,168,56); g.fillStyle = on ? '#79bfe6' : 'rgba(185,228,251,.2)'; g.fillRect(q,8,168,3); if(on){ g.strokeStyle = '#ffd05f'; g.lineWidth = 5; g.strokeRect(q,8,168,56); } g.fillStyle = '#f1faff'; g.font = '32px Stepcut, sans-serif'; g.textAlign = 'center'; g.fillText(name,q+84,37); } g.textAlign = 'right'; g.font = '24px Stepcut, sans-serif'; g.fillStyle = 'rgba(234,246,255,.8)';
  if(padOn) g.fillText('L2  R2', w-x-8, low+cell/2); else { field(x+cell*9+18, low, cell*3-18, a===BREAKS||breaking); g.fillStyle = '#ffd2c2'; g.font = '36px Stepcut, sans-serif'; g.textAlign = 'center'; g.fillText('Break', x+cell*10.5+9, low+cell/2); }
  g.textAlign = 'left';
  if(!G.bag) G.bag = gl.createTexture();
  picture(G.bag, bag.pic);
}
function picture(tex, from){                                           // a drawn canvas as a texture, smooth at any distance
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
}

/* what you hold, shown low in the view in Cardboard */
const hudCanvas = document.createElement('canvas'); hudCanvas.width = 640; hudCanvas.height = 144;
let hudText = ''; const inTwo = t => { if(t.length<30) return t; const w = t.split(' '); let a = ''; while(w.length && (a+w[0]).length<t.length/2) a += (a ? ' ' : '')+w.shift(); return a+'\n'+w.join(' '); };
document.fonts?.load('36px Stepcut').then(()=>{ hudText = bag.paint = ''; }).catch(()=>{});
let hudTall = 0; const inLines = (g, text, wide) => { const out = ['']; for(const w of text.split(' ')){ const t = out[out.length-1], n = t ? t+' '+w : w; if(t && g.measureText(n).width>wide) out.push(w); else out[out.length-1] = n; } return out; };
function drawHud(){
  const said = performance.now()<flashUntil ? flashText : ar.eyes && ar.hint ? inTwo(ar.hint) : '', text = said || (breaking ? 'Break' : NAMES[held()])+(walking ? inGarden() && yard.fly ? '  · flying' : '  · walking' : ''), rate = !said && $('showFps').checked ? fps+' fps · '+eachMs.toFixed(0)+' + '+load.toFixed(0)+' ms' : '', key = [text,rate,slot,away,breaking,bar,lens.on].join();          // rate: pictures a second, and how long the game and the graphics chip work on one
  if(key===hudText) return; hudText = key;
  // a longer message gets a bigger sign of its own, in as many lines as it needs; hudTall is how high the sign is, measured by its width, or 0 for the small strip with the blocks
  const g = hudCanvas.getContext('2d'), news = text.split('\n'), font = n => { g.font = n+'px Stepcut, sans-serif'; }, sheet = high => { hudCanvas.height = high; g.fillStyle = 'rgba(8,22,34,'+(hudTall ? '.78)' : '.62)'); g.beginPath(); g.roundRect ? g.roundRect(0,0,640,high,20) : g.rect(0,0,640,high); g.fill(); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center'; };
  font(44); let lines = news[1] ? null : said ? inLines(g, text, 590) : [text]; if(lines && lines.length>1) for(let w=560;w>250;w-=30){ const l = inLines(g, text, w); if(l.length>lines.length) break; lines = l; } hudTall = news[1] ? .225 : lines.length>1 ? (26+lines.length*50)/640 : 0; sheet(hudTall ? Math.round(hudTall*640) : 144);
  if(news[1]){ font(36); g.fillText(news[1],320,104,600); g.fillStyle = '#ffd35c'; font(46); g.fillText(news[0],320,46,604); } else if(hudTall){ font(44); lines.forEach((t,n) => g.fillText(t,320,40+n*50,604)); } else if(rate && !lens.on){ g.textAlign = 'left'; font(34); g.fillText(text,22,32,330); g.textAlign = 'right'; g.fillStyle = '#a9d8ff'; font(28); g.fillText(rate,618,33,256); } else{ font(36); g.fillText(text,320,lens.on ? 74 : 32,600); }
  if(!lookOnly() && !hudTall && !lens.on) bar.forEach((id,n) => { const x = 23+n*66, on = n===slot && !away && !breaking; g.fillStyle = on ? '#2b6790' : 'rgba(43,103,144,.3)'; g.fillRect(x+2,66,62,66); if(on){ g.strokeStyle = '#ffd05f'; g.lineWidth = 4; g.strokeRect(x+2,66,62,66); } if(id) g.drawImage(iconOf(id),x+7,73,52,52); });
  picture(G.hud, hudCanvas);
}
markBar();
