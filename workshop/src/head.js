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
const yawOf = q => { const f = new V3(0,0,-1).applyQuaternion(q); return Math.atan2(-f.x,-f.z); };
const headQ = new Q(), rawQ = new Q();
let headOffset = null;
function updateHead(){
  if(orient && sensing()){
    sensorQuat(rawQ);
    if(headOffset===null) headOffset = -yawOf(rawQ);
    headQ.setFromAxisAngle(UP, headOffset + player.yaw).multiply(rawQ);
  } else headQ.setYXZ(player.pitch, player.yaw, 0);
}

const sensing = () => vr || $('gyroLook').checked;

/* ---------- touch state ---------- */
const isTouch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0;
const touch = {x:0, y:0, jump:false, place:false, break:false, repeat:0};
let padOn = false, breaking = false, walking = false;

