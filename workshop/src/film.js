/* ---------- pictures that move ----------
   Lava, fire, lanterns, prismarine, magma, sculk and the plants of the sea show several moments, one after the other. All these moments lie in a texture of their own, and the graphics chip only
   has to be told which of them is on just now: so playing them costs next to nothing. A texture pack plays its own ones, at the pace its .mcmeta files ask for, also with soft changes in between.
   Those of the game are worked out here from its still pictures: what glows flickers, what grows in water sways.
   A reel is one of them: at: its moments, in the order they are shown; t: how many twentieths of a second each lasts */
const REELS9 = KINDS.movers, reels = {n:0, lava:0, tick:-1, of:null, now:new Float32Array(48)}, TURN = Math.PI*2;
const MOMENTS = (() => {
  const lum = c => Math.max(c[0],c[1],c[2]), odd = (x,y) => { const v = Math.sin(x*12.9898+y*78.233)*43758.5453; return v-Math.floor(v); }, times = (c,k) => [c[0]*k,c[1]*k,c[2]*k,c[3]];
  // some points glow stronger and weaker, each in its own time. hot: how bright a point has to be for it; by: how much
  const glow = (n, t, hot, by, cell=1) => ({n, t, f:(x,y,w,q) => { const c = q(x,y); return c[3] && lum(c)>hot ? times(c,1+by*Math.sin(TURN*(w+odd(x/cell|0,y/cell|0)))) : c; }});
  // a plant in the water: the rows go to and fro, one after the other. foot: it stands firm at its lower end
  const sway = (n, t, far, foot) => ({n, t, f:(x,y,w,q) => q(x-Math.round(far*(foot ? 1-(y&15)/15 : 1)*Math.sin(TURN*(w+(y&15)/16))),y)});
  const lamp = {n:4, t:7, f:(x,y,w,q) => { const c = q(x,y), k = w*4|0; return c[3] && lum(c)>205 && (x&15)<6 && (y&15)<9 ? times(c,[1,.93,1.04,.89][(k+(y&1)*2+(x&1))&3]) : c; }};
  const wave = (w,h,d,seed) => { const v = new Float32Array(w*h*d); let s = seed; for(let i=0;i<v.length;i++){ s = s*16807%2147483647; v[i] = s/2147483647; } const e = t => t*t*(3-2*t), at = (i,j,k) => v[(i%w+w)%w+((j%h+h)%h)*w+((k%d+d)%d)*w*h];          // soft noise that begins anew at every edge, also in time
    return (x,y,z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = e(x-i), b = e(y-j), c = e(z-k), p = k2 => (at(i,j,k2)*(1-a)+at(i+1,j,k2)*a)*(1-b)+(at(i,j+1,k2)*(1-a)+at(i+1,j+1,k2)*a)*b; return p(k)*(1-c)+p(k+1)*c; }; };
  const ramp = s => s.split(' ').map(h => [0,2,4].map(i => parseInt(h.slice(i,i+2),16)).concat(255)), pick = (r,v) => r[Math.max(0,Math.min(r.length-1,v*r.length|0))];
  const boil = {n:24, t:3, make:() => { const a = wave(8,8,4,71), b = wave(16,16,6,929), r = ramp('a8330a c4460c dc5e10 ee7a18 f79726 fcb63c ffd560'); return (x,y,w) => pick(r, 1.55*(.62*a(x/4,y/4,w*4)+.38*b(x/2,y/2,w*6))-.27); }};
  const pool = {n:16, t:3, make:() => { const a = wave(4,8,4,313), b = wave(8,32,4,77), r = ramp('2b5fc0 356ed0 4480de 5a96ea 86b8f5'); return (x,y,w) => pick(r, .1+.5*a(x/8,y/4,w*4)+.35*b(x/4,y,w*4)); }};
  const painted = (n,t) => ({n, t, paint:true});                        // the rules in stuff.js know how it looks at any moment
  return {
    lava_still:boil, water_still:pool, magma:glow(10,5,215,.25,3), crimson_stem:glow(10,5,120,.24,2), warped_stem:glow(10,5,120,.24,2), sculk:glow(10,8,105,.34), sculk_vein:glow(10,8,105,.34),
    sea_lantern:{n:10, t:4, f:(x,y,w,q) => { const c = q(x,y), a = x&15, b = y&15; return a*b && a<15 && b<15 ? times(c,.95+.065*Math.sin(TURN*(w+(a+b)/16+odd(a>>1,b>>1)*.3))) : c; }},
    prismarine:{n:24, t:14, f:(x,y,w,q) => { const c = q(x,y), s = Math.sin(TURN*(w+odd(x>>2,y>>2)*.22)), k = Math.abs(s)*.3, to = s>0 ? [106,112,186] : [96,190,140]; return [0,1,2].map(i => c[i]+(to[i]*lum(c)/176-c[i])*k).concat(c[3]); }},
    lantern:lamp, soul_lantern:lamp, copper_lantern:lamp, exposed_copper_lantern:lamp, weathered_copper_lantern:lamp, oxidized_copper_lantern:lamp,
    campfire_fire:painted(8,2), soul_campfire_fire:painted(8,2), campfire_log_lit:glow(8,5,175,.3), soul_campfire_log_lit:glow(8,5,150,.3), respawn_anchor_top:painted(16,2), sculk_shrieker_inner_top:painted(10,4), fire_0:painted(16,2), fire_1:painted(16,2), soul_fire_0:painted(16,2), soul_fire_1:painted(16,2), stonecutter_saw:painted(4,1),
    kelp:sway(20,2,1.5), kelp_plant:sway(20,2,1.5), seagrass:sway(18,2,1.7,true), tall_seagrass_top:sway(18,2,1.7), tall_seagrass_bottom:sway(18,2,1.7,true), sculk_sensor_tendril_active:sway(12,1,2.6,true), sculk_sensor_tendril_inactive:sway(16,3,2.3,true),
    firefly_bush:{n:12, t:4, f:(x,y,w,q) => { const c = q(x,y); if(!(c[3] && c[0]>200 && c[1]>200 && c[2]<190)) return c; const k = Math.sin(TURN*(w+odd(x,y))); return k<-.35 ? [70,92,46,255] : times(c,.8+.28*k); }}
  };
})();
/* the moments of the game's own pictures, one reel after the other: a little work for every step, so that the start of the game does not wait for it */
function* filmOwn(){
  const S = OWN.more.size, page = S*S*4, names = [...REELS9,'lava_still'], parts = [], list = []; let count = 0;
  for(const n of names){ const m = MOMENTS[n], l = KINDS.pics.indexOf(n), at = []; if(!m || l<0 && !m.make && !m.paint){ parts.push(OWN.more.data.slice(l*page,(l+1)*page)); list.push({at:[count++], t:[1]}); continue; }
    const px = OWN.more.data.subarray(Math.max(0,l)*page,(Math.max(0,l)+1)*page), q = (x,y) => { const i = ((S-1-(y&S-1))*S+(x&S-1))*4; return [px[i],px[i+1],px[i+2],px[i+3]]; }, f = m.make ? m.make() : m.f;                              // x to the right, y downwards
    for(let k=0;k<m.n;k++){ if(m.paint){ parts.push(OWN.more.paint(n,k/m.n)); at.push(count++); continue; } const out = new Uint8Array(page); for(let y=0;y<S;y++) for(let x=0;x<S;x++){ const c = f(x,y,k/m.n,q), i = ((S-1-y)*S+x)*4; for(let j=0;j<4;j++) out[i+j] = Math.max(0,Math.min(255,c[j])); } parts.push(out); at.push(count++); }
    list.push({at, t:at.map(() => m.t)}); yield; }
  const data = new Uint8Array(count*page); parts.forEach((p,i) => data.set(p,i*page)); return {data, size:S, count, list};
}
/* to the graphics chip, and on from moment to moment */
let filming = null; const filmNow = () => { if(!OWN.film){ const g = filmOwn(); let r; do r = g.next(); while(!r.done); OWN.film = r.value; } return OWN.film; };
function showFilm(a){                                                      // a: the pictures in use. Their reels come with them, or are worked out from now on
  if(G.reelTex){ gl.deleteTexture(G.reelTex); G.reelTex = null; } reels.of = null; reels.tick = -1; const f = a.film;
  if(!f){ if(a===OWN && !filming){ const g = filming = filmOwn(), on = () => { const r = g.next(); if(!r.done) return setTimeout(on,30); OWN.film = OWN.film||r.value; filming = null; if(art===OWN && gl && !lost) showFilm(OWN); }; setTimeout(on,900); } return; }
  gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D_ARRAY, G.reelTex = gl.createTexture()); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, f.size, f.size, f.count, 0, gl.RGBA, gl.UNSIGNED_BYTE, f.data); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); G.set = null;
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,G.block===G.plain ? gl.NEAREST : gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v); reels.of = f; for(const r of f.list) r.sum = r.t.reduce((a,b) => a+b, 0);
}
function stepReels(){
  const f = reels.of; if(!f){ reels.n = reels.lava = 0; return; } reels.n = REELS9.length; reels.lava = van.on || art!==OWN ? REELS9.length+1 : 0;          // in the Artwork light with the game's own pictures lava creeps in its large pattern
  const t = Math.floor(performance.now()/50); if(t===reels.tick) return; reels.tick = t; f.list.forEach((r,i) => { let u = t%r.sum, k = 0; while(k<r.t.length-1 && u>=r.t[k]) u -= r.t[k++]; reels.now[i] = -1-r.at[k]; });
}
