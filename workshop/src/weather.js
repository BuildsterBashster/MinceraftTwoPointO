/* ---------- weather: rain, snow and thunderstorms ----------
   As in Java Edition it changes by itself: long dry spells, then five to eleven minutes of rain, sometimes with a thunderstorm in the middle. It follows the clock, so everybody who plays together has the
   same. It takes five seconds to come and to go. Where the land is cold it snows, over hot sand it stays dry, and under a roof you stay dry, too.
   Java Edition draws rain as pictures that cover the whole view several times over, which would make a phone hot. Here every streak of the picture is a small thing of its own, thousands of them in a box
   around you, so only the drops themselves are drawn. The graphics chip lets them fall; it only has to be told how high the land is (clime.tops). The pictures are the game's own, or those of the pack */
const WEATHERS = ['Changes','Clear','Rain','Thunderstorm'], clime = {rain:0, storm:0, wet:0, flash:0, slot:0, bolts:[], tops:new Uint8Array(1024), cx:1e9, cz:1e9, due:0, of:null, set:null}, SPELL = 42*60e3;
const luck9 = (a, b, c, d=0) => { let h = Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,1442695041)^Math.imul(d|0,1274126177); h = Math.imul(h^h>>>13,1103515245); return ((h^h>>>16)>>>0)/4294967296; };
function weatherAt(t){ const n = Math.floor(t/SPELL), m = t-n*SPELL, from = (3+luck9(n,1,7)*26)*60e3, long = (5+luck9(n,2,7)*6)*60e3, rain = m>=from && m<from+long; return [rain ? 1 : 0, rain && luck9(n,3,7)<.35 && m>from+long*.25 && m<from+long*.85 ? 1 : 0]; }
const skyFree = () => !room && !title.on && !plotOnly() && !inGarden() && world.type!=='garden';
function passWeather(dt){
  const v = net.on && net.mode==='w' && net.lead ? Math.min(3,net.lead.s.rain|0) : Number($('weather').value), [r,s] = !skyFree() ? [0,0] : v===1 ? [0,0] : v===2 ? [1,0] : v===3 ? [1,1] : weatherAt(Date.now()+ahead), go = (a,b) => b>a ? Math.min(b,a+dt*.2) : Math.max(b,a-dt*.2); if(!skyFree()) clime.rain = clime.storm = 0; clime.rain = go(clime.rain,r); clime.storm = go(clime.storm,s);
  const here = clime.rain>.3 && player ? chunkAt(player.pos.x,player.pos.z) : null, falls = here && here.data ? (topsOf(here), here.falls[(Math.floor(player.pos.x)&15)+(Math.floor(player.pos.z)&15)*16]===1) : false; clime.wet = !skyFree() ? 0 : falls ? Math.min(1,clime.wet+dt*.12*clime.rain) : Math.max(0,clime.wet-dt*.018);          // the ground gets wet in eight seconds, and takes a minute to dry
  strikes(); clime.flash = 0; const now = performance.now(); for(const b of clime.bolts) for(const [a,e] of b.times) if(now>=b.t0+a && now<b.t0+e) clime.flash = Math.max(clime.flash,Math.min(1,(b.t0+e-now)/70)*(vr ? .5 : 1));
}
/* ---- lightning ---- in a storm one bolt for every hundred thousand chunks and ticks, within ten chunks of you. Which ones follows from the clock as well. A lightning rod nearby draws it, and nothing burns */
const RODS9 = new Set(KINDS.list.filter(o => /Lightning Rod$/.test(NAMES[itemOf(o.id)]||'')).map(o => o.id));
function strikes(){
  const now = performance.now(); clime.bolts = clime.bolts.filter(b => now<b.t0+900); const slot = Math.floor((Date.now()+ahead)/500); if(slot===clime.slot) return; const first = clime.slot; clime.slot = slot; if(!first || clime.storm<.9) return; const px = Math.floor(player.pos.x/CS), pz = Math.floor(player.pos.z/CS);
  for(let a=-10;a<=10;a++) for(let b=-10;b<=10;b++) if(luck9(px+a,pz+b,slot,world.seed)<1e-4) strikeAt((px+a)*CS+Math.floor(luck9(px+a,slot,3)*CS), (pz+b)*CS+Math.floor(luck9(pz+b,slot,5)*CS), slot);
}
const topAt = (x, z) => { const c = chunkAt(x,z); return c && c.data ? topsOf(c)[(x&15)+(z&15)*16]/4 : SEA+8; };
function strikeAt(x, z, seed){                                          // never many flashes in a row, and in Cardboard a single, softer one
  let best = 32; for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++){ const m = edits.get(ck(Math.floor(x/CS)+a,Math.floor(z/CS)+b)); if(m) for(const [k,id] of m) if(RODS9.has(id)){ const [i,j,l] = k.split(',').map(Number), d = Math.hypot(i-x,l-z); if(d<best && topAt(i,l)<=j+1.01){ best = d; x = i; z = l; } } }
  const y = topAt(x,z), times = [[0,110]]; if(clime.bolts.some(b => performance.now()-b.t0<800)) return; if(!vr) for(let n=luck9(seed,x,z)*3|0, t=190;n>0;n--, t+=260) times.push([t+luck9(seed,n,z)*60,t+130]);
  clime.bolts.push({x:x+.5, y, z:z+.5, seed:seed%100000, t0:performance.now(), times}); if(Math.hypot(x-player.pos.x,z-player.pos.z)<70) puff(1,{x:x+.5,y,z:z+.5,kind:'cow',age:0},6);
}
function drawBolts(){                                                    // jagged ribbons that always face you: a wide pale one, a bright one inside
  const now = performance.now(), lit = clime.bolts.filter(b => b.times.some(([a,e]) => now>=b.t0+a && now<b.t0+e)); if(!lit.length || room) return; const right = new V3(1,0,0).applyQuaternion(view.q); right.y = 0; right.normalize(); shapeCount = 0;
  const rib = (a, b, w, c) => { for(const [p,k] of [[a,-w],[a,w],[b,w],[b,-w]]) if(shapeCount<252) corner(p[0]+right.x*k-view.x, p[1]-view.y, p[2]+right.z*k-view.z, 0, 0, c); };
  for(const b of lit.slice(0,2)){ const turn = b.times.findIndex(([a,e]) => now>=b.t0+a && now<b.t0+e), way = (from, n, up, wide, seed, thick) => { const l = [from]; for(let i=1;i<=n;i++){ const p = l[i-1]; l.push([p[0]+(luck9(seed,i,1,turn)-.5)*wide, p[1]+up, p[2]+(luck9(seed,i,2,turn)-.5)*wide]); } for(let i=0;i<n;i++){ const w = thick*(1+(thick<1 ? 0 : i*.1)); rib(l[i],l[i+1],.62*w,[.13,.13,.17,1]); if(thick===1) rib(l[i],l[i+1],.36*w,[.17,.17,.2,1]); rib(l[i],l[i+1],.13*w,[.7,.72,.8,1]); } return l; };
    const main = way([b.x,b.y,b.z],8,14,9,b.seed,1); for(const i of [6,5]) way(main[i],2,-15,26,b.seed+i*17,.7); }
  const u = G.shape; gl.useProgram(u.p); gl.uniform1i(u.uKind,0); gl.bindVertexArray(G.shapes.vao); gl.bindBuffer(gl.ARRAY_BUFFER,G.shapes.vbo); gl.bufferSubData(gl.ARRAY_BUFFER,0,shapes,0,shapeCount*9); gl.blendFunc(gl.ONE,gl.ONE); gl.disable(gl.CULL_FACE); onScreens(u, () => { gl.drawElements(gl.TRIANGLES,shapeCount/4*6,gl.UNSIGNED_SHORT,0); stats.draws++; }); gl.enable(gl.CULL_FACE);
}

/* ---- the colours ---- grey and darker, and the evening sky and the sun are gone behind the clouds. What Java Edition does to its colours, for the Vanilla look; and for the Artwork look its own grey */
const GREYSKY = {zenith:[.35,.41,.48], horizon:[.58,.63,.68], glow:[0,0,0], ambient:[.56,.62,.69], sun:[.13,.14,.16]};
const CINE_GREY = {zenith:[.33,.41,.43], horizon:[.55,.65,.64], glow:[0,0,0], ambient:[.30,.345,.355], sun:[0,0,0]};                       // and the same for the Cinematic look, in amounts of light
const weatherKey = () => room || title.on ? '' : [Math.round(clime.rain*50),Math.round(clime.storm*50),Math.round(clime.flash*12)].join();
function greySky(sky, e){                                                // Artwork: changes the colours of the sky in place. e: how much of an evening it is
  const r = clime.rain, s = clime.storm, f = clime.flash; if(room || title.on || !(r || f)) return; const k = (1-.45*s)*(1-.5*e)*(1-.72*(sky.dark||0)), G9 = cine.on ? CINE_GREY : GREYSKY; for(const n in G9) sky[n] = sky[n].map((v,i) => { v += (G9[n][i]*(cine.on && n!=='zenith' && n!=='horizon' ? k*k : k)-v)*r; return n==='ambient' ? v+f*(cine.on ? .9 : .55) : n==='sun' || n==='glow' ? v : v+([.72,.74,.86][i]-v)*f*.6; }); sky.low *= 1-r; sky.soft *= 1-r;
}
const dull9 = (c, k, by) => { const g = (c[0]*.3+c[1]*.59+c[2]*.11)*k; return c.map(v => v*(1-by)+g*by); };
function greyVan(){                                                      // Vanilla: after the hour has set its colours
  const r = room ? 0 : clime.rain, s = room ? 0 : clime.storm, f = room ? 0 : clime.flash; van.clear = 1-r; if(!r && !f) return; van.top = dull9(dull9(van.top,.6,.75*r),.2,.75*s); van.cloud = dull9(dull9(van.cloud,.6,.95*r),.2,.95*s); van.fog = van.fog.map((v,i) => v*(1-(i<2 ? .5 : .4)*r)*(1-.5*s)); van.stars *= 1-r;
  if(f) van.top = van.top.map((v,i) => v*(1-.45*f)+(i<2 ? .8 : 1)*.45*f);
}
const rainDim = () => room ? 1 : (1-clime.rain*5/16)*(1-clime.storm*5/16);

/* ---- how high the land is ---- for every column of a chunk, in quarters of a block; kept until the chunk is built anew */
const LOFT = new Uint8Array(E.N).fill(255);
const loftOf = id => { if(LOFT[id]!==255) return LOFT[id]; let q = 4; if(isFluid(id)) q = Math.round(E.DEEP[id]*4); else if(isBit(id)){ q = 0; for(const b of E.shape(id,()=>0)) q = Math.max(q,Math.min(4,Math.ceil(b[4]/4))); } return LOFT[id] = q; };
const SNOWY9 = new Set([9,29,30,31,32,56]), COLD9 = new Set([3,4]), DRY9 = new Set([2,6]);
function topsOf(c){                                                      // 256 heights, and in c.falls what comes down there: 0 nothing, 1 rain, 2 snow. It snows in the cold lands and on white mountain tops; red rock and dunes stay dry
  if(c.tops && c.topsOf===c.data && !c.topsOld) return c.tops; const t = c.tops||new Uint8Array(256), f = c.falls||new Uint8Array(256); if(!c.lands9) c.lands9 = [0,1,2,3].map(q => landAt(c.cx*CS+4+(q&1)*8,c.cz*CS+4+(q>>1)*8)); c.topsOf = c.data; c.topsOld = false; const most = Math.min(H-1,Math.ceil(c.y1||H));
  for(let z=0;z<16;z++) for(let x=0;x<16;x++){ let y = most, p = E.idx(x,y,z), id = 0; for(;y>=0;y--,p-=LAYER) if((id = c.data[p]) && !(PASS[id] && !isFluid(id))) break; const i = x+z*16, land = c.lands9[(x>>3)+(z>>3)*2]; t[i] = y<0 ? 0 : y*4+loftOf(id); f[i] = COLD9.has(land) || world.type==='hills' && y>SEA+13 && SNOWY9.has(id) ? 2 : DRY9.has(land) ? 0 : 1; }
  c.tops = t; c.falls = f; return t;
}
const fallsOn = (x, y, z) => { if(!(clime.rain>.2)) return 0; const c = chunkAt(x,z); return c && c.data && topsOf(c)[(x&15)+(z&15)*16]<=y*4+.1 ? c.falls[(x&15)+(z&15)*16] : 0; }, rainsOn = (x, y, z) => fallsOn(x,y,z)===1;        // what comes down on this place: 1 rain, 2 snow
function mapTops(cx, cz){                                                // the 16 x 16 columns around this place, each at its own spot on a small picture that repeats
  const now = performance.now(); if(cx===clime.cx && cz===clime.cz && now<clime.due && clime.of===world) return; clime.cx = cx; clime.cz = cz; clime.due = now+400; clime.of = world; const d = clime.tops;
  for(let a=-8;a<8;a++) for(let b=-8;b<8;b++){ const x = cx+a, z = cz+b, c = chunkAt(x,z), i = ((x&15)+(z&15)*16)*4; if(!c || !c.data){ d[i] = 0; d[i+1] = 0; continue; } const t = topsOf(c), j = (x&15)+(z&15)*16; d[i] = t[j]; d[i+1] = c.falls[j]; }
  gl.activeTexture(gl.TEXTURE5); if(!G.tops){ G.tops = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,G.tops); gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,16,16); for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D,k,v); } else gl.bindTexture(gl.TEXTURE_2D,G.tops);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,16,16,gl.RGBA,gl.UNSIGNED_BYTE,d);
}

/* ---- the drops ---- */
const FALL_VS = `precision highp float; layout(location=0) in vec4 iDrop; layout(location=1) in vec4 iRain; layout(location=2) in vec4 iSnow;      // iDrop: its place in the box, how far it has fallen at the start, a number of its own; then which piece of the picture it is
uniform mat4 uVP; uniform vec3 uCam, uRun, uSheet, uBox; uniform highp sampler2D uTops; out vec2 vTex; out mediump float vFade;       // uRun: the time, 1 for the splashes, where those are in the picture; uSheet: one point of it, and how many blocks that is; uBox: the middle of the box, and how far below you it begins
const float SPAN = 12., HIGH = 15.;
vec2 near(vec2 p){ return p + SPAN*floor((uBox.xy - p)/SPAN + .5); }                                  // the box repeats for ever; the one that counts lies in front of you
void main(){
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID>>1); float seed = iDrop.w; gl_Position = vec4(2,2,2,1); vTex = vec2(0); vFade = 0.;
  if(uRun.y>.5){                                                                                      // a splash: a few dots that hop up where a drop came down, each time somewhere else
    float n = uRun.x*2. + iDrop.z*7., k = floor(n), t = fract(n)*.5; vec2 p = near(iDrop.xy + SPAN*fract(k*vec2(.6180340,.7548777))); vec2 l = texelFetch(uTops, ivec2(mod(floor(p), 16.)), 0).xy*255.; float v = 1.6 + 3.4*fract(seed*71.3 + k*.3819660), h = v*t - 12.*t*t, top = l.x*.25; if(abs(l.y - 1.)>.4 || h<0. || abs(top - uCam.y)>8.) return;
    vec2 d = p - uCam.xz; float far = length(d); vec2 r = far>.01 ? vec2(-d.y, d.x)/far : vec2(1,0); float w = .2 + .2*fract(seed*19.7), pic = floor(fract(seed*7.3 + k*.23)*4.); vec3 q = vec3(p.x, top + .03 + h + (c.y - .4)*w, p.y); q.xz += r*(c.x - .5)*w;
    vTex = (vec2(uRun.z, pic*8. + 8.) + c*vec2(8.,-8.))/(64.*uSheet.z)*uSheet.xy; vFade = 1. - smoothstep(5., 8., far); gl_Position = uVP*vec4(q - uCam, 1.); return; }
  vec2 p = near(iDrop.xy); vec2 l = texelFetch(uTops, ivec2(mod(floor(p), 16.)), 0).xy*255.; if(l.y<.5) return; bool snow = l.y>1.5;
  if(snow){ p = near(iDrop.xy + (vec2(fract(seed*37.), fract(seed*53.)) - .5)*.8*uRun.x); l = texelFetch(uTops, ivec2(mod(floor(p), 16.)), 0).xy*255.; if(l.y<1.5) return; }   // flakes drift aside more than they fall
  vec4 cut = snow ? iSnow : iRain; float speed = snow ? .08 + .2*fract(seed*37.) : 7.5 + 2.5*fract(seed*53.), up = mod(iDrop.z*HIGH - speed*uRun.x - uCam.y - uBox.z, HIGH), y = uCam.y + uBox.z + up;
  vec2 d = p - uCam.xz, e = abs(p - uBox.xy); float far = length(d); vec2 r = far>.01 ? vec2(-d.y, d.x)/far : vec2(1,0); vec2 size = cut.zw*uSheet.z*(snow ? 1.25 : 1.); float low = max(y, l.x*.25), high = y + size.y; if(high<=low) return;
  vec3 q = vec3(p.x, mix(low, high, c.y), p.y); vTex = vec2(cut.x + c.x*cut.z, cut.y + cut.w*(1. - (q.y - y)/size.y))*uSheet.xy; q.xz += r*(c.x - .5)*size.x;
  vFade = (1. - .4*far*far/64.)*smoothstep(.7, 1.9, far)*(1. - smoothstep(5.2, 6., max(e.x, e.y)))*smoothstep(0., 1.2, up)*(1. - smoothstep(HIGH - 1.5, HIGH, up)); gl_Position = uVP*vec4(q - uCam, 1.);
}`;
const FALL_FS = `precision mediump float; in highp vec2 vTex; in float vFade; uniform sampler2D uPic; uniform vec3 uTint; out vec4 color; void main(){ vec4 c = texture(uPic, vTex); if(c.a<.02) discard; color = vec4(c.rgb*uTint, c.a*vFade); }`;
/* the game's own pictures: thin blue streaks with a lighter foot, soft flakes of a few shapes, and the little crown of a drop that hits the ground */
function ownSky(){
  const w = 64, h = 256, rain = new Uint8ClampedArray(w*h*4), snow = new Uint8ClampedArray(w*h*4), splash = new Uint8ClampedArray(8*32*4); let seed = 4711; const rnd = () => (seed = Math.imul(seed,48271)%2147483647, (seed&0xffff)/65536), dot = (px, W, x, y, c) => px.set(c,((y%256)*W+x%W)*4);
  for(let i=0;i<120;i++){ const x = rnd()*w|0, y = rnd()*h|0, n = 7+(rnd()*13|0), b = .82+rnd()*.3; for(let j=0;j<n;j++){ const k = j/n; dot(rain,w,x,y+j,[84*b+56*k,114*b+54*k,182*b+44*k,120+95*k]); } }
  const FLAKES = ['.#.|###|.#.','##|##','#','.##.|####|####|.##.','#.#|.#.|#.#','.#..|####|####|..#.']; for(let i=0;i<95;i++){ const f = FLAKES[rnd()*FLAKES.length|0].split('|'), x = rnd()*w|0, y = rnd()*h|0, b = 226+rnd()*29; f.forEach((l,j) => [...l].forEach((q,k) => { if(q==='#') dot(snow,w,x+k,y+j,[b,b+4,255,205+rnd()*50]); })); }
  ['2,4 5,3 4,6','5,4 3,6','3,3 4,5','4,4 4,5'].forEach((l,n) => l.split(' ').forEach((q,i) => { const [x,y] = q.split(',').map(Number); splash.set(i ? [96,130,200,235] : [140,172,226,235],((n*8+y)*8+x)*4); })); return {k:1, rain, snow, splash};
}
// the single streaks or flakes of a picture: what hangs together in it
function piecesOf(px, w, h){
  const seen = new Uint8Array(w*h), out = [], stack = []; for(let i=0;i<w*h && out.length<600;i++){ if(seen[i] || px[i*4+3]<24) continue; let x0 = w, x1 = 0, y0 = h, y1 = 0; stack.push(i); seen[i] = 1; while(stack.length){ const q = stack.pop(), x = q%w, y = q/w|0; x0 = Math.min(x0,x); x1 = Math.max(x1,x); y0 = Math.min(y0,y); y1 = Math.max(y1,y); for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const X = x+a, Y = y+b, o = Y*w+X; if(X<0 || Y<0 || X>=w || Y>=h || seen[o] || px[o*4+3]<24) continue; seen[o] = 1; stack.push(o); } } out.push([x0,y0,x1-x0+1,y1-y0+1]); }
  return out;
}
const DROPS = 16000;
function dressRain(){                                                    // the picture and the list of drops, made when it begins to rain
  const a = art.air || clime.own || (clime.own = ownSky()), {k} = a, w = 64*k, h = 256*k, W = 136*k, all = new Uint8Array(W*h*4), lay = (px, x, pw, ph) => { for(let y=0;y<ph;y++) all.set(px.subarray(y*pw*4,(y+1)*pw*4),(y*W+x)*4); }; lay(a.rain,0,w,h); lay(a.snow,w,w,h); lay(a.splash,2*w,8*k,32*k);
  const most = (l, px, tall) => { l = l.filter(q => q[2]<=7*k && q[3]<=tall*k); if(l.length<12){ l = []; for(let i=0;i<90;i++) l.push([luck9(i,1,3)*(w-2*k)|0,luck9(i,2,3)*(h-18*k)|0,2*k,(8+luck9(i,3,3)*9)*k|0]); } return l; }, R = most(piecesOf(a.rain,w,h),a.rain,48), S = most(piecesOf(a.snow,w,h),a.snow,9), d = new Float32Array(DROPS*12);
  for(let i=0;i<DROPS;i++){ const r = R[luck9(i,5,1)*R.length|0], s = S[luck9(i,6,1)*S.length|0]; d.set([luck9(i,1,1)*12,luck9(i,2,1)*12,luck9(i,3,1),(i+.5)/DROPS, ...r, s[0]+w,s[1],s[2],s[3]],i*12); }
  if(!G.fall){ G.fall = program(FALL_VS,FALL_FS); gl.useProgram(G.fall.p); gl.uniform1i(G.fall.uPic,2); gl.uniform1i(G.fall.uTops,5); } if(G.drops){ gl.deleteVertexArray(G.drops.vao); gl.deleteBuffer(G.drops.vbo); gl.deleteTexture(G.dropPic); } G.drops = mesh(d,gl.STATIC_DRAW,48,[[4,gl.FLOAT,0,'each'],[4,gl.FLOAT,16,'each'],[4,gl.FLOAT,32,'each']]);
  G.dropPic = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,G.dropPic); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,h,0,gl.RGBA,gl.UNSIGNED_BYTE,all); for(const [q,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,q,v); clime.set = art; clime.sheet = [1/W,1/h,1/(64*k)]; clime.at = 128;
}
function drawRain(now){                                                  // the box lies in front of you, twelve blocks wide: what falls behind your back is nobody's work
  if(!(clime.rain>0) || room || view.under || title.on) return; if(clime.set!==art || !G.drops) dressRain(); const f = new V3(0,0,-1).applyQuaternion(view.q), bx = view.x+f.x*4, bz = view.z+f.z*4; mapTops(Math.floor(bx),Math.floor(bz)); const u = G.fall, n = Math.round(DROPS*(vr ? .7 : 1)*(level>6 ? .5 : 1)*clime.rain); let t = [1,1,1];
  if(van.on && van.shade) t = [0,1,2].map(i => van.shade[960+i]/255); else t = SKY.ambient.map(v => Math.min(1,cine.on ? Math.max(.34,Math.sqrt(v*2.4)) : v*1.25));
  gl.useProgram(u.p); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D,G.tops); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,G.dropPic); gl.uniform3f(u.uCam,view.x,view.y,view.z); gl.uniform3f(u.uBox,bx,bz,-4.5+(f.y<0 ? f.y*6 : f.y*3)); gl.uniform3fv(u.uSheet,clime.sheet); gl.uniform3fv(u.uTint,t); gl.bindVertexArray(G.drops.vao);
  gl.disable(gl.CULL_FACE); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for(const splash of [0,1]){ gl.uniform3f(u.uRun,now%997,splash,clime.at); onScreens(u, () => { gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,splash ? Math.round(700*clime.rain) : n); stats.draws++; }); } gl.enable(gl.CULL_FACE);
}

/* ---- the pictures of a pack ---- */
const AIR_FILES = {rain:['environment/rain'], snow:['environment/snow'], splash0:['particle/splash_0'], splash1:['particle/splash_1'], splash2:['particle/splash_2'], splash3:['particle/splash_3']};
async function dressSky(a, pack){
  const png = k => pack.files['air:'+k]?.png; if(!png('rain') && !png('snow')) return; const own = clime.own || (clime.own = ownSky()), read = async (b, w, h) => { if(!b) return null; const im = await createImageBitmap(new Blob([b],{type:'image/png'})).catch(() => null); if(!im) return null; const k = w ? w/im.width : 1, c = document.createElement('canvas'); c.width = w||im.width; c.height = h||im.height; const g = c.getContext('2d',{willReadFrequently:true}); g.imageSmoothingEnabled = k<1; g.drawImage(im,0,0,c.width,c.height); im.close?.(); return {w:c.width, h:c.height, px:g.getImageData(0,0,c.width,c.height).data}; };
  const r0 = await read(png('rain')), s0 = await read(png('snow')), k = Math.max(1,Math.min(4,Math.round(((r0||s0).w)/64))), big = async (one, name) => { const q = one && one.w===64*k && one.h===256*k ? one : await read(png(name),64*k,256*k); if(q) return q.px; const o = own[name], out = new Uint8ClampedArray(64*k*256*k*4); for(let y=0;y<256*k;y++) for(let x=0;x<64*k;x++) out.set(o.subarray(((y/k|0)*64+(x/k|0))*4,((y/k|0)*64+(x/k|0))*4+4),(y*64*k+x)*4); return out; };
  const splash = new Uint8ClampedArray(8*k*32*k*4); for(let n=0;n<4;n++){ const q = await read(png('splash'+n),8*k,8*k); for(let y=0;y<8*k;y++) for(let x=0;x<8*k;x++){ const i = ((n*8*k+y)*8*k+x)*4; if(q){ const o = (y*8*k+x)*4; splash.set([q.px[o]*.25,q.px[o+1]*.5,q.px[o+2],q.px[o+3]],i); } else { const o = ((n*8+(y/k|0))*8+(x/k|0))*4; splash.set(own.splash.subarray(o,o+4),i); } } }
  a.air = {k, rain:await big(r0,'rain'), snow:await big(s0,'snow'), splash}; if(art===a) clime.set = null;
}
