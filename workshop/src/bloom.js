/* ---------- the light of the blossom lands ----------
   Where cherry trees grow the light is warmer: soft, misty spring days, and a sunset over a rose and blue sea. It fades in when you walk into such a land and out
   again when you leave; everywhere else nothing changes, down to the programs that draw it. Every kind of block has colours of its own there, which the light is
   multiplied with, and the mist in front of far things takes the colour of what it covers. */
const BLOOM = (() => {
  // kinds: 0 earth, 1 blossom, 2 its bark, 3 turf from above, 4 plants, 5 other leaves, 6 other wood, 7 stone, sand and the rest
  const SORT = new Uint8Array(LAYERS).fill(7); for(const [k,list] of [[3,[0]],[0,[1,2,11,60]],[1,[16]],[2,[14,15]],[5,[6,19,22,35,47,49,52,68]],[6,[4,5,17,18,20,21,23,24,25,45,46,48,50,51,53]]]) for(const l of list) SORT[l] = k;
  // seven colours each: shade on -z, shade on -x, a sunny side without sun, what the sun adds there, the top, what the sun adds there, the underside
  const O = [0,0,0], X = [1,1,1];
  const EVE = [[[1.36,1.24,.98],[1.24,1.10,.92],[1.50,1.26,1.16],[.16,.41,-.09],[1.45,1.30,.95],O,[.90,.70,.70]], [[1.04,.615,.768],[.98,.575,.74],[1.10,.84,.90],[.02,.33,.11],[1.05,.80,.80],O,[.96,.36,.585]],
    [[1.27,.93,1.08],[1.16,.85,1.04],[1.02,.47,.68],[1.17,1.11,.44],[1.3,1,1],O,[.70,.42,.54]], [X,X,X,O,[1.33,1.21,.68],[.21,.21,.06],X], [X,X,X,O,X,O,X],
    [[1.18,1.06,.78],[1.10,.97,.76],[1.22,1.05,.85],[.48,.22,-.05],[1.38,1.25,.75],[.07,.07,0],[.80,.68,.58]], [[1.12,.96,.88],[1.04,.88,.86],[1.16,.96,.92],[.50,.50,.10],[1.22,1.06,.92],O,[.75,.60,.60]], [[1.04,.88,.80],[.97,.81,.79],[1.14,.94,.86],[.44,.30,.04],[1.06,.92,.84],[.10,.09,.02],[.74,.60,.62]]];
  const DAYS = [[[1.10,.98,1.02],[1.26,1.14,1.22],[1.26,1.14,1.22],[.26,.38,.40],[1,.9,.9],[.40,.40,.30],[.70,.60,.60]], [[1.01,.96,1],[1,.91,.955],[1,.94,.98],[.05,.18,.09],[1.02,.98,1],[.03,.12,.05],[.93,.68,.76]],
    [[1.18,.60,.72],[1.50,.86,1.02],[1.45,.86,1],[.35,.42,.32],[1.4,.9,1],[.3,.35,.3],[.95,.45,.55]], [X,X,X,O,[.235,.96,1.66],[1.02,.27,.36],X], [X,X,X,O,X,O,X],
    [[.74,.82,.95],[.86,.92,1.05],[.86,.94,1.05],[.42,.30,.32],[.80,.95,1],[.48,.30,.35],[.50,.60,.70]], [[.86,.72,.84],[1.04,.90,1],[1.02,.90,.98],[.34,.34,.22],[.98,.86,.92],[.44,.42,.30],[.56,.46,.56]], [[.80,.68,.72],[.90,.78,.78],[.90,.80,.80],[.28,.27,.17],[.88,.80,.82],[.28,.27,.18],[.54,.46,.50]]];
  // evening, then day: turf on the sides (shade, sun), grass at its foot and tip, in the shade, flowers, and those in the shade; animals: all round, from above, from the sun; how dark corners and covered places are; lines: light, dark, creases
  const SETS = {dye:[EVE.flat(2),DAYS.flat(2)], turf:[[.95,.92,.91, 1.25,.77,.78],[.95,.90,1.05, 1.03,.79,1.05]], grass:[[.86,1.03,.22, 1.02,1.24,.20, .88,.88,.85, 1.1,.95,.80, .88,.86,.86],[.95,.95,1.15, 1.35,1.15,1.70, .46,.69,.66, 1.05,1,.95, .68,.66,.72]],
    beast:[[1.06,.85,.83, .16,.16,.08, .46,.48,.22],[.80,.75,.76, .26,.26,.22, .40,.36,.24]], trim:[[.84,.10],[.86,.13]], lines:[[.20,.30,.10],[.07,.10,.10]], veil:[X,[.84,.76,.74]],
    // how thick the mist gets: two numbers per kind
    mist:[Array(8).fill([.892,.604]).flat(), [7.8,-1.6, 6.9,-2.1, 16,-2.7, 5.5,8, 5.5,3, 7.8,-1.6, 7.8,-1.6, 7.8,-1.6]],
    // how much of its picture's contrast is taken away close by; far away more of it goes
    calm:[[.45,.10,.50,.20,0,.40,.40,.40],[.30,0,.65,.50,0,.20,.10,.10]]};
  // the mist of a spring day has a colour for each kind; at sunset it takes the colours of the sky
  const airs = new Float32Array([.83,.475,.42, .950,.595,.735, .845,.490,.460, .915,.915,.625, .90,.875,.56, .80,.80,.62, .80,.55,.50, .89,.79,.83]);
  const now = {at:-1}; for(const n in SETS) now[n] = new Float32Array(SETS[n][0].length);
  const tables = k => { if(k!==now.at){ now.at = k; for(const n in SETS){ const [a,b] = SETS[n], o = now[n]; for(let i=0;i<o.length;i++) o[i] = b[i]+(a[i]-b[i])*k; } } return now; };
  // for each picture its average colour and the kind it belongs to. The light was matched to the game's own pictures, so for those of a pack it is, instead of the
  // average, what brings them most of the way to the same brightness
  const kinds = a => { if(!a.kinds){ const {data,size} = a.blocks, n = size*size*4, o = a.kinds = new Float32Array(LAYERS*4), own = a===OWN ? null : kinds(OWN);
      for(let l=0;l<LAYERS;l++){ const s = [0,0,0]; let c = 0; for(let i=l*n;i<(l+1)*n;i+=4*7){ s[0] += data[i]; s[1] += data[i+1]; s[2] += data[i+2]; c++; } for(let k=0;k<3;k++){ const m = s[k]/c/255; o[l*4+k] = own ? Math.max(.6, Math.min(1.4, (own[l*4+k]/Math.max(.02,m))**.75)) : m; } o[l*4+3] = SORT[l]; }
      let g = 0, c = 0; for(let i=0;i<a.water.size*a.water.size*4;i+=4){ g += a.water.data[i+1]; c++; } a.wave = g/c/255; } return a.kinds; };
  return {tables, kinds, airs};
})();
const bloom = {here:0, day:1, on:0, wait:0, to:0};                     // here: how far into the blossom lands you are; day: whether the days get it as well; on: what the shaders use
// Is this a blossom land? You, and a ring around you: so it begins a little before the first tree
function bloomAt(x, z){
  const is = (a,b) => { const c = E.column(Math.floor(a),Math.floor(b),false); return c.kind===1 && !(c.isle && c.isle.land===false) ? 1 : 0; }; let n = is(x,z)*4;
  for(let i=0;i<8;i++){ const a = i*Math.PI/4; n += is(x+Math.cos(a)*14, z+Math.sin(a)*14)+is(x+Math.cos(a)*34, z+Math.sin(a)*34)*.5; } return Math.max(0, Math.min(1, (n/16-.22)/.30));
}
function passBloom(dt){
  const b = bloom, go = (a,to,s) => to>a ? Math.min(to,a+s) : Math.max(to,a-s), fresh = b.epoch!==epoch, ready = brew();
  if(fresh || (b.wait -= dt)<=0){ b.wait = .4; b.to = inGarden() || title.on ? 1 : world.type==='hills' && world.gen>2 ? bloomAt(player.pos.x,player.pos.z) : 0; }
  const day = Number($('sky').value)===1 ? 0 : 1; if(fresh){ b.epoch = epoch; b.here = b.to; b.day = day; }       // a clear day that you picked yourself stays clear
  if(!ready) b.here = 0; b.here = go(b.here,b.to,dt*.4); b.day = go(b.day,day,dt*.4);
}
const bloomNow = () => { const b = bloom, h = van.on || cine.on || room || view.under || !G.warm || dusk<0 ? 0 : b.here*(b.day+(1-b.day)*dusk); return h*h*(3-2*h); };
/* The programs with this light in them. They are made while you are still in the menu, one after the other, so that nothing stops when you walk into a blossom land.
   Should a phone refuse one, the game goes on with the light it has everywhere else. */
function brew(){
  if(G.warm) return true; if(van.on || cine.on || !G.recipes || G.wait-->0) return false;
  const next = Object.keys(G.recipes).find(n => !G.pot[n].u), fast = gl.getExtension('KHR_parallel_shader_compile');
  try{
    if(!next){ G.warm = Object.fromEntries(Object.entries(G.pot).map(([n,q]) => [n,q.u])); for(const u of [G.warm.pig,G.warm.cube]){ gl.useProgram(u.p); gl.uniform1i(u.uSkin,5); } return true; }
    const q = G.pot[next], [v,f,defs=''] = G.recipes[next]; if(!q.p){ q.p = startProgram(v, f, '#define BLOOM\n'+defs); G.wait = 3; }
    else if(!fast || gl.getProgramParameter(q.p, fast.COMPLETION_STATUS_KHR) || ++q.tries>240){ q.u = endProgram(q.p); G.wait = 2; }
  }catch(e){ if(!gl.isContextLost()) console.warn('no blossom light:', e.message); G.recipes = null; }
  return false;
}
// the program for this moment: the plain light of Vanilla (vanilla.js), with the light of the blossom lands, or without
const prog = n => van.on ? G.van[n] : cine.on ? G.cine[n] : bloom.on>0 ? G.warm[n] : G[n], blockProg = () => van.on || cine.on ? (van.on ? G.van : G.cine)[G.block===G.plain ? 'plain' : 'fine'] : bloom.on>0 ? G.warm[G.block===G.plain ? 'plain' : 'fine'] : G.block;
function bloomInto(u){
  const t = BLOOM.tables(SKY.low||0), own = art===OWN; gl.uniform1f(u.uBloom, bloom.on);
  if(u['uPics[0]']) gl.uniform4fv(u['uPics[0]'], BLOOM.kinds(art)); if(u.uInfo && !G.info) infoTexture(); if(u['uAirs[0]']) gl.uniform3fv(u['uAirs[0]'], BLOOM.airs); if(u['uMist[0]']) gl.uniform2fv(u['uMist[0]'], t.mist);
  if(u['uDye[0]']) gl.uniform3fv(u['uDye[0]'], t.dye); if(u['uTurf[0]']) gl.uniform3fv(u['uTurf[0]'], t.turf); if(u['uGrass[0]']) gl.uniform3fv(u['uGrass[0]'], t.grass); if(u['uBeast[0]']) gl.uniform3fv(u['uBeast[0]'], t.beast);
  if(u['uCalm[0]']) gl.uniform1fv(u['uCalm[0]'], own ? t.calm : new Float32Array(8)); if(u.uTrim) gl.uniform2fv(u.uTrim, t.trim); if(u.uLines) gl.uniform3fv(u.uLines, t.lines); if(u.uVeil) gl.uniform3fv(u.uVeil, t.veil);
  if(u.uFar) gl.uniform2f(u.uFar, (view.reach/132)**2, own ? 1 : 0); if(u.uWave) gl.uniform1f(u.uWave, (BLOOM.kinds(art), art.wave));
}
// the same numbers for the pictures of the second set, in a small texture: average colour, halved, and the kind
const meanOf = a => { if(!a.mean){ const {data,size} = a, n = size*size*4, m = data.length/n, o = a.mean = new Float32Array(m*3); for(let l=0;l<m;l++){ const s = [0,0,0]; let c = .001; for(let i=l*n;i<(l+1)*n;i+=4) if(data[i+3]>20){ for(let k=0;k<3;k++) s[k] += data[i+k]; c++; } for(let k=0;k<3;k++) o[l*3+k] = s[k]/c/255; } } return a.mean; };
function infoTexture(){
  const m = meanOf(art.more), own = art===OWN ? null : meanOf(OWN.more), n = m.length/3, px = new Uint8Array(n*4); for(let l=0;l<n;l++){ for(let k=0;k<3;k++) px[l*4+k] = Math.min(255,Math.round(127.5*(own ? Math.max(.6, Math.min(1.4, (own[l*3+k]/Math.max(.02,m[l*3+k]))**.75)) : m[l*3+k]))); px[l*4+3] = KINDS.sort?.[l] ?? 7; }
  gl.activeTexture(gl.TEXTURE9); if(G.infoTex) gl.deleteTexture(G.infoTex); gl.bindTexture(gl.TEXTURE_2D, G.infoTex = gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT,1); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,n,1,0,gl.RGBA,gl.UNSIGNED_BYTE,px); for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,k,v); G.info = true;
}
// what the sky and the sea need, also for each pixel of the water
const BLOOM_SEA = `
uniform highp float uBloom;                    // 1 = the light of the blossom lands
const highp vec2 TOSUN = vec2(${Math.cos(Math.atan2(.38,.5)).toFixed(5)}, ${Math.sin(Math.atan2(.38,.5)).toFixed(5)});
#define GO(a,b) clamp((t-(a))/((b)-(a)),0.,1.)
highp float beside(highp vec3 d){ return sqrt(max(0., 2. - 2.*dot(d.xz, TOSUN)*inversesqrt(dot(d.xz,d.xz) + 1e-6))); }        // how far to the side of the sun: 0 there, 2 opposite
vec3 duskSea(highp vec3 d, highp float s){     // the sea holds rose below the sun and deep blue to the sides
  float v = clamp(-d.y*4.69, 0., 1.), w = (1. - smoothstep(.10, .80, s))*(1. - smoothstep(.25, .85, -d.y));
  return mix(mix(vec3(.162,.311,.708), vec3(.189,.276,.621), v), mix(vec3(.916,.569,.482), vec3(.616,.405,.639), v), w) + (1. - smoothstep(0.,.22,s))*(1. - v)*vec3(.05,.05,.01); }`;
const BLOOM_GLSL = BLOOM_SEA + `
vec3 duskSky(vec3 d, float s){                 // yellow at the sun, then peach, pink, and mauve behind you
  float t = length(vec2(1.95*s*sqrt(max(0., 1. - d.y*d.y)), 2.11*(d.y - .136)))*.422; vec3 c = mix(vec3(1.,1.025,.596), vec3(1.,.986,.588), GO(.1,.2));
  c = mix(c, vec3(1.,.935,.658), GO(.2,.32)); c = mix(c, vec3(1.,.919,.680), GO(.32,.46)); c = mix(c, vec3(1.,.872,.677), smoothstep(.40,.76,t)); c = mix(c, vec3(.89,.71,.70), smoothstep(.62,1.35,t)); c = mix(c, vec3(.72,.60,.72), smoothstep(1.15,1.95,t));
  return mix(c + vec3(0.,-.185,.073)*clamp(d.y, 0., 1.), vec3(.60,.55,.76), smoothstep(.04, .70, d.y)*smoothstep(.45,1.6,t)); }
vec3 springSky(vec3 d){ vec3 c = mix(vec3(.80,.885,.975), vec3(.53,.768,.938), smoothstep(.12,.50,d.y)); return mix(c, vec3(.36,.66,.92), smoothstep(.45,1.,d.y)); }
vec3 bloomSky(vec3 d, float below){ vec3 c = uLow<1. ? springSky(d) : vec3(0); if(uLow>0.){ float s = beside(d); vec3 up = duskSky(d,s); float k = .85*smoothstep(-.10, -.005, d.y)*smoothstep(.15, .75, s); c = mix(c, mix(up, mix(duskSea(d,s), up*vec3(.97,.88,.95), k) + k*(1. - k)*vec3(.45,-.25,-.08), below), uLow) + uLow*(1. - uLow)*vec3(.28,-.16,0.); } return c; }
vec3 sky(vec3 d){ return mix(plainSky(d), bloomSky(d, step(d.y, 0.)), uBloom); }`;
const BLOOM_VS = `
uniform vec4 uPics[${LAYERS}]; uniform mediump sampler2D uInfo; vec4 picOf(float layer){ if(layer<68.5) return uPics[int(layer)]; vec4 v = texelFetch(uInfo, ivec2(int(layer) - 69, 0), 0); return vec4(v.rgb*2., floor(v.a*255. + .5)); }
uniform vec3 uDye[56], uTurf[2], uAirs[8]; uniform vec2 uMist[8]; uniform mediump vec2 uFar;
void dye(int k, int f, out vec3 shade, out vec3 sun){ int b = k*7; sun = vec3(0);
  if(f==3){ shade = uDye[b+4]; sun = uDye[b+5]; } else if(f==2) shade = uDye[b+6]; else if(f==1 || f==5){ shade = uDye[b+2]; sun = uDye[b+3]; } else shade = uDye[f==0 ? b+1 : b]; }`;
const BLOOM_AIR = `
uniform vec3 uVeil;                            // mist over shaded places
vec3 airOf(int k, vec3 tone, vec3 d, float dist){          // the colour of the mist in front of it
  vec3 c = mix(tone, vec3(.885,.775,.82), smoothstep(70., 190., dist)*.80); if(uLow<=0.) return c; float t = beside(d), h = d.y*.422; vec3 e = mix(vec3(1.40,1.02,.62), vec3(1.39,.96,.63), GO(0.,.29)); e = mix(e, vec3(1.28,.87,.58), GO(.29,.54)); e = mix(e, vec3(1.,.67,.59), GO(.54,.69));
  vec3 m = vec3(.865,.60,.535) + smoothstep(.02,.08,h)*vec3(0.,.02,.015) + smoothstep(.08,.22,h)*vec3(-.11,-.11,.07); m = mix(m, vec3(.68,.49,.58), smoothstep(1.,1.9,t)); e = mix(e, m, GO(.69,.83));
  if(k==0) e *= mix(vec3(.98,.99,.90), vec3(.80,.76,.83), smoothstep(.28,.70,t)); if(k==1) e *= vec3(1.02,.95,1.10); return mix(c, e, uLow); }
float mistOf(vec2 k, float q){ return exp2(-max(0., q*(k.x*q + k.y))*uBloom); }                                    // q: how far away, as a square of 132 blocks`;

/* petals: they come loose from the blossoms around you and sail down */
const petals = {list:[], count:0, last:0, data:new Float32Array(9*4*80)};
function updatePetals(now){
  const f = petals, dt = Math.max(0, Math.min(.1, now-f.last)); f.last = now; f.count = 0; if(bloom.on<.05 || !plantReach){ f.list.length = 0; return; }
  for(let tries=0; tries<4 && f.list.length<80; tries++){
    const a = Math.random()*6.283, r = 2+Math.sqrt(Math.random())*17, x = view.x+Math.cos(a)*r, z = view.z+Math.sin(a)*r, i = Math.floor(x), k = Math.floor(z), y0 = Math.floor(view.y);
    for(let y=y0-5; y<y0+15; y++) if(blockAt(i,y,k)===12 && !blockAt(i,y-1,k)){ f.list.push({x, y:y-.05, z, age:0, life:7+Math.random()*7, fall:.45+Math.random()*.4, turn:Math.random()*6.283, spin:.8+Math.random()*1.6, size:.8+Math.random()*.7, tone:Math.random(), down:false}); break; }
  }
  const out = f.data, right = new V3(1,0,0).applyQuaternion(view.q), up = new V3(0,1,0).applyQuaternion(view.q), e = SKY.low||0; let o = 0;
  f.list = f.list.filter(p => {
    p.age += dt; if(!p.down){ p.turn += p.spin*dt; const w = Math.sin(p.turn)*.55; p.x += (.45+w)*dt; p.z += (.30+w*.7)*dt; p.y -= p.fall*(1-.35*Math.cos(p.turn*2))*dt; if(blockAt(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z))){ if(blockAt(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z))===12 && p.age<1.5) return true; p.y = Math.floor(p.y)+1.03; p.down = true; p.life = Math.min(p.life, p.age+1.6); } }
    const dx = p.x-view.x, dy = p.y-view.y, dz = p.z-view.z, d = Math.hypot(dx,dy,dz); if(p.age>p.life || d>24) return false; if(d<.7) return true;
    const alpha = Math.min(1, p.age*2, (p.life-p.age)*1.2)*Math.min(1,(24-d)/5)*bloom.on, l = .105*p.size, h = .052*p.size*(.35+.65*Math.abs(Math.cos(p.turn*1.3))), s = .038*p.size*Math.sin(p.turn*.9);
    const c = p.tone<.34 ? [.98-.10*e,.62-.24*e,.80-.10*e] : p.tone<.7 ? [1-.09*e,.78-.18*e,.89-.02*e] : [.93-.05*e,.50-.17*e,.70-.03*e];
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ const a = l*i+s*j, b = h*j+s*i; out[o++] = dx+right.x*a+up.x*b; out[o++] = dy+right.y*a+up.y*b; out[o++] = dz+right.z*a+up.z*b; out[o++] = 0; out[o++] = 0; out[o++] = c[0]; out[o++] = c[1]; out[o++] = c[2]; out[o++] = alpha; }
    f.count++; return true;
  });
}
function drawPetals(){
  if(!petals.count) return; const u = G.shape; gl.useProgram(u.p); gl.uniform1i(u.uKind, 0); gl.bindVertexArray(G.petals.vao); gl.bindBuffer(gl.ARRAY_BUFFER, G.petals.vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, petals.data, 0, petals.count*36);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); onScreens(u, () => { gl.drawElements(gl.TRIANGLES, petals.count*6, gl.UNSIGNED_SHORT, 0); stats.draws++; }); gl.enable(gl.CULL_FACE);
}
