/* ---------- showing the others evenly ----------
   News of the others comes in jerks: ten times a second or only three, and never quite on time. So nobody just says where he is, but also which way he took there and
   when. Here that is shown a little later: just late enough that the next piece has nearly always arrived. How late is measured all the time, so a good connection
   costs a sixth of a second, and a poor one still looks smooth. */
const newPace = (late, tight) => ({base:Infinity, at:0, lag:late, goal:late, needs:[], tight});           // tight: a quick line, where a short stop now and then is better than being late all the time
// a note written at T (by the other one's clock) has come in. since: from which moment on it tells something new, null if nothing moved
function keepPace(c, T, since, now){
  if(now-c.at>9000){ c.base = Infinity; c.needs.length = 0; } c.base += (now-c.at)*1e-4; c.at = now;       // a clock stands still while its phone sleeps: after a long silence it is read anew
  const by = c.base-(now-T); if(by>0){ c.base = now-T; if(by<1e8){ c.lag += by; c.goal += by; for(const q of c.needs) q[1] += by; } }        // base: the quickest way so far, plus how far the two clocks are apart
  if(since===null) return; const need = now-c.base-since; if(need>c.lag) c.lag = Math.min(need,6000);        // too late: what is shown has stood still since then, and goes on from there
  c.needs.push([now,need]); while(now-c.needs[0][0]>12000) c.needs.shift(); const all = c.needs.map(q => q[1]).sort((a,b) => a-b), mid = all[all.length>>1];
  c.goal = Math.min(all[all.length-1], c.tight ? mid*1.5+45 : mid*2+150, 6000)+(c.tight ? 8 : 20);                                      // one note that got stuck somewhere does not hold up all the others
}
// the moment to show now. It drifts to where it should be so slowly that nobody sees it
function runPace(c, now, dt, end){
  const off = c.goal-c.lag, most = dt*1000*(off<-900 ? .2 : .07); c.lag += Math.max(-most,Math.min(most,off));
  const left = end-now+c.base+c.lag; if(left>0 && left<110) c.lag += dt*700*(1-left/110);       // the end of what is known comes near: rather slow down than stop
  return now-c.base-c.lag;
}
// where something was at that moment: between which two points of its path, and how far along
const AT = {a:null, b:null, k:0};
function onPath(path, t){ while(path.length>1 && path[1].t<=t) path.shift(); AT.a = path[0]; AT.b = path[1] || path[0]; AT.k = AT.a===AT.b || t<=AT.a.t ? 0 : (t-AT.a.t)/(AT.b.t-AT.a.t); return AT; }

/* the way you took: a point about twelve times a second, in whole hundredths. Standing still takes two points, however long it lasts */
function stepTrail(trail, t, p){
  if(!p){ trail.length = 0; return false; } const q = [t,...p.map(v => Math.round(v*100))], n = trail.length, a = trail[n-1], b = trail[n-2], still = a && q.every((v,i) => !i || v===a[i]);
  if(still && b && b.every((v,i) => !i || v===a[i])) a[0] = t; else trail.push(q); while(trail.length>2 && trail[1][0]<t-6000) trail.shift(); return !still;
}
function packTrail(trail, T, long){                                      // the last `long` milliseconds, each point as the difference from the one before
  if(!trail.length) return 0; let i = trail.length-1; while(i>0 && trail[i][0]>T-long) i--; const out = [T-trail[i][0],...trail[i].slice(1)]; for(i++;i<trail.length;i++) for(let k=0;k<6;k++) out.push(trail[i][k]-trail[i-1][k]); return out;
}
function readTrail(z, T){
  if(!Array.isArray(z) || z.length<6 || z.length>600 || z.length%6 || !z.every(v => Number.isInteger(v) && Math.abs(v)<1e9)) return null; const c = z.slice(0,6), out = []; c[0] = T-c[0];
  for(let i=0;i<z.length;i+=6){ if(i) for(let k=0;k<6;k++) c[k] += z[i+k]; if(i && z[i]<=0) return null; out.push({t:c[0], x:c[1]/100, y:c[2]/100, z:c[3]/100, yaw:c[4]/100, tip:c[5]/100}); } return out;
}
const samePlace = (a, b) => a.x===b.x && a.y===b.y && a.z===b.z && a.yaw===b.yaw && a.tip===b.tip;
function growPath(path, points){                                         // adds what is new, and says since when it moves on
  let since = null; for(const p of points){ const a = path[path.length-1]; if(a && p.t<=a.t) continue; if(a && since===null && !samePlace(a,p)) since = a.t; path.push(p); } while(path.length>120) path.shift(); return since;
}

/* a herd in few letters: twenty for each animal. Its number, place (in sixteenths, seen from a middle), direction, marks, where the head points, what it is, how it looks, and more marks */
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', LETTER_AT = Object.fromEntries([...LETTERS].map((c,i) => [c,i])), HERD_WIDE = 20;
const letter2 = n => LETTERS[n>>6&63]+LETTERS[n&63], within = (v,a,b) => v<a ? a : v>b ? b : v;
function packAnimal(p, ox, oz, marks){
  const x = within(Math.round((p.x-ox)*16)+2048,0,4095), z = within(Math.round((p.z-oz)*16)+2048,0,4095), y = within(Math.round(p.y*16),0,4095), turn = v => Math.round(v/(Math.PI*2)*256)&255;
  return LETTERS[p.id>>12&63]+letter2(p.id&4095)+letter2(x)+letter2(z)+letter2(y)+letter2(turn(p.yaw))+letter2(marks&4095)+LETTERS[within(Math.round((p.headYaw||0)*18)+32,0,63)]+LETTERS[within(Math.round((p.headPitch||0)*24)+32,0,63)]+LETTERS[kindNumber(p.kind)&63]+letter2(p.look&4095)+letter2(marks>>12&4095);
}
function readAnimals(text, ox, oz){
  const out = []; if(typeof text!=='string' || text.length%HERD_WIDE || text.length>HERD_WIDE*4096) return out;
  for(let i=0;i<text.length;i+=HERD_WIDE){ const n = []; for(let k=0;k<HERD_WIDE;k++) n.push(LETTER_AT[text[i+k]]); if(n.some(v => v===undefined)) return out; const two = k => n[k]<<6|n[k+1];
    out.push({id:n[0]<<12|two(1), x:ox+(two(3)-2048)/16, z:oz+(two(5)-2048)/16, y:two(7)/16, yaw:(two(9)&255)/256*Math.PI*2, kind:KIND_LIST[n[15]], look:two(16), marks:two(11)|two(18)<<12, headYaw:(n[13]-32)/18, headPitch:(n[14]-32)/24}); }
  return out;
}
