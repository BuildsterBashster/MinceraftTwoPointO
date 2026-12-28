/* ---------- two looks ----------
   Artwork is the look of all the rest: sun, shadows that are cast, light edges, haze. Vanilla is the plain light of the block game itself, measured from its pictures:
   every cell has a level of daylight and of lamplight, 0 to 15; a corner takes the mean of the four cells around it and is darker where blocks stand close; tops are
   brighter than sides; and the hour of the day tints it all. No edges, no cast shadows, no glow around things. */
const van = {want:'artwork', on:false, T:-1, seen:-99, sky:1, fog:[0,0,0], top:[0,0,0], sun:new V3(0,1,0), side:new V3(1,0,0), stars:0, dusk:0, cloud:[1,1,1], shade:null, west:[Math.cos(AIM),Math.sin(AIM)]};
const levels9 = () => van.on || cine.on;                                  // Vanilla lives by them; Cinematic takes the light of the lamps from them, and how dark it is under a roof
const LOOKS = ['artwork','vanilla','cinematic'], HOURS = ['Changes','Day','Sunset','Night'];

/* ---- the levels, across chunks ---- */
const LAYER = E.P*E.P, HOP = [-1,1,-LAYER,LAYER,-E.P,E.P], EDGE = new Uint8Array(LAYER), LUMP = new Uint8Array(E.N);      // EDGE: which sides of a chunk a column touches. LUMP: whole blocks, they darken the corners beside them
for(let c=0;c<LAYER;c++){ const x = c%E.P, z = c/E.P|0; EDGE[c] = (x===1?1:0)|(x===CS?2:0)|(z===1?16:0)|(z===CS?32:0); }
for(let i=1;i<E.N;i++) LUMP[i] = E.FORM[i]===1 && i!==45 ? 1 : 0;
const glow = {c:[], p:[], n:0}, gone2 = {c:[], p:[], v:[], n:0};          // cells that still have to pass light on, and cells that lost theirs
const pass = (c, p) => { glow.c[glow.n] = c; glow.p[glow.n++] = p; };
const nextTo = (c, k) => { const n = chunks.get(ck(c.cx+(k===1)-(k===0), c.cz+(k===5)-(k===4))); return n && n.lum ? n : null; };
const lampsOf = c => { const m = new Map(), l = c.plants; if(l) for(let i=0;i<l.length;i+=4){ const v = E.lampOf(l[i+3]); if(v) m.set(E.idx(l[i],l[i+1],l[i+2]), v); } return m; };
const lampAt = (c, p) => Math.max(E.LAMP[c.data[p]], c.lamps.get(p)||0);
function shine(s){                                                       // s: 4 for daylight, 0 for lamplight
  const {SWALLOW,SHUT} = E, keep = s ? 15 : 240;
  for(let i=0;i<glow.n;i++){
    const c = glow.c[i], p = glow.p[i], v = c.lum[p]>>s&15; if(v<2) continue; const over = EDGE[p%LAYER], shut = SHUT[c.data[p]]|(p<LAYER?4:0)|(p>=LAYER*(H-1)?8:0);
    for(let k=0;k<6;k++){
      if(shut>>k&1) continue; let n = c, q = p+HOP[k]; if(over>>k&1){ n = nextTo(c,k); if(!n) continue; q = p-15*HOP[k]; }
      const id = n.data[q], less = SWALLOW[id]; if(less===15 || SHUT[id]>>(k^1)&1) continue; const w = s && k===2 && v===15 && !less ? 15 : v-(less||1);
      if(w>(n.lum[q]>>s&15)){ n.lum[q] = n.lum[q]&keep|w<<s; n.dull = true; pass(n,q); }
    }
  }
  glow.n = 0;
}
// takes the light of a cell away, and with it all that came from there. What is lit from elsewhere passes its light on again
function fade(c0, p0, s){
  const g = gone2, keep = s ? 15 : 240, lose = (c, p, v) => { c.lum[p] &= keep; c.dull = true; g.c[g.n] = c; g.p[g.n] = p; g.v[g.n++] = v; }, lamps = []; g.n = 0; lose(c0, p0, c0.lum[p0]>>s&15);
  for(let i=0;i<g.n;i++){
    const c = g.c[i], p = g.p[i], v = g.v[i], over = EDGE[p%LAYER];
    for(let k=0;k<6;k++){
      if(k===2 && p<LAYER || k===3 && p>=LAYER*(H-1)) continue; let n = c, q = p+HOP[k]; if(over>>k&1){ n = nextTo(c,k); if(!n) continue; q = p-15*HOP[k]; }
      const w = n.lum[q]>>s&15; if(!w) continue;
      if(w<v || s && k===2 && v===15 && w===15){ lose(n,q,w); if(!s && lampAt(n,q)) lamps.push(n,q); } else pass(n,q);
    }
  }
  for(let i=0;i<lamps.length;i+=2) lightLamp(lamps[i],lamps[i+1]);
}
function lightLamp(c, p){ const v = lampAt(c,p); if(v>(c.lum[p]&15)){ c.lum[p] = c.lum[p]&240|v; c.dull = true; pass(c,p); } }
function lightChunk(c, lum){                                            // a chunk has come: what shines in from its neighbours, and out to them
  c.lum = lum || E.light(c.data, c.plants||[]); c.lamps = lampsOf(c); c.dull = true;
  for(const s of [4,0]){
    for(const k of [0,1,4,5]){
      const n = nextTo(c,k); if(!n) continue; const jump = HOP[k], along = k<2 ? E.P : 1, first = (k<2 ? E.P : 1)+(k===0 ? 1 : k===1 ? CS : k===4 ? E.P : E.P*CS), a = c.lum, b = n.lum;
      for(let y=0;y<H;y++) for(let i=0;i<CS;i++){ const p = first+along*i+LAYER*y, q = p-15*jump, v = a[p]>>s&15, w = b[q]>>s&15; if(v>w+1) pass(c,p); else if(w>v+1) pass(n,q); }
    }
    shine(s);
  }
}
function relight(x, y, z){                                               // a block, a torch or a plant has changed
  const c = chunkAt(x,z); if(!c || !c.lum || y<0 || y>=H) return; const p = E.idx(x-c.cx*CS, y, z-c.cz*CS), was = c.lamps, is = c.lamps = lampsOf(c);
  for(const s of [4,0]){
    if(!s) for(const q of was.keys()) if(q!==p && !is.has(q)) fade(c,q,0);
    fade(c,p,s);
    for(let k=0;k<6;k++){ if(k===2 && y===0 || k===3 && y===H-1) continue; let n = c, q = p+HOP[k]; if(EDGE[p%LAYER]>>k&1){ n = nextTo(c,k); if(!n) continue; q = p-15*HOP[k]; } if(n.lum[q]>>s&15) pass(n,q); }
    if(s && y===H-1 && !E.SWALLOW[c.data[p]]){ c.lum[p] |= 240; pass(c,p); } if(!s) for(const q of [p,...is.keys()]) lightLamp(c,q);
    shine(s);
  }
}
const lumAt = (x, y, z) => { x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); if(y>=H) return 240; const c = chunkAt(x,z); return c && c.lum && y>=0 ? c.lum[E.idx(x-c.cx*CS,y,z-c.cz*CS)] : 240; };

/* ---- and on the graphics chip: one box of numbers around the player, whose ends meet, so walking on only fills in what is new ---- */
const box = {wide:0, tex:null, room:new Uint16Array(CS*CS*H), empty:null}, PACKED = Uint16Array.from({length:256}, (_,v) => v===255 ? 15 : v ? (v&15)<<12|(v>>4)<<8|240 : 0);          // lamplight, daylight, 1 if there is any, 1 for a whole block: four bits each
const inBox = v => ((v*CS)%box.wide+box.wide)%box.wide;
function putLevels(c, list){ gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_3D, box.tex); gl.texSubImage3D(gl.TEXTURE_3D, 0, inBox(c.cx), 0, inBox(c.cz), CS, H, CS, gl.RGBA, gl.UNSIGNED_SHORT_4_4_4_4, list); }
function darkChunk(c){ c.lum = null; if(gl && box.tex && !lost) putLevels(c, box.room.fill(PACKED[240])); }      // gone: open sky for what stands next to it
function lightStep(){                                                    // once for every picture
  const wide = CS*(2*Math.max(radius,3)+3);
  if(box.tex!==G.levels || !G.levels || box.wide!==wide){
    if(G.levels) gl.deleteTexture(G.levels); box.wide = wide; box.tex = G.levels = gl.createTexture(); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_3D, box.tex);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_R,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,2); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA4, wide, H, wide, 0, gl.RGBA, gl.UNSIGNED_SHORT_4_4_4_4, new Uint16Array(wide*wide*H).fill(PACKED[240])); for(const c of chunks.values()) c.dull = true;
  }
  const t0 = performance.now(); for(const c of chunks.values()) if(c.data && !c.lum){ lightChunk(c); if(!room && performance.now()-t0>7) break; }      // after a change of looks the land is already there
  for(const c of chunks.values()) if(c.dull && c.lum){
    c.dull = false; const d = c.data, L = c.lum, out = box.room; let o = 0;
    for(let z=0;z<CS;z++) for(let y=0;y<H;y++){ let p = E.idx(0,y,z); for(let x=0;x<CS;x++,p++) out[o++] = LUMP[d[p]] ? 15 : PACKED[L[p]===255 ? 254 : L[p]]; }
    putLevels(c, out);
  }
  gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_3D, box.tex);
}

/* ---- the hour ---- ticks as the block game counts them: 0 sunrise, 6000 noon, 13055 the sunset of the picture, 18000 midnight */
const DAYLIGHT = [0,.018,.038,.0604,.0856,.1141,.1467,.1844,.2282,.28,.3423,.4763,.5887,.7463,.9995,1], LAMPLIGHT = [0,.0423,.0783,.1169,.1633,.2185,.2812,.35,.4378,.5428,.6814,.8229,.95,1.24,1.56,2];
const sunTurn = T => { const d = ((T/24000-.25)%1+1)%1; return (d*2+.5-Math.cos(d*Math.PI)/2)/3*2*Math.PI; };
function hourNow(){                                                      // the clock of the other look, so everybody who plays together has evening at the same time; what is a long sunset there is the night here
  if(room) return 9000; const v = Number($('sky').value); if(v) return [0,9000,13055,18000][v]; const m = (Date.now()+ahead)%ROUND/60e3;
  return m<6 ? 1000+m/6*10000 : m<7.5 ? 11000+(m-6)/1.5*3000 : m<10.5 ? 14000+(m-7.5)/3*8000 : 22000+(m-10.5)/1.5*3000;
}
function passHour(dt){
  const to = hourNow(); if(van.T<0 || van.indoors!==!!room){ van.indoors = !!room; van.T = to; } let d = ((to-van.T)%24000+36000)%24000-12000; van.T = (van.T+(Math.abs(d)<400 ? d*Math.min(1,dt*6) : Math.sign(d)*Math.min(Math.abs(d),dt*5200))+24000)%24000;
  const air9 = weatherKey(); if(Math.abs(van.T-van.seen)<1.5 && van.air===air9) return; van.seen = van.T; van.air = air9;
  const a = sunTurn(van.T), c = Math.cos(a), clip = v => Math.max(0,Math.min(1,v)), f = clip(c*2+.5), l = Math.max(clip(c*2+.2)*rainDim(),clime.flash)*.8+.2, edge = Math.abs(c)<.4 ? Math.sin((c/.4*.5+.5)*Math.PI)**2 : 0, west = van.west;
  van.sky = f; van.dusk = edge; van.stars = clip(1-(c*2+.75))**2*.5; van.sun.set(west[0]*Math.sin(a), c, west[1]*Math.sin(a)); van.side.set(-west[1],0,west[0]);
  van.fog = [.6706*(f*.94+.06), .8235*(f*.94+.06), f*.91+.09]; van.top = [.4706*f, .6549*f, f]; van.cloud = [(f*.9+.1)*(1-.03*edge), (f*.9+.1)*(1-.13*edge), (f*.85+.15)*(1+.08*edge)]; greyVan();
  // the light itself: sky and lamps together, for every pair of levels
  const dim = l*.95+.05, sky = [(l*.65+.35)*(1+.613*edge), (l*.65+.35)*(1+.067*edge), 1-.084*edge], px = van.shade || (van.shade = new Uint8Array(1024));
  for(let s=0;s<16;s++) for(let b=0;b<16;b++){ const k = LAMPLIGHT[b], lamp = [k, k*((k*.6+.4)*.6+.4), k*(k*k*.6+.4)];
    for(let i=0;i<3;i++){ let v = clip((lamp[i]+sky[i]*DAYLIGHT[s]*dim)*.96+.03); v += .5*(1-(1-v)**4-v); px[(s*16+b)*4+i] = Math.round(255*clip(v*.96+.03)); } px[(s*16+b)*4+3] = 255; }
  G.shineOld = true;
}
function shineUp(){
  gl.activeTexture(gl.TEXTURE7); if(!G.shine){ gl.bindTexture(gl.TEXTURE_2D, G.shine = gl.createTexture()); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 16, 16); G.shineOld = true;
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  gl.bindTexture(gl.TEXTURE_2D, G.shine); if(G.shineOld && van.shade){ G.shineOld = false; gl.texSubImage2D(gl.TEXTURE_2D, 0, 0,0,16,16, gl.RGBA, gl.UNSIGNED_BYTE, van.shade); }
}

/* ---- the programs ---- */
const V_ALL = `
precision highp float; precision highp int; precision highp sampler3D;
uniform mat4 uVP; uniform float uReach; uniform mediump vec3 uMist2, uHigh, uRoomy; uniform vec2 uVeil2;            // the colour of the haze and of the sky above, the light of the room in AR, and where the haze begins and how fast it closes
uniform mediump sampler2D uShine; uniform sampler3D uLevels; uniform ivec2 uWrap;
const float SIDE2[6] = float[6](.6,.6,.5,1.,.8,.8);
const ivec3 AXIS[3] = ivec3[3](ivec3(1,0,0),ivec3(0,1,0),ivec3(0,0,1));
uint levelAt(ivec3 c){ if(c.y>63) return 240u; if(c.y<0) return 255u; c.xz += uWrap*(ivec2(lessThan(c.xz, ivec2(0))) - ivec2(greaterThanEqual(c.xz, uWrap))); vec4 v = texelFetch(uLevels, c, 0); return v.a > .5 ? 255u : uint(v.r*15. + .5) | uint(v.g*15. + .5)<<4; }
vec2 parts(uint v){ return vec2(float(v & 15u), float(v>>4)); }           // lamplight, daylight
vec3 lit(vec2 v){ return textureLod(uShine, (v + .5)/16., 0.).rgb*uRoomy; }`;
const V_LAND = REEL + WHERE + `
layout(location=0) in uvec4 aPos; layout(location=1) in vec4 aData; layout(location=2) in uvec4 aEdge; layout(location=3) in uvec4 aBit; layout(location=4) in uvec4 aUv;
uniform vec3 uTones[8]; uniform vec2 uFine, uGrid, uGrid2, uDrift; uniform float uFall;
out vec3 vTex, vSpot, vRel; out mediump vec3 vTone; out mediump float vCorner; flat out mediump vec2 vSide;
const vec3 N[6] = vec3[6](vec3(-1,0,0),vec3(1,0,0),vec3(0,-1,0),vec3(0,1,0),vec3(0,0,-1),vec3(0,0,1));
void main(){
  vec4 here = PIECE; vec3 uOff = vec3(here.x, uDown, here.y); vec2 uBase = here.zw;                                    // uBase: where the chunk lies in the box of levels
  int f = int(aPos.w & 7u), a = f>>1, u = (a+1)%3, v = (a+2)%3; vec3 p = vec3(aPos.xyz) + (aBit.w==3u ? vec3(aBit.xyz)*.0125 - 1. : vec3(aBit.xyz)/(aBit.w==2u ? 144. : 16.)); vec2 c = vec2(float(aPos.w>>3 & 1u), float(aPos.w>>4 & 1u))*2. - 1.;
  vec3 grow = f<2 ? vec3(0,c) : f<4 ? vec3(c.y,0,c.x) : vec3(c,0), rel = p + uOff; rel.y -= .11*float(aPos.w>>5 & 1u);
  float layer = floor(aData.x*255. + .5) + 256.*float(aEdge.w>>4 & 3u) + (aBit.w>0u ? 1024.*float(aEdge.w & 7u) : 0.), dist = length(rel), shown = moment(layer); vec2 grid = shown>68.5 || shown<0. ? uGrid2 : uGrid, uv = f<2 ? vec2(f==1 ? -p.z : p.z, p.y) : f<4 ? vec2(p.x, -p.z) : vec2(f==4 ? -p.x : p.x, p.y);
  switch(int(aPos.w>>6)){ case 1: uv = vec2(uv.y,-uv.x); break; case 2: uv = -uv; break; case 3: uv = vec2(-uv.y,uv.x); break; } if(aUv.z==1u || aUv.z==3u){ uv = vec2(aUv.xy)/(aUv.z==3u ? 32.*uGrid2.x : 16.); if(aUv.w>0u) uv -= vec2(int(aUv.w & 2u) - 1, int(aUv.w>>1 & 2u) - 1)*.0095; } if(aUv.z==2u){ float w = float(aUv.x - 1u)*.0251327; vec2 d = vec2(cos(w), sin(w)); uv = vec2(p.x*d.y - p.z*d.x, p.x*d.x + p.z*d.y); }
  if(layer==1. || layer==36. || layer==68.) uv.y -= (f<2 ? c.x : c.y)*.5/(uGrid.x*uGrid.y);
  vTex = vec3(uv*grid.x, shown); vTone = layer<1.5 || layer==6. || layer==22. || layer==52. ? uTones[int(aEdge.w & 7u)] : vec3(1);
  vSpot = p + vec3(uBase.x, 0., uBase.y); vRel = rel*uReach; vSide = vec2(SIDE2[f], aEdge.w>127u ? 1. : 0.); vCorner = .4 + .6*aData.y;
  vSpot[a] = floor(vSpot[a] + N[f][a]*.02) + .5; if(vSpot.y > 64.) vSpot.y = 1e3; vSpot /= vec3(uWrap.x, 64., uWrap.y);                                  // the light is that of the cells in front of the face
#ifdef WET
  if(f<2 || f>3) vTex.y += uFall*uGrid.x; else if(aUv.z==2u) vTex.y -= uFall*uGrid.x*.5;
#endif
  if(layer==59.) vTex.xy += f<2 || f>3 ? vec2(0, uFall*grid.x*.125) : aUv.z==2u ? vec2(0, -uFall*grid.x*.125) : shown<0. ? vec2(0) : uDrift;
  gl_Position = uVP*vec4(rel + grow*dist*uFine.x, 1.);
}`;
/* The light of one spot on a face. In the box of levels lies the light of every cell, and beside it a one where there is any: so one look, which the chip itself evens out between the four cells around
   the spot, gives their mean without the blocks among them. How open the corners are the mesh knows already: a fifth less for every block that stands there */
const V_SPOT = `
in vec3 vSpot; in mediump float vCorner; flat in mediump vec2 vSide;
vec3 spotLight(){ if(vSpot.y > 2.) return vec3(0., 15., vCorner); vec3 v = textureLod(uLevels, vSpot, 0.).rgb; return vec3(v.rg*(15./max(v.b, .03)), vCorner); }                                              // lamplight, daylight, how open the corner is`;
const V_FOG = `
float veiled(vec3 rel){ return clamp((length(rel) - uVeil2.x)*uVeil2.y, 0., 1.); }`;
const V_LAND_FS = V_ALL + V_FOG + `
precision mediump sampler2DArray;
in vec3 vTex, vRel; in mediump vec3 vTone; uniform float uAlpha; out mediump vec4 color;` + PICK + V_SPOT + `
void main(){
  vec4 whole = pick(vTex.xy, vTex.z);
#ifdef HOLES
  if(whole.a<.5) discard;
#endif
  vec3 c = whole.rgb; c *= mix(vec3(1), vTone, clamp((c.g - max(c.r, c.b))*7., 0., 1.));
  if(vSide.y<.5){ vec3 l = spotLight(); c *= lit(l.xy)*(l.z*vSide.x); } else c *= uRoomy;                // lava lights itself
#ifdef GLASS
  if(whole.a<.02) discard; color = vec4(mix(c, uMist2, veiled(vRel)), whole.a);
#else
  color = vec4(mix(c, uMist2, veiled(vRel)), uAlpha);
#endif
}`;
const V_SEA_FS = V_ALL + V_FOG + `
precision mediump sampler2DArray;
in vec3 vTex, vRel; uniform sampler2DArray uWater; uniform vec3 uFlow; out mediump vec4 color;
#ifdef WIDE
in mediump vec3 vLight;
void main(){ vec3 c = texture(uWater, vec3(vTex.xy + uFlow.xy, uFlow.z)).rgb*vLight; float m = veiled(vRel); color = vec4(mix(c, uMist2, m), mix(.74, 1., m)); }
#else` + V_SPOT + `
void main(){ vec3 c = texture(uWater, vec3(vTex.xy + uFlow.xy, uFlow.z)).rgb, l = spotLight(); float m = veiled(vRel); color = vec4(mix(c*lit(l.xy)*vSide.x, uMist2, m), mix(.74, 1., m)); }
#endif`;
const V_FAR = V_ALL + WHERE + `
layout(location=0) in uvec4 aPos; layout(location=1) in uvec4 aData;
uniform vec3 uTones[8]; uniform vec2 uFine, uGrid, uGrid2, uDrift; uniform float uFall; out vec3 vTex, vRel; out mediump vec3 vLight, vTone;
void main(){
  vec4 here = PIECE; if((uint(here.w)>>(aData.z & 15u) & 1u) == 1u){ gl_Position = vec4(2,2,2,1); return; } vec3 uOff = vec3(here.x, uDown, here.y); float uStep = here.z;
  int f = int(aPos.w & 7u); vec3 p = vec3(aPos.xyz); vec2 c = vec2(float(aPos.w>>3 & 1u), float(aPos.w>>4 & 1u))*2. - 1.;
  vec3 rel = p + uOff; rel.y -= .11*float(aPos.w>>5 & 1u); float dist = length(rel), layer = float(aData.x) + 256.*float(aData.z>>5 & 3u), open = float(aData.y)/255.; vec2 grid = layer>68.5 ? uGrid2 : uGrid;
  vec2 uv = f<2 ? vec2(f==1 ? -p.z : p.z, p.y) : f<4 ? vec2(p.x, -p.z) : vec2(f==4 ? -p.x : p.x, p.y); switch(int(aPos.w>>6)){ case 1: uv = vec2(uv.y,-uv.x); break; case 2: uv = -uv; break; case 3: uv = vec2(-uv.y,uv.x); break; } if(layer==1. || layer==36. || layer==68.) uv.y = uv.y/uStep - (f<2 ? c.x : c.y)*.5/(uGrid.x*uGrid.y);
  vTex = vec3(uv*grid.x, layer); vTone = layer<1.5 || layer==6. || layer==22. || layer==52. ? uTones[int(aData.w & 7u)] : vec3(1);
  vLight = lit(vec2(0., 15. - float(aData.w>>3 & 7u)))*(SIDE2[f]*(open<.4 ? .25 : open<.8 ? .82 : .985));                     // under rock, under trees, in the open
#ifdef WET
  vLight = lit(vec2(0., 15.))*SIDE2[f]; if(f<2 || f>3) vTex.y += uFall*uGrid.x;
#endif
  if(layer==59.) vTex.xy += f<2 || f>3 ? vec2(0, uFall*uGrid.x*.125) : uDrift; if(aData.z>127u) vLight = uRoomy;
  vRel = rel*uReach; vec3 grow = f<2 ? vec3(0,c) : f<4 ? vec3(c.y,0,c.x) : vec3(c,0); gl_Position = uVP*vec4(rel + grow*dist*uFine.x*.7, 1.);
}`;
const V_FAR_FS = V_ALL + V_FOG + `
precision mediump sampler2DArray; in vec3 vTex, vRel; in mediump vec3 vLight, vTone; uniform sampler2DArray uTex, uMore; out mediump vec4 color;
void main(){ vec3 c = (vTex.z>68.5 ? texture(uMore, vec3(vTex.xy, vTex.z - 69.)) : texture(uTex, vTex)).rgb; c *= mix(vec3(1), vTone, clamp((c.g - max(c.r, c.b))*7., 0., 1.))*vLight; color = vec4(mix(c, uMist2, veiled(vRel)), 1.); }`;
const V_PLANT = V_ALL + `
layout(location=0) in vec4 aPlant; uniform vec3 uOff, uCam, uTones[8]; uniform vec2 uBase; uniform float uTime, uNear, uTall; out vec3 vTex, vRel; out mediump vec3 vLight;
void main(){
  int i = gl_VertexID & 3; vec2 c = vec2(i==1||i==2 ? 1. : 0., i>1 ? 1. : 0.); float code = floor(aPlant.w); bool own = code>255.5; if(own) code -= 256.;
  float tone = floor(code/32.), kind = code - tone*32., r = fract(aPlant.w), a = r*6.283 + (gl_VertexID>3 ? 1.5708 : 0.), loose = kind>19.5 ? 0. : .4;
  vec3 foot = aPlant.xyz + vec3(.5 + (fract(r*7.)-.5)*loose, 0, .5 + (fract(r*13.)-.5)*loose) + uOff;
  float far = length(foot), keep = own ? max(64., uNear*2.) : uNear*(.55 + .45*fract(r*23.7)), size = (.92 + .25*r)*(1. - smoothstep(keep*.94, keep, far));
  bool rail = kind>20.5, pad = kind==16. || rail, hang = kind==17. || kind==18.; if(hang || rail) size /= .92 + .25*r; if(pad && gl_VertexID>3) size = 0.;
  float high = kind==7. || kind==19. ? uTall : 1.;
  vec3 rel = pad ? foot + vec3((c.x-.5)*size, rail ? .03 : -.09, (c.y-.5)*size*(r>.5 || rail ? 1. : -1.)) : foot + vec3(cos(a)*(c.x-.5)*size, c.y*size*high, sin(a)*(c.x-.5)*size);
  vTex = vec3(c.x, c.y*high*.5, kind); if(kind==22.) vTex = vec3(c.y, c.x*.5, 21.);
  ivec3 cell = ivec3(floor(aPlant.xyz + vec3(uBase.x + .5, .5, uBase.y + .5))); cell.xz = ((cell.xz % uWrap) + uWrap) % uWrap; uint l = levelAt(cell); vLight = lit(parts(l==255u ? 240u : l)); if(kind<7.5 || kind==13.) vLight *= uTones[int(tone)];
  vRel = rel*uReach; gl_Position = size < .02 ? vec4(2,2,2,1) : uVP*vec4(rel, 1.);
}`;
const V_PLANT_FS = V_ALL + V_FOG + `
precision mediump sampler2DArray; in vec3 vTex, vRel; in mediump vec3 vLight; uniform sampler2DArray uPlants; uniform vec2 uLeaf; out mediump vec4 color;
void main(){ vec2 t = vTex.xy*uLeaf, s = floor(t + .5); t = s + clamp((t-s)/min(fwidth(t), vec2(1)), -.5, .5); vec4 c = texture(uPlants, vec3(t/uLeaf, vTex.z)); if(c.a < .5) discard; color = vec4(mix(c.rgb*vLight, uMist2, veiled(vRel)), 1.); }`;
const V_CLOUD = V_ALL + `
layout(location=0) in uvec4 aPos; layout(location=1) in vec4 aEdge; uniform vec3 uOff, uPuff; out mediump vec4 vColor;
void main(){ vec3 rel = vec3(aPos.xyz)*vec3(CELL.,4.,CELL.) + uOff; int f = int(aPos.w); vColor = vec4(mix(uPuff, uMist2, .001)*(f==3 ? 1. : f==2 ? .7 : f>3 ? .8 : .9), .8*(1. - smoothstep(60., 235., length(rel.xz)))); gl_Position = uVP*vec4(rel, 1.); }`;
const V_CLOUD_FS = `precision mediump float; in vec4 vColor; out vec4 color; void main(){ if(vColor.a<.01) discard; color = vColor; }`;
/* The sky: one colour above and another one low down, the sun and the moon as small square pictures, painted here, and the stars, which turn with them. */
const V_SKY_FS = V_ALL + `
in vec3 vDir; uniform vec3 uSunny, uAside; uniform float uStars, uClear; out vec4 color;
float hash(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y)*p.z); }
void main(){
  vec3 d = normalize(vDir), up = cross(uAside, uSunny); float t = d.y<=0. ? 1. : min(1., .131*sqrt(max(0., 1. - d.y*d.y))/d.y); vec3 c = mix(uHigh, uMist2, t), s = vec3(dot(d, uAside), dot(d, uSunny), dot(d, up));
  if(uStars>.004){
    vec3 a = abs(s); float m = max(a.x, max(a.y, a.z)), side = m==a.x ? 0. : m==a.y ? 1. : 2.; vec2 q = side==0. ? s.yz : side==1. ? s.xz : s.xy; vec3 own = side==0. ? vec3(s.x, 0., 0.) : side==1. ? vec3(0., s.y, 0.) : vec3(0., 0., s.z);
    q = (q/m*.5 + .5)*15.; vec3 id = vec3(floor(q), side*2. + step(0., own.x + own.y + own.z)); float h = hash(id + 1.7), k = hash(id + 9.1), w = hash(id + 4.3);
    if(w<.8){ vec2 o = fract(q) - .15 - .7*vec2(h, k); float turn = w*7.85, size = .019 + .019*fract(w*37.); o = mat2(cos(turn), sin(turn), -sin(turn), cos(turn))*o; float e = max(abs(o.x), abs(o.y)), soft = max(length(fwidth(vDir))/length(vDir)*6., .002); c += uStars*(.8 + .2*k)*clamp((size - e)/soft + .5, 0., 1.); } }
  vec3 sky0 = c; if(s.y>.5){ vec2 q = floor(vec2(s.x, s.z)/s.y/.0158) + .5; float e = max(abs(q.x), abs(q.y)), r = length(q); c += e<3. ? vec3(.784,.655,.373) : e<4. ? vec3(.784,.561,.090) : max(0., 14.5 - r)*vec3(.0156,.0088,.0012); }
  if(s.y<-.5){ vec2 q = floor(vec2(s.x, s.z)/s.y/.0110) + .5; float e = max(abs(q.x), abs(q.y)), r = length(q); bool dark = abs(q.x - .5)<.1 && abs(q.y - 1.5)<1.1 || abs(q.x + 1.5)<1.1 && abs(q.y + 1.5)<.1 || abs(q.x - 2.5)<.1 && abs(q.y + 2.5)<.1 || abs(q.x + 2.5)<.1 && abs(q.y - 1.)<.6; c += e<4. ? vec3(.62,.66,.73)*(dark ? .84 : 1.) : max(0., 11. - r)*vec3(.0045,.0052,.0068); }
  color = vec4(mix(sky0, c, uClear), 1.);
}`;
const V_BEAST = V_ALL + JOINTED + `
uniform vec2 uSheet; uniform vec3 uShift; out vec2 vTex; out mediump vec4 vCoat; out mediump vec3 vLight; out vec3 vRel;
void main(){
  vec3 rel, n; jointed(rel, n); rel += uShift;
  float way = min(1., .4 + .6*(max(0., dot(n, vec3(.1617,.8085,-.5659))) + max(0., dot(n, vec3(-.1617,.8085,.5659)))));           // two lamps high up, one on each side
  vLight = lit(vec2(mod(iMore.x, 16.), floor(iMore.x/16.)))*way; vTex = aTex/uSheet; vCoat = iCoat; vRel = rel*uReach; gl_Position = uVP*vec4(rel, 1.);
}`;
const V_BEAST_FS = V_ALL + V_FOG + `
in vec2 vTex; in mediump vec4 vCoat; in mediump vec3 vLight; in vec3 vRel; uniform sampler2D uSkin; uniform float uSee; out mediump vec4 color;
void main(){ vec4 c = texture(uSkin, vTex); if(c.a<.5-uSee*.46) discard; color = vec4(mix(mix(c.rgb*vCoat.rgb*vLight, vCoat.a<0. ? vec3(1.) : vec3(.86,.12,.10), abs(vCoat.a)), uMist2, veiled(vRel)), mix(1., c.a, uSee)); }`;
const V_RECIPES = () => ({fine:[V_ALL+V_LAND, V_LAND_FS, '#define FINE\n'], plain:[V_ALL+V_LAND, V_LAND_FS], holes:[V_ALL+V_LAND, V_LAND_FS, '#define HOLES\n'], holesFine:[V_ALL+V_LAND, V_LAND_FS, '#define HOLES\n#define FINE\n'], glass:[V_ALL+V_LAND, V_LAND_FS, '#define GLASS\n#define FINE\n'], water:[V_ALL+V_LAND, V_SEA_FS, '#define WET\n'], far:[V_FAR, V_FAR_FS], farWater:[V_FAR, V_SEA_FS, '#define WET\n#define WIDE\n'], plant:[V_PLANT, V_PLANT_FS], cloud:[V_CLOUD, V_CLOUD_FS], sky:[SKY_VS, V_SKY_FS], pig:[V_BEAST, V_BEAST_FS], cube:[V_BEAST.replace(JOINTED,TUMBLED), V_BEAST_FS], word:[V_BEAST.replace(JOINTED,WRITTEN), V_BEAST_FS], beast:[V_BEAST.replace(JOINTED,BONED), V_BEAST_FS]});

/* ---- choosing ---- */
function chooseLook(name, quiet2){
  if(!LOOKS.includes(name)) name = 'artwork'; const was = van.want; van.want = name; let on = name==='vanilla', reel = name==='cinematic';
  if(on && gl && !lost && !G.van) try{                                   // made when first asked for: all are started at once, then checked one after the other
    const r = V_RECIPES(), half = Object.entries(r).map(([n,[v,f,d='']]) => [n,startProgram(v,f,d)]); G.van = Object.fromEntries(half.map(([n,p]) => [n,endProgram(p)]));
    for(const u of Object.values(G.van)){ gl.useProgram(u.p); if(u.uLevels) gl.uniform1i(u.uLevels,6); if(u.uShine) gl.uniform1i(u.uShine,7); if(u.uSkin) gl.uniform1i(u.uSkin,5); }
  }catch(e){ console.warn('no vanilla light:', e.message); G.van = null; van.want = name = 'artwork'; on = false; tell('This phone cannot show the Vanilla shaders', 3500); }
  if(reel && gl && !lost && !brewCine()){ van.want = name = 'artwork'; reel = false; tell('This phone cannot show the Cinematic shaders', 3500); }
  if(cine.on!==(reel && !!gl && !lost)){ cine.on = !cine.on; shadow.full = true; }
  if(on!==van.on){ van.on = on; van.seen = -99; plantsDirty = true; }
  if(!levels9()) for(const c of chunks.values()){ c.lum = null; c.lamps = null; }
  if(!quiet2){ const v = Number($('sky').value); if(was!==name && (was==='artwork' || name==='artwork')) $('sky').value = name==='artwork' ? [0,1,3,3][v] : [0,1,1,2][v]; try{ localStorage.setItem('cbvr-look', name); localStorage.setItem('cbvr-sky', $('sky').value); }catch(e){} }
  for(const l of LOOKS){ const b = $('look-'+l); b.classList.toggle('alt', l!==name); b.setAttribute('aria-pressed', l===name); } showSlider('sky'); if(ar.on) ar.fresh = true;
}
function vanInto(u){                                                     // what every one of these programs shares
  const w = view.under, k = w ? parts2(lumAt(view.x,view.y,view.z)) : null, mist = w===2 ? [.95,.36,.05] : w ? [.10*k,.33*k,.66*k] : van.fog;
  gl.uniform3fv(u.uMist2, mist); if(u.uHigh) gl.uniform3fv(u.uHigh, w ? mist : van.top); if(u.uRoomy) gl.uniform3fv(u.uRoomy, room ? room.light : [1,1,1]); if(u.uWrap) gl.uniform2i(u.uWrap, box.wide, box.wide);
  if(u.uVeil2){ const band = title.on ? .35 : Math.min(64,Math.max(4,view.reach*.1))/view.reach; const near = w ? 0 : (1-band)*(1-.55*(title.on || room ? 0 : clime.rain)); gl.uniform2f(u.uVeil2, near, w ? 1 : 1/(1-near)); }          // the haze begins shortly before the end, as in Java Edition
  if(u.uSunny) gl.uniform3f(u.uSunny, van.sun.x, van.sun.y, van.sun.z); if(u.uAside) gl.uniform3f(u.uAside, van.side.x, van.side.y, van.side.z);
  if(u.uStars) gl.uniform1f(u.uStars, w ? 0 : van.stars); if(u.uPuff) gl.uniform3fv(u.uPuff, van.cloud);
}
const parts2 = v => Math.max(.12, DAYLIGHT[v>>4]*(van.sky*.8+.2), DAYLIGHT[v&15]*.6);        // how light it is under water
const baseOf = (u, c) => { if(u.uBase) gl.uniform2f(u.uBase, inBox(c.cx), inBox(c.cz)); };
