/* ---------- which way up ----------
   Everything is played with the phone on its side; only AR is better upright. The app turns the screen by itself. Chrome lets a page do that only on the whole screen, and
   only from a tap, so in a browser the game begins with one: "Tap to start". At the start of AR a cardboard sign asks to stand the phone up. It hangs level like a real one,
   because the motion sensor tells where down is, and it goes away once the phone stands. Where a page cannot turn the screen, the same sign asks for the other direction. */
const handheld = isTouch && Math.min(screen.width, screen.height)<620, onWhole = () => !!document.fullscreenElement, stance = {way:'side', free:false, can:true, busy:false, picking:-1e9, sign:null, said:{}, left:-1e9, awake:null};
async function takeScreen(){
  if(shell || !handheld || stance.busy || !onWhole() && navigator.userActivation?.isActive===false) return false; stance.busy = true;
  try{ if(!onWhole()) await document.documentElement.requestFullscreen({navigationUI:'hide'}); }catch(e){ return false; } finally { stance.busy = false; }
  return holdPhone(stance.way);
}
async function holdPhone(way){                                          // 'side' or 'up'. In the app shellStep does this
  stance.way = way; if(shell || !handheld || !onWhole()) return false;
  try{ await screen.orientation.lock(way==='up' ? 'portrait' : 'landscape'); return true; }catch(e){ if(e.name==='NotSupportedError' || e.name==='TypeError') stance.can = false; return false; }
}
const uprightFirst = () => shell || !handheld || stance.free ? null : Promise.race([holdPhone('up'), new Promise(r => setTimeout(r,1100))]);      // Chrome's own AR keeps the screen the way it is when it starts
function afterAR(){ dropSign(); stance.left = performance.now(); if(!shell && handheld) onWhole() ? holdPhone('side') : (stance.way = 'side'); }
// whoever has left the whole screen gets it back with the next tap. Not when that tap opens a list of files, for which the browser wants the tap to itself
document.addEventListener('click', e => { if(e.target.type==='file'){ stance.picking = performance.now(); return; } if(!shell && handheld && stance.can && !onWhole() && performance.now()-stance.picking>700 && !e.target.closest?.('a,label')) takeScreen(); });
addEventListener('pointerup', e => { if(playing && e.pointerType==='touch' && !shell && handheld && stance.can && !onWhole()) takeScreen(); });
document.addEventListener('fullscreenchange', () => { if(!onWhole() && performance.now()-stance.left<1500 && navigator.userActivation?.isActive) takeScreen(); });          // the end of Chrome's own AR also ends the whole screen
$('menu').addEventListener('click', () => { if(menu.page==='tap') openUp(); });
async function openUp(){ showPage('home', true); await takeScreen(); setTimeout(() => { if(title.on && !playing && !wideScreen()) askTurn('side'); }, 600); }
async function stayAwake(){ if(shell || !playing && !lens.on || stance.awake || document.hidden) return; try{ const l = stance.awake = await navigator.wakeLock.request('screen'); l.addEventListener('release', () => { if(stance.awake===l) stance.awake = null; }); }catch(e){} }
const letSleep = () => { stance.awake?.release?.().catch(()=>{}); stance.awake = null; };
document.addEventListener('visibilitychange', () => { if(!document.hidden){ title.awake = performance.now(); stayAwake(); } }); document.addEventListener('input', () => { title.awake = performance.now(); });
// in the app a swipe from the edge arrives here and not at Android: in the menu it means "back", like everywhere on the phone
if(shell){ let from = null; addEventListener('pointerdown', e => { from = !playing && e.isPrimary && (e.clientX<24 || e.clientX>innerWidth-24) ? {id:e.pointerId, x:e.clientX, y:e.clientY} : null; }, true); addEventListener('pointerup', e => { const f = from; from = null; if(!f || f.id!==e.pointerId || playing) return; const d = (e.clientX-f.x)*(f.x<innerWidth/2 ? 1 : -1); if(d>56 && Math.abs(e.clientY-f.y)<d) window.cbvrBack(); }, true); }

/* how far the phone is turned away from standing upright, in degrees, to the left counts up. null: it lies flat, or nobody knows */
function leanOf(){
  if(ar.on && ar.way==='phone' && ar.mode==='on'){ const x = ar.pose.R[3], y = ar.pose.R[4]; return Math.hypot(x,y)<.34 ? null : Math.atan2(x,y)/RAD+screenAngle(); }
  if(!orient || orient.beta===null) return null; const b = orient.beta*RAD, c = (orient.gamma||0)*RAD, x = -Math.cos(b)*Math.sin(c), y = Math.sin(b); return Math.hypot(x,y)<.34 ? null : Math.atan2(x,y)/RAD;
}
const wrapped = a => ((a+180)%360+360)%360-180;

/* ---- the sign ---- */
const ASKS = {
  up:[['This side up!','Stand your phone up. Nobody builds a statue lying down.'],['Timber!','Your phone fell over. Stand it up and we can build.'],['Whoa, sideways!','Stand your phone up before the sheep slide off.'],['Psst, up here!','Statues like it tall. Stand your phone up.']],
  side:[['Too much sky!','Turn your phone on its side, there is more island to see.'],['Timber!','Lay your phone on its side: these islands are wide.']]
}, CHEERS = ['Much better!','There we go!','Ta-da!','Nailed it!'];
function askTurn(way){
  if(stance.sign || stance.free || !handheld) return; const up = way==='up', lean = leanOf(); if(up ? lean!==null ? Math.abs(lean)<26 : !wideScreen() && !onWhole() : wideScreen()) return;      // it is that way already
  const n = stance.said[way] = ((stance.said[way] ?? (Math.random()*4|0))+1)%ASKS[way].length, guy = document.createElement('canvas'), now = performance.now(); guy.width = 48; guy.height = 96; try{ portrait(guy, skinPoints(), nowSkin()?.slim); }catch(e){ console.error(e); }
  stance.sign = {way, up, guy, t0:now, last:now, lean:lean===null ? undefined : lean, side:lean<0 ? -1 : 1, turned:screenAngle(), ang:lean===null ? 0 : wrapped(lean-screenAngle()), vel:still2 ? 0 : 150, ok:0, bye:0, live:0, hop:0,
    cubes:['#f7b733','#c23a34','#2f6fd0','#7fcf4f','#f787bd'].map((ink,i) => ({ink, x:(i%2 ? 9 : -9)+i, y:-30+i*11, u:0, v:0, r:i*1.3}))};
  [$('signHead').textContent, $('signText').textContent] = ASKS[way][n]; $('signNo').textContent = !up ? 'Stay upright' : ar.way==='phone' ? 'Skip' : 'Stay sideways'; $('sign').className = 'on'; document.body.classList.add('signed'); stepSign();
}
function dropSign(){ if(!stance.sign) return; stance.sign = null; $('sign').className = ''; document.body.classList.remove('signed'); for(const b of document.querySelectorAll('#sign i')) b.remove(); }
$('signNo').onclick = () => { const s = stance.sign; if(!s || s.bye) return; if(!(s.up && ar.way==='phone')){ stance.free = true; if(s.up) holdPhone('side'); } dropSign(); ar.since = performance.now(); };
function stepSign(){
  const S = stance.sign; if(!S) return; const now = performance.now(), dt = Math.min(.05,(now-S.last)/1000), t = (now-S.t0)/1000, lean = leanOf(), angle = screenAngle(), card = $('signCard'); S.last = now;
  if(lean!==null){ S.lean = lean; if(Math.abs(lean)>45 && Math.abs(lean)<135) S.side = lean<0 ? -1 : 1; } if(angle!==S.turned){ S.ang = wrapped(S.ang-(angle-S.turned)); S.turned = angle; }             // the screen itself has turned: the sign hangs as before
  const there = !S.up ? wideScreen() : S.lean===undefined ? t>(wideScreen() ? 9 : 5) : Math.abs(S.lean)<26 || ar.way==='phone' && t>25; S.ok = there ? S.ok+dt : 0;
  if(!S.bye && S.ok>.22 && t>.7){                                       // it stands: a cheer, and the sign flies off
    S.bye = now; buzz(); navigator.vibrate?.(24); $('signHead').textContent = CHEERS[Math.random()*4|0]; $('signText').textContent = S.up ? ar.show ? 'Now look for some free floor.' : 'Now look for a table.' : 'Off we go.'; $('sign').classList.add('bye');
    if(!still2) for(let i=0;i<26;i++){ const b = document.createElement('i'), a = Math.random()*6.283, d = 110+Math.random()*190; b.style.cssText = `--x:${Math.cos(a)*d|0}px;--y:${Math.sin(a)*d-40|0}px;--r:${Math.random()*900-450|0}deg;background:${S.cubes[i%5].ink};animation-duration:${.7+Math.random()*.5}s`; $('sign').append(b); }
  }
  const gone = S.bye ? (now-S.bye)/1000 : 0; if(gone>1.45){ dropSign(); ar.since = now; return; } if(gone>1.05) $('sign').classList.add('off');
  const want = S.lean===undefined ? 0 : wrapped(S.lean-angle), d = wrapped(want-S.ang); if(still2) S.ang = want; else { S.vel += (d*72-S.vel*6.4)*dt; S.ang = wrapped(S.ang+S.vel*dt); }          // on its nail it swings a little
  const fall = still2 ? 1 : bounce(t/.5), up2 = gone>1.05 && !still2 ? (gone-1.05)/.4 : 0, fit = Math.min(1, Math.min(innerWidth,innerHeight)/330); card.style.transform = `rotate(${S.ang.toFixed(2)}deg) translateY(${((fall-1)*420-up2*up2*520).toFixed(1)}px) scale(${fit.toFixed(3)})`;
  drawSign(S, t, dt); let went = false; const next = () => { if(!went){ went = true; stepSign(); } }; requestAnimationFrame(next); setTimeout(next, 40);        // Chrome's own AR may hold back the page's own beat
}
// a phone like yours, with you in it and some loose blocks. It shows what to do, and as soon as you turn the real one it turns along
function drawSign(S, t, dt){
  const c = $('signPic'), k = Math.min(3,devicePixelRatio||1), W = 250, T3 = 136, g = c.getContext('2d'); if(c.width!==Math.round(W*k)){ c.width = Math.round(W*k); c.height = Math.round(T3*k); } g.setTransform(k,0,0,k,0,0); g.clearRect(0,0,W,T3);
  const lying = -S.side*90, p = t%3.5, back = q => 1+2.6*(q-1)**3+1.6*(q-1)**2, thud = q => q<.55 ? (q/.55)**2 : 1-.16*Math.sin((q-.55)/.45*Math.PI)*(1-(q-.55)/.45); let from = S.up ? lying : 0, to = S.up ? 0 : lying, demo = p<.8 ? from+Math.sin(p*21)*5*Math.min(1,p*2) : p<1.35 ? from+(to-from)*(S.up ? back((p-.8)/.55) : thud((p-.8)/.55)) : p<2.9 ? to : to+(from-to)*(S.up ? thud((p-2.9)/.6) : back((p-2.9)/.6));
  const moved = S.lean===undefined ? 0 : S.up ? Math.abs(Math.abs(S.lean)-90) : Math.abs(S.lean); S.live = ease(S.live, moved>11 || S.bye ? 1 : 0, dt, 9); const real = S.lean===undefined ? to : S.bye && S.up ? S.lean*Math.max(0,1-(performance.now()-S.bye)/300)*-1 : -S.lean, a = (demo+wrapped(real-demo)*S.live)*RAD, glad = S.bye || (S.live>.5 ? Math.abs(wrapped(a/RAD-to))<24 : p>1.35 && p<2.9);
  g.fillStyle = 'rgba(84,44,14,.86)'; for(const x of [27,223]){ const y = 34-(still2 ? 0 : Math.abs(Math.sin(t*4.2))*7); g.beginPath(); for(const [u,v] of [[0,0],[21,26],[8,26],[8,60],[-8,60],[-8,26],[-21,26]]) g.lineTo(x+u,y+v); g.fill(); g.fillRect(x-21,101,42,6); }          // the arrows that stand on every box
  g.save(); g.translate(W/2,T3/2); g.rotate(a); const plate = (x,y,w,h,r,ink) => { g.fillStyle = ink; g.beginPath(); g.roundRect ? g.roundRect(x,y,w,h,r) : g.rect(x,y,w,h); g.fill(); }; plate(-34,-61,68,122,11,'#07131f'); plate(-31,-58,62,116,9,'#54677c'); plate(-28.5,-55.5,57,111,7,'#07131f'); plate(-26,-53,52,106,5,'#8fd3f7'); g.clip();
  const turn = S.up ? 0 : S.side*Math.PI/2, [w,h] = S.up ? [26,53] : [53,26], ground = h-17, all = a+turn; g.rotate(turn); const sky = g.createLinearGradient(0,-h,0,h); sky.addColorStop(0,'#5fb0f5'); sky.addColorStop(1,'#d9f3ff'); g.fillStyle = sky; g.fillRect(-w,-h,w*2,h*2);
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(-w+5,-h+15,18,6); g.fillRect(-w+10,-h+11,9,4); g.fillRect(w-20,-h+26,15,5); g.fillStyle = '#8a5a34'; g.fillRect(-w,ground,w*2,20); g.fillStyle = '#5f9e36'; g.fillRect(-w,ground,w*2,6); g.fillStyle = '#8fdc55'; g.fillRect(-w,ground,w*2,3);
  const gx = Math.sin(all)*420, gy = Math.cos(all)*420, B = S.cubes, r = 5.4; for(let n=0;n<3;n++){ const q = dt/3; for(const b of B){ b.u = (b.u+gx*q)*(1-q*.6); b.v = (b.v+gy*q)*(1-q*.6); b.x += b.u*q; b.y += b.v*q; }          // the blocks tumble to wherever down is
    for(let i=0;i<B.length;i++) for(let j=i+1;j<B.length;j++){ const m = B[i], o = B[j], x = o.x-m.x, y = o.y-m.y, l = Math.hypot(x,y)||.01; if(l<r*2.1){ const f = (r*2.1-l)/2, ux = x/l, uy = y/l, s = (o.u-m.u)*ux+(o.v-m.v)*uy; m.x -= ux*f; m.y -= uy*f; o.x += ux*f; o.y += uy*f; if(s<0){ m.u += ux*s*.7; m.v += uy*s*.7; o.u -= ux*s*.7; o.v -= uy*s*.7; } } }
    for(const b of B){ if(b.x<-w+r){ b.x = -w+r; b.u = Math.abs(b.u)*.36; b.v *= .985; } if(b.x>w-r){ b.x = w-r; b.u = -Math.abs(b.u)*.36; b.v *= .985; } if(b.y<-h+r){ b.y = -h+r; b.v = Math.abs(b.v)*.36; b.u *= .985; } if(b.y>ground-r){ b.y = ground-r; b.v = -Math.abs(b.v)*.36; b.u *= .985; } b.r += b.u*q/r; } }
  const cube = b => { g.save(); g.translate(b.x,b.y); g.rotate(Math.abs(b.u)+Math.abs(b.v)<9 ? Math.round(b.r/(Math.PI/2))*Math.PI/2 : b.r); g.fillStyle = '#07131f'; g.fillRect(-6.2,-6.2,12.4,12.4); g.fillStyle = b.ink; g.fillRect(-5,-5,10,10); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(-5,-5,10,2.2); g.restore(); };
  B.slice(0,3).forEach(cube); const beat = glad && !still2 ? Math.abs(Math.sin(t*8.5)) : 0; S.hop = ease(S.hop, beat, dt, 26); g.save(); g.translate(0,ground+1-S.hop*(S.bye ? 15 : 10)); g.rotate(glad ? Math.sin(t*8.5)*.09 : Math.sin(t*13)*.13); g.scale(1+(.5-S.hop)*.09,1-(.5-S.hop)*.09); g.imageSmoothingEnabled = false; const tall = S.up ? 44 : 30; g.drawImage(S.guy,-tall/4,-tall,tall/2,tall); g.restore(); B.slice(3).forEach(cube);
  g.restore();
}
