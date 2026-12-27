/* ---------- AR: a small canvas for statues that stands in your room ----------
   There are three ways to know where the phone is. "phone": Chrome's own AR tells, where a page may ask for it. "camera": the game works it
   out from the camera picture (see makeTracker). "plain": no camera, only a backdrop, and the canvas turns under your finger.
   Places are measured in units (metres, or the height of the phone above the table), statues in blocks: the canvas is 8 to 48 blocks wide, with its middle at 8,8. */
const ar = {on:false, way:'', laid:false, at:[0,0,0], turn:0, big:.72, size:.72, pose:{R:[1,0,0,0,1,0,0,0,1],t:[0,1,0]}, mode:'', eyes:false, tilt:.62, far:2.1, light:[1,1,1], drawn:0, fresh:false, busy:false, own:false, hint:'', since:0};
const CANVAS_TOP = 40, edgeOf = () => 8-work.n/2, across = () => ar.show ? 16 : work.n, onCanvas = c => { const a = edgeOf(), b = a+work.n; return c.x>=a && c.x<b && c.z>=a && c.z<b && c.y>0 && c.y<=CANVAS_TOP; };       // across: how many blocks ar.size stands for
try{ navigator.xr?.isSessionSupported?.('immersive-ar').then(v => { ar.own = v; }, () => {}); }catch(e){}

/* the statue takes the place of the world while AR is on, or while you walk in one; the world waits, saved, until you come back */
let home = null;
function stepOut(kind){ if(riding) getOff(); closeBag(); saveNow(); home = {world, edits, pos:player.pos.toArray(), yaw:player.yaw, pitch:player.pitch}; world = {type:kind, seed:1, gen:1}; edits = new Map(); clearChunks(); target = null; }
function stepBack(){ if(!home) return; world = home.world; edits = home.edits; player.pos.fromArray(home.pos); player.yaw = home.yaw; player.pitch = home.pitch; player.vy = 0; home = null; clearChunks(); target = null; }
function layCanvas(){                                                  // a cloth in a wooden frame, and what was built on it
  clearChunks(); const base = !lookOnly(), a = edgeOf(), b = a+work.n-1, all = []; let x0 = base ? a : 8, x1 = base ? b : 8, z0 = x0, z1 = x1;
  for(const m of edits.values()) for(const [k,id] of m){ const [x,y,z] = k.split(',').map(Number); all.push([x,y,z,id]); x0 = Math.min(x0,x); x1 = Math.max(x1,x); z0 = Math.min(z0,z); z1 = Math.max(z1,z); }
  for(let cx=x0>>4;cx<=x1>>4;cx++) for(let cz=z0>>4;cz<=z1>>4;cz++){
    const d = new Uint16Array(E.P*E.P*H), put = [], ox = cx*16, oz = cz*16, c = {cx, cz, data:d, tones:new Uint8Array(E.P*E.P), plants:null, vao:null, solid:0, water:0, rev:0};
    if(base) for(let z=-1;z<17;z++) for(let x=-1;x<17;x++){ const u = ox+x, v = oz+z; if(u>=a && u<=b && v>=a && v<=b) d[E.idx(x,0,z)] = u===a||u===b||v===a||v===b ? 44 : u+v&1 ? 52 : 47; }
    for(const [wx,y,wz,id] of all){ const x = wx-ox, z = wz-oz; if(x<-1 || x>16 || z<-1 || z>16) continue; if(isBlock(id)) d[E.idx(x,y,z)] = id; else if(x>=0 && x<16 && z>=0 && z<16) put.push(x,y,z,E.OWN+kindOf(id)); }
    c.plants = new Uint16Array(put); chunks.set(ck(cx,cz), c); lastChunk = null; upload(c, E.mesh(d, c.tones, c.plants));
  }
}
/* ---- starting and leaving ---- */
async function startAR(){                                              // the question about the motion sensor comes first, straight from the tap
  if(ar.busy || ar.on) return; const asked = askMotion(); leaveGarden(); ar.busy = true; if(net.on && net.mode==='w') leaveGroup(true); const note = t => { $('arMsg').textContent = t; }; note('');
  try{
    await uprightFirst(); if(ar.own && await openPhone()) return;
    if(asked){ note('Tap Allow, so the game can feel how you hold the phone.'); await Promise.race([asked, new Promise(r => setTimeout(r,30000))]); }
    if(!navigator.mediaDevices?.getUserMedia){ note('This browser gives no camera to a page opened this way. Here is a plain backdrop instead.'); return beginAR('plain'); }
    try{                                                               // where the page has to ask first, a yes loads it anew: say so afterwards
      const p = window.claude && await Promise.race([window.claude.use('permissions'), new Promise(r=>setTimeout(r,4000,null))]);
      if(p){ sessionStorage.setItem('cbvr-ar','1'); await p.request(['camera','motion']); sessionStorage.removeItem('cbvr-ar'); }
    }catch(e){ try{ sessionStorage.removeItem('cbvr-ar'); }catch(e){} }
    note('Starting the camera…');
    try{ await openCamera(); note(''); beginAR('camera'); }
    catch(e){ stopCamera(); note(e.name==='NotFoundError' ? 'No camera found. Here is a plain backdrop instead.' : 'The camera is not available here, so this is a plain backdrop. Allow the camera for this page to see your room.'); beginAR('plain'); }
  } finally { ar.busy = false; if(!ar.on || ar.way==='plain') holdPhone('side'); }
}
async function openCamera(high){                                         // high: all the camera sees from top to bottom, for Cardboard
  const v = ar.video = document.createElement('video'); v.muted = v.playsInline = v.autoplay = true; v.setAttribute('playsinline','');
  v.style.cssText = 'position:fixed;left:0;top:0;width:'+(apple ? 24 : 2)+'px;height:'+(apple ? 24 : 2)+'px;opacity:.01;pointer-events:none'; document.body.append(v);       // some browsers pause a video that is not on the page
  const ask = which => navigator.mediaDevices.getUserMedia({audio:false, video:{...which, width:{ideal:1280}, height:{ideal:high ? 960 : 720}, frameRate:{ideal:30}}}), back = {facingMode:{ideal:'environment'}};
  ar.stream = await ask(back);
  try{                                                                 // some phones hand out the very wide camera first. The main one carries the lowest number
    if(apple && /ultra|téléobjectif|tele/i.test(ar.stream.getVideoTracks()[0].label)){ const d = (await navigator.mediaDevices.enumerateDevices()).find(d => d.kind==='videoinput' && /back|rück|arri|trasera|achter|post/i.test(d.label) && !/ultra|dual|tri|tele|téléobjectif/i.test(d.label)); if(d){ for(const t of ar.stream.getTracks()) t.stop(); ar.stream = await ask({deviceId:{exact:d.deviceId}}).catch(() => ask(back)); } }          // an iPhone: the plain one of its cameras
    const number = label => { const m = /(\d+), facing back/.exec(label||''); return m ? Number(m[1]) : -1; }, mine = number(ar.stream.getVideoTracks()[0].label);
    if(mine>0){
      const main = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind==='videoinput' && number(d.label)>=0).sort((a,b) => number(a.label)-number(b.label))[0];
      if(main && number(main.label)<mine){ for(const t of ar.stream.getTracks()) t.stop(); ar.stream = await ask({deviceId:{exact:main.deviceId}}).catch(() => ask(back)); }
    }
  }catch(e){}
  v.srcObject = ar.stream; await Promise.race([v.play(), new Promise(r => setTimeout(r,5000))]); for(let i=0;i<60&&!v.videoWidth;i++) await new Promise(r=>setTimeout(r,50));
  if(!v.videoWidth) throw new Error('no picture');
}
// a phone that was locked or put away takes the camera back, or stops its picture
document.addEventListener('visibilitychange', async () => {
  if(document.hidden || !ar.on || ar.way!=='camera' || !ar.video) return; const t = ar.stream?.getVideoTracks()[0]; if(t && t.readyState==='live'){ if(ar.video.paused) ar.video.play().catch(()=>{}); return; }
  const old = ar.video; try{ await openCamera(ar.eyes); old.remove(); if(ar.on && ar.video.requestVideoFrameCallback) ar.video.requestVideoFrameCallback(cameraFrame); }catch(e){ say2('The camera is gone. Open the menu and start AR again'); }
});
const lampOf = () => { const t = ar.stream?.getVideoTracks()[0]; try{ return t && t.getCapabilities?.().torch ? t : null; }catch(e){ return null; } };
function setLamp(on){ lampOf()?.applyConstraints({advanced:[{torch:on}]}).then(() => { ar.lamp = on; $('arLamp').classList.toggle('on',on); }, () => {}); }
function stopCamera(){ for(const t of ar.stream?.getTracks()||[]) t.stop(); if(ar.video){ ar.video.srcObject = null; ar.video.remove(); } ar.stream = ar.video = ar.track = null; }
function beginAR(way, eyes){                                              // eyes: with the phone in the viewer, see toRoom()
  leaveTitle(); stepOut('statue');
  Object.assign(ar, {on:true, way, laid:way==='plain', at:[0,0,0], turn:0, size:.72, big:.72, mode:'', fresh:true, hint:'', since:performance.now(), light:[.8,.8,.8], hit:null, anchor:null, off:null, pin:false, setting:null, cost:0, thin:false, fed:0, twist:0, seen:false, lamp:false, shine:90, unsure:0, tilt:.62, far:1.95});
  ar.eyes = vr = !!eyes; playing = true; walking = breaking = false; if(eyes){ lensShut(); fogDown(); } openCanvas(); const wish = shelf.list.find(s => s.id===ar.wish); ar.wish = 0; if(wish) showBig(wish); const g = ar.join; ar.join = ''; if(g) setTimeout(() => ar.on && joinGroup(g), 0);
  document.body.classList.add('ar'); document.body.classList.toggle('areyes', ar.eyes); document.body.classList.toggle('xr', way==='phone'); document.body.classList.toggle('plain', way==='plain'); $('menu').style.display = 'none'; $('open').style.display = 'block'; resize(); arButtons();
  if(way==='camera') ar.video.requestVideoFrameCallback ? ar.video.requestVideoFrameCallback(cameraFrame) : 0;
  ar.beat = true; if(way!=='phone' && !onWhole()) takeScreen(); if(way!=='plain' && !eyes) askTurn('up');
  try{ navigator.wakeLock?.request('screen').then(l => { ar.awake = l; }, ()=>{}); }catch(e){}
  if(way==='plain') tell(ar.show ? 'Walking in needs the camera. Here it is in small' : 'Drag to turn, pinch for size', 5000);
}
function leaveAR(){
  if(!ar.on) return; stopMarks(); closeBag(); closeShelf(); saveNow(); if(net.on) leaveGroup(true); ar.on = ar.eyes = false; ar.show = null; room = null; scene.desk = scene.board = null; yard.at = -1; stopCamera(); ar.awake?.release?.().catch(()=>{}); ar.awake = null;
  const s = ar.session; ar.session = null; if(s) s.end().catch(()=>{}); fingers.clear(); stepBack();
  document.body.classList.remove('ar','areyes','xr','plain','laid','walkin'); for(const id of ['touch','hold']) $(id).style.display = 'none'; touchShown = barShown = false; afterAR(); resize();
}
function arButtons(){                                                  // which of them make sense right now
  document.body.classList.toggle('laid', ar.laid); document.body.classList.toggle('walkin', !!ar.show); const use = ar.laid && !ar.show && !ar.marking, t = use && isTouch && !padOn && !ar.eyes; if(t!==touchShown){ touchShown = t; $('touch').style.display = t ? 'block' : 'none'; }
  const row = use && !ar.eyes; if(row!==barShown){ barShown = row; $('hold').style.display = (use || ar.show) && !ar.eyes ? 'block' : 'none'; }
}
function say2(text){ if(text!==ar.hint){ ar.hint = text; $('arHint').textContent = text; } }

/* ---- the phone's own AR ---- */
async function openPhone(){
  let s; try{ s = await navigator.xr.requestSession('immersive-ar', {requiredFeatures:['hit-test','dom-overlay'], optionalFeatures:['anchors'], domOverlay:{root:document.body}}); }catch(e){ return false; }
  try{
    await gl.makeXRCompatible(); const layer = ar.layer = new XRWebGLLayer(s, gl); s.updateRenderState({baseLayer:layer});
    ar.space = await s.requestReferenceSpace('local'); ar.feel = await s.requestHitTestSource({space:await s.requestReferenceSpace('viewer')});
  }catch(e){ console.error(e); s.end().catch(()=>{}); return false; }
  s.addEventListener('end', () => { if(ar.session===s){ ar.session = null; openMenu(); } });
  ar.session = s; beginAR('phone'); s.requestAnimationFrame(phoneFrame); return true;
}
document.body.addEventListener('beforexrselect', e => e.preventDefault());        // touches are handled below, like everywhere else
function phoneFrame(time, frame){
  const s = ar.session; if(!s) return; s.requestAnimationFrame(phoneFrame);
  const pose = frame.getViewerPose(ar.space); if(!pose || !pose.views.length){ ar.mode = 'lost'; arHints(); return; }
  const v = pose.views[0], m = v.transform.matrix, port = ar.layer.getViewport(v), hits = ar.laid && !ar.pin ? [] : frame.getHitTestResults(ar.feel);
  ar.mode = 'on'; ar.pose = {R:[m[0],m[4],m[8],m[1],m[5],m[9],m[2],m[6],m[10]], t:[m[12],m[13],m[14]]};
  if(!ar.laid){ ar.hit = null; for(const h of hits){ const p = h.getPose(ar.space); if(p && p.transform.matrix[5]>.8){ ar.hit = h; ar.found = [p.transform.position.x,p.transform.position.y,p.transform.position.z]; ar.seen = true; break; } } }        // level places only
  else if(ar.pin){ ar.pin = false; const h = hits[0]; h?.createAnchor?.().then(a => { if(ar.laid && ar.session===s){ ar.anchor = a; ar.off = null; } else a.delete(); }, ()=>{}); }         // the phone keeps correcting its idea of the room; an anchor goes along
  else if(ar.anchor){ const p = frame.getPose(ar.anchor.anchorSpace, ar.space), o = p && p.transform.position; if(p){ if(!ar.off) ar.off = [ar.at[0]-o.x, ar.at[1]-o.y, ar.at[2]-o.z]; const to = [o.x+ar.off[0], o.y+ar.off[1], o.z+ar.off[2]]; if(ar.pins) for(const q of ar.pins.P){ q[0] += to[0]-ar.at[0]; q[1] += to[2]-ar.at[2]; } ar.at = to; } }
  room = {target:ar.layer.framebuffer, w:port.width, h:port.height, shape:v.projectionMatrix, lens:null, cut:null, floor:null, light:[.86,.86,.86], table:true, marks:ar.laid && !ar.show};
  arStep(time);
}

/* ---- the game's own: camera picture in, place out ---- */
const turns = [], eyeQ = new Q();                                       // how the phone was turned over the last half second
addEventListener('deviceorientation', e => { if(!ar.on || e.alpha===null) return; orient = e; turns.push({at:performance.now(), q:deviceQuat(new Q())}); if(turns.length>60) turns.shift(); });
const matrixOf = ({x,y,z,w}) => [1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w), 2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w), 2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)];
/* Pictures arrive later than what the sensor says, and by how much differs from phone to phone. Both notice when the phone turns, so the
   delay at which they agree best is the right one. */
const LAGS = [...Array(12).keys()].map(i => i*14), lag = {ms:42, own:0, both:[], all:[], last:0};
function tuneLag(turn, taken){
  const from = lag.last; lag.last = taken; if(!turn || !from || taken-from>220 || !lag.both.length && !(lag.both = LAGS.map(()=>0), lag.all = LAGS.map(()=>0))) return;
  const q = LAGS.map(l => { const a = turnAt(from-l), b = turnAt(taken-l); if(!a || !b) return null; const d = b.q.multiply(a.q.invert()), k = d.w<0 ? -2 : 2; return [d.x*k,d.y*k,d.z*k]; }); if(q.includes(null)) return;
  lag.own = lag.own*.985+turn[0]**2+turn[1]**2+turn[2]**2; q.forEach((d,i) => { lag.both[i] = lag.both[i]*.985+turn[0]*d[0]+turn[1]*d[1]+turn[2]*d[2]; lag.all[i] = lag.all[i]*.985+d[0]*d[0]+d[1]*d[1]+d[2]*d[2]; });
  if(lag.own<.004) return; const fit = lag.both.map((v,i) => v/Math.sqrt(Math.max(1e-9,lag.all[i]*lag.own))), i = fit.indexOf(Math.max(...fit)); if(fit[i]<.86) return;
  const a = fit[i-1]??fit[i]-.01, c = fit[i+1]??fit[i]-.01, bend = a-2*fit[i]+c, to = LAGS[i]+(bend<0 ? Math.max(-.5,Math.min(.5,(a-c)/2/bend)) : 0)*14; lag.ms += (to-lag.ms)*.12;
}
function turnAt(time){                                                 // at the moment the picture was taken, which is a little while ago
  const n = turns.length; if(!n || performance.now()-turns[n-1].at>700) return null; let i = n-1; while(i>0 && turns[i].at>time) i--;
  const a = turns[i], b = turns[Math.min(n-1,i+1)], k = b.at>a.at ? Math.max(0,Math.min(1.5,(time-a.at)/(b.at-a.at))) : 0, q = a.q.clone().slerp(b.q,k), o = turns[Math.max(0,i-2)], dot = Math.abs(q.x*o.q.x+q.y*o.q.y+q.z*o.q.z+q.w*o.q.w);
  return {q, spin:2*Math.acos(Math.min(1,dot))/Math.max(.02,(time-o.at)/1000)};
}
/* The place is always worked out as if the phone were still held the way it was when the canvas was set down. When the page turns from upright
   to sideways the camera's pictures turn along, so they are turned back first, and the answer is turned forward again. */
let grey = null, raw = null, pen = null; const qPage = new Q(), pageTurn = a => qPage.setFromAxisAngle(FORWARD, a*RAD);
function cameraFrame(now, meta){
  const v = ar.video; if(!ar.on || !v) return; if(meta){ v.requestVideoFrameCallback(cameraFrame); ar.beat = true; } ar.last = v.currentTime; ar.fed = performance.now();
  const vw = v.videoWidth, vh = v.videoHeight, angle = screenAngle(); if(!vw || lost || !gl) return;
  const fresh = () => {                                                // a tracker for pictures of this shape
    const k = 320/Math.max(vw,vh), W = Math.round(vw*k/2)*2, HH = Math.round(vh*k/2)*2, old = ar.track; ar.track = makeTracker(W,HH,apple ? .77 : 0); if(old && ar.laid) ar.track.adopt(old.carry());
    ar.wide = vw; ar.tall = vh; ar.base = angle; pen = document.createElement('canvas').getContext('2d', {willReadFrequently:true}); grey = new Uint8Array(W*HH); raw = new Uint8Array(W*HH); ar.clock = 0; };
  let turned = 0;
  if(!ar.track) fresh();
  else if(!ar.laid){ if(ar.wide!==vw || ar.tall!==vh || ar.base!==angle) fresh(); }
  else {
    turned = ((angle-ar.base)%360+360)%360; const side = turned%180!==0;
    if((side ? vh : vw)!==ar.wide || (side ? vw : vh)!==ar.tall){ if(!ar.unsure) ar.unsure = ar.fed; if(ar.fed-ar.unsure<700) return; fresh(); turned = 0; }       // while the phone is being turned, page and camera do not change at the same moment
    ar.unsure = 0;
  }
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, G.camera); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
  const side = turned%180!==0, W = side ? ar.track.H : ar.track.W, HH = side ? ar.track.W : ar.track.H, begun = performance.now(), m = ar.thin ? 1 : 2, w = W*m, h = HH*m; if(pen.canvas.width!==w || pen.canvas.height!==h){ pen.canvas.width = w; pen.canvas.height = h; }
  pen.drawImage(v,0,0,w,h); const px = pen.getImageData(0,0,w,h).data, to = turned ? raw : grey; let r = 0, g = 0, b = 0;
  if(ar.thin) for(let i=0,o=0;o<to.length;o++,i+=4) to[o] = px[i]*77+px[i+1]*151+px[i+2]*28 >> 8;
  else for(let y=0,o=0;y<HH;y++) for(let x=0,i=y*w*8,j=i+w*4;x<W;x++,o++,i+=8,j+=8) to[o] = (px[i]+px[i+4]+px[j]+px[j+4])*77+(px[i+1]+px[i+5]+px[j+1]+px[j+5])*151+(px[i+2]+px[i+6]+px[j+2]+px[j+6])*28 >> 10;
  if(turned){ const a = ar.track.W, b = ar.track.H; for(let y=0,o=0;y<b;y++) for(let x=0;x<a;x++,o++) grey[o] = raw[turned===90 ? (W*(HH-1-x)+y) : turned===270 ? W*x+W-1-y : W*(HH-1-y)+W-1-x]; }
  for(let i=0;i<px.length;i+=404){ r += px[i]; g += px[i+1]; b += px[i+2]; }
  const taken = meta && meta.captureTime>0 && now-meta.captureTime<400 ? meta.captureTime : now-20, q = turnAt(taken-lag.ms), dt = ar.clock ? Math.min(.2,Math.max(.01,(taken-ar.clock)/1000)) : .033, spin = q ? Math.min(8,q.spin) : 0; ar.clock = taken; ar.blind = !q;
  const feel = q && matrixOf(q.q.multiply(pageTurn(-ar.base))), out = ar.laid ? ar.track.next(grey, feel, spin, dt) : ar.track.aim(grey, feel); ar.mode = out.mode; ar.good = out.good; ar.detail = out.detail; tuneLag(out.turn, taken); if(ar.show && ar.laid) goOn(out.mode, spin, dt);
  if(ar.setting && (spin<.25 || performance.now()>ar.setting.until)) setDown();           // the finger shakes the phone a little; the next calm picture is the one to start from
  if(turned){ const c = Math.cos(turned*RAD), n = Math.sin(turned*RAD), R = out.R; ar.pose = {R:[R[0]*c-R[1]*n,R[0]*n+R[1]*c,R[2], R[3]*c-R[4]*n,R[3]*n+R[4]*c,R[5], R[6]*c-R[7]*n,R[6]*n+R[7]*c,R[8]], t:out.t}; } else ar.pose = {R:out.R, t:out.t};
  ar.cost += (performance.now()-begun-ar.cost)*.06; if(ar.cost>24 && !ar.thin){ ar.thin = true; ar.cost = 0; }        // too much for this phone: four times fewer pixels to read
  // the statue is lit like the room: darker in the evening, warmer by a lamp
  const n = px.length/404, mean = (r+g+b)/3/n, bright = Math.max(.42,Math.min(.92,.36+mean/250)); ar.shine += (mean-ar.shine)*.05; ar.light = ar.light.map((l,i) => l+(bright*(1+.35*Math.max(-.4,Math.min(.4,[r,g,b][i]/n/Math.max(8,mean)-1)))-l)*.06);
  const cw = innerWidth, ch = innerHeight, k = Math.max(cw/vw, ch/vh), cut = [cw/(vw*k), ch/(vh*k)], long = out.focal*Math.max(vw,vh);
  room = {target:null, w:canvas.width, h:canvas.height, shape:null, lens:[vw/2/long*cut[0], vh/2/long*cut[1]], cut, floor:null, light:ar.light, table:true, marks:ar.laid, cam:ar.eyes ? [vw/2/long,vh/2/long] : null, near:0};
  ar.fresh = true;
}
function plainFrame(){
  const s = Math.sin(ar.tilt), c = Math.cos(ar.tilt), y = Math.min(.55, 1.1*innerHeight/innerWidth*.5+.1); ar.mode = 'on'; const up = .2*ar.size;
  ar.pose = {R:[1,0,0, 0,c,s, 0,-s,c], t:[ar.at[0], ar.at[1]+up+s*ar.far, ar.at[2]+c*ar.far]};
  const lens = innerWidth>innerHeight ? [y*innerWidth/innerHeight,y] : [.36,.36*innerHeight/innerWidth]; room = {target:null, w:canvas.width, h:canvas.height, shape:null, lens, cut:null, floor:[.74,.69,.61], light:[.86,.86,.86], table:true, marks:true};
}

/* ---- every picture ---- */
function arFrame(now){
  if(ar.way==='phone') return; if(ar.way==='camera' && ar.video && ar.video.currentTime!==ar.last && (!ar.video.requestVideoFrameCallback || !ar.beat || performance.now()-(ar.fed||0)>300)){ ar.beat = false; cameraFrame(performance.now(), null); }          // a browser that does not say when a picture is new: look for yourself
  if(ar.way==='plain'){ plainFrame(); ar.fresh = now-ar.drawn>14; }
  if(!room || !ar.fresh && now-ar.drawn<90) return; ar.fresh = false; ar.drawn = now; applyQuality(); room.w = canvas.width; room.h = canvas.height; arStep(now);
}
let arLast = 0;
function arStep(now){
  const dt = Math.min(.05, Math.max(.001,(now-arLast)/1000)); arLast = now; if(!chunks.size) layCanvas();
  arPad(dt); if(!ar.on) return; const {R,t} = ar.pose;
  if(!ar.laid) aimCanvas(R,t);
  if(ar.laid && touchShown){ touch.repeat -= dt; if(touch.repeat<=0 && (touch.place||touch.break)){ touch.place ? place() : destroy(); touch.repeat = .28; } }
  if(ar.marking) whereOnTable(); if(ar.grow) growUp(); else meetYou(); arHints(); arView(R,t);
  scene.per = 1; scene.desk = null; view.under = 0; view.reach = 1e5; headQ.copy(view.q); target = null; scene.target = scene.board = scene.laser = null; scene.hud = scene.bare = false; if(ar.eyes) return eyesStep(now);
  if(ar.laid && !bag.open && !ar.show && !ar.marking){
    const dir = new V3(0,0,-1).applyQuaternion(view.q); target = scene.target = arTarget(dir);
    scene.end.set(view.x,view.y,view.z).addScaledVector(dir, target ? target.plant ? target.plant.dist : target.dist : 40);
  }
  room.marks = ar.laid && !bag.open && !ar.show; scene.bare = !!ar.marking; room.big = !!ar.show; render(scene, now/1000);
}
// where the look meets the table: there the canvas would go, turned towards you
function aimCanvas(R,t){
  const f = ar.setting ? ar.setting.look : [-R[2],-R[5],-R[8]], x = R[2]-R[1], z = R[8]-R[7]; if(!ar.setting) ar.turn = Math.atan2(x,z)+(ar.twist||0);
  if(ar.way==='phone'){ if(ar.hit||ar.found&&ar.seen) ar.at = ar.found.slice(); else { ar.at = [t[0]+f[0], t[1]+f[1], t[2]+f[2]]; } ar.size = ar.big*Math.max(.35, Math.min(2.4, Math.hypot(...ar.at.map((v,i)=>v-t[i]))))*.75; if(ar.show) standAt(ar.at, ar.size); return; }
  const down = Math.max(.02,-f[1]), flat = Math.hypot(f[0],f[2])||1e-6, high = t[1], d = Math.min(high/down*flat, 3.4*high); ar.at = [t[0]+f[0]/flat*d, t[1]-high, t[2]+f[2]/flat*d]; ar.size = ar.big*high; if(ar.show) standAt(ar.at, ar.size);
}
function layDown(){
  if(ar.laid || ar.setting || ar.way==='phone' && !ar.seen) return;
  if(ar.way==='camera'){
    const {R} = ar.pose, look = [-R[2],-R[5],-R[8]]; if(!ar.track) return;
    if(look[1]>-.25){ tell(ar.show ? 'Point the phone down at the floor first' : 'Point the phone down at a table or the floor first', 2600); return; }
    ar.setting = {look, until:performance.now()+260}; return;
  }
  ar.pin = ar.way==='phone'; stands();
}
function setDown(){ ar.at = ar.track.start(ar.setting.look); ar.size = ar.big; ar.setting = null; stands(); }       // from here on every place is measured from this picture
function stands(){ ar.laid = true; ar.twist = 0; ar.unsure = 0; arButtons(); buzz(); navigator.vibrate?.(20); if(ar.show){ standAt(ar.at, ar.size); ar.grow = performance.now(); ar.small = ar.size; comeNear(); } else ar.eyes ? tell('Look at the plate and tap\nBlocks left, tools right', 6000) : tell('Tap to build, hold to break', 3000); }
function pickUp(){ if(ar.way==='plain') return; ar.laid = false; ar.setting = null; ar.big = ar.way==='phone' ? .72 : Math.max(.12,Math.min(3,ar.size/Math.max(.05,ar.pose.t[1]-ar.at[1]))); ar.grow = 0; ar.pins = null; ar.skipped = ''; stopMarks(); if(ar.show) ar.big = .5; ar.anchor?.delete?.(); ar.anchor = ar.off = null; closeBag(); arButtons(); }
function arHints(){
  const now = performance.now(), long = now-ar.since; if(ar.way==='plain') return say2(long<5000 ? 'No camera here, so this is a plain backdrop' : ''); if(ar.mode!=='lost') ar.lostAt = 0; else if(!ar.lostAt) ar.lostAt = now;
  if(ar.way==='camera' && now-(ar.looked||0)>900){ ar.looked = now; const lamp = !!lampOf(); $('arLamp').style.display = lamp && (ar.lamp || ar.shine<62) ? '' : 'none'; ar.dim = ar.shine<34 && ar.eyes ? 'It is dark. Does the camera look out of the viewer?' : ar.shine<34 && !ar.lamp ? lamp ? 'It is dark here: tap Light, or switch on a lamp' : 'It is dark here: switch on a lamp' : ''; }
  const feel2 = ar.way==='camera' && ar.blind && mustAsk() && motion.said!=='denied' && long>1200; $('arFeel').style.display = feel2 ? '' : 'none'; if(feel2) return say2('Tap the button, then Allow: the game has to feel how you hold the phone');
  if(ar.way==='camera' && ar.blind && motion.said==='denied') return say2('Motion is not allowed. Close this tab, open the game again and tap Allow');
  if(ar.marking) return say2(ar.lostAt && now-ar.lostAt>900 ? 'Look back at the table' : ar.marking.text);
  if(ar.laid && ar.show) return say2(ar.dim || (ar.blind && ar.way==='camera' ? 'The motion sensor is off here, so the statue may drift' : ''));
  if(ar.laid){ const gone = ar.lostAt ? now-ar.lostAt : 0; return say2(gone>7000 ? 'Lost the table. Look at it from where you put the canvas down, or tap Move' : gone>900 ? 'Look back at the table' : ''); }
  if(ar.way==='phone') return say2(ar.seen ? (ar.show ? 'Tap the floor: it grows from there' : 'Tap to put your canvas here') : 'Move the phone slowly over '+(ar.show ? 'the floor' : 'a table or the floor'));
  if(!(ar.detail<22 && ar.pose.R[5]>.42)) ar.plainAt = now;                // the spot must stay plain for a moment while you look at it
  say2(ar.blind && long>2500 ? 'The motion sensor is off here, so the canvas may stand crooked' : ar.pose.R[5]<.25 ? (ar.show ? 'Stand up and point the phone at the floor' : 'Point the phone down at a table or the floor') : ar.dim || (now-ar.plainAt>1300 ? 'This spot is very plain. '+(ar.show ? 'Choose a floor with more to see, then it holds better' : 'Lay a book or a newspaper beside it, then the canvas holds better') : ar.show ? 'Tap the floor: it grows from there' : 'Tap to put your canvas here'));
}
// the phone's place and direction, measured in blocks from the canvas
function arView(R,t){
  const s = across()/ar.size, c = Math.cos(ar.turn), n = Math.sin(ar.turn), x = t[0]-ar.at[0], z = t[2]-ar.at[2]; view.x = 8+(x*c-z*n)*s; view.y = (t[1]-ar.at[1])*s; view.z = 8+(x*n+z*c)*s;
  const a = R[0]*c-R[6]*n, b = R[1]*c-R[7]*n, d = R[2]*c-R[8]*n, e = R[3], f = R[4], g = R[5], h = R[0]*n+R[6]*c, i = R[1]*n+R[7]*c, j = R[2]*n+R[8]*c, w = a+f+j;
  if(w>0){ const k = Math.sqrt(w+1)*2; view.q.set((i-g)/k,(d-h)/k,(e-b)/k,k/4); }
  else if(a>f&&a>j){ const k = Math.sqrt(1+a-f-j)*2; view.q.set(k/4,(b+e)/k,(d+h)/k,(i-g)/k); }
  else if(f>j){ const k = Math.sqrt(1+f-a-j)*2; view.q.set((b+e)/k,k/4,(g+i)/k,(d-h)/k); }
  else { const k = Math.sqrt(1+j-a-f)*2; view.q.set((d+h)/k,(g+i)/k,k/4,(e-b)/k); }
  view.q.normalize();
  if(ar.laid && !ar.show && ar.lostAt && performance.now()-ar.lostAt>900) view.y += 4000;       // it no longer knows where the canvas is: better none than one that slides about
}
function arTarget(dir){                                                // the table itself cannot be aimed at
  const t = cast(new V3(view.x,view.y,view.z), dir, 420); if(t && t.hit && t.hit.y<0){ t.hit = t.place = null; if(!t.plant && !t.wet) return null; } return t;
}

/* ---- fingers: a tap builds, holding breaks, dragging turns; two fingers move the canvas and change its size ---- */
const fingers = new Map(); let two = null;
const lookAt = (px,py) => { const l = screens[0].lens; return new V3((px/innerWidth*2-1+l[2])*l[0], (1-py/innerHeight*2+l[3])*l[1], -1).applyQuaternion(view.q).normalize(); };
function arAct(x,y,isBreak){ if(!ar.laid || ar.show || ar.marking) return; const aimed = target; target = arTarget(lookAt(x,y)); isBreak ? destroy() : place(); target = aimed; }
canvas.addEventListener('pointerdown', e => {
  if(!ar.on) return; if(ar.eyes) return eyesTap(); if(bag.open) return closeBag(); if(shelf.open || team.open) return; const f = {x:e.clientX, y:e.clientY, moved:0, button:e.button, held:false}; for(const o of fingers.values()){ clearTimeout(o.timer); o.held = f.held = true; }
  if(e.pointerType==='touch' && !f.held) f.timer = setTimeout(() => { if(f.moved<12 && ar.laid){ f.held = true; arAct(f.x,f.y,true); navigator.vibrate?.(12); } }, 420); fingers.set(e.pointerId, f); two = null; });
addEventListener('pointermove', e => {
  const f = ar.on && !ar.marking && fingers.get(e.pointerId); if(!f) return; const dx = e.clientX-f.x, dy = e.clientY-f.y; f.x = e.clientX; f.y = e.clientY; f.moved += Math.abs(dx)+Math.abs(dy);
  if(fingers.size===1){ if(f.moved<12) return; if(ar.laid) swing(dx); else ar.twist = (ar.twist||0)+dx*.009; if(ar.way==='plain') ar.tilt = Math.max(.06,Math.min(1.5,ar.tilt+dy*.006)); ar.fresh = true; return; }
  const [a,b] = [...fingers.values()], now = {d:Math.hypot(a.x-b.x,a.y-b.y)||1, a:Math.atan2(b.y-a.y,b.x-a.x), x:(a.x+b.x)/2, y:(a.y+b.y)/2};
  if(two){ resizeCanvas(now.d/two.d); let q = now.a-two.a; if(q>Math.PI) q -= 2*Math.PI; if(q<-Math.PI) q += 2*Math.PI; if(ar.laid) swing(-q/.009); else ar.twist = (ar.twist||0)-q; if(ar.laid && ar.way!=='plain') slide(now.x-two.x, now.y-two.y); }
  two = now; ar.fresh = true; });
function resizeCanvas(k){ if(!(k>.2 && k<5)) return; if(ar.way==='plain') ar.far = Math.max(.7,Math.min(7,ar.far/k)); else if(ar.show && ar.laid) standAt(frontOf(), Math.max(1,Math.min(40,ar.size*k)), true); else if(ar.laid) ar.size = Math.max(.06,Math.min(9,ar.size*k)); else ar.big = Math.max(.12,Math.min(3,ar.big*k)); }
function slide(dx,dy){ const {R,t} = ar.pose, far = Math.hypot(...ar.at.map((v,i)=>v-t[i])), k = far*2*screens[0].lens[0]/innerWidth, w = Math.hypot(R[0],R[6])||1, bx = R[2]-R[1], bz = R[8]-R[7], l = Math.hypot(bx,bz)||1, m = [dx*k*R[0]/w+dy*k*1.5*bx/l, 0, dx*k*R[6]/w+dy*k*1.5*bz/l];
  ar.at = ar.at.map((v,i)=>v+m[i]); if(ar.off) ar.off = ar.off.map((v,i)=>v+m[i]); }
for(const type of ['pointerup','pointercancel']) addEventListener(type, e => {
  const f = fingers.get(e.pointerId); if(!f) return; fingers.delete(e.pointerId); clearTimeout(f.timer); two = null;
  if(type==='pointerup' && ar.on && !f.held && f.moved<12){ ar.laid ? arAct(f.x,f.y,f.button===2) : layDown(); } });
canvas.addEventListener('wheel', e => { if(ar.on){ resizeCanvas(Math.exp(-e.deltaY*.0012)); ar.fresh = true; } }, {passive:true});

function arPad(dt){                                                    // the controller: triggers build and break, right stick turns and sizes
  const pad = readPad(), was = padOn; padOn = !!pad; if(was!==padOn) arButtons(); if(!pad){ prevButtons = []; return; } const b = pad.buttons, hit = i => b[i] && !prevButtons[i]; if(stance.sign){ prevButtons = b; return; }
  if(bag.open) bagStep(b, hit, pad.axes, dt); else if(ar.eyes && ar.laid && yard.at>=0 && (hit(6) || hit(7))) deskPress(yard.at);
  else if(!ar.laid){ if(hit(0)||hit(6)||hit(7)) layDown(); }
  else if(ar.marking){ if(hit(0)||hit(6)||hit(7)) markHere(); }
  else if(ar.show){ const rx = dead(pad.axes[2]), ry = dead(pad.axes[3]); if(rx) swing(rx*400*dt); if(ry) resizeCanvas(Math.exp(-ry*1.3*dt)); if(hit(9)) pickUp(); }
  else {
    const rx = dead(pad.axes[2]), ry = dead(pad.axes[3]); ar.turn += rx*2.2*dt; if(ry) resizeCanvas(Math.exp(-ry*1.3*dt)); if(rx||ry) ar.fresh = true; repeat -= dt;
    if(hit(7) || (b[7] && repeat<=0)){ destroy(); repeat = hit(7)?.4:.2; }
    if(hit(6) || (b[6] && repeat<=0)){ place(); repeat = hit(6)?.4:.2; }
    if(hit(4)||hit(14)) turnBar(-1); if(hit(5)||hit(15)) turnBar(1); if(hit(12)) pickAimed(); if(hit(13)){ away = !away; changed(); } if(hit(9)) pickUp(); if(hit(3)) openBag(); if(hit(17)) keepStatue();
  }
  prevButtons = b.slice(); if(hit(8)) openMenu();
}
/* ---- a finished statue in life size, in your own room: it stands where you tap, grows, and you walk up to it and in ----
   A block is then as big as in every other world, where your eyes are a block and a half above the ground. */
const lifeSize = () => ar.way==='phone' ? 16 : 16/1.5, inBlocks = (u,v) => { const c = Math.cos(ar.turn), n = Math.sin(ar.turn); return [u*c+v*n, v*c-u*n]; };
function showBig(s){                                                   // it stands on the floor itself, without the canvas
  const all = unpackStatue(s.d); if(!all.length) return; closeBag(); world = {type:'show', seed:1, gen:1}; edits = new Map(); for(const [x,y,z,id] of all) setEdit(x,y-1,z,id); edits.words = statueWords(s.d,1);
  ar.show = {id:s.id, name:s.name, u:(Math.min(...all.map(q=>q[0]))+Math.max(...all.map(q=>q[0]))+1)/2-8, v:Math.max(...all.map(q=>q[2]))+1-8}; layCanvas(); again();
}
function endBig(){ if(!ar.show) return; ar.show = null; world = {type:'statue', seed:1, gen:1}; openCanvas(); again(); }
function again(){ const plain = ar.way==='plain'; if(ar.laid && !plain) pickUp(); ar.setting = null; ar.grow = 0; ar.big = ar.show && !plain ? .5 : .72; if(plain) ar.size = .72; ar.fresh = true; arButtons(); }
const frontOf = () => { const [x,z] = inBlocks(ar.show.u,ar.show.v), k = ar.size/16; return [ar.at[0]+x*k, ar.at[1], ar.at[2]+z*k]; };       // the middle of its front, on the floor
function moveCanvas(to){ if(ar.off) ar.off = ar.off.map((v,i) => v+to[i]-ar.at[i]); ar.at = to; }
function standAt(p, size, say){ const [x,z] = inBlocks(ar.show.u,ar.show.v), k = size/16; ar.size = size; moveCanvas([p[0]-x*k, p[1], p[2]-z*k]); if(say && ar.laid && !ar.grow) tell('1 block = '+Math.round(size/lifeSize()*100)+' cm', 1500); }
function growUp(){
  const k = Math.min(1,(performance.now()-ar.grow)/1800), e = k*k*(3-2*k); standAt(ar.from.map((v,i) => v+(ar.goal[i]-v)*e), ar.small*(lifeSize()/ar.small)**e); ar.fresh = true;
  if(k===1){ ar.grow = 0; ar.trail = null; tell('Life size. Walk up to it, and in', 4000); }
}
// wherever you tapped, its front ends up two steps before you: rooms are small
function comeNear(){ const {t} = ar.pose, f = ar.from = frontOf(), x = f[0]-t[0], z = f[2]-t[2], far = Math.hypot(x,z), k = Math.min(1,(ar.way==='phone' ? 1.3 : .87)/Math.max(.01,far)); ar.goal = [t[0]+x*k, f[1], t[2]+z*k]; }
/* Your steps can count for more than they are, so that a big statue fits a small room: the statue then comes to meet you while you walk.
   Swaying a little does not count as walking. */
const PACES = [1,1.5,2,3]; let steps = 2; try{ const v = Number(localStorage.getItem('cbvr-steps')); if(PACES.includes(v)) steps = v; }catch(e){}
function meetYou(){
  if(!ar.show || !ar.laid || ar.grow) return; const {t} = ar.pose, l = ar.trail || (ar.trail = [t[0],t[2]]), x = t[0]-l[0], z = t[2]-l[1], d = Math.hypot(x,z), slack = ar.way==='phone' ? .06 : .04; if(d<=slack) return;
  const k = (d-slack)/d; l[0] += x*k; l[1] += z*k; if(d<.6) moveCanvas([ar.at[0]-x*k*(steps-1), ar.at[1], ar.at[2]-z*k*(steps-1)]);       // a leap is a correction, not a step
}
const markSteps = () => { $('arSteps').textContent = 'Steps ×'+steps; }; markSteps();
$('arSteps').onclick = () => { steps = PACES[(PACES.indexOf(steps)+1)%PACES.length]; keep('cbvr-steps', String(steps)); markSteps(); tell(steps===1 ? 'You walk as far as you really do' : 'One real step counts for '+steps, 2200); };
function swing(px){                                                    // a small canvas turns around itself; something big turns around you, along with your finger
  if(!ar.show || ar.way==='plain'){ ar.turn += px*.009; return; }
  const {t} = ar.pose, c = Math.cos(ar.turn), n = Math.sin(ar.turn), x = ar.at[0]-t[0], z = ar.at[2]-t[2], u = x*c-z*n, v = x*n+z*c; ar.turn -= px*2*Math.atan(screens[0].lens[0])/innerWidth; const [a,b] = inBlocks(u,v); moveCanvas([t[0]+a, ar.at[1], t[2]+b]);
}
/* Inside it you look at walls, not at the place where you tapped. When nothing known is in sight any more, the place is taken over from
   here, and until then your steps are counted: every step moves you a little the way you look. */
function goOn(mode, spin, dt){ ar.adrift = mode==='lost' ? (ar.adrift||0)+dt : 0; if(ar.adrift>.5 && spin<.8){ ar.track.resume(); ar.adrift = 0; } }
const pace = {slow:9.8, fast:0, up:false, last:0, count:0};
addEventListener('devicemotion', e => {
  const a = e.accelerationIncludingGravity; if(!ar.on || !ar.show || !a || a.x===null) return; const m = Math.hypot(a.x,a.y,a.z), now = performance.now(); pace.slow += (m-pace.slow)*.04; pace.fast += (m-pace.slow-pace.fast)*.35;
  if(pace.up){ if(pace.fast<-.25) pace.up = false; return; } if(pace.fast<.9 || pace.fast>9 || now-pace.last<290) return;
  const walked = now-pace.last<1100; pace.last = now; pace.up = true; if(!walked) return; pace.count++;                   // a single jolt is not a step
  if(ar.way!=='camera' || !ar.laid || ar.mode!=='lost' || !ar.track) return; const R = ar.pose.R, x = -R[2]+R[1]*.5, z = -R[8]+R[7]*.5, l = Math.hypot(x,z)||1; ar.track.nudge(x/l*.42, z/l*.42);
});
$('arBuild').onclick = endBig;
$('arFeel').onclick = async () => { const p = askMotion(); if(!p) return; await p; if(motion.said==='granted' && ar.on && ar.laid && ar.way==='camera'){ pickUp(); tell('Now put it down once more', 3000); } };
$('ar').onclick = () => { ar.wish = 0; ar.join = ''; startAR(); };
$('arMove').onclick = pickUp; $('arLay').onclick = layDown; $('arLamp').onclick = () => setLamp(!ar.lamp);
document.addEventListener('visibilitychange', () => { if(document.hidden && ar.on && ar.way==='camera') openMenu(); });       // the camera never stays on behind your back
try{ if(sessionStorage.getItem('cbvr-ar')){ sessionStorage.removeItem('cbvr-ar'); $('arMsg').textContent = 'Allowed. Tap it once more.'; } }catch(e){}

/* ---- AR in Cardboard ---- the phone sits in the viewer and its camera looks out. Both eyes get the camera's picture, and the plate stands in it, each eye from its own side. The game's own
   tracking says where the phone is, because Chrome's keeps its picture to itself. How long a metre is it cannot know: the height of your eyes over the table counts as half a metre. */
const EYE_HIGH = .5, roomScale = () => across()/ar.size/EYE_HIGH;
async function toRoom(){                                                 // into your own room: from the garden, or from the menu
  if(yard.busy || ar.busy || ar.on || lens.going) return; const from = playing && inGarden(), g = from && net.on && group().length ? net.g : '', asked = askMotion(); yard.busy = ar.busy = true; let shut = false; $('arMsg').textContent = ''; if(vr) tell('Starting the camera\nIf the phone asks, allow it', 15000);
  try{ if(!shell && !vr){ try{ if(!onWhole()) await document.documentElement.requestFullscreen({navigationUI:'hide'}); }catch(e){} try{ await screen.orientation.lock('landscape'); }catch(e){} } if(asked) await Promise.race([asked, new Promise(r => setTimeout(r,30000))]); await openCamera(true); }catch(e){ stopCamera(); shut = true; }
  yard.busy = ar.busy = false; flashUntil = 0; if(shut || from!==(playing && inGarden())){ if(!shut) return stopCamera(); $('arMsg').textContent = 'No camera to look through. Allow it for this page, and choose a viewer that leaves the camera free.'; return vr ? tell('No camera to look through\nAllow it for this page', 6000) : 0; }
  if(from) leaveGarden(); ar.wish = 0; ar.join = g; beginAR('camera', true); tell(from || menu.vr ? 'Look at your table\nand '+(padOn ? 'press cross' : 'tap') : 'Phone into the viewer.\nLook at your table and '+(padOn ? 'press cross' : 'tap'), 9000);
}
$('deskAR').onclick = toRoom;
function toGarden(small){ const g = net.on && group().length ? net.g : ''; leaveAR(); fogUp(); enterGarden(false, !small); start(true); if(g) joinGroup(g); fogUntilThere(); }
function eyesTap(){
  if(bag.open) return bagPress(padOn ? bag.at : bag.point); if(!ar.laid) return layDown(); if(yard.at>=0) return deskPress(yard.at); if(ar.lostAt) return; if(!padOn && new V3(0,0,-1).applyQuaternion(view.q).y>.82) return openBag(); breaking ? destroy() : place();
}
function eyesStep(now){                                                  // what arStep() does for one picture, for two
  const m = scene.per = roomScale(), eye = new V3(view.x,view.y,view.z), dir = new V3(0,0,-1).applyQuaternion(view.q), lost = eye.y>2000; let far = 4*m; yard.at = -1;
  if(bag.open){ const p = boardLook(new V3(), dir); far = p.dist*m; if(p.code!==bag.point){ bag.point = p.code; if(p.code>=0) bag.at = p.code; } paintBoard(); scene.board = boardAxes(); }
  else if(ar.laid && !lost){ scene.desk = deskLook(eye, dir); if(yard.at>=0) far = yard.dist; else { target = scene.target = arTarget(dir); if(target) far = target.plant ? target.plant.dist : target.dist; } paintDesk(); }
  else if(!ar.laid && dir.y<-.1) far = -eye.y/dir.y;
  // the table is as far away as the middle of the plate, and there both eyes have to meet
  room.near = EYE*m/Math.max(.2*m, Math.hypot(eye.x-8,eye.y,eye.z-8)*(lost ? 0 : 1)||.6*m); room.marks = true; scene.end.copy(eye).addScaledVector(dir, far); scene.hud = performance.now()<flashUntil || !!ar.hint; if(scene.hud) drawHud(); room.big = false; render(scene, now/1000);
}
