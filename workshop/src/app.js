/* ---------- the Android app around the game ----------
   The app shows this same page and adds what a browser cannot do: it reads the motion of the controller (Android gives that to apps, not to pages), keeps a copy of its own
   of everything that is saved, and knows the phone's ways to turn the screen, save a file and share a link. In a browser "shell" is null and nothing here does anything. */
const shell = window.cbvrApp || null, inApp = {mode:-1, way:-1, cut:'', ask:0, note:'', since:0, pull:null, pressed:0, bits:0, sticks:'', seen:false, had:-1e9, hole:[0,0,0,0], turned:0};
// Cardboard keeps clear of the camera hole, like Chrome does on the whole screen: the lenses then stand in front of the same places in the app and in the browser
const cardRoom = () => { const [t,r,b,l] = inApp.hole; return [innerWidth-l-r, innerHeight-t-b]; };
if(shell){
  document.documentElement.classList.add('inapp'); try{ shell.mode(inApp.way = 2); }catch(e){}          // on its side from the first moment
  try{                                                                   // Android's page storage goes to disk in its own time, sometimes minutes later. The app writes at once, so its copy is never the older one
    for(const k of shell.names().split('\n')) if(k){ const v = shell.kept(k); if(typeof v==='string' && localStorage.getItem(k)!==v) localStorage.setItem(k, v); }
    const {setItem, removeItem} = Storage.prototype, ours = (s,k) => s===localStorage && String(k).startsWith('cbvr');
    Storage.prototype.setItem = function(k, v){ setItem.call(this, k, v); if(ours(this,k)) shell.keep(String(k), String(v)); };
    Storage.prototype.removeItem = function(k){ removeItem.call(this, k); if(ours(this,k)) shell.drop(String(k)); };
  }catch(e){ console.error(e); }
}
// the phone's back button: closes what is open, then goes to the menu. False: nothing left to close here
window.cbvrBack = () => { if(bag.open) closeBag(); else if(team.open) closeTeam(); else if(shelf.open) closeShelf(); else if(playing) openMenu(true); else if(lens.on && menu.page===basePage()) lensOff(); else return goBack(); return true; };
/* Once a frame: tell the app what goes on, and fetch what the controller did since the last frame. The answer is "flags;buttons;sticks;motion".
   flags: 1 a controller is there, 2 with a motion sensor, 4 its touchpad is pressed, 8 the app itself saw buttons or sticks move.
   motion: six whole numbers for every reading: 1 pull or 4 turning, time since the last one by the controller's clock and by the phone's (in millionths of a second), and x, y, z */
function shellStep(){
  const now = performance.now(), m = !playing ? lens.on ? 2 : 0 : ar.on && !ar.eyes ? 3 : vr ? 2 : 1, w = m===3 ? (stance.free || ar.way==='plain' ? 2 : 3) : m || now-title.awake<180000 ? 2 : 0;        // for the app 2 is "on its side", 3 "as the phone is held", and 0 lets the screen go dark in a menu that was left alone
  if(m!==inApp.mode || w!==inApp.way){ if(w!==inApp.way) shell.mode(inApp.way = w); inApp.mode = m; document.documentElement.classList.toggle('inplay', m>0); document.documentElement.classList.toggle('incard', m===2); inApp.ask = 0; inApp.turned = now; }
  if(shell.walk) strollShell(); if(shell.rate){ const r = RATES[$('cap').value] || (!playing && !lens.on && !titleShows() ? 60 : 0); if(r!==inApp.rate) shell.rate(inApp.rate = r); if(now>=(inApp.warm||0)){ inApp.warm = now+4000; const t = shell.heat(); if(t>=3 && !inApp.hot && !RATES[$('cap').value]){ inApp.hot = true; tell('Your phone is hot. 60 pictures a second until it has cooled down', 5000); } else if(t<2) inApp.hot = false; } }
  if(now>=inApp.ask){ inApp.ask = now+(now-inApp.turned<3000 ? 100 : 400); const c = shell.cut(); if(c!==inApp.cut){ inApp.cut = c; inApp.hole = c.split(',').map(v => Number(v)||0); inApp.hole.forEach((v,i) => document.documentElement.style.setProperty('--cut'+'TRBL'[i], v+'px')); if(vr) resize(); } }
  const [flags,bits,sticks,list] = shell.pad().split(';'), f = Number(flags); inApp.bits = Number(bits); inApp.sticks = sticks; inApp.seen = !!(f&8); inApp.pressed = f&4 ? inApp.pressed || now : 0;
  if(list){ const v = list.split(',').map(Number); for(let i=0;i+5<v.length;i+=6){
    if(v[i]===1) inApp.pull = [v[i+3]/9806.65, v[i+4]/9806.65, v[i+5]/9806.65];
    else if(v[i]===4){ const own = v[i+1], dt = own>0 && own<1e5 ? own : v[i+2], p = inApp.pull || [0,0,0]; feel(v[i+3]/1e4, v[i+4]/1e4, v[i+5]/1e4, p[0], p[1], p[2], Math.min(.05, Math.max(0, dt/1e6))); } } }
  if(f&2) inApp.had = now; else inApp.since = now; const there = now-inApp.had<3000; if(gyroSeen && !there){ gyroSeen = 0; inApp.pull = null; }          // a short gap changes nothing
  const note = there ? gyroSeen ? '' : now-inApp.since>6000 ? 'the controller is there, but no motion comes in ('+shell.about()+')' : 'the controller is there, move it a little…' : f&1 ? 'Android finds no motion sensor in this controller ('+shell.about()+')' : 'turn the controller on';
  if(note!==inApp.note){ inApp.note = note; if(note) sayHID(note); }
}
// a press on the touchpad lasts a moment. Android also reports a light tap as a press, but one that is over at once: that does not count
const shellPress = () => inApp.pressed>0 && performance.now()-inApp.pressed>55;
function shellPad(){                                                     // buttons and sticks as the app sees them, for the case that the page itself is told nothing
  if(!inApp.seen) return null; if(!padOn) $('sPad').innerHTML = '<b>connected</b>'; const b = [...Array(17).keys()].map(i => !!(inApp.bits>>i&1)); b[17] = shellPress(); return {buttons:b, axes:inApp.sticks.split(',').map(v => v/1000)};
}
// where the app can be had: it lies next to this page on the site
const appFile = () => /\.github\.io$/.test(location.hostname) ? new URL('Cardboard-Blocks-VR.apk', location.origin+location.pathname).href : '';

