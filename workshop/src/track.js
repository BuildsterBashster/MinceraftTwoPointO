/* ---------- where the phone is, worked out from the camera picture ----------
   The motion sensor knows how the phone is turned, but not where it moves. So small spots with a clear pattern are picked in the
   picture and followed from frame to frame; the place from which they would all look the way they do is where the phone is.
   Spots are compared with the frame in which they were first seen, bent to today's angle, so errors do not add up over time.
   One camera cannot see how far away things are, but the canvas was set down on a table: every spot either lies on that table, and then
   its distance is known, or it is somewhere else. Both are kept open for each spot until its movement tells.
   Nothing here touches the page: grey pictures go in, a place comes out. One unit is the height of the phone above the table at the start;
   the table is the level 0. */
function makeTracker(W, H, lens){
  const LONG = Math.max(W,H), CX = (W-1)/2, CY = (H-1)/2, SPOTS = 90, NEAR = 8, ALIKE = .8, SLOW = .05, UPRIGHT = [1,0,0, 0,1,0, 0,0,1], LEAN = [1,0,0, 0,.819,.574, 0,-.574,.819];
  const F = (lens||.7)*LONG;                                             // how strongly the lens magnifies; most phones see about 70 degrees along the long side
  let spots = [], keys = [], R = UPRIGHT.slice(), t = [0,1,0], fix = UPRIGHT.slice(), vel = [0,0,0], sinceKey = 0, missed = 0, good = 0, frame = 0, detail = 0, noise = 2, born = 0, doubts = 0, ask = 0, effort = 1; const EARLY = 6;      // R: camera to world; fix: what the sensor lacks
  let spotOfCanvas = [0,0,0], held = null, base = LEAN;                // held: the newest picture

  const mul = (a,b) => { const o = new Array(9); for(let i=0;i<3;i++) for(let j=0;j<3;j++) o[i*3+j] = a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j]; return o; };
  const turnBy = (x,y,z) => { const a = Math.hypot(x,y,z); if(a<1e-9) return UPRIGHT.slice(); x/=a; y/=a; z/=a; const c = Math.cos(a), s = Math.sin(a), k = 1-c;
    return [c+x*x*k,x*y*k-z*s,x*z*k+y*s, y*x*k+z*s,c+y*y*k,y*z*k-x*s, z*x*k-y*s,z*y*k+x*s,c+z*z*k]; };
  // the picture in three sizes, each half of the one before
  function shrink(img){
    const out = [{w:W,h:H,d:img.slice()}];                             // a copy: some pictures are kept to compare with
    for(let l=1;l<4;l++){ const {w,h,d} = out[l-1], a = w>>1, b = h>>1, o = new Uint8Array(a*b); for(let y=0,i=0;y<b;y++) for(let x=0;x<a;x++,i++){ const p = y*2*w+x*2; o[i] = d[p]+d[p+1]+d[p+w]+d[p+w+1]+2>>2; } out.push({w:a,h:b,d:o}); }
    return out;
  }
  // corners: spots whose surroundings change in every direction, the best one of each little field
  const gxx = new Float32Array(W*H), gxy = new Float32Array(W*H), gyy = new Float32Array(W*H);
  function corners(d, taken, field=16, where=null, again=false){
    if(!again) for(let y=1;y<H-1;y++) for(let x=1,i=y*W+1;x<W-1;x++,i++){ const a = d[i+1]-d[i-1], b = d[i+W]-d[i-W]; gxx[i] = a*a; gxy[i] = a*b; gyy[i] = b*b; }
    const found = [], edge = 12, every = [];
    for(let fy=edge;fy<H-edge;fy+=field) for(let fx=edge;fx<W-edge;fx+=field){
      if(where && !where(fx+field/2,fy+field/2)) continue;
      let best = 0, bx = -1, by = 0;
      for(let y=fy;y<Math.min(H-edge,fy+field);y+=1) for(let x=fx+(y&1);x<Math.min(W-edge,fx+field);x+=2){
        let a = 0, b = 0, c = 0; for(let j=-2;j<=2;j++) for(let i=-2,p=(y+j)*W+x-2;i<=2;i++,p++){ a += gxx[p]; b += gxy[p]; c += gyy[p]; }
        const e = ((a+c)-Math.sqrt((a-c)*(a-c)+4*b*b))/50; if(e>best){ best = e; bx = x; by = y; }
      }
      if(bx>=0){ every.push(best); if(!taken.some(([u,v]) => Math.abs(u-bx)<field*.7 && Math.abs(v-by)<field*.7)) found.push([bx,by,best]); }
    }
    every.sort((a,b)=>a-b); const least = Math.min(60, Math.max(9, 2.6*(every[every.length/8|0]||0)));
    return found.filter(c=>c[2]>least).sort((a,b)=>b[2]-a[2]);
  }
  // how much the picture flickers by itself, from the calmest quarter of it
  function flicker(d){ const n = new Uint32Array(256); let all = 0; for(let y=2;y<H-2;y+=2) for(let x=2,i=y*W+2;x<W-2;x+=2,i+=2){ n[Math.min(255,Math.abs(2*d[i]-d[i-1]-d[i+1]))]++; all++; } let k = 0, v = 0; while(v<255 && k+n[v]<all/4) k += n[v++]; return Math.max(.8,(v+(all/4-k)/Math.max(1,n[v])-.5)/.78); }
  const along = (s, rho) => { const k = s.key, z = 1/rho, x = (s.u-CX)/F*z, y = -(s.v-CY)/F*z, r = k.R; return [k.t[0]+r[0]*x+r[1]*y-r[2]*z, k.t[1]+r[3]*x+r[4]*y-r[5]*z, k.t[2]+r[6]*x+r[7]*y-r[8]*z]; };
  const flatRho = s => { const k = s.key, r = k.R, down = -(r[3]*(s.u-CX)/F-r[4]*(s.v-CY)/F-r[5]); return down>.02 && k.t[1]>.02 ? down/k.t[1] : 0; };       // as if it lay on the table
  const spotAt = s => along(s, s.on>0 ? flatRho(s)||s.rho : s.rho);
  const see = (X, r, p) => { const a = X[0]-p[0], b = X[1]-p[1], c = X[2]-p[2], z = -(r[2]*a+r[5]*b+r[8]*c); return z<.02 ? null : [CX+F*(r[0]*a+r[3]*b+r[6]*c)/z, CY-F*(r[1]*a+r[4]*b+r[7]*c)/z, z]; };

  // does the same pattern come again right beside it, as with keys, lines of text or books? Then it is easily taken for its neighbour
  function hasTwin(pyr, u, v){
    for(const [l,rad,far,near] of [[1,3,6,2],[0,4,6,3]]){
      const {w,h,d} = pyr[l], x = Math.round((u+.5)/(1<<l)-.5), y = Math.round((v+.5)/(1<<l)-.5), n = (2*rad+1)**2; if(x-far-rad<0||y-far-rad<0||x+far+rad>=w||y+far+rad>=h) continue;
      let ma = 0, va = 0; const a = []; for(let j=-rad;j<=rad;j++) for(let i=-rad;i<=rad;i++){ const q = d[(y+j)*w+x+i]; a.push(q); ma += q; } ma/=n; for(let i=0;i<n;i++){ a[i] -= ma; va += a[i]*a[i]; }
      for(let dy=-far;dy<=far;dy++) for(let dx=-far;dx<=far;dx++){ if(dx*dx+dy*dy<near*near) continue; let mb = 0, sb = 0, both = 0, k = 0; for(let j=-rad;j<=rad;j++) for(let i=-rad,o=(y+dy+j)*w+x+dx-rad;i<=rad;i++,o++,k++){ const q = d[o]; mb += q; sb += q*q; both += q*a[k]; } const vb = sb-mb*mb/n; if(both>0 && both*both>.55*va*vb) return true; } }
    return false;
  }
  // a new view to compare with: takes up corners where nothing is followed yet
  function addKey(pyr, known){
    const key = {pyr, R:R.slice(), t:t.slice(), n:0, w:glance.w, h:glance.h, d:glance.d, known:known.filter(m => m.in && Math.abs(m.s.on)>2).map(m => [m.u,m.v,m.z])}, taken = known.map(m=>[m.u,m.v]), sure = known.filter(m => m.in && Math.abs(m.s.on)>3 && (m.s.on>0 || m.s.sig<.1*m.s.rho)); noise = flicker(pyr[0].d);
    // details close to the canvas matter most, so they are looked for more closely; from everywhere else a few will do
    const reach = (u,v) => { const f = flatRho({key,u,v}); if(f<.11) return 9; const X = along({key,u,v},f); return Math.hypot(X[0]-spotOfCanvas[0], X[2]-spotOfCanvas[2]); }, close = corners(pyr[0].d, taken, 10, (u,v)=>reach(u,v)<1.25).slice(0, Math.max(0,64-known.filter(m=>m.s.was>2).length));
    const wide = corners(pyr[0].d, [...taken,...close], 17, (u,v)=>reach(u,v)>=1.25, true).slice(0, Math.max(6,40-known.filter(m=>!(m.s.was>2)).length));
    const fresh = [...close,...wide], over = spots.length+fresh.length-380;
    if(over>0){ const old = spots.filter(q => !(q.key===keys[0] && q.was>2) && q.last<frame).sort((a,b) => a.last-b.last || a.seen-b.seen).slice(0,over), gone = new Set(old); for(const q of old) q.key.n--; spots = spots.filter(q => !gone.has(q)); }
    for(const [u,v] of fresh){
      const s = {key, u, v, rho:.2, sig:.2, on:-30, seen:0, lost:0, last:frame}, flat = flatRho(s);
      if(flat>.11){                                                      // its ray meets the table; the farther from the canvas, the less likely it is still the table and not something behind it
        const X = along(s, flat), d = Math.hypot(X[0]-spotOfCanvas[0], X[2]-spotOfCanvas[2]); s.reach = d; s.on = s.was = d<.4 ? 5 : Math.max(-3, 5-(d-.4)*5.4); s.rho = .85*flat; s.sig = .45*flat; }
      let near = 30*30; for(const m of sure){ const e = (m.u-u)**2+(m.v-v)**2; if(e<near){ near = e; if(m.s.on>0){ if(flat) s.on = Math.max(s.on,2); } else { s.on = Math.min(s.on,-1.5); s.rho = 1/m.z; s.sig = .25/m.z; } } }       // neighbours that are known give a hint
      s.twin = hasTwin(pyr, u, v); spots.push(s); key.n++;
    }
    keys.push(key); sinceKey = 0;
    if(keys.length>14){ const old = keys.slice(1,-3).reduce((a,k) => k.n<a.n ? k : a); keys.splice(keys.indexOf(old),1); spots = spots.filter(s => s.key!==old); }
  }

  /* find a spot again: its old surroundings, bent the way they should look from here, are slid over the new picture until they fit */
  const TT = new Float32Array(17*17), GX = new Float32Array(17*17), GY = new Float32Array(17*17), II = new Float32Array(17*17), BIG = new Float32Array(19*19);
  function look(s, pyr, r, p, wide, slip=6){                            // slip: how far it may be from where it is expected, in pixels of each size
    const X = spotAt(s), at = see(X, r, p), k = s.key; if(!at || at[0]<8 || at[1]<8 || at[0]>W-9 || at[1]>H-9) return null;
    // how a small step in the old picture moves in the new one
    const n = s.on>0 ? [0,1,0] : [k.t[0]-X[0],k.t[1]-X[1],k.t[2]-X[2]], A = [];
    for(const [du,dv] of [[6,0],[0,6]]){
      const x = (s.u+du-CX)/F, y = -(s.v+dv-CY)/F, q = k.R, a = q[0]*x+q[1]*y-q[2], b = q[3]*x+q[4]*y-q[5], c = q[6]*x+q[7]*y-q[8], e = n[0]*a+n[1]*b+n[2]*c;
      const m = (n[0]*(X[0]-k.t[0])+n[1]*(X[1]-k.t[1])+n[2]*(X[2]-k.t[2]))/e; if(!(m>0)) return null;
      const to = see([k.t[0]+a*m,k.t[1]+b*m,k.t[2]+c*m], r, p); if(!to) return null; A.push((to[0]-at[0])/6,(to[1]-at[1])/6);
    }
    const det = A[0]*A[3]-A[1]*A[2]; if(!(det>.06 && det<9)) return null;
    const ia = A[3]/det, ib = -A[2]/det, ic = -A[1]/det, id = A[0]/det, up = Math.max(0,Math.round(-Math.log2(Math.sqrt(det))));       // new step -> old step
    let u = at[0], v = at[1], fit = 0, cxx = .3, cxy = 0, cyy = .3;
    level: for(let l=wide;l>=0;l--){
      const rad = l>1 ? 4 : l ? 5 : 6, w = rad*2+1, big = w+2, size = 1<<l, kl = Math.min(3,l+up), key = k.pyr[kl], now = pyr[l], ks = 1<<kl, N = w*w;
      const u0 = (s.u+.5)/ks-.5, v0 = (s.v+.5)/ks-.5;
      for(let j=0,o=0;j<big;j++) for(let i=0;i<big;i++,o++){
        const x = (i-rad-1)*size, y = (j-rad-1)*size, a = u0+(ia*x+ib*y)/ks, b = v0+(ic*x+id*y)/ks, xi = Math.floor(a), yi = Math.floor(b);
        if(xi<0||yi<0||xi>=key.w-1||yi>=key.h-1){ if(l) continue level; return null; }
        const fx = a-xi, fy = b-yi, q = yi*key.w+xi, d = key.d; BIG[o] = (d[q]*(1-fx)+d[q+1]*fx)*(1-fy)+(d[q+key.w]*(1-fx)+d[q+key.w+1]*fx)*fy;
      }
      let mt = 0, mx = 0, my = 0; for(let j=0,o=0;j<w;j++) for(let i=0;i<w;i++,o++){ const q = (j+1)*big+i+1; mt += TT[o] = BIG[q]; mx += GX[o] = (BIG[q+1]-BIG[q-1])/2; my += GY[o] = (BIG[q+big]-BIG[q-big])/2; }
      mt/=N; mx/=N; my/=N; let st = 0, xx = 0, xy = 0, yy = 0; for(let o=0;o<N;o++){ const g = GX[o]-=mx, h = GY[o]-=my, a = TT[o]-=mt; st += a*a; xx += g*g; xy += g*h; yy += h*h; }
      const dd = xx*yy-xy*xy; if(st<N*6 || dd<1e-3*xx*yy || !dd) { if(l) continue; return null; }
      let x = (u+.5)/size-.5, y = (v+.5)/size-.5; const x0 = x, y0 = y; let ok = false, si = 0, mi = 0;
      for(let turn=0;turn<12;turn++){
        const xi = Math.floor(x)-rad, yi = Math.floor(y)-rad, fx = x-Math.floor(x), fy = y-Math.floor(y); if(xi<0||yi<0||xi+w>=now.w||yi+w>=now.h){ ok = false; break; }
        const a = (1-fx)*(1-fy), b = fx*(1-fy), c = (1-fx)*fy, e = fx*fy, d = now.d; mi = 0;
        for(let j=0,o=0;j<w;j++) for(let i=0,q=(yi+j)*now.w+xi;i<w;i++,o++,q++) mi += II[o] = d[q]*a+d[q+1]*b+d[q+now.w]*c+d[q+now.w+1]*e;
        mi/=N; si = 0; for(let o=0;o<N;o++){ const z = II[o]-mi; si += z*z; } const gain = Math.sqrt(st/Math.max(1,si)); let bx = 0, by = 0;
        for(let o=0;o<N;o++){ const z = TT[o]-(II[o]-mi)*gain; bx += GX[o]*z; by += GY[o]*z; }
        const sx = (yy*bx-xy*by)/dd, sy = (xx*by-xy*bx)/dd; x += Math.max(-2,Math.min(2,sx)); y += Math.max(-2,Math.min(2,sy)); ok = true;
        if(Math.abs(x-x0)>slip||Math.abs(y-y0)>slip){ ok = false; break; }
        if(Math.abs(sx)<.03 && Math.abs(sy)<.03) break;
      }
      if(!ok){ if(l) continue; return null; }
      let sum = 0; for(let o=0;o<N;o++) sum += TT[o]*(II[o]-mi); fit = sum/Math.sqrt(st*Math.max(1,si));
      if(!l){ const n2 = 5*Math.max(1.5,(1-fit*fit)*st/N)/dd; cxx = n2*yy+.06; cxy = -n2*xy; cyy = n2*xx+.06; }
      if(fit>Math.min(l?.55:.8, .88*Math.max(.55,1-noise*noise/(l?4:1)*N/st))){ u = (x+.5)*size-.5; v = (y+.5)*size-.5; } else if(!l) return null;
    }
    if(cxx+cyy>30) return null; const flat = flatRho(s);
    return {s, u, v, fit, cxx, cxy, cyy, A:flat>.1 ? along(s,flat) : null, X:along(s,s.rho), flat};
  }

  /* The turn and place that explain the found spots best. Sensor and last speed have a say too, so a few spots are enough.
     Many spots far away hardly move when the phone does, and could outvote the few on the table. So several explanations are tried,
     some from a handful of spots only, and the one that fits all of them best is refined. */
  const M = new Float64Array(36), B = new Float64Array(6); let dice = 1;
  function solve(found, r0, p0, sTurn, sMove, sure, also){
    const wt = 1/(sTurn*sTurn), wm = 1/(sMove*sMove), wg = 1/(.018*.018), back = [r0[0],r0[3],r0[6],r0[1],r0[4],r0[7],r0[2],r0[5],r0[8]];
    const lean = r => { const g = mul(mul(r,back),fix); return [g[1],g[7]]; };      // how far this would tilt the world against what the sensor feels as down
    const view = (m, X, h, sig, r, p) => {                                // how far off the spot is if it is at X, h: one over its depth in its first picture, uncertain by sig
      const a = X[0]-p[0], b = X[1]-p[1], c = X[2]-p[2], x = r[0]*a+r[3]*b+r[6]*c, y = r[1]*a+r[4]*b+r[7]*c, z = -(r[2]*a+r[5]*b+r[8]*c); if(z<.02) return null;
      const iz = F/z, k = m.s.key, wx = X[0]-k.t[0], wy = X[1]-k.t[1], wz = X[2]-k.t[2], cx = -(r[0]*wx+r[3]*wy+r[6]*wz)/h, cy = -(r[1]*wx+r[4]*wy+r[7]*wz)/h, cz = -(r[2]*wx+r[5]*wy+r[8]*wz)/h;
      // an uncertain depth only blurs the direction in which it would move the spot
      const ru = m.u-(CX+F*x/z), rv = m.v-(CY-F*y/z), du = iz*(cx+x*cz/z), dv = -iz*(cy+y*cz/z), D = sig*sig, su = m.cxx+D*du*du, sw = m.cxy+D*du*dv, sv = m.cyy+D*dv*dv, det = su*sv-sw*sw, q = 1/det, Pu = sv*q, Pv = su*q, Pw = -sw*q, chi = ru*ru*Pu+rv*rv*Pv+2*ru*rv*Pw;
      return {a,b,c,x,y,z,ru,rv,du,dv,Pu,Pv,Pw,chi,odd:chi+Math.log(det)}; };
    const errors = (list, r, p) => { for(const m of list){
      const s = m.s, on = m.A && view(m, m.A, m.flat, .022*m.flat, r, p), off = view(m, m.X, s.rho, s.sig, r, p), c = Math.exp(Math.max(-30,Math.min(30,s.on))), con = on ? on.odd+2*Math.log(1+1/c) : 1e9, cof = off ? off.odd+2*Math.log(1+c) : 1e9;
      const v = con<cof ? on : off; m.von = on; m.vof = off; m.best = v; m.say = v===on && s.was>2 ? NEAR : 1; m.chi = v ? v.chi : 1e9; m.odd = Math.min(con,cof); } };
    solve.errors = errors;
    const run = (list, from, rounds, loose) => {
      let {r,p,turned} = from;
      for(let round=0;round<rounds;round++){
        errors(list, r, p); M.fill(0); B.fill(0); let lim = 1e8;            // spots that disagree count less, and not at all when they are far off
        if(loose<2){ const all = list.map(m=>m.chi).sort((a,b)=>a-b); lim = Math.max(12, loose && round<rounds-2 ? 7*(all[all.length>>1]||0) : 0); }
        for(const m of list){
          if(!m.best || m.chi>=lim) continue; const {a,b,c,x,y,z,Pu,Pv,Pw,ru,rv} = m.best, iz = F/z, w = (1-m.chi/lim)**2*m.say;
          // how the picture place moves with each of the six: turning about x, y, z and moving along them
          const J = [], K = [], add = (dx,dy,dz) => { J.push(iz*(dx+x*dz/z)); K.push(-iz*(dy+y*dz/z)); };           // dz: change of the third camera coordinate (negative ahead)
          for(const [e0,e1,e2] of [[0,c,-b],[-c,0,a],[b,-a,0]]) add(r[0]*e0+r[3]*e1+r[6]*e2, r[1]*e0+r[4]*e1+r[7]*e2, r[2]*e0+r[5]*e1+r[8]*e2);
          for(let i=0;i<3;i++) add(-r[i*3], -r[i*3+1], -r[i*3+2]);
          for(let i=0;i<6;i++){ const ju = w*(J[i]*Pu+K[i]*Pw), jv = w*(J[i]*Pw+K[i]*Pv); B[i] += ju*ru+jv*rv; for(let j=i;j<6;j++) M[i*6+j] += ju*J[j]+jv*K[j]; }
        }
        for(let i=0;i<3;i++){ M[i*7] += wt; B[i] -= wt*turned[i]; M[(i+3)*7] += wm; B[i+3] -= wm*(p[i]-p0[i]); }
        if(sure){ const [gx,gz] = lean(r); M[0] += wg; B[0] -= wg*gz; M[14] += wg; B[2] += wg*gx; }
        for(let i=0;i<6;i++) for(let j=0;j<i;j++) M[i*6+j] = M[j*6+i];
        const d = gauss(M,B); if(!d) break; const big = Math.hypot(d[0],d[1],d[2]); if(big>.5) break;
        r = mul(turnBy(d[0],d[1],d[2]),r); turned = turned.map((v,i)=>v+d[i]); p = p.map((v,i)=>v+d[i+3]);
        if(Math.hypot(...d)<1e-6) break;
      }
      return {r,p,turned};
    };
    const cost = st => { errors(found, st.r, st.p); let c = 0; for(const m of found) c += Math.min(m.odd-16,0)*m.say; c += st.turned.reduce((a,v)=>a+v*v*wt,0)+st.p.reduce((a,v,i)=>a+(v-p0[i])**2*wm,0); if(sure){ const [x,z] = lean(st.r); c += (x*x+z*z)*wg; } return c; };
    const from = {r:r0, p:p0.slice(), turned:[0,0,0]}, firm = found.filter(m => m.s.on>2 || m.s.sig<.08*m.s.rho); let best = run(found, from, 6, 1), least = cost(best);
    const attempt = st => { const c = cost(st); if(c<least){ least = c; best = st; } };
    if(also) attempt(run(found, also, 5, 1));
    if(firm.length>4 && firm.length<found.length) attempt(run(firm, also||from, 5, 1));
    // seen from one place, a small step past near things looks like a big step past far ones: try the same step in other sizes
    const from0 = keys.reduce((a,k) => k.n>a.n ? k : a, keys[0]), step = best.p.map((v,i)=>v-from0.t[i]), size = Math.hypot(...step);
    if(size>.02 && size<1.2 && frame-born<90) for(const k of [.62,1.5,2.2]) attempt(run(found, {r:best.r, p:from0.t.map((v,i)=>v+step[i]*k), turned:best.turned}, 4, 1));
    let doubt = 0; errors(found, best.r, best.p); for(const m of found) if(m.chi>9) doubt++;
    if(found.length>7 && doubt>found.length*.12) for(let k=0;k<14;k++){      // doubts: ask handfuls
      const some = [], pool = k&1 && firm.length>7 ? firm : found; for(let i=0;i<5;i++){ dice = dice*48271%2147483647; const m = pool[dice%pool.length]; if(!some.includes(m)) some.push(m); }
      attempt(run(some, also||from, 3, 2)); }
    best = run(found, best, 5, 0); errors(found, best.r, best.p); let inliers = 0; for(const m of found) if(m.in = m.chi<10) inliers++;
    return {...best, inliers};
  }
  function errorsAgain(found, best){ solve.errors(found, best.r, best.p); for(const m of found) m.in = m.chi<10; }
  function gauss(M,B){                                                 // six equations, six unknowns
    const n = 6, a = Array.from({length:n},(_,i)=>[...M.subarray(i*n,i*n+n),B[i]]);
    for(let i=0;i<n;i++){ let k = i; for(let j=i+1;j<n;j++) if(Math.abs(a[j][i])>Math.abs(a[k][i])) k = j; [a[i],a[k]] = [a[k],a[i]]; if(!(Math.abs(a[i][i])>1e-12)) return null;
      for(let j=i+1;j<n;j++){ const f = a[j][i]/a[i][i]; for(let q=i;q<=n;q++) a[j][q] -= f*a[i][q]; } }
    const x = new Array(n); for(let i=n-1;i>=0;i--){ let v = a[i][n]; for(let j=i+1;j<n;j++) v -= a[i][j]*x[j]; x[i] = v/a[i][i]; } return x.every(Number.isFinite) ? x : null;
  }

  /* First the picture as a whole, small and blurred: by which little turn does it fit the one before? Rows of books or keys look the
     same one step further on; seen as a whole they do not, so this keeps the search below from slipping to a neighbour. */
  let last = null, glance = null, alike = 0, knownNow = [];                            // glance: the small picture of now; alike: how well it fitted
  function tiny({w,h,d}){ const o = new Float32Array(w*h); for(let y=0,i=0;y<h;y++) for(let x=0;x<w;x++,i++){ const a = x?i-1:i, b = x<w-1?i+1:i, u = y?w:0, v = y<h-1?w:0; o[i] = (d[i]*4+2*(d[a]+d[b]+d[i-u]+d[i+v])+d[a-u]+d[b-u]+d[a+v]+d[b+v])/16; } return {w,h,d:o}; }
  /* What lies where in a small picture? Near known spots their distance. Elsewhere there are two possibilities for every field: the table,
     or something behind it, such as the floor. Whichever fits better counts. */
  function depths(ref){
    const {w,h} = ref, S = W/w, z = new Float32Array(w*h*2), q = ref.R, mark = new Float32Array(w*h);
    for(const m of ref.known||[]){ const x = Math.round((m[0]+.5)/S-.5), y = Math.round((m[1]+.5)/S-.5); for(let j=-2;j<=2;j++) for(let i=-2;i<=2;i++){ const a = x+i, b = y+j; if(a<0||b<0||a>=w||b>=h) continue; const k = 1/(1+i*i+j*j), o = b*w+a; if(k>mark[o]){ mark[o] = k; z[o*2] = z[o*2+1] = m[2]; } } }
    for(let y=0,o=0;y<h;y++) for(let x=0;x<w;x++,o++){ if(z[o*2]) continue; const a = ((x+.5)*S-.5-CX)/F, b = -((y+.5)*S-.5-CY)/F, dx = q[0]*a+q[1]*b-q[2], dy = q[3]*a+q[4]*b-q[5], dz = q[6]*a+q[7]*b-q[8], k = dy<-.02 ? -ref.t[1]/dy : 99;
      const table = k<9 && Math.hypot(ref.t[0]+dx*k-spotOfCanvas[0], ref.t[2]+dz*k-spotOfCanvas[2])<2.3; z[o*2] = table ? k : Math.min(3,k); z[o*2+1] = table ? Math.min(4.6,k*2.5) : 5.5; }
    return z;
  }
  // lays the small picture of now over an earlier one and finds the turn and step between them. sr, sp: how far they may be from r and p
  function glide(now, r, p, ref, sr, sp, rounds=9){
    alike = 0; if(!ref || ref.w!==now.w) return {r,p,fit:0}; const {w,h} = now, S = W/w, A = ref.d, C = now.d, q = ref.R, Z = ref.z||(ref.z = depths(ref)), P = [], ray = []; let g = r, at = p, turned = [0,0,0], sa = 0, sc = 0, gain = 1;
    for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){ const o = y*w+x, a = ((x+.5)*S-.5-CX)/F, b = -((y+.5)*S-.5-CY)/F; ray.push(q[0]*a+q[1]*b-q[2], q[3]*a+q[4]*b-q[5], q[6]*a+q[7]*b-q[8], Z[o*2], Z[o*2+1], A[o]); sa += A[o]; sc += C[o]; }
    const all = ray.length/6, J = new Float32Array(all*8), one = new Float64Array(9); sa/=all; sc/=all;
    const probe = (i, z) => {                                            // a field as seen from here if it is z away: its place, brightness and slope
      const a = ref.t[0]+ray[i]*z-at[0], b = ref.t[1]+ray[i+1]*z-at[1], c = ref.t[2]+ray[i+2]*z-at[2], d = -(g[2]*a+g[5]*b+g[8]*c); if(d<.05) return false;
      const x = g[0]*a+g[3]*b+g[6]*c, y = g[1]*a+g[4]*b+g[7]*c, u = (CX+F*x/d+.5)/S-.5, v = (CY-F*y/d+.5)/S-.5, xi = Math.floor(u), yi = Math.floor(v); if(xi<1||yi<1||xi>w-3||yi>h-3) return false;
      const fx = u-xi, fy = v-yi, o = yi*w+xi; one[0] = a; one[1] = b; one[2] = c; one[3] = x; one[4] = y; one[5] = d; one[6] = (C[o]*(1-fx)+C[o+1]*fx)*(1-fy)+(C[o+w]*(1-fx)+C[o+w+1]*fx)*fy; one[7] = u; one[8] = v; return true; };
    const slope = (u, v) => { const xi = Math.floor(u), yi = Math.floor(v), fx = u-xi, fy = v-yi, o = yi*w+xi; return (C[o]*(1-fx)+C[o+1]*fx)*(1-fy)+(C[o+w]*(1-fx)+C[o+w+1]*fx)*fy; };
    for(let round=0;round<rounds;round++){
      let N = 0, na = 0, nc = 0; const mj = new Float64Array(6);
      for(let i=0;i<ray.length;i+=6){
        const val = ray[i+5], want = (val-sa)/gain+sc; let ok = probe(i, ray[i+3]); if(ray[i+4]!==ray[i+3]){ const e = ok ? Math.abs(one[6]-want) : 1e9; if(e>2.5 && probe(i, ray[i+4]) && Math.abs(one[6]-want)<e*.8-1) ok = true; else if(ok) probe(i, ray[i+3]); }
        if(!ok) continue; const [a,b,c,x,y,z,got,u,v] = one, gx = (slope(u+1,v)-slope(u-1,v))/2*F/S/z, gy = -(slope(u,v+1)-slope(u,v-1))/2*F/S/z, n = N*8;
        const line = (k,X,Y,Q) => { mj[k] += J[n+k] = gx*(X+x*Q/z)+gy*(Y+y*Q/z); };
        line(0, g[3]*c-g[6]*b, g[4]*c-g[7]*b, g[5]*c-g[8]*b); line(1, g[6]*a-g[0]*c, g[7]*a-g[1]*c, g[8]*a-g[2]*c); line(2, g[0]*b-g[3]*a, g[1]*b-g[4]*a, g[2]*b-g[5]*a); for(let i=0;i<3;i++) line(3+i, -g[i*3], -g[i*3+1], -g[i*3+2]);
        J[n+6] = got; J[n+7] = val; na += val; nc += got; N++; }
      if(N<w*h*.28) break; sa = na/N; sc = nc/N; for(let k=0;k<6;k++) mj[k]/=N; let va = 0, vc = 0, both = 0; for(let i=0;i<N*8;i+=8){ const a = J[i+7]-sa, c = J[i+6]-sc; va += a*a; vc += c*c; both += a*c; }
      if(va<N*3) break; gain = Math.sqrt(va/Math.max(1,vc)); alike = both/Math.sqrt(va*Math.max(1,vc)); M.fill(0); B.fill(0);
      let miss = 0; for(let i=0;i<N*8;i+=8) miss += Math.abs((J[i+7]-sa)-(J[i+6]-sc)*gain); const soft = Math.max(5,2.2*miss/N,42*.62**round), weigh = .22/Math.max(9,(1.4*miss/N)**2);          // tolerant at first: the big differences are the ones that show where to go
      for(let i=0;i<N*8;i+=8){ const e = (J[i+7]-sa)-(J[i+6]-sc)*gain, k = weigh/(1+(e/soft)**2); for(let a=0;a<6;a++){ const ja = (J[i+a]-mj[a])*gain*k; B[a] += ja*e; for(let b=a;b<6;b++) M[a*6+b] += ja*(J[i+b]-mj[b])*gain; } }
      for(let a=0;a<6;a++) for(let b=0;b<a;b++) M[a*6+b] = M[b*6+a];
      for(let i=0;i<3;i++){ M[i*7] += 1/(sr*sr); B[i] -= turned[i]/(sr*sr); M[(i+3)*7] += 1/(sp*sp); B[i+3] -= (at[i]-p[i])/(sp*sp); }
      const d = gauss(M,B); if(!d || Math.hypot(d[0],d[1],d[2])>.3 || Math.hypot(d[3],d[4],d[5])>.8) break;
      g = mul(turnBy(d[0],d[1],d[2]), g); turned = turned.map((v,i)=>v+d[i]); at = at.map((v,i)=>v+d[i+3]); if(round>3 && Math.hypot(...d)<4e-4) break;
    }
    return {r:g, p:at, turned, fit:alike};
  }

  /* one new picture. sensor: how the phone is turned (3 x 3, camera to world) or null; spin: how fast it turns, in radians per second */
  function take(img, sensor){ const pyr = shrink(img); glance = tiny(pyr[3]); held = pyr; base = sensor || LEAN; frame++; return pyr; }
  function aim(img, sensor){                                           // before the canvas is set down only the direction matters
    take(img, sensor); R = base.slice(); t = [0,1,0]; fix = UPRIGHT.slice(); vel = [0,0,0];
    if(frame%6===1){                                                   // are there enough details around the place in the middle of the picture to hold on to?
      const f = [-R[2],-R[5],-R[8]], k = f[1]<-.2 ? -1/f[1] : 0, s = {key:{R,t}}; detail = k ? corners(held[0].d, [], 14, (u,v) => { s.u = u; s.v = v; const z = flatRho(s); if(z<.11) return false; const X = along(s,z); return Math.hypot(X[0]-f[0]*k, X[2]-f[2]*k)<.8; }).length : 0; }
    turn = null; if(last && sensor){ const g = glide(glance, R, t, last, .3, .1, 6); if(g.fit>.8) turn = between(g.r, last.R); }
    good = detail; keep([]); return state('aim'); }
  function start(d){                                                    // now: d is the look, and where it meets the table the canvas goes. Everything is measured from this picture on
    const k = -1/d[1]; spotOfCanvas = [d[0]*k, 0, d[2]*k]; born = frame; spots = []; keys = []; vel = [0,0,0]; missed = doubts = 0; t = [0,1,0]; fix = UPRIGHT.slice(); R = base.slice(); if(held) addKey(held, []); keep([]); return spotOfCanvas.slice();
  }
  const keep = known => { last = {w:glance.w, h:glance.h, d:glance.d, R:R.slice(), t:t.slice(), known}; };
  function next(img, sensor, spin=0, dt=.033){ const pyr = take(img, sensor), was = last && good ? last.R : null; knownNow = []; const out = follow(pyr, glance, sensor, spin, dt); out.turn = was && out.mode==='on' ? between(R, was) : null; keep(knownNow); return out; }
  // the turn from one direction to another, as the pictures alone show it
  const between = (r, q) => { const d = mul(r,[q[0],q[3],q[6],q[1],q[4],q[7],q[2],q[5],q[8]]), c = Math.max(-1,Math.min(1,(d[0]+d[4]+d[8]-1)/2)), a = Math.acos(c), k = a<1e-6 ? .5 : a/2/Math.sin(a); return [(d[7]-d[5])*k,(d[2]-d[6])*k,(d[3]-d[1])*k]; };
  function follow(pyr, small, sensor, spin, dt){
    const guess = mul(fix, base); if(!keys.length){ R = guess; addKey(pyr, []); return state('on'); }
    sinceKey++;
    const sTurn = sensor ? .005+Math.min(.14,.04*spin) : .07, sMove = .012+.5*dt, ahead = t.map((v,i)=>v+vel[i]*dt*.8), first = glide(small, guess, ahead, last, sensor ? sTurn : .1, .03+1.3*dt), start = first.r, there = first.fit>.4 ? first.p : ahead;
    const rank = s => (s.was>2 ? 14 : 0)+Math.min(60,s.seen)-s.lost*2, list = spots.filter(s => s.lost<40).sort((a,b) => rank(b)-rank(a));
    const tryFrom = (r, p, wide, most, which, slip) => {                // the best known ones first, but spread over the whole picture
      const out = [], full = new Uint8Array(20); let tries = 0;
      for(const s of list){ if(out.length>=most || tries>most*2) break; if(which && !which(s)) continue; const at = see(spotAt(s), r, p); if(!at || at[0]<8 || at[1]<8 || at[0]>W-9 || at[1]>H-9) continue; const c = (at[0]*5/W|0)+5*(at[1]*4/H|0); if(full[c]>(s.was>2 ? 11 : 4)) continue; tries++; const m = look(s, pyr, r, p, wide, slip); if(m){ const e = (.55*Math.max(0,spin-.15))**2; m.cxx += e; m.cyy += e; out.push(m); full[c]++; } }       // the lines of a picture are read one after the other: turning bends it a little
      return out; };
    // first the unmistakable ones, wherever they went; then, from the right place, all the others close by
    const locate = (r, p, wide, prior, sm, most=SPOTS) => {
      const sure = tryFrom(r, p, wide, 60, s => !s.twin), a = sure.length>9 && solve(sure, guess, prior, sTurn, sm, !!sensor, {r, p, turned:turnOf(r,guess)}), good = a && a.inliers>7 && a.inliers>sure.length*.4;
      const all = good ? tryFrom(a.r, a.p, 0, most, null, 2.6) : tryFrom(r, p, wide, most); return {found:all, best:solve(all, guess, prior, sTurn, sm, !!sensor, good ? {r:a.r, p:a.p, turned:a.turned} : {r, p, turned:turnOf(r,guess)})}; };
    const similar = (X, a, b) => { const ax = a[0]-X[0], ay = a[1]-X[1], az = a[2]-X[2], bx = b[0]-X[0], by = b[1]-X[1], bz = b[2]-X[2], m = Math.hypot(ax,ay,az), n = Math.hypot(bx,by,bz); return ax*bx+ay*by+az*bz>ALIKE*m*n && n<m*1.7 && n>m*.55; };
    // of the details around the canvas that should be in view: how many are where they should be?
    const nearby = (found, best) => { let seen = 0, ok = 0; const hit = new Set(found.filter(m=>m.von && m.von.chi<10).map(m=>m.s)); for(const s of spots) if(s.was>2 && s.on>0 && (s.seen>3 || frame-born<6)){ const X = spotAt(s), at = see(X, best.r, best.p); if(at && similar(X, s.key.t, best.p) && at[0]>12 && at[1]>12 && at[0]<W-13 && at[1]<H-13){ seen++; if(hit.has(s)) ok++; } } return {seen, ok}; };
    let {found, best} = locate(start, there, missed ? 2 : 1, ahead, missed ? .3 : sMove), near = nearby(found, best), back = false; const young = frame-born<30, wanted = nearby([], {r:start, p:there}).seen;
    const share = n => n.ok/Math.max(6,n.seen), far = c => Math.hypot(...c.best.p.map((v,i)=>v-best.p[i]));
    const better = (c, n) => c.best.inliers>9 && c.best.inliers>c.found.length*.45 && n.ok>near.ok*1.3+2 && share(n)>share(near)*1.3+.05 && c.best.inliers/c.found.length>.78*best.inliers/Math.max(1,found.length) && (far(c)<.25 || share(n)>.4 && c.best.inliers>best.inliers*.7);
    // not enough of them: perhaps the step was bigger or smaller than it looked, or the last places were wrong already. A few second opinions per picture, in turn
    if((near.seen>5 && near.ok<near.seen*.6 || wanted>12 && near.seen<4) && !missed){
      const step = there.map((v,i)=>v-t[i]), long = Math.hypot(...step)||1, dir = long>.004 ? step.map(v=>v/long) : [1,0,0];
      for(let e=0;e<(young ? effort+EARLY : effort);e++){ const n = ask++%8, k = [2.2*long+.02, 3.5*long+.05, -.05][n], [a,b] = [[0,0],[.18,0],[-.18,0],[0,.18],[0,-.18]][n-3]||[];
        const c = n<3 ? glide(small, guess, t.map((v,i)=>v+dir[i]*k), last, sensor ? sTurn+.01 : .1, .012, 6) : glide(small, guess, [t[0]+a,t[1],t[2]+b], keys[0], .035, .3, 7); if(c.fit<.5) continue;
        const q = locate(c.r, c.p, 1, c.p, .12), m = nearby(q.found, q.best); if(better(q, m)){ found = q.found; best = q.best; near = m; back = true; if(near.ok>near.seen*.6) break; } }
    }
    const weak = near.seen>5 && near.ok<near.seen*.35 || wanted>12 && near.seen<4;
    doubts = weak ? doubts+1 : Math.max(0,doubts-2);
    if(best.inliers<10 && missed>2 || doubts>(young ? 1 : 3)){                                      // lost: does it look like an earlier view, seen from a step beside it? One view per picture, in turn
      const k = keys[frame%keys.length], from = sensor ? guess : k.R; let top = {fit:0};
      for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[.8,.8],[-.8,.8],[.8,-.8],[-.8,-.8]]){ const c = glide(small, from, [k.t[0]+a*.3, k.t[1], k.t[2]+b*.3], k, sensor ? .03 : .25, .35, 7); if(c.fit>top.fit && c.p[1]>.1) top = c; }
      if(top.fit>.45){ const c = locate(top.r, top.p, 1, top.p, .25), n = nearby(c.found, c.best); if(c.best.inliers>11 && c.best.inliers>c.found.length*.5 && (missed>2 && c.best.inliers>best.inliers && (n.seen<6 || share(n)>.25) || better(c,n))){ found = c.found; best = c.best; near = n; back = true; doubts = 0; } }
      if(back){ errorsAgain(found, best); } }
    const leap = Math.hypot(...best.p.map((v,i)=>v-t[i])), enough = best.p[1]>.04 && (back || (missed>1 ? best.inliers>11 && best.inliers>found.length*.45 && (near.seen<4 || share(near)>.3) && leap<Math.min(.5,.1+2.5*dt*missed) : best.inliers>=6 && best.inliers>found.length*.3 && leap<.08+3*dt*(missed+1)));      // once lost, a few spots that happen to fit prove nothing
    if(!enough){
      missed++; good = 0; R = start; vel = vel.map(v=>v*.5); if(missed<4) t = there.slice();
      return state('lost');
    }
    const moved = best.p.map((v,i)=>(v-t[i])/dt); vel = missed ? [0,0,0] : vel.map((v,i)=>v*.4+moved[i]*.6); missed = 0; good = best.inliers;
    R = best.r; t = best.p; if(sensor) fix = lean2(mul(R, flip(base)), fix); else { fix = mul(turnBy(...best.turned), fix); tidy(fix); }
    const hit = new Set(); knownNow = found.filter(m => m.in && m.best && (m.best===m.von ? m.s.on>1 : m.s.sig<.15*m.s.rho)).map(m => [m.u,m.v,m.best.z]);
    if(weak && !back) return state('on');                                // shaky: show it, but learn nothing from it
    let yes = 0, no = 0; for(const m of found) if(m.von && m.s.on>1){ if(m.best===m.von && m.in) yes++; else no++; } const trust = yes>no || yes>7;       // when most of the table seems to be wrong at once, it is rather the place that is
    for(const m of found){                                               // each spot learns whether it lies on the table, and how far away it is if not
      const s = m.s, {von:a, vof:b} = m; hit.add(s); if(!m.in) s.lost += 1; else { s.seen++; s.last = frame; s.lost = Math.max(0,s.lost-.5); }
      if(a && b && trust && Math.min(a.chi,b.chi)<14) s.on = Math.max(-12,Math.min(12,s.on+Math.max(-.5,Math.min(.4,.25*(b.odd-a.odd)))));
      if(b && b.chi<14){ const D = s.sig*s.sig, su = m.cxx*3+.4+D*b.du*b.du, sw = m.cxy*3+D*b.du*b.dv, sv = m.cyy*3+.4+D*b.dv*b.dv, q = 1/(su*sv-sw*sw), ku = D*q*(sv*b.du-sw*b.dv), kv = D*q*(su*b.dv-sw*b.du);
        s.rho = Math.max(.02, s.rho+ku*b.ru+kv*b.rv); s.sig = Math.max(.004*s.rho, Math.sqrt(Math.max(0,D*(1-ku*b.du-kv*b.dv)))); }
      else if(b && s.seen<6 && b.chi<400) s.sig = Math.min(s.sig*1.4, .1+.6*s.rho);
    }
    spots = spots.filter(s => { if(!hit.has(s)){ const at = see(spotAt(s),R,t); if(at && at[0]>14 && at[1]>14 && at[0]<W-15 && at[1]<H-15) s.lost += .5; } if(s.lost>12 && s.lost>s.seen*.4){ s.key.n--; return false; } return true; });
    if(frame%4===0) measure();
    const cells = new Set(); for(const m of found) if(m.in) cells.add((m.u*5/W|0)+5*(m.v*4/H|0));
    if(sinceKey>6 && spin<1.2 && !(frame-born<45 && near.seen>5 && share(near)<.45) && (best.inliers<40 || cells.size<11)) addKey(pyr, found.map(m => Object.assign(m,{z:m.best ? m.best.z : 1})));
    return state('on');
  }
  /* The size of everything is only known from the table. If many spots of the first view have come out at the same wrong distance, say at
     seven tenths of the table's, then not they are wrong but the size is, and the whole map is stretched to fit. */
  function measure(){
    const k0 = keys[0], list = []; for(const s of spots) if(s.key===k0 && s.reach<1.5 && s.sig<.13*s.rho && s.seen>5){ const f = flatRho(s); if(f>.1) list.push([s.rho/f, Math.max(.035,s.sig/f), Math.exp(-((s.reach/.72)**2))]); }
    if(list.length<4) return; const vote = a => { let n = 0; for(const [q,e,w] of list) n += w*Math.exp(-.5*((q/a-1)/e)**2); return n; }; let top = 0, a = 1; for(const [q] of list) if(q>.3 && q<3){ const v = vote(q); if(v>top){ top = v; a = q; } }
    if(Math.abs(a-1)<.05 || top<1.6 || top<vote(1)*2+.6) return;
    const o = k0.t, move = p => p.map((v,i) => o[i]+(v-o[i])*a); for(const k of keys){ if(k!==k0) k.t = move(k.t); k.z = null; } t = move(t); vel = vel.map(v=>v*a); for(const s of spots){ s.rho /= a; s.sig /= a; if(s.was!==undefined && Math.abs(s.on)<11) s.on = s.was; }
    if(knownNow) for(const m of knownNow) m[2] *= a;
  }
  const flip = m => [m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]];
  /* What the sensor lacks: its compass wanders freely, but its feeling for up and down is off by one small angle at most, which hardly changes. */
  function lean2(g, old){
    const part = m => { const a = Math.atan2(m[2]-m[6], m[0]+m[8]), c = Math.cos(a), s = Math.sin(a), q = mul([c,0,-s, 0,1,0, s,0,c], m); return [a, (q[7]-q[5])/2, (q[3]-q[1])/2]; };
    const n = part(g), o = part(old), x = o[1]+(n[1]-o[1])*SLOW, z = o[2]+(n[2]-o[2])*SLOW, k = Math.min(1, .05/(Math.hypot(x,z)+1e-9)), c = Math.cos(n[0]), s = Math.sin(n[0]); return mul([c,0,s, 0,1,0, -s,0,c], turnBy(x*k,0,z*k));
  }
  const turnOf = (r, g) => { const d = mul(r,[g[0],g[3],g[6],g[1],g[4],g[7],g[2],g[5],g[8]]); return [(d[7]-d[5])/2,(d[2]-d[6])/2,(d[3]-d[1])/2]; };
  const tidy = m => { let l = Math.hypot(m[0],m[1],m[2]); for(let i=0;i<3;i++) m[i]/=l; const d = m[0]*m[3]+m[1]*m[4]+m[2]*m[5]; for(let i=0;i<3;i++) m[3+i] -= d*m[i]; l = Math.hypot(m[3],m[4],m[5]); for(let i=0;i<3;i++) m[3+i]/=l;
    m[6] = m[1]*m[5]-m[2]*m[4]; m[7] = m[2]*m[3]-m[0]*m[5]; m[8] = m[0]*m[4]-m[1]*m[3]; };
  let turn = null;
  const state = mode => ({mode, R, t, good, detail, turn, spots:spots.length, keys:keys.length, focal:F/LONG});
  // when the phone is held the other way the pictures change shape: place and direction go on, the spots start anew
  const carry = () => ({t:t.slice(), fix:fix.slice(), at:spotOfCanvas.slice()}), adopt = c => { t = c.t; fix = c.fix; spotOfCanvas = c.at; spots = []; keys = []; };
  // walking about in something big: the first view is long gone, so go on from here with whatever is in sight now. The eyes stay about as high as they were
  const resume = () => { spots = []; keys = []; vel = [0,0,0]; missed = doubts = 0; born = frame; t = [t[0], Math.max(.8,Math.min(1.15,t[1])), t[2]]; const d = [-R[2],-R[5],-R[8]], k = d[1]<-.2 ? -t[1]/d[1] : 0; spotOfCanvas = [t[0]+d[0]*k, 0, t[2]+d[2]*k]; };
  const nudge = (x,z) => { t = [t[0]+x, t[1], t[2]+z]; };
  return {aim, start, next, carry, adopt, resume, nudge, W, H, get focal(){ return F/LONG; }, set effort(n){ effort = n; }, spots:()=>spots};
}
