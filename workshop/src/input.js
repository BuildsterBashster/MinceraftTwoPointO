/* ---------- menu and input ---------- */
function openMenu(flat){
  if(playing && inGarden()){ const eyes2 = vr; closeShelf(); shutTeam(); closeBag(); saveNow(); playing = walking = false; releaseTouch(); touchShown = false; $('touch').style.display = 'none'; $('menu').style.display = ''; $('open').style.display = 'none'; menu.vr = vr; vr = false; letSleep(); resize(); title.place = 'home'; showPage('pause', true); if(eyes2 && flat!==true) lensOn(); return; }          // a pause in the garden: you stay in it
  const canvas2 = ar.on || inGarden(), eyes2 = vr && playing && flat!==true; leaveAR(); leaveGarden(); closeShelf(); shutTeam(); closeBag(); playing = false; letSleep(); walking = false; releaseTouch(); touchShown = false; $('touch').style.display='none'; $('menu').style.display=''; $('open').style.display='none'; menu.vr = vr; vr = false; resize(); if(canvas2 && !net.on){ enterTitle('work'); menu.trail = ['home']; showPage('statues', true); } else { title.place = 'home'; showPage('pause', true); } if(eyes2) lensOn(); else if(title.on) newerPage(); }
async function start(useVR, stay){                                       // stay: straight on out of the menu in Cardboard, so nothing turns and nothing needs saying
  lensShut();
  leaveTitle(); shutTeam(); menu.began = true; document.body.classList.remove('leaving','titled');
  vr = useVR; playing = true; stayAwake(); resize(); $('menu').style.display='none'; $('open').style.display = 'block';
  walking = false; breaking = false; closeBag();
  if(inGarden()){ if(!useVR && yard.big) atGate(); if(!stay) greet(); }
  else if(vr && !stay){ tell('Look down + tap: walk', 4000);
    setTimeout(()=>{ if(vr&&playing){ tell(padOn ? 'Create button: menu' : lookOnly() ? 'Look up + tap: menu' : 'Look up + tap: blocks, menu', 4000); } }, 4000); }
  if(!stay) recenter();
}
async function enter(useVR){
  // iPhone asks for sensor access, and only straight from a tap
  askMotion();
  try{ const p = window.claude && await window.claude.use('permissions'); if(p) await p.request(['motion']); }catch(e){}
  if(!shell && (useVR || isTouch)){ try{ if(!onWhole()) await document.documentElement.requestFullscreen(); }catch(e){} try{ await screen.orientation.lock('landscape'); }catch(e){} }          // the app is full screen anyway, and turns by itself (turn.js)
  takeOff(() => { headOffset = null; start(useVR); });
  setTimeout(()=>{ if(!orient) $('sHead').textContent = 'no sensor data here (drag or right stick to look)'; }, 4500);
}
$('vr').onclick = () => enter(true);
$('flat').onclick = () => { enter(false); if(packHint) setTimeout(() => tell(packHint, 8000), 1800); };
$('hid').onclick = connectHID;
$('open').onclick = () => lens.on ? lensOff() : openMenu(true);           // a finger on the button means that the phone is out of the viewer
$('reset').onclick = () => twice($('reset'), true, () => { atHome(() => { edits = new Map(); unpackPigs({}); clearChunks(); spawn(); save(); }); $('reset').textContent = 'Start over'; say('The same land again, with nothing built on it'); if(title.on) surveyWorld(home.world, home.pos[0], home.pos[2], home.edits); });
const KEPT_AS = {dist:'cbvr-chunks', sim:'cbvr-sim', cap:'cbvr-cap', gfx:'cbvr-gfx', sky:'cbvr-sky', weather:'cbvr-weather'};
function showSlider(id){
  const e = $(id), v = Number(e.value), text = id==='sky' ? (van.want==='artwork' ? DAYTIME : HOURS)[v] : id==='weather' ? WEATHERS[v] : id==='gfx' ? ['Auto','Low','Medium','High'][v] : id==='cap' ? ['Unlimited','60, cooler','30, coolest'][v] : (n => n ? n+(n>1 ? ' chunks' : ' chunk') : 'Auto')((id==='sim' ? SIM_STEPS : FAR_STEPS)[v]);
  e.style.setProperty('--p', (v-e.min)/(e.max-e.min)); e.style.setProperty('--n', e.max-e.min);
  e.setAttribute('aria-valuetext', text); $(id+'Out').textContent = text;
}
$('ownFeet').onchange = () => { try{ localStorage.setItem('cbvr-feet', $('ownFeet').checked ? '1' : '0'); }catch(e){} };
$('boomOn').onchange = () => { try{ localStorage.setItem('cbvr-boom', $('boomOn').checked ? '1' : '0'); }catch(e){} };
$('fiends').onchange = () => { try{ localStorage.setItem('cbvr-fiends', $('fiends').checked ? '1' : '0'); }catch(e){} };
$('cool').onchange = () => { try{ localStorage.setItem('cbvr-cool', $('cool').checked ? '1' : '0'); }catch(e){} };
$('autoJump').onchange = () => { try{ localStorage.setItem('cbvr-autojump', $('autoJump').checked ? '1' : '0'); }catch(e){} };
for(const l of LOOKS) $('look-'+l).onclick = () => chooseLook(l);
for(const id of ['dist','sim','cap','gfx','sky','weather']){
  $(id).oninput = () => showSlider(id);
  $(id).onchange = () => { try{ localStorage.setItem(KEPT_AS[id], id==='gfx' ? GFX[$(id).value] : id==='dist' ? farWish() : id==='sim' ? SIM_STEPS[$(id).value] : $(id).value); }catch(e){} };
}
$('export').onclick = async () => {
  const data = JSON.stringify({...atHome(snapshot), statues:shelfBackup(), skins:skinBackup()}), filename = 'cardboard-blocks-save.json';
  try{
    if(shell) return say(shell.save(filename, data) ? 'Backup saved in your Downloads' : 'The backup could not be saved');
    if(window.claude){
      const d = await window.claude.use('downloads');
      if(!d) return say('Downloads are not available here');
      await d.save({filename, data});
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([data], {type:'application/json'})); a.download = filename; a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href), 1000);
    }
    say('Backup sent to your downloads');
  }catch(e){ say('Backup was not downloaded'); }
};
$('import').onclick = () => $('file').click();
$('file').onchange = async e => {
  const f = e.target.files[0]; if(!f) return;
  try{ const d = JSON.parse(await f.text()), ok = atHome(() => restore(d)), n = ok ? shelfFrom(d.statues) : 0; if(ok) await skinsFrom(d.skins); say(ok ? 'Backup loaded'+(n ? ', with '+n+(n===1 ? ' statue' : ' statues') : '') : 'That is not a save from this game'); }
  catch(err){ say('Could not read that file'); }
  e.target.value = '';
};
/* ---------- touch and mouse ---------- */
const clampPitch = v => Math.max(-1.5, Math.min(1.5, v));
// act on the block under the finger, not only the one in the middle
function actAt(px, py, isBreak){
  if(!blockReady() || lookOnly()) return;
  const h = Math.tan(37.5*RAD), dir = new V3((px/innerWidth*2-1)*h*innerWidth/innerHeight, (1-py/innerHeight*2)*h, -1).applyQuaternion(view.q).normalize();
  const aimed = target; target = aim(new V3(view.x,view.y,view.z), dir, 8);
  isBreak ? destroy() : place(); target = aimed;
}
// Cardboard has one button: where you look decides what it does
function vrTap(){
  if(bag.open) return bagPress(padOn ? bag.at : bag.point);
  const up = new V3(0,0,-1).applyQuaternion(headQ).y;
  if(lookOnly()){ if(!padOn){ if(up>.82) openMenu(); else walking = !walking; } return; } if(bigNow() && yard.at>=0) return deskPress(yard.at);
  if(padOn) return place();
  if(up < -.88 && !bigNow()){ const now = performance.now(); if(riding || behind.boat) getOff(); else if(inGarden() && now-yard.look<420){ yard.look = 0; setFlying(!yard.fly); walking = yard.fly; } else { yard.look = now; walking = !walking; } return; }
  if(up > .82) return openBag();
  breaking ? destroy() : place();
}
const drags = new Map();
canvas.addEventListener('pointerdown', e => {
  if(lensed()) return lensTap(); if(!playing || ar.on) return;
  if(vr) return vrTap();
  if(bag.open) return closeBag();
  const d = {x:e.clientX, y:e.clientY, moved:0, button:e.button, held:false};
  if(e.pointerType==='touch') d.timer = setTimeout(()=>{ if(d.moved<12){ d.held = true; actAt(d.x,d.y,true); } }, 420);
  drags.set(e.pointerId, d);
});
addEventListener('pointermove', e => {
  const d = drags.get(e.pointerId); if(!d) return;
  const dx=e.clientX-d.x, dy=e.clientY-d.y; d.x=e.clientX; d.y=e.clientY; d.moved+=Math.abs(dx)+Math.abs(dy);
  player.yaw -= dx*.005;
  if(!(orient && sensing())) player.pitch = clampPitch(player.pitch - dy*.005);
});
function endDrag(e, tapped){
  const d = drags.get(e.pointerId); if(!d) return;
  drags.delete(e.pointerId); clearTimeout(d.timer);
  if(tapped && playing && !d.held && d.moved<12) actAt(d.x, d.y, d.button===2);
}
addEventListener('pointerup', e => endDrag(e, true));
addEventListener('pointercancel', e => endDrag(e, false));
addEventListener('contextmenu', e => e.preventDefault());

let joyId = null;
function joyMove(e){
  const r = $('joy').getBoundingClientRect();
  let x = (e.clientX-r.left-r.width/2)/45, y = (e.clientY-r.top-r.height/2)/45;
  const len = Math.hypot(x,y); if(len>1){ x/=len; y/=len; }
  touch.x = x; touch.y = y; $('knob').style.transform = `translate(${x*38}px,${y*38}px)`;
}
function joyEnd(){ joyId = null; touch.x = touch.y = 0; $('knob').style.transform = ''; }
$('joy').addEventListener('pointerdown', e => { joyId = e.pointerId; $('joy').setPointerCapture(joyId); joyMove(e); });
$('joy').addEventListener('pointermove', e => { if(e.pointerId===joyId) joyMove(e); });
for(const type of ['pointerup','pointercancel','lostpointercapture']) $('joy').addEventListener(type, joyEnd);
$('bOff').onclick = () => { if(riding || behind.boat) getOff(); };
for(const [id,name] of [['bJump','jump'],['bPlace','place'],['bBreak','break']]){
  const btn = $(id);
  btn.addEventListener('pointerdown', e => { btn.setPointerCapture(e.pointerId); btn.classList.add('down'); touch[name] = true; touch.repeat = .35;
    if(name==='place') place(); else if(name==='break') destroy(); });
  for(const type of ['pointerup','pointercancel','lostpointercapture']) btn.addEventListener(type, ()=>{ touch[name] = false; btn.classList.remove('down'); });
}
function releaseTouch(){ joyEnd(); touch.jump = touch.place = touch.break = false; for(const d of drags.values()) clearTimeout(d.timer); drags.clear(); }

