/* ---------- head tracking ---------- */
let orient = null;
/* iPhones and iPads: Safari gives a page the motion sensor only after a question, and only asks it straight from a tap. So this has to be the first thing after the tap.
   Back comes what to wait for, or null where nobody has to be asked. A no holds until the page is closed. */
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || /^Mac/.test(navigator.platform||'') && navigator.maxTouchPoints>1, motion = {said:'', asking:null}, mustAsk = () => !orient && typeof window.DeviceOrientationEvent?.requestPermission==='function';
function askMotion(){
  if(!mustAsk() || motion.said==='granted') return null; if(motion.asking) return motion.asking;
  try{ const p = DeviceOrientationEvent.requestPermission(); return motion.asking = Promise.resolve(p).then(v => { motion.said = v; }, () => { motion.said = 'later'; }).then(() => { motion.asking = null; }); }catch(e){ motion.said = 'later'; return null; }
}
addEventListener('deviceorientation', e => {
  if(e.alpha===null) return;
  if(!orient) $('sHead').innerHTML = '<b>working</b>';
  orient = e;
});
// whatever leads into AR or Cardboard asks at once, before anything else happens
document.addEventListener('click', e => { const b = mustAsk() && e.target.closest?.('button'); if(b && (['vr','small','ar'].includes(b.id) || /\bAR\b|Cardboard|Walk in/.test(b.textContent))) askMotion(); }, true);
const qFix = new Q(-Math.SQRT1_2,0,0,Math.SQRT1_2), qScr = new Q(), FORWARD = new V3(0,0,1);
const screenAngle = () => (apple && typeof window.orientation==='number' ? window.orientation : screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0;       // how the page stands on the phone, in degrees
const deviceQuat = out => out.setYXZ(orient.beta*RAD, orient.alpha*RAD, -orient.gamma*RAD).multiply(qFix);
const sensorQuat = out => deviceQuat(out).multiply(qScr.setFromAxisAngle(FORWARD, -screenAngle()*RAD));
// which way somebody faces. Who looks steeply up or down, as when lying in bed, faces where the crown of the head does not point: towards the feet
const yawOf = q => { const f = new V3(0,0,-1).applyQuaternion(q), k = Math.min(1,Math.max(0,(Math.abs(f.y)-.75)/.2)); if(k>0){ const u = new V3(0,1,0).applyQuaternion(q), s = k*k*(3-2*k)*f.y; f.x -= u.x*s; f.z -= u.z*s; } return Math.atan2(-f.x,-f.z); };
const headQ = new Q(), rawQ = new Q();
let headOffset = null;
/* The phone tells which way it points at most 60 times a second, in steps of a tenth of a degree, and keeps silent while less than that changes. On a fast screen every second picture would show the same view again.
   So here the head goes on turning between two messages the way it was just turning, and the small steps are smoothed. AHEAD: a picture is seen only a moment after it was begun, so the head is taken a little further */
const nod = {q:new Q(), v:new V3(), last:null, at:-1e9, step:new Q(), r:new V3(), out:new Q()}, AHEAD = .01;
const spinBy = (v, t, out) => { const n = v.length(), s = n>1e-6 ? Math.sin(n*t/2)/n : t/2; return out.set(v.x*s, v.y*s, v.z*s, Math.cos(n*t/2)); };          // turning at v (radians a second) for the time t
const spinIn = (q, out) => { const n = Math.hypot(q.x,q.y,q.z), k = (q.w<0 ? -1 : 1)*(n>1e-7 ? 2*Math.atan2(n,Math.abs(q.w))/n : 2); return out.set(q.x*k, q.y*k, q.z*k); };          // and back
function nodTo(q, t){                                                    // a new message: q, from the time t
  const n = nod, dt = (t-n.at)/1000; n.at = t; const fresh = !(dt<.15), r = fresh ? null : spinIn(n.step.copy(n.out.copy(n.q).multiply(spinBy(n.v,Math.max(dt,0),n.step))).invert().multiply(q), n.r), off = r ? r.length() : 9;          // r: how far it is from where it was expected
  if(fresh || off>.6 || dt<.002){ n.q.copy(q); if(!(dt<.002)) n.v.set(0,0,0); return; }
  const a = Math.min(.92, .4+n.v.length()*.9+off*25), b = a*a/(2-a); n.q.copy(n.out).multiply(spinBy(r,a,n.step)); n.v.addScaledVector(r, b/dt); const s = n.v.length(); if(s>14) n.v.multiplyScalar(14/s);          // quick turns are followed at once, tiny ones are calmed
}
function headAt(t, out){                                                 // where it points at the time t. Without news it soon goes back to exactly what the phone said last
  const n = nod, d = Math.max(0, (t-n.at)/1000), k = Math.min(1, Math.max(0, (d-.03)/.05)); out.copy(n.q); if(k<1) out.multiply(spinBy(n.v, (Math.min(d,.03)+AHEAD)*(1-k), n.step)); return k>0 ? out.slerp(rawQ, k) : out;
}
function updateHead(t = last){
  if(orient && sensing()){
    sensorQuat(rawQ); if(orient!==nod.last){ nod.last = orient; const now = performance.now(), e = orient.timeStamp; nodTo(rawQ, e>0 && Math.abs(now-e)<250 ? e : now); }
    if(headOffset===null) headOffset = -yawOf(rawQ);
    headQ.setFromAxisAngle(UP, headOffset + player.yaw).multiply(headAt(t, nod.out));
  } else headQ.setYXZ(player.pitch, player.yaw, 0);
}

const sensing = () => vr || $('gyroLook').checked;

/* ---------- touch state ---------- */
const isTouch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0;
const touch = {x:0, y:0, jump:false, place:false, break:false, repeat:0};
let padOn = false, breaking = false, walking = false;

