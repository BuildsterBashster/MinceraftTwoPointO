/* ---------- the third look: Cinematic ----------
   The light of a rendered block film: one strong, warm sun and little else. What it shines on melts into cream; what it does not reach is dark and cooler. Shadows have soft edges, corners are deep, and no lines
   run around the blocks. The sea is teal and smooth, with waves that mirror a bright sky in patches, and the sky is mint.
   Light is added up as light here and not as colour: every picture is turned into light (c*c), lit, and turned back at the very end by film(). */
const cine = {on:false};
// high noon, a soft day, sunset; ambient and sun are amounts of light
const CINE_LIGHT = [
  {zenith:[.40,.85,.87], horizon:[.73,.985,.895], glow:[.26,.13,.01], ambient:[.185,.205,.195], sun:[2.04,2.24,1.20]},
  {zenith:[.52,.83,.88], horizon:[.94,.985,.90], glow:[.20,.16,.06], ambient:[.31,.325,.33], sun:[1.62,1.60,1.16]},
  {zenith:[.22,.45,.60], horizon:[1.,.72,.40], glow:[.42,.30,.10], ambient:[.215,.19,.265], sun:[2.90,1.42,.44]}];
// a night as films light it: blue, with a bright moon
const CINE_NIGHT = {zenith:[.012,.045,.095], horizon:[.055,.155,.215], glow:[.03,.06,.08], ambient:[.026,.040,.060], sun:[.105,.170,.245]};
const CINE_DEEP = {zenith:[.02,.27,.35], horizon:[.02,.27,.35], glow:[0,0,0], ambient:[.10,.24,.29], sun:[.20,.46,.44]};
// from light to a picture: bright things are held back softly just before white
const FILM = `
vec3 film(vec3 x){ x = max(mix(vec3(dot(x, vec3(.30,.59,.11))), x, .90), 0.); vec3 y = x*x; return sqrt(x*inversesqrt(sqrt(1. + y*y))); }`;
const CINE_SKY = `
uniform highp float uDark;
vec3 sky(vec3 d){
  float t = 1. - clamp(d.y, 0., 1.), a = dot(d, uDisc), g = max(a, 0.); t *= t; g *= g; g *= g; g *= g;
  return min(mix(uZenith, mix(uHorizon, vec3(.60,.50,.62), uLow*(1. - uDark)*(1. - uDark)*smoothstep(.35, -.85, a)), t) + uGlow*(g*.45 + g*g*g*.55), 1.); }`;
// the light that comes from everywhere: the sky from above, and from below what the ground throws back
const CINE_SIDE = `
vec3 sideOf(vec3 n){ return n.y>0. ? mix(vec3(.74,.73,.64), vec3(1), n.y) : mix(vec3(.74,.73,.64), vec3(.56,.47,.34), -n.y); }`;
/* Lamps, fire and lava shine, as far as in the Vanilla look and from the same numbers (vanilla.js): warm close by, soon dim. And where little of the sky gets in it is dark, so a cave needs torches.
   uFlick: they are never quite still */
const CINE_LAMP = `
uniform highp float uFlick;
vec3 lampLight(float l){ return vec3(2.75,1.38,.47)*(max(0., exp2((l - 1.)*6.3) - .0127)*uFlick); }
float skyLight(float s){ return .11 + .89*s*s; }`;
const CINE_SPOT = `
in highp vec3 vSpot; uniform highp sampler3D uLevels;${CINE_LAMP}
vec2 spot(){ if(vSpot.y > 2.) return vec2(0., 1.); vec3 v = textureLod(uLevels, vSpot, 0.).rgb; return v.rg/max(v.b, .03); }                                       // lamplight, daylight
`;
// a few stars, small squares that stay where they are
const CINE_STARS = `
float hash9(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y)*p.z); }
vec3 stars(vec3 s){
  vec3 a = abs(s); float m = max(a.x, max(a.y, a.z)), side = m==a.x ? 0. : m==a.y ? 1. : 2.; vec2 q = side==0. ? s.yz : side==1. ? s.xz : s.xy; float own = side==0. ? s.x : side==1. ? s.y : s.z; if(s.y<.02) return vec3(0);
  q = (q/m*.5 + .5)*22.; vec3 id = vec3(floor(q), side*2. + step(0., own)); float h = hash9(id + 1.7), k = hash9(id + 9.1), w = hash9(id + 4.3); if(w>.62) return vec3(0);
  vec2 o = abs(fract(q) - .15 - .7*vec2(h, k)); float size = .020 + .024*fract(w*37.), e = max(o.x, o.y), soft = clamp(length(fwidth(q)), .004, .04); return vec3(.75,.88,1.)*(.35 + .65*k)*clamp((size - e)/soft + .5, 0., 1.)*smoothstep(.02, .2, s.y); }`;
const CINE_BLOCK = `
in vec3 vAmb, vWarm; uniform mediump float uWet; uniform mediump sampler2D uWaves; uniform highp vec2 uWide; uniform highp float uSway; uniform highp vec3 uZenith, uHorizon, uDisc;${CINE_SPOT} uniform highp float uSoft; uniform highp vec4 uCast; uniform highp vec3 uCastZ; uniform highp sampler2DShadow uSilh;${FILM}
/* A soft edge: first the place itself and four around it. Only where these do not agree, which is at the edge of a shadow, four more in between */
#define SOFTLY(LOOK, R, OUT) { highp vec2 o = (R)*vec2(.92,.39), w = vec2(o.y, -o.x); float five = LOOK(vec2(0)) + LOOK(o) + LOOK(-o) + LOOK(w) + LOOK(-w); \
  if(five > .01 && five < 4.99){ o = (R)*vec2(.20,.46); w = vec2(o.y, -o.x); five = five*.5 + .625*(LOOK(o) + LOOK(-o) + LOOK(w) + LOOK(-w)); } OUT = five*.2; }
#define ONLAND(v) texture(uMap, vec4(n + (v), 0., vShade.z))
#define ONSILH(v) texture(uSilh, vec3(k.xy + (v), k.z))
void main(){
  vec4 whole = pick(vTex.xy, vTex.z); float lit;
#ifdef HOLES
  if(whole.a < .5) discard;
#endif
#ifdef GLASS
  if(whole.a < .02) discard;
#endif
  vec3 c = whole.rgb*vTint; c *= mix(vec3(1), vTone, clamp((c.g - max(c.r, c.b))*7., 0., 1.));     // only the green parts, never the earth below them
  highp vec2 n = vShade.xy*uClose.xy + uClose.zw; vec2 m = abs(n - .5);
  if(vWarm.r <= 0.) lit = 0.;                                                                        // turned away from the sun: nothing to look up
  else if(max(m.x, m.y) < .485){
#ifdef FINE
    SOFTLY(ONLAND, uSoft*2.6, lit)
#else
    lit = texture(uMap, vec4(n, 0., vShade.z));
#endif
  } else lit = texture(uMap, vec4(vShade.xy, 1., vShade.z));
  if(uCast.x > 0. && lit > 0.){                                                                     // and the shadows of all that moves
    highp vec3 k = vec3(vShade.xy*uCast.xy + uCast.zw, vShade.z*uCastZ.x + uCastZ.y); highp vec2 e = abs(k.xy - .5);
    if(max(e.x, e.y) < .49){ float by; SOFTLY(ONSILH, uCastZ.z*2.7, by) lit = min(lit, by); }
  }
  if(vAmb.r > 1.5) c = film(c*c*vAmb); else { vec2 l = spot(); vec3 more = vec3(0);
    float wet = uWet*vShade.w*smoothstep(.90, .985, l.y);                                            // rain has fallen here: the ground is darker, and where it stands in puddles the sky lies in it
    if(wet > .01){ highp vec2 at = vSpot.xz*uWide; float pool = smoothstep(.50, .60, texture(uWaves, at*.0625).b), rings = wet*pool; vec2 s = (texture(uWaves, at*.375 + uSway*vec2(.021,.034)).xy - .5)*.10; vec3 d = normalize(vRel), r = reflect(d, normalize(vec3(s.x, 1., s.y))); float f = 1. - max(0., -d.y); f *= f; f = (.04 + .96*f*f)*(.35 + .65*pool); vec3 up = mix(uHorizon, uZenith, clamp(abs(r.y), 0., 1.));
      c *= 1. - wet*(.24 + .16*pool); more = (up*up*1.15 + lampLight(l.x)*(.30 + .45*pool) + vWarm*pow(max(dot(r, uDisc), 0.), 90.)*9.)*(wet*f); }
    c = film(more + c*c*(vAmb*skyLight(l.y) + vWarm*(lit*min(1., l.y*3.)) + lampLight(l.x)*vTex.w)); }           // what shines by itself; and all the rest
  float q = dot(vRel, vRel);
#ifdef GLASS
  color = vec4(mix(vSky, c, exp2(-q*(q*5.5 + uHaze))), whole.a);
#else
  color = vec4(mix(vSky, c, exp2(-q*(q*5.5 + uHaze))), uAlpha);
#endif
}`;
const CINE_SEA = `
in highp vec3 vRel; uniform highp vec3 uDisc, uFlow; uniform highp vec2 uGrid; uniform highp float uSway, uLow; uniform float uClear; uniform highp vec3 uZenith, uHorizon; uniform vec3 uAmbient, uSunlight; uniform float uHaze; uniform sampler2DArray uWater; uniform mediump sampler2D uWaves;
out vec4 color;${FILM}
#ifndef WIDE${CINE_SPOT}
#endif
void main(){
  highp vec3 d = normalize(vRel); float q = dot(vRel, vRel), clear = exp2(-q*(q*5.5 + uHaze)), dim = min(1., vTex.w*1.12), a = .80; vec3 day = uAmbient*1.3 + uSunlight*.40, c, lamp = vec3(0); float open = 1.;
#ifndef WIDE
  vec2 l9 = spot(); open = skyLight(l9.y); lamp = lampLight(l9.x); dim = 1.; day *= open;
#endif
  if(vTint.x>.5){                                                        // the surface: two layers of waves that run across each other
    highp vec2 at = vTex.xy/uGrid.x; vec2 s = (texture(uWaves, at*.0625 + uSway*vec2(.009,.015)).xy - .5)*1.3 + (texture(uWaves, at.yx*.1875 + uSway*vec2(-.026,.014)).xy - .5)*.62;
    highp vec3 n = normalize(vec3(s.x, 1., s.y)), r = reflect(d, n); float up = abs(r.y), f = 1. - max(0., -dot(d, n)), f2 = f*f; f = .035 + .965*f2*f2*f;
    vec3 high = mix(uHorizon, uZenith, up); high *= high; float w = smoothstep(.21, .32, up - 1.14*abs(d.y))*(.35 + .65*smoothstep(.0, .30, f*3. + up))*(.10 + .90*uClear);             // where a wave leans towards you, it mirrors the sky above the trees: a white patch
    highp float g = pow(max(dot(r, uDisc), 0.), 240.); c = mix(vec3(.010,.125,.135)*day, mix(vec3(.05,.20,.18)*day, high*1.5, smoothstep(.05, .75, up)), f) + ((high*1.8 + uSunlight*.35)*w + uSunlight*g*6.)*open*open + lamp*(vec3(.02,.12,.12) + f*.6 + w*.8); a = min(1., .76 + f*1.5 + w + g*4.);
  } else { float l = texture(uWater, vec3(vTex.xy + uFlow.xy, uFlow.z)).g; c = vec3(.05,.30,.30)*(day + lamp*.5)*(.35 + 1.3*l*l); }
  color = vec4(mix(vSky, film(c*dim*dim), clear), mix(1., a, clear));
}`;
// the hour, from the clock of the Vanilla look (passHour): how low the sun is, and how much of the night it is
function cineHour(){ const T = van.T, up = (a, b) => Math.max(0,Math.min(1,(T-a)/(b-a))); return [T<18000 ? up(10800,12400) : 1-up(22500,24000), Number($('sky').value) ? 0 : mild, 0, T<18000 ? up(13250,14600) : 1-up(21000,22300)]; }
/* The programs of this look are the ones of the Artwork look, made once more with these parts in them, when somebody first asks for them */
function brewCine(){
  if(G.cine) return true; if(!G.every) return false;
  try{ const half = Object.entries(G.every).map(([n,[v,f,d='']]) => [n,startProgram(v,f,'#define CINE\n'+d)]); G.cine = Object.fromEntries(half.map(([n,p]) => [n,endProgram(p)])); makeWaves(); return true; }
  catch(e){ if(!gl.isContextLost()) console.warn('no cinematic light:', e.message); G.cine = null; return false; }
}
// how the sea leans, as a picture that repeats: many small waves from everywhere, most of them with the wind
function makeWaves(){
  const N = 256, sx = new Float32Array(N*N), sy = new Float32Array(N*N); let seed = 90210; const rnd = () => (seed = Math.imul(seed,48271)%2147483647, (seed&0xffff)/65536), S = Array.from({length:N},(_,i) => Math.sin(i/N*2*Math.PI));
  for(let i=0;i<46;i++){ const k = 3+rnd()**1.6*21, a = .6+(rnd()+rnd()+rnd()-1.5)*2.1, x = Math.round(Math.cos(a)*k), y = Math.round(Math.sin(a)*k), l = Math.hypot(x,y); if(!l) continue; const h = (.6+rnd())/l**.35, p = rnd()*N|0; for(let v=0,o=0;v<N;v++) for(let u=0;u<N;u++,o++){ const w = S[(u*x+v*y+p)&(N-1)]*h; sx[o] += w*x/l; sy[o] += w*y/l; } }
  const hill = new Float32Array(N*N), pool = new Uint8Array(N*N); for(let i=0;i<26;i++){ const x = Math.round((rnd()-.5)*(i<14 ? 9 : 26)), y = Math.round((rnd()-.5)*(i<14 ? 9 : 26)), h = 1/(1+Math.hypot(x,y)*.45), p = rnd()*N|0; for(let v=0,o=0;v<N;v++) for(let u=0;u<N;u++,o++) hill[o] += S[(u*x+v*y+p)&(N-1)]*h; } let top = 0; for(const v of hill) top = Math.max(top,Math.abs(v)); for(let i=0;i<N*N;i++) pool[i] = 127.5+hill[i]/top*127;          // and where puddles lie
  let m = 0; for(let i=0;i<N*N;i++) m += sx[i]*sx[i]+sy[i]*sy[i]; m = .20/Math.sqrt(m/N/N); const px = new Uint8Array(N*N*4); for(let i=0;i<N*N;i++){ px[i*4] = Math.max(0,Math.min(255,127.5+sx[i]*m*255)); px[i*4+1] = Math.max(0,Math.min(255,127.5+sy[i]*m*255)); px[i*4+2] = pool[i]; px[i*4+3] = 255; }
  gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, G.waves = gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT,1); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,px); gl.generateMipmap(gl.TEXTURE_2D);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D,k,v); const flat = gl.getExtension('EXT_texture_filter_anisotropic'); if(flat) gl.texParameterf(gl.TEXTURE_2D,flat.TEXTURE_MAX_ANISOTROPY_EXT,4);
}

/* ---- the shadows of animals and players ---- a small map of its own, fifteen blocks to each side of you. It is made anew whenever they are posed; the land stays out of it, so that costs next to nothing.
   You throw a shadow yourself, too */
const casting = {now:false, any:false, size:0, of:null, vp:new Float32Array(16), x:0, y:0, d:0, me:{x:0, z:0, t:0, stride:0, swing:0, low:0, body:0}}, CAST = 15, CAST_DEEP = 40;
const castsNow = () => cine.on && shadow.size>256 && !room && !view.under;
function castHerd(){
  const c = casting, n = shadow.size>=2048 ? 1024 : 512; if(!poseHerd()) return;                 // the same poses once more: their shadows are still right as well
  if(c.of!==G || c.size!==n){ if(c.of===G){ gl.deleteTexture(c.tex); gl.deleteFramebuffer(c.fb); } c.of = G; c.size = n; gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, c.tex = gl.createTexture()); gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT16,n,n);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D,k,v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.fb = gl.createFramebuffer()); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,c.tex,0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
  const some = pigsSeen.length || net.mates.size || title.on || [...G.heaps.values()].some(h => h.n); c.any = !!some; if(!some){ drawBodies(false); drawBeasts(false); return; }
  const head = new V3(view.x,view.y,view.z), step = 2*CAST/n, R = SUN_R, U = SUN_U, m = c.vp; c.x = Math.round(head.dot(R)/step)*step; c.y = Math.round(head.dot(U)/step)*step; c.d = head.dot(SUN);
  m[0] = R.x/CAST; m[4] = R.y/CAST; m[8] = R.z/CAST; m[12] = (head.dot(R)-c.x)/CAST; m[1] = U.x/CAST; m[5] = U.y/CAST; m[9] = U.z/CAST; m[13] = (head.dot(U)-c.y)/CAST; m[2] = -SUN.x/CAST_DEEP; m[6] = -SUN.y/CAST_DEEP; m[10] = -SUN.z/CAST_DEEP; m[14] = 0; m[3] = m[7] = m[11] = 0; m[15] = 1;
  gl.bindFramebuffer(gl.FRAMEBUFFER,c.fb); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.viewport(0,0,n,n); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.2,2);
  c.now = true; try{ drawBodies(false); drawBeasts(false); } finally { c.now = false; } gl.disable(gl.POLYGON_OFFSET_FILL);
}
function castInto(u){                                                    // from a place in the map of the land to one in this map
  const c = casting, s = shadow, on = castsNow() && c.any && c.of===G; if(!on){ gl.uniform4f(u.uCast,0,0,0,0); return; }
  gl.uniform4f(u.uCast, s.X/CAST, s.Y/CAST, (s.x-c.x-s.X)/(2*CAST)+.5, (s.y-c.y-s.Y)/(2*CAST)+.5); gl.uniform3f(u.uCastZ, s.D/CAST_DEEP, (c.d-s.d-s.D)/(2*CAST_DEEP)+.5, 1/c.size);
}
// your own body, as the others would see it: only its shadow is drawn
function poseMe(){
  const c = casting.me, p = player.pos, t = view.time, dt = Math.min(.1,Math.max(0,t-c.t)); if(!playing || title.on || inGarden() && yard.big || plotOnly() && !inGarden()) return; const v = dt ? Math.min(9,Math.hypot(p.x-c.x,p.z-c.z)/dt) : 0, seat = player.sit || riding || behind.boat; c.t = t; c.x = p.x; c.z = p.z;
  c.low += ((seat ? 1 : 0)-c.low)*Math.min(1,dt*7); c.swing += ((seat ? 0 : Math.min(1,v*.2))-c.swing)*(1-.6**(dt*20)); c.stride += c.swing*dt*20; const yaw = yawOf(headQ); c.body += turnTo(c.body,yaw)*Math.min(1,dt*(v>.3 ? 9 : 2)); const off = turnTo(c.body,yaw); if(Math.abs(off)>.87) c.body += off-Math.sign(off)*.87;
  const step = Math.cos(c.stride*.6662)*c.swing*(1-c.low), low = c.low; POSE.fill(0); POSE[0] = p.x-view.x; POSE[1] = p.y-view.y-(riding || behind.boat ? 0 : low*.586); POSE[2] = p.z-view.z; POSE[3] = MATE_SIZE; POSE[4] = c.body; POSE[6] = turnTo(c.body,yaw); POSE[7] = Math.asin(Math.max(-1,Math.min(1,new V3(0,0,-1).applyQuaternion(headQ).y)));
  POSE[8] = -step+.6283*low; POSE[9] = (step+.6283*low)*(held() ? .5 : 1)+(held() ? .3142 : 0); POSE[10] = step*1.4+1.4137*low; POSE[11] = -step*1.4+1.4137*low; POSE[16] = POSE[17] = POSE[19] = 1; POSE[25] = .3142*low; POSE[26] = .0785*low;
  if(player.flat){ const a = Math.sin(player.lay), b = Math.cos(player.lay); POSE.fill(0,4,16); POSE.fill(0,20,28); POSE[0] = p.x-a*1.46-view.x; POSE[1] = p.y+.125-view.y; POSE[2] = p.z-b*1.46-view.z; POSE[4] = Math.atan2(a,b); POSE[5] = 10; }
  layer('mate','mate0','mate',PLAIN,true);
}

