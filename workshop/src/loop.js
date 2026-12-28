/* ---------- automatic quality: keeps the frame rate up ---------- */
// from best to lightest (the last three also skip the smoothing inside textures): sharpness, render distance (chunks), shadow map size, how far plants are drawn (blocks),
// how far distant land shows every single block, and how far you can see at all. Sharpness 1 is every pixel of the screen
const STEPS = [[1,7,2048,64,240,576],[1,6,2048,56,208,512],[1,5,2048,50,176,480],[.85,5,2048,46,160,448],[.75,4,2048,42,128,384],[.65,4,1024,36,96,320],[.55,3,1024,30,64,256],[.45,3,1024,24,0,192],[.38,2,1024,18,0,0],[.33,2,0,0,0,0]];
const GFX = ['', '6', '3', '1'], ROWS = {6:7, 3:4, 1:1};      // the Graphics slider: Auto, Low, Medium, High, and their rows in the list above
const PHONE = matchMedia('(pointer:coarse)').matches;
let level = PHONE ? 3 : 2, best = 0, calm = 0, slow = 0, settle = 2, full = 60, retry = 0;          // full: the pictures a second it aims for
/* The render distance in chunks, as in Java Edition: so far one sees, and there the haze closes. 0: as far as the phone can. The nearest chunks are there with everything, those behind them in plain blocks */
const FAR_STEPS = [0,2,3,4,5,6,8,10,12,16,20,24,32], SIM_STEPS = [0,1,2,3,4,5,6,8], RATES = [0,60,30], hz = {now:60, gaps:[]}, farWish = () => FAR_STEPS[$('dist').value]||0;
let fps = 60, eachMs = 0, frames = 0, since = performance.now();
/* How long the graphics chip works on one picture, asked now and then. With time to spare the game goes straight to the
   sharpest step that still fits, instead of feeling its way up. */
let load = 0, asked = 0, asking = false; const ping = new MessageChannel(), cost = l => STEPS[l][0]**2*(1+.05*STEPS[l][1])+STEPS[l][4]/900;
function askLoad(now){
  if(asking || now-asked<(slow || calm<3 && level>best ? 500 : 2500)) return;
  const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t = performance.now(), l = level; if(!mark) return;
  gl.flush(); asking = true; asked = now;
  ping.port1.onmessage = () => {
    const ms = performance.now()-t;
    if(!lost && ms<80 && gl.getSyncParameter(mark, gl.SYNC_STATUS)!==gl.SIGNALED) return void setTimeout(() => ping.port2.postMessage(0), 1);
    asking = false; if(!lost) gl.deleteSync(mark);
    if(l===level) load = load ? load*.75+ms*.25 : ms;
  };
  ping.port2.postMessage(0);
}
// the islands behind the menu run at full speed only while somebody is there
const lively = now => titleShows() && (now-title.awake<40000 || title.fly || title.launch || paint.on);
function tune(now){
  if(!playing && !lens.on && !lively(now)){ frames = 0; since = now; return; } frames++;
  if(now-since < 2000) return;
  fps = Math.round(frames*1000/(now-since)); eachMs = work2.sum/Math.max(1,frames); work2.sum = 0; frames = 0; since = now; const seen = shell && shell.screen ? shell.screen().split(' ') : [hz.now]; $('rate').textContent = $('showFps').checked ? fps+' fps · screen '+seen[0]+(seen[1]>seen[0] ? ' of '+seen[1] : '')+' Hz\n'+eachMs.toFixed(1)+' ms game · '+load.toFixed(1)+' ms graphics\n'+stats.draws+' draws · '+close.live+' of '+nearby().length+' animals · '+Math.round(quality*100)+'% sharp' : '';          // three short lines, so that nothing lies under the Menu button
  const top = RATES[$('cap').value]||999, aim = Math.min(top, hz.now); if(full!==30 || aim>=60 && fps>45) full = level<5 ? aim : Math.min(60,aim);          // on a fast screen the picture gets a little softer for more pictures a second, but only a little
  if(GFX[$('gfx').value] || !playing && !title.on && !lens.on || $('fog').classList.contains('on') || queue.length || done.length || settle-- > 0) return;
  if(fps < full*.82){
    calm = 0;
    // some phones hold every page at 30 to save power. The graphics chip then has time to spare, and lowering the picture would not help
    if(slow>=2 && fps>=28 && fps<=31 && load<14 && top>30){ full = 30; level -= slow; best = slow = 0; settle = 1; return; }
    if(level<STEPS.length-1){ level++; slow++; best = level; retry = now+60000; settle = 1; load = 0; }
  } else {
    slow = 0;
    if(now>retry) best = 0;
    if(full<60 && top>30 || fps<full*.95 || level<=best) return;
    if(load>.8){ let l = best; while(l<level && load*cost(l)/cost(level)>540/full) l++; if(l<level){ level = l; calm = load = 0; settle = 1; } }
    else if(++calm>=3){ level--; calm = 0; settle = 1; }
  }
}
function applyQuality(){
  const s = STEPS[ROWS[GFX[$('gfx').value]]||level], far = title.on ? 0 : farWish(), all = far ? far*CS : s[5]*(vr ? .75 : 1);
  radius = title.on ? 7 : far ? Math.min(far,s[1]) : s[1]; if(bigNow()) radius = Math.max(radius, Math.ceil(work.n*.085+1.6));                       // the first step of the slider means Auto. A plate on the table is always there as a whole
  const wide = all>radius*CS+8 && workers.length ? Math.round(all) : 0, full = Math.round(Math.min(all, Math.max(s[4],far ? 96 : 0)*(vr ? .75 : 1)));     // distant land; Cardboard draws everything twice, so a little less of it is there block by block
  if(title.on ? vista || fine : vista!==wide || fine!==full){ vista = title.on ? 0 : wide; fine = title.on ? 0 : full; plan.stale = true; }
  if(quality!==s[0]){ quality = s[0]; resize(); }
  const cast = van.on && !room ? 0 : s[2]; if(shadow.size!==cast) setShadowSize(cast);          // Vanilla has no cast shadows, only the one of a statue on the real table
  const block = STEPS.indexOf(s) < STEPS.length-3 ? G.fine : G.plain;
  if(block!==G.block || G.set!==G.tex){
    G.block = block; G.set = G.tex; gl.activeTexture(gl.TEXTURE0); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, block===G.fine ? gl.LINEAR : gl.NEAREST);
    const flat = gl.getExtension('EXT_texture_filter_anisotropic');       // keeps ground texture readable into the distance
    if(flat) gl.texParameterf(gl.TEXTURE_2D_ARRAY, flat.TEXTURE_MAX_ANISOTROPY_EXT, block===G.fine ? 4 : 1);
    for(const unit of G.reelTex ? [gl.TEXTURE8,gl.TEXTURE11] : [gl.TEXTURE8]){ gl.activeTexture(unit); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, block===G.fine ? gl.LINEAR : gl.NEAREST); if(flat) gl.texParameterf(gl.TEXTURE_2D_ARRAY, flat.TEXTURE_MAX_ANISOTROPY_EXT, block===G.fine ? 4 : 1); }
  }
  if(plantReach!==s[3]){ plantReach = s[3]; plantsDirty = true; }
}
let lastRaf = 0, refresh = 16.7, haze = 60;
/* If drawing goes wrong, the game says so instead of staying black. A texture pack that does not work is put aside first */
const faults = {n:0, at:0, bare:false};
function trouble(e){
  console.error(e); const now = performance.now(); if(now-faults.at>3000) faults.n = 0; faults.at = now; faults.n++; if(lost) return;
  if(art!==OWN && !faults.bare){ faults.bare = true; try{ showArt(OWN); drawIcons(); markBar(); $('packMsg').textContent = 'This pack does not work with this version ('+String(e?.message||e).slice(0,90)+'). The game shows its own look for now.'; tell('Your texture pack does not work with this version yet', 9000); return; }catch(x){ e = x; } }
  if(faults.n>=12 && $('fault').hidden){ $('faultText').textContent = 'Version '+BUILD+': '+String(e?.message||e).slice(0,200)+' '+(String(e?.stack||'').match(/at [^\n]{1,60}/g)||[]).slice(0,3).join(' ').replace(/https?:\S*?(\d+:\d+)/g,'$1'); $('fault').hidden = false; }
}
/* Cardboard draws everything twice, and in the viewer the phone cannot get rid of its heat. While you stand still, sit or lie, nothing changes from one picture to the next but the way you look. So on a fast screen
   the world is drawn 60 times a second then, and for the pictures in between the last one is turned on with the head (throughLenses). As soon as you move, every picture is drawn anew. With a lower frame rate chosen, or
   when the phone got hot, the head still turns with every picture of the screen */
const rest = {still:false, x:0, y:0, z:0, yaw:0};
function restNow(dt){ const r = rest, d = Math.abs(view.x-r.x)+Math.abs(view.y-r.y)+Math.abs(view.z-r.z)+Math.abs(player.yaw-r.yaw); r.still = d<.1*dt*Math.max(1,scene.per); r.x = view.x; r.y = view.y; r.z = view.z; r.yaw = player.yaw; }
function turnOn(now){
  updateHead(now); frames++; const a = headQ, b = visor.q; if(Math.abs(a.x*b.x+a.y*b.y+a.z*b.z+a.w*b.w)<.99999998) throughLenses(scene, headQ); work2.sum += performance.now()-now;          // nothing to do while the head does not move either
}
function frame(now){ requestAnimationFrame(frame); try{ oneFrame(now); }catch(e){ trouble(e); } }
function oneFrame(now){
  if(document.hidden || lost || opening) return;
  const gap = now-lastRaf; refresh += (Math.min(50, gap)-refresh)*.05; lastRaf = now; if(gap>3 && gap<50 && hz.gaps.push(gap)>=90){ const g = hz.gaps.sort((a,b) => a-b)[22]; hz.now = [60,72,80,90,96,120,144,165].reduce((a,b) => Math.abs(1000/g-b)<Math.abs(1000/g-a) ? b : a); hz.gaps.length = 0; }          // how fast this screen is
  if(ar.on){ moveMates(Math.min(.1,(now-last)/1000)); if(net.mates.size && now-ar.drawn>30) ar.fresh = true; last = now; return arFrame(now); }
  // as many as the screen can show, unless somebody wants fewer. The menu needs far fewer: there the phone can cool down
  const most = RATES[$('cap').value] || (inApp.hot ? 60 : 0); if(vr && eyes && eyes.done && (playing || lens.on) && $('cool').checked && now-last<(most ? 1000/most-2.5 : rest.still ? 10 : 0)) return turnOn(now);
  if(most && now-last<1000/most-2.5 || !playing && !lens.on && now-last<(!titleShows() ? 48 : lively(now) ? 14 : 30)) return;
  const dt = Math.min(.05, (now-last)/1000); last = now;
  tick(now, dt); if(vr) restNow(dt); work2.sum += performance.now()-now;
}
const work2 = {sum:0};                                                 // how long the pictures take to work out
function tick(now, dt){
  tune(now); applyQuality(); passTime(dt); passWeather(dt); passBloom(dt);
  stream($('fog').classList.contains('on') ? 40 : playing || lens.on ? 2 : 6);                    // behind the white nobody sees it stutter
  title.dt = dt; step(dt); moveMates(dt); stepPigs(dt); feelRails(); treadPlates(dt); bendLeaves(); crackIce(dt); feelSteps(dt); stepWires(); slideOn(); stepFalls(dt); stepBoom(dt); stepTides(dt); stepGrowth(dt); stepLids(dt); reshape();
  const inside = bigNow() ? 0 : blockAt(Math.floor(player.pos.x), Math.floor(player.pos.y+eyeHigh()), Math.floor(player.pos.z)); view.under = isFluid(inside) && player.pos.y+eyeHigh()<depthIn(E.FORM[inside],Math.floor(player.pos.x),player.pos.y+eyeHigh(),Math.floor(player.pos.z)) ? isWet(inside) ? 1 : 2 : 0;
  coverFar();                                            // the haze closes where the loaded land ends, and opens as more arrives
  const open = Math.min(farWish() && !title.on ? farWish()*CS : 1e9, Math.max(radius*CS-3, vista&&workers.length ? clearTo : 0)); haze += (open-haze)*(haze>open ? .2 : Math.min(1, dt*2));
  view.reach = title.on ? 190 : view.under===2 ? 1.6 : view.under ? (van.on ? 44 : 22) : haze;
  if(allWhite()){ if(title.on){ title.t += dt; stepIsles(dt); } return; }                                 // nothing to see: all the time goes into getting the land ready
  draw(now/1000);
  if((playing || lens.on || title.on && lively(now)) && (!GFX[$('gfx').value] || $('showFps').checked) && !lost) askLoad(now);
}
addEventListener('resize', resize);

