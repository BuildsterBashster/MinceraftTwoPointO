/* ---------- the menu ----------
   A handful of small pages, one at a time. Each belongs to a place on the islands (title.js), where the camera flies when it opens. While you play, the menu lies over
   your own world instead. Fingers, mouse, keys and the controller all move through it. */
const SIGHTS = {tap:'home', home:'home', play:'gate', worlds:'map', make:'map', slots:'map', backup:'map', statues:'work', team:'fire', skin:'skin', paint:'skin', settings:'gear', picture:'all', controls:'pad', buttons:'pad', pack:'pack', help:'ask', topic:'ask', news:'ask', pause:'home', sign:'home'};
const menu = {page:'', trail:[], began:false, vr:false, lit:null, byPad:false, hold:0, held:'', room:[0,0,0,0], drag:null, kind:'isles', seed:0, topic:'', fresh:0}, basePage = () => title.on ? 'home' : 'pause', pageOf = n => $('p-'+n);
for(const p of document.querySelectorAll('.page[data-title]')){
  const box = document.createElement('div'), head = document.createElement('header'), back = document.createElement('button'), h = document.createElement('h2'), body = document.createElement('div'); box.className = 'box'; body.className = 'body'; back.className = 'back alt'; back.textContent = 'Back'; h.textContent = p.dataset.title;
  body.append(...p.childNodes); head.append(back,h); box.append(head,body); p.append(box);
}
/* small pictures for the buttons: a block, a face, or one of these */
const PICS = {
  gear:['....www....','.ww.www.ww.','.wwwwwwwww.','..www.www..','wwww...wwww','www.....www','wwww...wwww','..www.www..','.wwwwwwwww.','.ww.www.ww.','....www....'], ask:['...wwwww...','..www.www..','..ww...ww..','.......ww..','......www..','.....www...','....www....','....ww.....','...........','....ww.....','....ww.....'],
  less:['...........','...........','...........','...........','.wwwwwwwww.','.wwwwwwwww.','.wwwwwwwww.','...........','...........','...........','...........'], more:['...........','....www....','....www....','....www....','.wwwwwwwww.','.wwwwwwwww.','.wwwwwwwww.','....www....','....www....','....www....','...........'],
  hack:['...wwwww...','..wwwwwww..','.www...www.','.ww..w..ww.','.w..www..w.','...www.....','..www......','.www.......','www........','ww.........','...........'], grid:['www.www.www','www.www.www','www.www.www','...........','www.www.www','www.www.www','www.www.www','...........','www.www.www','www.www.www','www.www.www'],
  eye:['...........','...........','....www....','..wwwwwww..','.www...www.','www.www.www','.www...www.','..wwwwwww..','....www....','...........','...........'],
  tick:['...........','.........ww','........www','.......www.','......www..','ww...www...','www.www....','.wwwww.....','..www......','...w.......','...........'], bars:['...........','.wwwwwwwww.','.wwwwwwwww.','...........','.wwwwwwwww.','.wwwwwwwww.','...........','.wwwwwwwww.','.wwwwwwwww.','...........','...........'],
  card:['...........','...........','wwwwwwwwwww','w.........w','w.www.www.w','w.www.www.w','w.www.www.w','w.........w','w...www...w','wwww...wwww','...........'], flat:['...........','...........','wwwwwwwwwww','w.........w','w.........w','w.........w','w.........w','w.........w','w.........w','wwwwwwwwwww','...........'],
  pad:['...........','..ww...ww..','.wwwwwwwww.','ww.wwwww.ww','w...www.w.w','ww.wwwww.ww','wwwwwwwwwww','www.www.www','ww.......ww','w.........w','...........'], pen:['........ww.','.......wwww','......wwwww','.....wwwww.','....wwwww..','...wwwww...','..wwwww....','.w.www.....','.w..w......','www........','...........'],
  fill:['....w......','...w.w.....','..w..ww....','.w..wwww...','w..wwwwww..','.wwwwwwwwww','..wwwwwww.w','...wwwww..w','....www..ww','.....w...ww','...........'], shade:['wwwmmmlll..','wwwmmmlll..','wwwmmmlll..','mmmlllwww..','mmmlllwww..','mmmlllwww..','lllwwwmmm..','lllwwwmmm..','lllwwwmmm..','...........','...........'],
  pick:['.......www.','......wwwww','.....wwwwww','....wwwwww.','...w..www..','..w..w.w...','.w..w......','.w.w.......','w.w........','ww.........','...........'], rub:['......www..','.....wwwww.','....wwwwwww','...wwwwwww.','..w.wwwww..','.w...www...','w.....w....','.w...w.....','..w.w......','...w..wwwww','...........'],
  undo:['...........','...w.......','..ww.......','.wwwwwww...','wwwwwwwww..','.wwwwwwwww.','..ww....www','...w.....ww','.........ww','........ww.','...........']
};
PICS.redo = PICS.undo.map(r => [...r].reverse().join(''));
function drawPic(c, name){ menu.fresh++;
  const g = c.getContext('2d'); if(PICS[name]){ c.width = c.height = 44; g.clearRect(0,0,44,44); for(const [dy,ink] of [[4,'rgba(7,19,31,.55)'],[0,'#f1faff']]) PICS[name].forEach((r,y) => [...r].forEach((k,x) => { if(k==='.') return; g.fillStyle = ink; g.globalAlpha = k==='m' ? .6 : k==='l' ? .3 : 1; g.fillRect(x*4,y*4+dy-(dy ? 2 : 0),4,4); })); g.globalAlpha = 1; return; }
  c.width = c.height = 64; g.imageSmoothingEnabled = false; const face = (px,x,y,s) => { const a = document.createElement('canvas'); a.width = a.height = 64; a.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px),64,64),0,0); g.fillStyle = '#07131f'; g.fillRect(x-2,y-2,s+4,s+4); g.drawImage(a,8,8,8,8,x,y,s,s); g.drawImage(a,40,8,8,8,x,y,s,s); };
  if(name==='face') return face(skinPoints(),8,8,48); if(name==='pals'){ face(art.skins.mate4.px,26,4,36); return face(art.skins.mate2.px,2,24,36); } if(NAMES[name]) g.drawImage(iconOf(Number(name)),0,0);
}
function dressMenu(){ for(const c of document.querySelectorAll('canvas[data-pic]')) drawPic(c, c.dataset.pic); }

/* ---- going from page to page ---- */
function showPage(name, back){
  const was = menu.page, p = pageOf(name); if(!p) return; if(was==='paint' && name!=='paint') endPaint(); if(was==='team' && name!=='team' && team.open) shutTeam(); if(was==='sign' && name!=='sign') putAway(); if(!back && was && was!==name) menu.trail.push(was); if(name===basePage()) menu.trail.length = 0; menu.page = name; menu.lit = null;
  for(const q of document.querySelectorAll('.page')) q.classList.toggle('on', q===p); document.body.classList.toggle('titled', title.on); const body = p.querySelector('.body'); if(body) body.scrollTop = 0; ENTER[name]?.(); measure();
  const place = SIGHTS[name], here = title.place==='skin' && (title.on || was==='skin' || was==='paint'); if(lens.on) title.place = 'home'; else if(title.on || place==='skin'){ if(title.place!==place || !title.on && !here) flyTo(place, !title.on); if(!title.on && !here){ title.show.stage = 0; title.model = null; } } else title.place = 'home'; title.awake = performance.now(); if(menu.byPad) light(firstOf(p));
}
setInterval(() => { if(menu.page==='home' && !playing) ENTER.home(); }, 700);
const go = name => showPage(name);
function goBack(){ if(menu.page===basePage()) return false; let to = menu.trail.pop(); while(to && !pageOf(to)) to = menu.trail.pop(); if(to==='home' && !title.on || to==='pause' && title.on) to = ''; showPage(to||basePage(), true); return true; }
// how much of the picture the open page covers, so that the camera can put its subject beside it
function measure(){ const p = pageOf(menu.page), W = innerWidth, H2 = innerHeight; if(!p) return; if(menu.page==='tap'){ menu.room = [0,0,0,58]; return; } if(menu.page==='paint'){ menu.room = wideScreen() ? [132,0,214,0] : [0,104,0,322]; return; } const r = (p.querySelector('.box')||p.querySelector('nav')||p).getBoundingClientRect(); menu.room = wideScreen() ? [Math.min(W*.55,r.right+10),0,0,0] : [0,0,0,Math.min(H2*.6,Math.max(H2*.3,H2-r.top+6))]; }
addEventListener('resize', () => { setTimeout(measure,30); setTimeout(measure,350); }); document.fonts?.ready.then(measure);
// a phone on its side has little room beside its keyboard: what you type in stays in view
const showField = () => { const a = document.activeElement; if(a?.classList?.contains('field')) a.scrollIntoView({block:'center'}); }; addEventListener('resize', () => setTimeout(showField,90)); document.addEventListener('focusin', () => setTimeout(showField,380));
const ENTER = {
  sign(){ drawSheet(); },
  news(){ drawNews(); kept('cbvr-news', String(BUILD)); menu.told = true; },
  home(){ if(!menu.told && title.on){ menu.told = true; if(newsOf(NEWS, menu.knew, BUILD).length) setTimeout(() => { if(menu.page==='home') go('news'); }, 1100); } if(!document.body.classList.contains('noGL')) $('status').textContent = [padOn && 'Controller connected', gyroSeen && 'its motion works'].filter(Boolean).join(', '); }, pause(){ showFresh(); $('sHere').textContent = placeName(); $('resume').textContent = menu.began ? 'Resume' : 'Play'; }, play(){ describe(); },
  worlds(){ describe(); $('resetMsg').textContent = ''; if(title.on) surveyWorld(home.world, home.pos[0], home.pos[2], home.edits); }, slots(){ drawSlots(); say(''); if(title.on) surveyWorld(home.world, home.pos[0], home.pos[2], home.edits); }, backup(){ say(''); }, make(){ rollWorld(true); }, statues(){ $('arMsg').textContent = ''; },
  team(){ pageOf('team').querySelector('.body').append($('mates')); if(!team.open) openTeam(); }, skin(){ drawWardrobe(); $('skinMsg').textContent = ''; }, paint(){ startPaint(); }, help(){ if(!$('topics').firstChild) for(const d of document.querySelectorAll('[data-topic]')){ const b = document.createElement('button'); b.className = 'alt'; b.textContent = d.dataset.topic; b.onclick = () => { menu.topic = d.dataset.topic; go('topic'); }; $('topics').append(b); } },
  topic(){ const d = [...document.querySelectorAll('[data-topic]')].find(d => d.dataset.topic===menu.topic); if(!d) return; $('topic').textContent = d.textContent; pageOf('topic').querySelector('h2').textContent = menu.topic; }
};
menu.knew = Number(kept('cbvr-news')) || (kept('cbvr2') ? BUILD-1 : BUILD);                // somebody new has no need of a list of changes
function drawNews(){
  const box = $('news'); box.textContent = ''; for(const n of newsOf(NEWS, 0, BUILD).slice(0,6)){ const d = document.createElement('div'), h = document.createElement('h3'); h.textContent = n.name; d.append(h); for(const l of Array.isArray(n.how) ? n.how.slice(0,8) : []) d.append(Object.assign(document.createElement('p'),{textContent:l})); box.append(d); }
  if(!box.firstChild) box.append(Object.assign(document.createElement('p'),{textContent:'Nothing yet.'})); $('goBefore').hidden = !line.on || BEFORE;
}
const placeName = () => inGarden() ? net.on ? 'Your plate, together' : 'Your plate in the garden' : net.on && world.shared ? 'You are in '+(net.lead ? TEAM[net.lead.s.c].name+'’s' : 'a friend’s')+' world' : 'Your world: '+worldName(ownWorld());
document.addEventListener('click', e => { const b = e.target.closest?.('[data-go]'); if(b) return go(b.dataset.go); if(e.target.closest?.('.back')) goBack(); });
addEventListener('keydown', e => { if(e.key==='Escape' && !playing && !shelf.open) goBack(); });
$('toTitle').onclick = () => { if(net.on) leaveGroup(true); saveNow(); fogUp(); setTimeout(() => { enterTitle('home'); showPage('home', true); if(lens.on) facePorch(); else newerPage(); setTimeout(fogDown, 260); }, 330); };
$('pKeep').onclick = () => { const s = keepStatue(true); $('sHere').textContent = !s ? 'Build something first, then save it' : shelf.off ? 'No room left in this browser. Delete a statue first' : s.name+' is saved'; };
$('resume').onclick = () => { if(!menu.began) go('play'); else if(lens.on) lensBack(); else enter(menu.vr); };

/* ---- white, while one world takes the place of another ---- */
let fogAt = -1e9; const allWhite = () => $('fog').classList.contains('on') && performance.now()-fogAt>360;
function fogUp(){ if(!$('fog').classList.contains('on')) fogAt = performance.now(); $('fog').classList.add('on'); }
function fogDown(){ $('fog').classList.remove('on'); }
function fogUntilThere(){ const t0 = performance.now(), look = () => { if(performance.now()-t0>7000 || blockReady() && queue.length<12 && done.length<6) return setTimeout(fogDown, 90); setTimeout(look, 45); }; setTimeout(look, 160); }
// at the very start the white stays until the first island is there, and then everything comes flying in
function curtain(){ const t0 = performance.now(), look = () => { if(title.on && !(blockAt(0,33,4) && queue.length<90) && performance.now()-t0<6000) return setTimeout(look,40); if(title.on && title.place==='home'){ title.show.logo = 0; if(title.me){ title.me.spot = null; title.me.come = false; } } clearTimeout(whiteEnds); setTimeout(fogDown,60); }; look(); }
/* from the islands into the game: fly to the ring, jump through it, and come out in your world */
function takeOff(then){
  if(!title.on) return then(); if(title.launch || lens.going) return; if(lens.on){ lens.going = true; fogUp(); return setTimeout(() => { lens.going = false; then(); fogUntilThere(); }, 340); }          // nobody is flown about in Cardboard
  const far = title.place!=='gate'; if(far) flyTo('gate'); title.awake = performance.now(); document.body.classList.add('leaving'); title.launch = {t:0, wait:(far && title.fly ? title.fly.long*.8 : .05), dive:0, land:() => { document.body.classList.remove('leaving'); then(); fogUntilThere(); }};
}

/* ---- the pages with something of their own ---- */
const worldName = w => (w.type==='flat' ? 'flat' : w.gen>2 ? 'islands' : 'landscape')+(w.type==='flat' ? '' : ', seed '+w.seed);
const seedOf = t => /^\d{1,10}$/.test(t) ? Number(t)>>>0 : hashSeed(t), LANDS2 = {isles:{type:'hills',gen:5}, hills:{type:'hills',gen:2}, flat:{type:'flat',gen:2}};
function rollWorld(first){                                               // the world that would be made, shown in small
  const t = $('seed').value.trim(); if(t) menu.seed = seedOf(t); else if(!first || !menu.seed) menu.seed = Math.random()*4294967296>>>0; for(const k in LANDS2){ const b = $('new'+k[0].toUpperCase()+k.slice(1)); b.classList.toggle('alt', k!==menu.kind); b.setAttribute('aria-pressed', k===menu.kind); }
  $('makeMsg').textContent = ''; if(!title.on) return; const w = {...LANDS2[menu.kind], seed:menu.seed}, s = landing(w); surveyWorld(w, s.x, s.z, null);
}
for(const k in LANDS2) $('new'+k[0].toUpperCase()+k.slice(1)).onclick = () => { menu.kind = k; rollWorld(true); };
$('roll').onclick = () => { $('seed').value = ''; rollWorld(); }; let seedT = 0; $('seed').oninput = () => { clearTimeout(seedT); seedT = setTimeout(() => rollWorld(true), 300); };
$('make').onclick = () => {
  const old = atHome(() => ({n:[...edits.values()].reduce((a,m) => a+m.size,0), kept:[1,2,3].some(n => { const d = readSlot(n); return d && JSON.stringify(d.edits)===JSON.stringify(snapshot().edits) && d.seed===world.seed; }), free:[1,2,3].find(n => !readSlot(n))}));       // what you have built is put into an empty slot first
  const make = () => { let note = ''; if(old.n && !old.kept && old.free && atHome(() => saveSlot(old.free))) note = 'Your old world is in slot '+old.free+'.'; atHome(() => newWorld(menu.kind, menu.seed)); $('make').textContent = 'Create world'; $('seed').value = ''; menu.seed = 0; if(title.me && title.on) doing(title.me,'cheer'); showPage('play'); $('lost').textContent = note; };
  if(old.n && !old.kept && !old.free){ $('makeMsg').textContent = 'This replaces your world with its '+old.n+' changes, and all three slots are full.'; twice($('make'), true, make); } else make();
};
$('small').onclick = () => { fogUp(); setTimeout(() => { enterGarden(); enter(true); fogUntilThere(); }, 320); };

/* the skins you have: a tap puts one on */
function drawWardrobe(){
  const box = $('closet'); if(!box) return; dressMenu(); if(menu.page!=='skin') return; box.textContent = ''; const all = [...wardrobe.list.map(s => [s.id,s.px,s.slim,s.name]), ['',art.skins['mate'+(net.on ? net.c : 0)].px,0,'By team colour'], ...[0,1,2,3,4,5,6,7,8].map(i => ['c'+i,art.skins['mate'+i].px,0,nameOfSkin('c'+i)])];
  for(const [id,px,slim,name] of all){ if(!px) continue; const b = document.createElement('button'), c = document.createElement('canvas'); c.width = 48; c.height = 96; portrait(c,px,slim); b.className = 'alt'+(id===wardrobe.at ? ' on' : ''); b.title = name; b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', id===wardrobe.at); b.append(c); if(id==='') b.append(Object.assign(document.createElement('i'),{textContent:'auto'})); b.onclick = () => { wear(id); }; box.append(b); }
  const mine = !!nowSkin(); $('skinDrop').hidden = $('skinSave').hidden = !mine; $('skinPaint').textContent = mine ? 'Paint' : 'Paint a copy';
}
$('skinPaint').onclick = () => go('paint'); $('skinLoad').onclick = () => $('skinFile').click(); $('skinDrop').onclick = () => { const s = nowSkin(); if(s) twice($('skinDrop'), true, () => { dropSkin(s.id); $('skinDrop').textContent = 'Delete'; }); };
$('skinFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if(!f) return; $('skinMsg').textContent = 'Opening…'; try{ const {px,slim} = await skinFromFile(f); await addSkin(px, slim, f.name.replace(/\.\w+$/,'')); $('skinMsg').textContent = 'Here you are.'; }catch(err){ $('skinMsg').textContent = err.message; } };
$('skinSave').onclick = () => { const s = nowSkin(); if(!s) return; const c = document.createElement('canvas'); c.width = c.height = 64; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(s.px),64,64),0,0); c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = s.name.replace(/[^\w -]/g,'')+'.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }); };

/* the editor */
const SWATCHES = '1b1512 4a2f1d 7a4a28 a8683a c98f5f e7b88f f6d9bd ffffff 2b2f3a 565d6b 8b94a5 c3cad6 7d1f1f c23a34 f2654f ff9a7a 8a4a12 d6801f f7b733 ffe27a 1f5a2c 3f9a3f 7fcf4f c9ee8f 134a56 1f8a8f 4fd0c8 bff3ea 17357a 2f6fd0 5fb0f5 bfe2ff 3b1f6e 7a45c0 b985ee e6cdfb 7a1f55 c9408f f787bd ffd0e4'.split(' ');
for(const t of TOOLS){ const b = document.createElement('button'), c = document.createElement('canvas'); b.className = 'alt tool'; b.id = 'tool-'+t; b.title = b.ariaLabel = {pen:'Pencil',fill:'Fill',shade:'Shade',pick:'Pick a colour',rub:'Rubber'}[t]; drawPic(c,t); b.append(c); b.onclick = () => { paint.tool = t; showPaint(); }; $('pTools').append(b); }
for(const [id,pic] of [['pUndo','undo'],['pRedo','redo']]){ const c = document.createElement('canvas'); drawPic(c,pic); $(id).append(c); }
$('pUndo').onclick = () => undoPaint(-1); $('pRedo').onclick = () => undoPaint(1); $('pBody').onclick = () => { paint.over = false; showPaint(); }; $('pOver').onclick = () => { paint.over = true; showPaint(); }; $('pBoth').onclick = () => { paint.both = !paint.both; showPaint(); }; $('pApart').onclick = () => { paint.apartTo = paint.apartTo ? 0 : 1; showPaint(); };
$('pArms').onclick = () => { paint.undo.length = paint.redo.length = 0; paint.slim = paint.slim ? 0 : 1; paint.px = armsTo(paint.px, paint.slim); paint.first = armsTo(paint.first, paint.slim); paint.changed = true; shownPx = null; dabTexture(); showPaint(); };
function showPaint(){
  for(const t of TOOLS) $('tool-'+t).classList.toggle('alt', t!==paint.tool); for(const [id,on] of [['pBody',!paint.over],['pOver',paint.over],['pBoth',paint.both],['pApart',!!paint.apartTo],['pArms',!!paint.slim]]){ $(id).classList.toggle('alt', !on); $(id).setAttribute('aria-pressed', on); } $('pUndo').disabled = !paint.undo.length; $('pRedo').disabled = !paint.redo.length; }
function drawSwatches(){ const box = $('pSwatch'); box.textContent = ''; for(const h of [...paint.recent, ...SWATCHES].slice(0,48)){ const b = document.createElement('button'); b.style.setProperty('--dye', '#'+h.replace('#','')); b.title = b.ariaLabel = '#'+h.replace('#',''); b.onclick = () => { takeColor(toRgb(h.replace('#',''))); if(paint.tool==='pick' || paint.tool==='rub' || paint.tool==='shade') paint.tool = 'pen'; showPaint(); }; box.append(b); } }
function showColor(){
  const [h,s,v] = paint.hsv, a = $('pBox'), g = a.getContext('2d'), im = g.createImageData(128,96); for(let y=0;y<96;y++) for(let x=0;x<128;x++){ const c = fromHSV([h,(x>>3)/15,1-(y>>3)/11]); im.data.set([...c,255],(y*128+x)*4); } g.putImageData(im,0,0); g.lineWidth = 3; for(const [w,ink] of [[6,'#07131f'],[2.4,'#fff']]){ g.lineWidth = w; g.strokeStyle = ink; g.strokeRect(Math.round(s*15)*8+0, Math.round((1-v)*11)*8, 8,8); }
  const b = $('pHue'), q = b.getContext('2d'); for(let x=0;x<128;x+=4){ q.fillStyle = hexOf(fromHSV([x/128,.85,1])); q.fillRect(x,0,4,8); } q.fillStyle = '#07131f'; q.fillRect(Math.min(122,h*128)-2,0,8,8); q.fillStyle = '#fff'; q.fillRect(Math.min(122,h*128),0,4,8); document.documentElement.style.setProperty('--dye-now', hexOf(paint.color));
}
for(const [id,set] of [['pBox',(x,y) => { paint.hsv = [paint.hsv[0],Math.round(x*15)/15,1-Math.round(y*11)/11]; }],['pHue',x => { paint.hsv = [Math.min(.999,x),Math.max(paint.hsv[1],.02),paint.hsv[2]]; if(paint.hsv[1]<.1 && paint.hsv[2]>.9) paint.hsv[1] = .7; }]]){ const c = $(id), at = e => { const r = c.getBoundingClientRect(); set(clamp01((e.clientX-r.left)/r.width), clamp01((e.clientY-r.top)/r.height)); takeColor(fromHSV(paint.hsv), true); if(paint.tool!=='fill') paint.tool = 'pen'; showPaint(); }; c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); c.dataset.on = 1; at(e); }); c.addEventListener('pointermove', e => { if(c.dataset.on) at(e); }); for(const t of ['pointerup','pointercancel']) c.addEventListener(t, () => { delete c.dataset.on; }); }

/* ---- fingers on what is behind the menu ---- */
const onScene = e => !e.target.closest('button,input,label,a,.box,nav,#pColor,#pTools,#pMore,#pTop,#pLayer,#mates'), nearTo = e => [e.clientX/innerWidth*2-1, 1-e.clientY/innerHeight*2];
$('menu').addEventListener('pointerdown', e => {
  menu.byPad = false; title.awake = performance.now(); title.aim = nearTo(e); if(!titleShows() || !onScene(e)) return; try{ $('menu').setPointerCapture(e.pointerId); }catch(err){} if(document.activeElement?.blur) document.activeElement.blur(); light(null);
  if(menu.page==='paint') return paintDown(e); menu.drag = {id:e.pointerId, x:e.clientX, y:e.clientY, moved:0};
});
$('menu').addEventListener('pointermove', e => {
  title.awake = performance.now(); title.aim = nearTo(e); if(menu.page==='paint') return paintMove(e); const d = menu.drag; if(!d || d.id!==e.pointerId) return; const dx = e.clientX-d.x, dy = e.clientY-d.y; d.x = e.clientX; d.y = e.clientY; d.moved += Math.abs(dx)+Math.abs(dy); if(title.place==='skin') title.spinTo += dx*.011; else { title.sway[0] = Math.max(-5,Math.min(5,title.sway[0]-dx*.018)); title.sway[1] = Math.max(-1.6,Math.min(2.6,title.sway[1]+dy*.012)); }
});
for(const type of ['pointerup','pointercancel']) $('menu').addEventListener(type, e => { if(menu.page==='paint') return paintUp(e); const d = menu.drag; if(!d || d.id!==e.pointerId) return; menu.drag = null; if(type==='pointerup' && d.moved<10) poke(...nearTo(e)); });
function onScreen(x, y, z){ const p = new V3(x-title.eye.x,y-title.eye.y,z-title.eye.z).applyQuaternion(title.q.clone().invert()), ty = Math.tan(title.fov/2*RAD); return p.z>-.2 ? null : [p.x/-p.z/(ty*innerWidth/innerHeight)+title.slide[0], p.y/-p.z/ty+title.slide[1], 1/-p.z/ty]; }
function poke(nx, ny){                                                   // a tap: whoever stands there does something
  const wide = innerWidth/innerHeight, hit = (x,y,z,r) => { const p = onScreen(x,y,z); return p && Math.hypot((p[0]-nx)*wide,p[1]-ny)<r*p[2]+.03; }; if(title.place==='skin'){ if(title.model){ doing(title.model, ['jump','cheer','spin','wave'][Math.random()*4|0]); buzz(); } return; } if(!title.on) return;
  const m = title.me; if(m && hit(m.x,m.y+.95,m.z,1)){ doing(m, ['jump','spin','cheer','wave'][(menu.tap = (menu.tap||0)+1)%4]); return buzz(); } for(const p of title.herd) if(hit(p.x,p.y+.5,p.z,.8)){ p.hop = 0; p.bite = 0; puff(0,p,6); return buzz(); } if(title.place==='home') pokeLogo(nx,ny); else if(title.place==='work' && works.now && title.t-works.since>works.now.long) works.since = title.t-works.now.long-5.6;
}

/* ---- the controller in the menu: arrows or the left stick go from one thing to the next, cross picks, circle goes back ---- */
const pickable = () => { const root = lens.on ? lensRoot() : shelf.open ? $('shelf') : pageOf(menu.page); return root ? [...root.querySelectorAll('button,input:not([type=file]),a[href]')].filter(e => !e.disabled && e.getClientRects().length) : []; }, firstOf = p => p && (p.querySelector('.main') || p.querySelector('nav button, .body button'));
function light(e){ if(menu.lit!==e){ menu.lit?.classList.remove('lit'); menu.lit = e||null; if(e){ e.classList.add('lit'); e.scrollIntoView({block:'nearest'}); } } }
function stepTo(dx, dy){
  const all = pickable(); if(!all.length) return; const now = menu.lit && all.includes(menu.lit) ? menu.lit : null; if(!now) return light(firstOf(pageOf(menu.page))&&all.includes(firstOf(pageOf(menu.page))) ? firstOf(pageOf(menu.page)) : all[0]);
  if(now.type==='range' && dx){ now.value = Number(now.value)+dx*Number(now.step||1); now.dispatchEvent(new Event('input')); now.dispatchEvent(new Event('change')); return buzz(); }
  const a = now.getBoundingClientRect(), x = a.left+a.width/2, y = a.top+a.height/2; let best = null, cost = 1e9; for(const e of all){ if(e===now) continue; const b = e.getBoundingClientRect(), u = b.left+b.width/2-x, v = b.top+b.height/2-y, along = u*dx+v*dy, beside = dx ? Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top) : Math.min(a.right,b.right)-Math.max(a.left,b.left); if(along<6) continue; const c = along+(beside>4 ? 0 : 500-beside*3); if(c<cost){ cost = c; best = e; } } if(best){ light(best); buzz(); }
}
function menuPad(b, hit, axes, dt){
  const x = dead(axes[0]), y = dead(axes[1]), way = b[12] || y<-.55 ? '0,-1' : b[13] || y>.55 ? '0,1' : b[14] || x<-.55 ? '-1,0' : b[15] || x>.55 ? '1,0' : ''; if(b.some(Boolean) || way){ title.awake = performance.now(); menu.byPad = true; } if(title.launch || lens.going) return;
  if(menu.page==='controls' && !lens.type){ menu.out = b[1] ? (menu.out||0)+dt : 0; if(menu.out>.6){ menu.out = 0; goBack(); } return; }                  // here every button may be tried out, so only circle held down leaves
  if(way!==menu.held){ menu.held = way; menu.hold = .38; if(way) stepTo(...way.split(',').map(Number)); } else if(way && (menu.hold -= dt)<0){ menu.hold = .13; stepTo(...way.split(',').map(Number)); }
  const rx = dead(axes[2]), ry = dead(axes[3]); if(lensed()){ if(lensPad(b, hit, ry, dt)) return; } else if(rx||ry){ title.awake = performance.now(); if(title.place==='skin') title.spinTo += rx*dt*4; else { title.sway[0] = Math.max(-5,Math.min(5,title.sway[0]+rx*dt*9)); title.sway[1] = Math.max(-1.6,Math.min(2.6,title.sway[1]-ry*dt*5)); } }
  if(hit(0) && !lens.on){ const e = menu.lit && pickable().includes(menu.lit) ? menu.lit : shelf.open ? null : pageOf(menu.page).querySelector('.main'); if(!e) stepTo(0,1); else { e.click(); buzz(); } } if(hit(1) && !lens.on) shelf.open ? closeShelf() : goBack(); if(!lens.on && (hit(9) || hit(8)) && !title.on && menu.began && !shelf.open) enter(menu.vr); if(menu.page==='skin' && (hit(4) || hit(5))){ const all = ['',...Array.from({length:9},(_,i) => 'c'+i),...wardrobe.list.map(s => s.id)]; wear(all[(all.indexOf(wardrobe.at)+(hit(5) ? 1 : all.length-1))%all.length]); buzz(); }
}
