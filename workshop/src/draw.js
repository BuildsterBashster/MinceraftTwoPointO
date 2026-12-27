const scene = {target:null, end:new V3(), laser:null, hud:false, board:null, desk:null, bare:false, per:1};
function eyeNow(){ const m = perMetre(), eye = player.pos.clone(); eye.y += eyeHigh(); return m>1 ? eye.add(new V3(0,.075,-.09).applyQuaternion(headQ).sub(new V3(0,.075,0)).multiplyScalar(m)) : eye; }          // the eyes sit in front of the neck: before a small model you notice that
function draw(now){
  if(lensed()) return title.on ? lensView(now) : lensPaused(now);
  if(titleShows()) return drawTitle(now);
  updateHead();
  const m = scene.per = perMetre(), eye = eyeNow();
  view.x = eye.x; view.y = eye.y; view.z = eye.z; view.q.copy(headQ);
  const useCtrl = aimController && gyroSeen;
  const origin = eye.clone(), at = eye.clone(); let dir = new V3(0,0,-1).applyQuaternion(headQ);
  if(useCtrl){
    dir = ctrlRay.clone().applyQuaternion(new Q().setFromAxisAngle(UP, player.yaw).multiply(ctrlBase).multiply(ctrlQ));
    at.add(new V3(.25,-.35,-.3).multiplyScalar(m).applyAxisAngle(UP, yawOf(headQ)));          // the ray is drawn from the hand, but what it means is seen from the eye: so the dot sits where you put it, near and far
  }
  let far = 4*m; scene.board = scene.desk = null;
  if(vr && bag.open){                                    // the inventory hangs in front of you: point at a field instead of a block
    const p = boardLook(origin.clone().sub(eye).multiplyScalar(1/m), dir); far = p.dist*m; target = null;
    if(p.code!==bag.point){ bag.point = p.code; if(p.code>=0) bag.at = p.code; }
    paintBoard(); scene.board = boardAxes();
  } else if(lookOnly()) target = null; else if(m>1){ target = aimBig(origin, dir); if(target) far = target.plant ? target.plant.dist : target.dist; if(vr){ scene.desk = deskLook(eye, dir); if(yard.at>=0){ target = null; far = yard.dist; } paintDesk(); } } else { target = aim(origin, dir, 8); if(target) far = target.plant ? target.plant.dist : target.dist; }
  scene.target = target;
  // the dot sits on the aimed surface and keeps the same apparent size
  scene.end.copy(origin).addScaledVector(dir, far);
  scene.bare = lookOnly(); scene.laser = useCtrl && !scene.bare ? at : null;      // nothing to aim at where you only look
  scene.hud = playing && vr && !bag.open && (!lookOnly() && m===1 || performance.now()<flashUntil);          // big in the garden the signs show what you hold
  if(scene.hud) drawHud();
  render(scene, now);
}
