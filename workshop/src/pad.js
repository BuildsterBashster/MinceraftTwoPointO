/* ---------- controller ---------- */
const ctrlQ = new Q(), ctrlBase = new Q(), ctrlRay = new V3(0,0,-1);      // how the controller is held, which way that is in the game, and where the ray leaves it
let hidDev = null, hidButtons = null, hidAxes = null, lastStamp = null, gyroSeen = 0;
let aimController = true;
const bias = new V3();
function onReport(e){
  const d = e.data;
  let o;
  if(e.reportId===0x31 && d.byteLength>=40) o = 1;
  else if(e.reportId===0x01 && d.byteLength>=40) o = 0;
  else return;
  hidAxes = [0,1,2,3].map(i => (d.getUint8(o+i)-127.5)/127.5);
  const b0=d.getUint8(o+7), b1=d.getUint8(o+8), hat=b0&15;
  const b = new Array(17).fill(0);
  b[2]=b0&16; b[0]=b0&32; b[1]=b0&64; b[3]=b0&128;
  b[4]=b1&1; b[5]=b1&2; b[6]=d.getUint8(o+4)>60; b[7]=d.getUint8(o+5)>60;
  b[8]=b1&16; b[9]=b1&32; b[10]=b1&64; b[11]=b1&128;
  b[17]=d.getUint8(o+9)&2;
  b[12]=hat===7||hat===0||hat===1; b[13]=hat>=3&&hat<=5; b[14]=hat>=5&&hat<=7; b[15]=hat>=1&&hat<=3;
  hidButtons = b.map(Boolean);
  const stamp = d.getUint32(o+27, true);
  // sensor clock ticks are 1/3 microsecond
  const dt = lastStamp===null ? 0 : Math.min(.05, ((stamp-lastStamp)>>>0)/3e6);
  lastStamp = stamp;
  const k = 2000/32767*RAD; feel(d.getInt16(o+15,true)*k, d.getInt16(o+17,true)*k, d.getInt16(o+19,true)*k, d.getInt16(o+21,true)/8192, d.getInt16(o+23,true)/8192, d.getInt16(o+25,true)/8192, dt);
}
// one reading: how fast the controller turns (radians a second), where up is (in g), both as seen from the controller, and the time since the last one
function feel(wx,wy,wz, ax,ay,az, dt){
  const w = new V3(wx,wy,wz);
  if(w.length() < .06) bias.lerp(w, .01);
  w.sub(bias);
  const speed = w.length();
  if(speed>1e-4 && dt>0) ctrlQ.multiply(new Q().setFromAxisAngle(w.normalize(), speed*dt));
  const a = new V3(ax,ay,az);
  const g = a.length();
  if(g>.85 && g<1.15){
    const predicted = UP.clone().applyQuaternion(ctrlQ.clone().invert());
    const fix = new Q().setFromUnitVectors(a.normalize(), predicted);
    ctrlQ.multiply(new Q().slerp(fix, .02));
  }
  ctrlQ.normalize();
  if(!gyroSeen){ gyroSeen = 1; $('sGyro').innerHTML = '<b>working</b>'; setTimeout(recenter, 300); }
}
/* In a browser the motion of the DualSense only comes through WebHID: Chrome or Edge on a computer, or Chrome on Android 17 and later, where Android itself has to allow it once
   and the maker of the phone has to have built that part in (Samsung's One UI 9.0 has not). Everywhere else on Android the same function exists, but always answers with an empty
   list and shows nothing, so the game says what is the matter. The Android app of the game does not need it (see app.js). */
const DUAL = [{vendorId:0x054c,productId:0x0ce6},{vendorId:0x054c,productId:0x0df2}], isDual = d => DUAL.some(q => q.vendorId===d.vendorId && q.productId===d.productId);
function sayHID(t, app){                                                  // app: the Android app would do it, so say where that is
  const s = $('sGyro'), url = app && line.on && appFile(); s.textContent = t; if(!url) return; const a = document.createElement('a'); a.href = url; a.download = ''; a.textContent = 'Get the app'; s.append(' ', a);
}
async function androidNow(){                                             // 0: no Android, or it does not say
  try{ const u = navigator.userAgentData, v = u.platform==='Android' && await u.getHighEntropyValues(['platformVersion']); return v ? parseInt(v.platformVersion)||0 : 0; }catch(e){ return 0; }
}
const oldAndroid = a => 'your phone has Android '+a+'. Chrome can only read the motion from Android 17 on, but the Android app of this game can do it from Android 12 on.';
async function connectHID(){
  if(!navigator.hid){ const a = await androidNow(); const droid = a>0 || /Android/.test(navigator.userAgent); return sayHID(a && a<17 ? oldAndroid(a) : droid ? 'this browser cannot read it, but the Android app of this game can.' : 'this browser cannot read it. Use Chrome or Edge on a computer, or the Android app of this game.', droid); }
  if(hidDev && gyroSeen) return sayHID('working'); sayHID('looking for the controller…');
  try{
    const [dev] = await navigator.hid.requestDevice({filters:DUAL}); if(dev) return await useHID(dev);
    const a = await androidNow();
    sayHID(a && a<17 ? oldAndroid(a) : a ? 'nothing was picked. The first time, Android asks to let Chrome use such devices: turn that on (Settings, Apps, Special app access, HID), come back and tap the button again. Is there no such switch? Then your phone cannot do it in Chrome yet, like Samsung phones with One UI 9.0. The Android app of this game does not need it.' : 'nothing was picked. Tap the button again and pick the DualSense from the list. Not in it? Connect it by Bluetooth or cable first.', a>0);
  }catch(e){ sayHID(line.on ? 'that did not work ('+e.name+'). Turn the controller off and on, then tap the button again.' : 'Claude does not let a page read it ('+e.name+'). It works on a site of your own.'); }
}
async function useHID(dev){
  if(!dev.opened) await dev.open(); if(hidDev!==dev){ if(hidDev) hidDev.removeEventListener('inputreport', onReport); hidDev = dev; dev.addEventListener('inputreport', onReport); }
  gyroSeen = 0; sayHID('connected, move it a little…'); try{ await dev.receiveFeatureReport(0x05); }catch(e){}         // over Bluetooth this makes it send everything, motion included
  setTimeout(() => { if(hidDev===dev && !gyroSeen) sayHID('connected, but no motion comes in. Hold the PS button until the light goes out, turn it on again and tap the button once more.'); }, 5000);
}
// once allowed, it comes back by itself: at the start, and when it is switched on
async function againHID(){ if(hidDev || !navigator.hid) return; try{ const d = (await navigator.hid.getDevices()).find(isDual); if(d) await useHID(d); }catch(e){} }
if(navigator.hid){
  navigator.hid.addEventListener('disconnect', e => { if(e.device===hidDev){ hidDev = hidButtons = hidAxes = lastStamp = null; gyroSeen = 0; sayHID('switched off. It comes back when you turn it on'); } });
  navigator.hid.addEventListener('connect', e => { if(isDual(e.device)) setTimeout(againHID, 300); }); setTimeout(againHID, 600);
}

function recenter(){
  if(orient){ sensorQuat(rawQ); headOffset = -yawOf(rawQ); }
  updateHead();
  const f = ctrlRay.clone().applyQuaternion(ctrlQ); ctrlBase.setFromAxisAngle(UP, yawOf(headQ) - player.yaw - (Math.hypot(f.x,f.z)>.35 ? Math.atan2(-f.x,-f.z) : yawOf(ctrlQ)));
}

/* The touchpad: whatever the controller points at now becomes the middle of the view. Sideways the whole frame turns along; up and down only the angle changes at which the
   ray leaves the controller. So from then on every movement of the hand moves the dot by the same angle, however you hold it. While the touchpad stays pressed, so does the
   dot in the middle: the jolt of the click does not move it, and the hand can go back to where it is comfortable. */
function aimHere(still){
  if(!gyroSeen) return; updateHead(); const to = new V3(0,0,-1).applyQuaternion(headQ), f = new V3(0,0,-1).applyQuaternion(ctrlQ);
  if(Math.hypot(f.x,f.z)<.35){ const up = new V3(0,1,0).applyQuaternion(ctrlQ).multiplyScalar(f.y<0 ? 1 : -1); f.set(up.x,0,up.z); }            // held almost upright: its top side says which way is ahead
  ctrlBase.setFromAxisAngle(UP, Math.atan2(-to.x,-to.z)-player.yaw-Math.atan2(-f.x,-f.z));
  ctrlRay.copy(to).applyQuaternion(new Q().setFromAxisAngle(UP, player.yaw).multiply(ctrlBase).multiply(ctrlQ).invert()).normalize(); if(!still) buzz();
}

function readPad(){
  if(shell) shellStep();
  if(hidButtons) return {buttons:hidButtons, axes:hidAxes};
  let pads = [];
  try{ pads = navigator.getGamepads ? navigator.getGamepads() : []; }catch(e){}
  for(const p of pads) if(p && p.connected){
    if(!padOn) $('sPad').innerHTML = '<b>connected</b>';
    const b = p.buttons.map(b=>b.pressed||b.value>.25); if(shell) b[17] = shellPress();
    return {buttons:b, axes:p.axes};
  }
  return shell ? shellPad() : null;
}

