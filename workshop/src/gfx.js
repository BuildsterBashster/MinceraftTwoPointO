/* ---------- renderer: written straight on WebGL 2, no library ----------
   Per pixel the terrain needs one texture read, one shadow read and a little arithmetic. Everything else is worked
   out per corner, baked by the workers, or kept from earlier frames (the shadow map is only redrawn on changes). */
const canvas = document.createElement('canvas');
document.body.prepend(canvas);
let gl = null, lost = false;
let G = {};                                    // programs, buffers and textures

const SUN = new V3(.5,.78,.38).normalize();
const SUN_R = UP.clone().cross(SUN).normalize(), SUN_U = SUN.clone().cross(SUN_R);
const DAY = {zenith:[.11,.60,.95], horizon:[.30,.79,.995], glow:[.30,.20,.05], ambient:[.67,.725,.80], sun:[.46,.37,.22]};
const DUSK = {zenith:DAY.zenith, horizon:DAY.horizon, glow:[0,0,0], ambient:[.93,.76,.80], sun:[.64,.45,.13]};       // its sky is painted in SHARED
const SOFT = {zenith:[.36,.68,.93], horizon:[.95,.90,.93], glow:[.20,.10,.08], ambient:[.86,.79,.86], sun:[.60,.45,.24]};      // a mild spring day: pale, a little pink and hazy near the ground, longer shadows
/* The time of day: 0 = high noon, 1 = the sun stands on the horizon. The square in the sky sinks almost all the way; the light itself stays a little higher,
   or whole islands would lie in each other's shade. */
const DISC = SUN.clone(), NOON = Math.asin(SUN.y), AIM = Math.atan2(SUN.z, SUN.x), highUp = (v, a) => v.set(Math.cos(a)*Math.cos(AIM), Math.sin(a), Math.cos(a)*Math.sin(AIM));
let sky2 = '', sunAt = NOON, SKY = DAY;
function setSun(k, soft, warm=0, dark=0){                     // warm: the light of the blossom lands (bloom.js); dark: how much of the night it is, in the Cinematic look. Halfway into it the sun is gone, and the moon comes up on the other side
  const T = cine.on ? CINE_LIGHT : [DAY,SOFT,DUSK], name = k+','+soft+','+warm+','+cine.on+','+dark.toFixed(3)+','+weatherKey(), e = k*k*(3-2*k), noon = NOON+(.68-NOON)*Math.max(soft,warm), up = dark>.5 ? Math.PI-.95 : noon+(.40-noon)*e;
  if(name!==sky2){ sky2 = name; highUp(DISC, dark>.5 ? Math.PI-(-.25+(2*dark-1)*1.05) : noon+(.125+.011*warm-noon)*e-dark*.9); SKY = {low:e, soft:soft*(1-e), dark}; for(const n in DAY) SKY[n] = T[0][n].map((v,i) => { v += (T[1][n][i]-v)*soft; v += (T[2][n][i]-v)*e; return dark ? n==='sun' ? (dark<.5 ? v*(1-2*dark) : CINE_NIGHT.sun[i]*(2*dark-1)) : v+(CINE_NIGHT[n][i]-v)*dark : v; }); greySky(SKY,e); }
  if(Math.abs(up-sunAt)>.012 || up!==sunAt && (k===0||k===1) && (soft===0||soft===1) && (warm===0||warm===1) && (dark<.5||dark===1)){ sunAt = up; highUp(SUN, up); SUN_U.copy(SUN).cross(SUN_R); shadow.full = true; }       // shadows move in small steps: each one draws the map again
}
/* Day for six minutes, then the sun goes down, stays on the horizon for a while and comes up again; some days are soft ones. It follows the clock, so everybody
   who plays together sees the same. */
const DAYTIME = ['Changes','Clear day','Soft day','Sunset'], ROUND = 12*60e3; let dusk = -1, mild = 0, ahead = 0; try{ ahead = Number(localStorage.getItem('cbvr-ahead'))||0; }catch(e){}           // ahead: see gear.js
const duskNow = t => { const m = t%ROUND/60e3; return m<6 ? 0 : m<7.5 ? (m-6)/1.5 : m<10.5 ? 1 : 1-(m-10.5)/1.5; }, mildNow = t => Math.imul(Math.floor((t+2.5*60e3)/ROUND),1274126177)>>>28<7 ? 1 : 0;
function passTime(dt){ const v = Number($('sky').value), to = v===0 ? duskNow(Date.now()+ahead) : v===3 ? 1 : 0, m = v===0 ? mildNow(Date.now()+ahead) : v===2 ? 1 : 0, go = (a,b,s) => b>a ? Math.min(b,a+s) : Math.max(b,a-s); if(dusk<0){ dusk = to; mild = m; } dusk = go(dusk,to,dt*.4); mild = go(mild,m,dt*.4); }
const MOLTEN = {zenith:[.95,.36,.05], horizon:[.95,.36,.05], glow:[0,0,0], ambient:[1,.7,.4], sun:[0,0,0]};
const DEEP = {zenith:[.05,.30,.56], horizon:[.05,.30,.56], glow:[0,0,0], ambient:[.50,.66,.80], sun:[.18,.22,.20]};

const SHARED = `
precision highp float; precision highp int;
uniform mat4 uVP; uniform vec3 uZenith, uHorizon, uGlow, uSun; uniform float uReach; uniform highp float uLow; uniform vec3 uDisc;       // uLow: 1 = sunset
vec3 plainSky(vec3 d){                         // also the colour far things fade to, so the world melts into the sky
  float t = 1. - clamp(d.y, 0., 1.), g = max(dot(d, uSun), 0.);
  t *= t; g *= g; g *= g;
  vec3 day = mix(uZenith, uHorizon, t*t) + uGlow*g*(.4 + g*g); if(uLow<=0.) return day;
  float a = dot(d, uDisc), up = clamp(d.y, 0., 1.);                      // yellow around the sun, peach beside it, mauve behind you
  vec3 k = mix(vec3(.69,.55,.64), vec3(1.,.80,.69), smoothstep(-.80,.42,a)); k = mix(k, vec3(1.,.88,.60), smoothstep(.40,.93,a)); k = mix(k, vec3(1.,.96,.52), smoothstep(.87,.995,a));
  return mix(day, k*mix(vec3(1), vec3(.90,.80,.93), up*up*(1. - .6*smoothstep(.3,1.,a))), uLow);
}
#ifdef BLOOM${BLOOM_GLSL}
#elif defined(CINE)${CINE_SKY}
#else
vec3 sky(vec3 d){ return plainSky(d); }
#endif
float sunny(int f){ return mix(1., f==1 ? 1.62 : f==3 ? .74 : f==5 ? 1.50 : 1., uLow); }                 // a low sun shines on walls more than on the ground`;
/* The pictures come in two sets: the first blocks have large ones, in which a pattern runs on over many blocks; the many others small ones. Numbers from 69 on are in the second. */
const PICK = `
uniform sampler2DArray uTex, uMore, uReels; uniform highp vec2 uGrid, uGrid2;
vec4 pick(highp vec2 at, highp float layer){
  bool more = layer > 68.5; highp vec2 g = more || layer < -.5 ? uGrid2 : uGrid, t = at*g.y;
#ifdef FINE
  highp vec2 s = floor(t + .5); t = s + clamp((t-s)/min(fwidth(t), vec2(1)), -.5, .5);   // crisp pixels with soft edges
#endif
  return more ? texture(uMore, vec3(t/g.y, layer - 69.)) : layer < -.5 ? texture(uReels, vec3(t/g.y, -1. - layer)) : texture(uTex, vec3(t/g.y, layer));
}`;
/* Pictures that move (film.js): -1, -2, … are their moments. uReel: which of them each one shows just now; uFilm: how many there are, and the place of lava among them, counted from 1 */
const REEL = `
uniform highp vec4 uReel[12]; uniform highp vec2 uFilm;
float moment(float l){ float m = l==59. ? uFilm.y - 1. : l - 69.; if(m < -.5 || l > 68.5 && m > uFilm.x - .5) return l; int i = int(m + .5); return uReel[i>>2][i&3]; }`;
/* Where a piece of land lies: x and z measured from the eyes, and two more numbers. Many pieces are drawn with one order, and gl_DrawID says which of them it is */
const PIECES = 96, WHERE = `
uniform highp vec4 uAt[${PIECES}]; uniform highp float uDown;
#ifdef MANY
#define PIECE uAt[gl_DrawID]
#else
#define PIECE uAt[0]
#endif`;
const BLOCK_VS = SHARED + REEL + WHERE + `
layout(location=0) in uvec4 aPos; layout(location=1) in vec4 aData; layout(location=2) in uvec4 aEdge; layout(location=3) in uvec4 aBit; layout(location=4) in uvec4 aUv;      // aBit, aUv: only what is no full block has them, for the rest they are 0
uniform vec3 uCam; uniform mat4 uShade; uniform vec2 uFine;      // uFine: half a pixel, shadow offset
uniform highp vec2 uGrid, uGrid2;                                      // pictures per block, pixels per picture; and the same for the second set (PICK)
uniform vec3 uTones[8]; uniform vec2 uDrift; uniform float uFall;                          // the green of each kind of island; how far lava has crept
out highp vec4 vTex, vShade, vEdge; out mediump vec4 vLine; out mediump vec3 vRel, vTint, vSky, vTone;
#ifdef BLOOM
out mediump vec4 vAir, vMean; out mediump vec3 vAmb, vWarm; uniform mediump vec3 uAmbient, uSunlight; uniform vec2 uTrim; uniform vec3 uLines; uniform float uCalm[8];      // mist and its first number | average colour and how calm | light in the shade | what the sun adds${BLOOM_VS}${BLOOM_AIR}
#endif
#ifdef CINE
out mediump vec3 vAmb, vWarm; out highp vec3 vSpot; uniform ivec2 uWrap; uniform mediump vec3 uAmbient, uSunlight;${CINE_SIDE}
#endif
#ifdef CINE
#define SOFTER 1.7
#else
#define SOFTER 1.
#endif
const float FACE[6] = float[6](.58,.96,.40,1.10,.53,.91);                 // how bright each side is overall
const vec3 N[6] = vec3[6](vec3(-1,0,0),vec3(1,0,0),vec3(0,-1,0),vec3(0,1,0),vec3(0,0,-1),vec3(0,0,1));
const int RANK[3] = int[3](1,2,0);
const vec2 LIGHT[6] = vec2[6](vec2(.86,0),vec2(.92,.74),vec2(.62,0),vec2(1,1),vec2(.80,0),vec2(.94,.62));   // sky, sun
void main(){
  vec3 uOff = vec3(PIECE.x, uDown, PIECE.y); int f = int(aPos.w & 7u); vec3 p = vec3(aPos.xyz) + (aBit.w==3u ? vec3(aBit.xyz)*.0125 - 1. : vec3(aBit.xyz)/(aBit.w==2u ? 144. : 16.));
  vec2 c = vec2(float(aPos.w>>3 & 1u), float(aPos.w>>4 & 1u))*2. - 1.;
  int a = f>>1, u = (a+1)%3, v = (a+2)%3; uint kind = aEdge.z;
  vec4 k = vec4(kind & 3u, kind>>2 & 3u, kind>>4 & 3u, kind>>6 & 3u), outward = step(abs(k-1.), vec4(.1)), crease = step(1.5, k);   // edges: -u, +u, -v, +v
  // Faces are half a pixel larger than they are, so no pinholes show between them. At an outer edge only one of the two may
  // do that (tops before sides), or their light and dark lines would change places from pixel to pixel.
  vec2 g = c*vec2(RANK[a]<RANK[u] ? 1.-(c.x<0. ? outward.x : outward.y) : 1., RANK[a]<RANK[v] ? 1.-(c.y<0. ? outward.z : outward.w) : 1.);
  vec3 grow = f<2 ? vec3(0,g) : f<4 ? vec3(g.y,0,g.x) : vec3(g,0);
  vec3 rel = p + uOff; rel.y -= .11*float(aPos.w>>5 & 1u);
  float dist = length(rel), layer = floor(aData.x*255. + .5) + 256.*float(aEdge.w>>4 & 3u) + (aBit.w>0u ? 1024.*float(aEdge.w & 7u) : 0.), corner = aData.y; bool glow = aEdge.w>127u; float shown = moment(layer); vec2 grid = shown>68.5 || shown<0. ? uGrid2 : uGrid;
  vec2 uv = f<2 ? vec2(f==1 ? -p.z : p.z, p.y) : f<4 ? vec2(p.x, -p.z) : vec2(f==4 ? -p.x : p.x, p.y);     // pictures read the right way round on every side
  switch(int(aPos.w>>6)){ case 1: uv = vec2(uv.y,-uv.x); break; case 2: uv = -uv; break; case 3: uv = vec2(-uv.y,uv.x); break; } if(aUv.z==1u || aUv.z==3u){ uv = vec2(aUv.xy)/(aUv.z==3u ? 32.*uGrid2.x : 16.); if(aUv.w>0u) uv -= vec2(int(aUv.w & 2u) - 1, int(aUv.w>>1 & 2u) - 1)*.0095; }                                 // a trunk that lies; a side that says itself what it shows
  if(aUv.z==2u){ float w = float(aUv.x - 1u)*.0251327; vec2 d = vec2(cos(w), sin(w)); uv = vec2(p.x*d.y - p.z*d.x, p.x*d.x + p.z*d.y); }                  // along the current
  if(layer==1. || layer==36. || layer==68.) uv.y -= (f<2 ? c.x : c.y)*.5/(uGrid.x*uGrid.y);                           // stay half a pixel inside, or the turf of the row below shines through
  vTex = vec4(uv*grid.x, shown, LIGHT[f].x*mix(.46,1.,corner)*(1.-.30*aData.z));
  vShade = vec4((uShade*vec4(rel + N[f]*uFine.y*SOFTER, 1.)).xyz, LIGHT[f].y*sunny(f)*mix(.62,1.,corner));
  vRel = rel*uReach; vSky = sky(rel/dist);
  vec2 at = rel.xz + uCam.xz;                                            // the land slowly shifts in hue
  float hue = sin(at.x*.043 + 1.7*sin(at.y*.031))*sin(at.y*.039 + 1.3*sin(at.x*.027));
  bool green = layer<1.5 || layer==6. || layer==22. || layer==52.; vec3 drift = vec3(.13,.04,-.08)*hue;
  vTint = green ? vec3(1) : 1. + drift*.3; vTone = green ? uTones[int(aEdge.w & 7u)]*(1. + drift) : vec3(1);
  vTex.w *= 1. - .15*float((aEdge.w>>3 & 1u) + (aEdge.w>>5 & 2u));       // below thick rock it gets darker
  vTint *= mix(vec3(1), vec3(.24,.60,.80), min(1., aData.w*1.5));        // deeper water, bluer ground
  gl_Position = uVP*vec4(rel + grow*dist*uFine.x, 1.);                   // half a pixel larger: no pinholes between faces

  // Rim light and dark borders. vEdge is the distance to each of the four edges, in blocks.
  vec2 size = vec2(aEdge.xy)*(aBit.w>0u ? .0625 : 1.), spot = c*.5 + .5;
  vEdge = vec4(spot.x, 1.-spot.x, spot.y, 1.-spot.y)*size.xxyy;
  vec3 look = rel/dist; float behind = max(0., dot(look.xz, uSun.xz)/length(uSun.xz)); behind *= behind;    // 1 = looking into the sun
  // on an outward edge the brighter side gets the light line, the darker one the dark line; seen from only one side it is a plain rim
  vec4 other = vec4(FACE[u*2], FACE[u*2+1], FACE[v*2], FACE[v*2+1]);
  vec4 both = clamp(vec4(rel[u]-vEdge.x, -rel[u]-vEdge.y, rel[v]-vEdge.z, -rel[v]-vEdge.w)*3., 0., 1.);
  vec4 toSun = clamp((vec4(-uSun[u], uSun[u], -uSun[v], uSun[v]) + max(0., dot(N[f], uSun)))*.72, 0., 1.);
  vec4 light = .065 + .10*toSun*(1. + 1.3*behind), dark = -.10 - .55*max(vec4(0), 1. - FACE[f]/other);     // the more the sides differ, the darker the line
  vLine = outward*mix(light*.85, mix(dark, light, step(other, vec4(FACE[f]))), both) - crease*.30;
  // light from behind: sides turned to the sun glow at a glancing view, fronts fall a little into shade
  float glance = 1. - abs(dot(look, N[f]));
  vShade.w *= 1. + .45*behind*glance; vTex.w *= 1. - .10*behind*(1.-glance);
#ifdef WET
  if(f<2 || f>3) vTex.y += uFall*uGrid.x; else if(aUv.z==2u) vTex.y -= uFall*uGrid.x*.5;                                // water runs down where it falls, and along where it flows
  vTint.x = f<2 || f>3 || aUv.z==2u ? 0. : 1.;
#endif
  if(layer==59.) vTex.xy += f<2 || f>3 ? vec2(0, uFall*grid.x*.125) : aUv.z==2u ? vec2(0, -uFall*grid.x*.125) : shown<0. ? vec2(0) : uDrift; if(glow){ vTex.w = 1.42; vShade.w = 0.; vLine = vec4(0); }        // lava creeps, and lights itself like all that glows
#if defined(BLOOM) && !defined(WET)
  vec4 pic = picOf(layer); int k2 = int(pic.w); vec3 a2, s2; dye(k2, f, a2, s2); bool bright = f==1 || f==5; if(uFar.y<.5) vTint *= mix(vec3(1), pic.rgb, uBloom);
  a2 *= mix(uTrim.x, 1., corner)*(1. - uTrim.y*aData.z)*(1. - .15*float((aEdge.w>>3 & 1u) + (aEdge.w>>5 & 2u))); if(glow){ a2 = uAmbient*1.42; s2 = vec3(0); }
  vAmb = mix(uAmbient*vTex.w, a2, uBloom); vWarm = mix(uSunlight*vShade.w, s2, uBloom);
  if(layer<1.5) vTone = mix(vTone, f==3 ? mix(uTones[int(aEdge.w & 7u)], vec3(1), .8) : mix(vTone, vec3(1), .6)*uTurf[bright ? 1 : 0], uBloom);
  if(!glow) vLine = mix(vLine, outward*mix(uLines.x*(.6 + .8*toSun), vec4(-uLines.y), 1. - both*step(other - .25, vec4(FACE[f]))) - crease*uLines.z, uBloom);
  vAir = vec4(airOf(k2, uAirs[k2], look, dist), uMist[k2].x); vTex.w = uMist[k2].y; vMean = vec4(pic.rgb, uCalm[k2]*uBloom + (layer==1. ? 2. : 0.));
  vShade.w = (k2==1 || k2==2 ? 1. : 0.) + ((f<2 || f>3) && abs(aData.w - .1412)<.02 ? 4. : 0.);       // red or brown edges; and whether the surface of water runs along it
#endif
#ifdef CINE
  float open9 = mix(.34, 1., corner)*(1. - .30*aData.z); vSpot = p + vec3(PIECE.z, 0., PIECE.w); vSpot[a] = floor(vSpot[a] + N[f][a]*.02) + .5; if(vSpot.y > 64.) vSpot.y = 1e3; vSpot /= vec3(float(uWrap.x), 64., float(uWrap.y));                          // the light is that of the cells in front of the face
#ifndef WET
  vTex.w = mix(.42, 1., corner); vShade.w = f==3 && !glow && aBit.w==0u ? 1. : 0.;
#endif
  vAmb = uAmbient*sideOf(N[f])*open9; vWarm = uSunlight*max(0., dot(N[f], uSun))*mix(.80, 1., corner); if(glow){ vAmb = vec3(1.9); vWarm = vec3(0); }
#endif
}`;
const BLOCK_FS = `
precision mediump float; precision mediump sampler2DArray; precision highp sampler2DArrayShadow;
in highp vec4 vTex, vShade, vEdge; in vec4 vLine; in vec3 vRel, vTint, vSky, vTone;
uniform sampler2DArrayShadow uMap; uniform highp vec4 uClose; uniform vec3 uAmbient, uSunlight; uniform float uAlpha, uHaze;${PICK}
#ifdef BLOOM
in vec4 vAir, vMean; in vec3 vAmb, vWarm; uniform highp float uBloom, uLow; uniform highp vec3 uVeil; uniform vec2 uFar;
#endif
out vec4 color;
#ifdef CINE${CINE_BLOCK}
#else
void main(){
  vec4 whole = pick(vTex.xy, vTex.z); vec3 c = whole.rgb;
#ifdef HOLES
  if(whole.a < .5) discard;
#endif
#ifdef BLOOM
  float q = dot(vRel, vRel), q2 = q*uFar.x, turf = step(1.5, vMean.w), calm = vMean.w - 2.*turf, shore = step(2.5, vShade.w);                      // calmer pictures, and plain colours far away
  c = mix(c, mix(vMean.rgb, vec3(.435,.678,.20), turf*clamp((c.g - max(c.r, c.b))*7., 0., 1.)), mix(calm, 1., uFar.y*uBloom*.85*smoothstep(.12, .42, q2)));
#endif
  c *= vTint;
  c *= mix(vec3(1), vTone, clamp((c.g - max(c.r, c.b))*7., 0., 1.));     // only the green parts, never the earth below them
  // one thin line and one soft fade per edge; never thinner than a pixel, and fainter instead when far away
  highp vec2 px = fwidth(vEdge.xz) + 1e-4; vec4 wide = px.xxyy;
  vec4 line = clamp((.042 - vEdge)/wide + .5, 0., 1.)*min(vec4(1), .35 + .05/wide), soft = clamp(1. - vEdge, 0., 1.);
  float e = dot(vLine, line + soft*soft*.22);
#ifdef BLOOM
  c = c*mix(vec3(1. + min(e,0.)), mix(vec3(1), vec3(.38,.18,.05) + clamp(vShade.w - 4.*shore, 0., 1.)*vec3(.24,-.13,.17), clamp(-e,0.,1.)), uBloom) + max(e,0.)*vec3(1.,.96,.84);
#else
  c = c*(1. + min(e,0.)) + max(e,0.)*vec3(1.,.96,.84);
#endif
  highp vec2 n = vShade.xy*uClose.xy + uClose.zw; vec2 m = abs(n - .5); bool near = max(m.x, m.y) < .49;
  highp float lit = texture(uMap, vec4(near ? n : vShade.xy, near ? 0. : 1., vShade.z));
  lit = clamp((lit - .5)/max(fwidth(lit), .001) + .5, 0., 1.);           // one screen pixel from light to shade, however close you stand
#ifdef BLOOM
  c *= vAmb + vWarm*lit;
  if(vShade.w>2.5 && uLow>0.){ highp float y = vTex.y/uGrid.x, w = fwidth(y) + 1e-5; c = mix(c, vec3(.27,.76,.98), uBloom*uLow*clamp((.024 - abs(fract(y) - .885))/w + .5, 0., 1.)*min(1., .06/w)); }       // the edge of the sea shines
  c = mix(vAir.rgb*mix(uVeil, vec3(1), lit), c, exp2(-max(0., q2*(vAir.w*q2 + vTex.w))*uBloom));
#else
  c *= uAmbient*vTex.w + uSunlight*(vShade.w*lit);
  float q = dot(vRel, vRel);
#endif
#ifdef GLASS
  if(whole.a < .02) discard; color = vec4(mix(vSky, c, exp2(-q*(q*5.5 + uHaze))), whole.a);
#else
  color = vec4(mix(vSky, c, exp2(-q*(q*5.5 + uHaze))), uAlpha);
#endif
}
#endif`;
/* Distant land: light is already worked out per face, there are no lines and no shadow map to read, so it costs far less per pixel. */
const FAR_VS = SHARED + WHERE + `
layout(location=0) in uvec4 aPos; layout(location=1) in uvec4 aData;
uniform vec3 uCam, uTones[8]; uniform mediump vec3 uAmbient, uSunlight; uniform vec2 uFine, uGrid, uGrid2, uDrift; uniform float uFall;
out highp vec4 vTex; out mediump vec3 vLight, vRel, vTint, vSky, vTone;
#ifdef BLOOM
out mediump vec4 vAir; out mediump float vThin;${BLOOM_VS}${BLOOM_AIR}
#endif
#ifdef CINE${CINE_SIDE}
#endif
const vec3 N[6] = vec3[6](vec3(-1,0,0),vec3(1,0,0),vec3(0,-1,0),vec3(0,1,0),vec3(0,0,-1),vec3(0,0,1));
const vec2 LIGHT[6] = vec2[6](vec2(.86,0),vec2(.92,.74),vec2(.62,0),vec2(1,1),vec2(.80,0),vec2(.94,.62));
void main(){
  vec4 here = PIECE; if((uint(here.w)>>(aData.z & 15u) & 1u) == 1u){ gl_Position = vec4(2,2,2,1); return; } vec3 uOff = vec3(here.x, uDown, here.y); float uStep = here.z;    // uStep: size of the cubes; here.w: sixteenths covered by full chunks
  int f = int(aPos.w & 7u); vec3 p = vec3(aPos.xyz); vec2 c = vec2(float(aPos.w>>3 & 1u), float(aPos.w>>4 & 1u))*2. - 1.;
  vec3 rel = p + uOff; rel.y -= .11*float(aPos.w>>5 & 1u); float dist = length(rel), layer = float(aData.x) + 256.*float(aData.z>>5 & 3u); bool glow = aData.z>127u; vec2 grid = layer>68.5 ? uGrid2 : uGrid;
  vec2 uv = f<2 ? vec2(f==1 ? -p.z : p.z, p.y) : f<4 ? vec2(p.x, -p.z) : vec2(f==4 ? -p.x : p.x, p.y); switch(int(aPos.w>>6)){ case 1: uv = vec2(uv.y,-uv.x); break; case 2: uv = -uv; break; case 3: uv = vec2(-uv.y,uv.x); break; }
  if(layer==1. || layer==36. || layer==68.) uv.y = uv.y/uStep - (f<2 ? c.x : c.y)*.5/(uGrid.x*uGrid.y);
  vTex = vec4(uv*grid.x, layer, float(aData.y)/255.);
#ifdef WET
  if(f<2 || f>3) vTex.y += uFall*uGrid.x;
#endif
  vec2 at = rel.xz + uCam.xz; float hue = sin(at.x*.043 + 1.7*sin(at.y*.031))*sin(at.y*.039 + 1.3*sin(at.x*.027));
  bool green = layer<1.5 || layer==6. || layer==22. || layer==52.; vec3 drift = vec3(.13,.04,-.08)*hue;
  vTint = green ? vec3(1) : 1. + drift*.3; vTone = green ? uTones[int(aData.w & 7u)]*(1. + drift) : vec3(1);
  vTint *= mix(vec3(1), vec3(.24,.60,.80), min(1., float(aData.w>>3 & 7u)*.212));
#ifdef WET
  vTint.x = f<2 || f>3 ? 0. : 1.;
#endif
  vec3 look = rel/dist; float behind = max(0., dot(look.xz, uSun.xz)/length(uSun.xz)), glance = 1. - abs(dot(look, N[f])); behind *= behind;
  vLight = uAmbient*(LIGHT[f].x*vTex.w*(1. - .10*behind*(1.-glance))) + uSunlight*(LIGHT[f].y*sunny(f)*float(aData.z>>4 & 1u)*.96*(1. + .45*behind*glance));
  if(layer==59.) vTex.xy += f<2 || f>3 ? vec2(0, uFall*uGrid.x*.125) : uDrift; if(glow) vLight = uAmbient*1.42;
  vRel = rel*uReach; vSky = sky(look);
#if defined(BLOOM) && !defined(WET)
  vec4 pic = picOf(layer); int k2 = int(pic.w); vec3 a2, s2; dye(k2, f, a2, s2); float shine = float(aData.z>>4 & 1u); if(uFar.y<.5) vTint *= mix(vec3(1), pic.rgb, uBloom);
  if(!glow) vLight = mix(vLight, a2*(vTex.w<.4 ? vTex.w : .62 + .4*vTex.w) + s2*shine, uBloom); if(layer<1.5) vTone = mix(vTone, f==3 ? mix(uTones[int(aData.w & 7u)], vec3(1), .8) : mix(vTone, vec3(1), .6)*uTurf[f==1 || f==5 ? 1 : 0], uBloom);
  vAir = vec4(airOf(k2, uAirs[k2], look, dist)*mix(uVeil, vec3(1), shine), uMist[k2].x); vThin = uMist[k2].y; vTex.w = layer==1. ? 0. : 1.5*uBloom;
#endif
#ifdef CINE
  vLight = uAmbient*sideOf(N[f])*vTex.w*vTex.w + uSunlight*max(0., dot(N[f], uSun))*float(aData.z>>4 & 1u); if(glow) vLight = vec3(1.9);
#endif
  vec3 grow = f<2 ? vec3(0,c) : f<4 ? vec3(c.y,0,c.x) : vec3(c,0);
  gl_Position = uVP*vec4(rel + grow*dist*uFine.x*.7, 1.);
}`;
const FAR_FS = `
precision mediump float; precision mediump sampler2DArray;
in highp vec4 vTex; in vec3 vLight, vRel, vTint, vSky, vTone; uniform sampler2DArray uTex, uMore; uniform float uHaze; out vec4 color;
#ifdef BLOOM
in vec4 vAir; in float vThin; uniform highp float uBloom; uniform vec2 uFar;
#endif${FILM}
void main(){
#ifdef BLOOM
  vec3 c = (vTex.z>68.5 ? texture(uMore, vec3(vTex.xy, vTex.z - 69.), vTex.w*uFar.y) : texture(uTex, vTex.xyz, vTex.w*uFar.y)).rgb*vTint;
#else
  vec3 c = (vTex.z>68.5 ? texture(uMore, vec3(vTex.xy, vTex.z - 69.)) : texture(uTex, vTex.xyz)).rgb*vTint;
#endif
  c *= mix(vec3(1), vTone, clamp((c.g - max(c.r, c.b))*7., 0., 1.));
#ifdef CINE
  c = film(c*c*vLight);
#else
  c *= vLight;
#endif
  float q = dot(vRel, vRel);
#ifdef BLOOM
  float q2 = q*uFar.x; c = mix(vAir.rgb, c, exp2(-max(0., q2*(vAir.w*q2 + vThin))*uBloom));
#endif
  color = vec4(mix(vSky, c, exp2(-q*(q*5.5 + uHaze))), 1.);
}`;
const WATER_FS = `
precision mediump float; precision mediump sampler2DArray;
in highp vec4 vTex; in vec3 vTint, vSky;
#ifdef CINE${CINE_SEA}
#else
#ifdef BLOOM
in highp vec3 vRel; uniform highp vec3 uDisc; uniform float uWave;${BLOOM_SEA}
#else
in vec3 vRel;
#endif
uniform sampler2DArray uWater; uniform highp vec3 uFlow; uniform vec3 uAmbient, uSunlight, uMirror; uniform float uHaze; uniform highp float uLow;
out vec4 color;
void main(){
  vec3 pic = texture(uWater, vec3(vTex.xy + uFlow.xy, uFlow.z)).rgb, c = pic*(uAmbient + uSunlight*.9);
  float q = dot(vRel, vRel), edge = 1. - abs(vRel.y)*inversesqrt(q + 1e-5); edge *= edge; edge *= edge;
  c *= mix(vec3(1), vec3(.50,.52,.98), uLow);                            // at sunset deep blue near you, and the sky in it farther away
  c = mix(c, mix(uMirror, vSky*vec3(.80,.60,.70), uLow), edge*(.55 + .30*uLow))*min(1., vTex.w*1.12);                   // dimmer below rock
#ifdef BLOOM
  highp vec3 d = normalize(vRel); vec3 k = mix(vec3(.385,.60,.84), vec3(.63,.735,.86), edge);                           // a spring day; and the evening, with the sun in it
  if(uLow>0.){ highp float s = beside(d), a = dot(d, uDisc); vec3 even = duskSea(d, s); if(a>.5){ highp vec3 r = normalize(vec3(uDisc.z, 0., -uDisc.x)); highp float m = max(abs(dot(d, r)), abs(dot(d, cross(uDisc, r))))/a; even = mix(even, vec3(1.,1.,.905), clamp((.1775 - m)*400. + .5, 0., 1.)*.53); } k = mix(k, even, uLow); }
  c = mix(c, k*(1. + (pic.g - uWave)*.9)*min(1., vTex.w*1.12), uBloom*vTint.x);        // falling water keeps its own picture
#endif
  float clear = exp2(-q*(q*5.5 + uHaze));
  color = vec4(mix(vSky, c, clear), mix(1., mix(.60,.94,edge), clear));
}
#endif`;
const DEPTH_VS = `
precision highp float; precision highp int;
layout(location=0) in uvec4 aPos; layout(location=3) in uvec4 aBit; uniform mat3 uTurn; uniform vec3 uOff;
void main(){ vec3 p = uTurn*(vec3(aPos.xyz) + (aBit.w==3u ? vec3(aBit.xyz)*.0125 - 1. : vec3(aBit.xyz)/(aBit.w==2u ? 144. : 16.))) + uOff; gl_Position = vec4(p.xy, max(p.z,-1.), 1.); }`;
const DEPTH_FS = `precision lowp float; void main(){}`;
// things made of boxes and plants have holes in their pictures, and so has their shadow
const CUT_VS = `
precision highp float; precision highp int;
layout(location=0) in uvec4 aPos; layout(location=1) in vec4 aData; layout(location=2) in uvec4 aEdge; layout(location=3) in uvec4 aBit; layout(location=4) in uvec4 aUv;
uniform mat3 uTurn; uniform vec3 uOff; uniform vec2 uGrid2; out highp vec3 vTex;
void main(){
  int f = int(aPos.w & 7u); vec3 p = vec3(aPos.xyz) + (aBit.w==3u ? vec3(aBit.xyz)*.0125 - 1. : vec3(aBit.xyz)/(aBit.w==2u ? 144. : 16.)), q = uTurn*p + uOff; gl_Position = vec4(q.xy, max(q.z,-1.), 1.);
  vec2 uv = f<2 ? vec2(f==1 ? -p.z : p.z, p.y) : f<4 ? vec2(p.x, -p.z) : vec2(f==4 ? -p.x : p.x, p.y);
  switch(int(aPos.w>>6)){ case 1: uv = vec2(uv.y,-uv.x); break; case 2: uv = -uv; break; case 3: uv = vec2(-uv.y,uv.x); break; } if(aUv.z==1u || aUv.z==3u) uv = vec2(aUv.xy)/(aUv.z==3u ? 32.*uGrid2.x : 16.);
  vTex = vec3(uv*uGrid2.x, floor(aData.x*255. + .5) + 256.*float(aEdge.w>>4 & 3u) + 1024.*float(aEdge.w & 7u) - 69.);
}`;
const CUT_FS = `
precision mediump float; precision mediump sampler2DArray; in highp vec3 vTex; uniform sampler2DArray uMore;
void main(){ if(vTex.z>-.5 && textureLod(uMore, vTex, 0.).a<.5) discard; }`;
const PLANT_VS = SHARED + `
layout(location=0) in vec4 aPlant;             // place, kind + a random part
uniform vec3 uOff, uCam, uAmbient, uSunlight, uTones[8]; uniform mat4 uShade; uniform highp sampler2DArrayShadow uMap; uniform vec4 uClose; uniform float uTime, uNear, uHaze, uTall;
#ifdef CINE
uniform vec2 uBase; uniform ivec2 uWrap; uniform highp sampler3D uLevels;${CINE_LAMP}
#endif
out highp vec3 vTex; out mediump vec4 vLight; out mediump vec3 vSky;
#ifdef BLOOM
uniform vec3 uGrass[5], uAirs[8]; uniform vec2 uMist[8], uFar;${BLOOM_AIR}
#endif
void main(){
  int i = gl_VertexID & 3; vec2 c = vec2(i==1||i==2 ? 1. : 0., i>1 ? 1. : 0.);
  float code = floor(aPlant.w); bool own = code>255.5; if(own) code -= 256.;
  float tone = floor(code/32.), kind = code - tone*32., r = fract(aPlant.w), a = r*6.283 + (gl_VertexID>3 ? 1.5708 : 0.);
  float loose = kind>19.5 ? 0. : .4;                                     // torches and rails stand exactly in the middle
  vec3 foot = aPlant.xyz + vec3(.5 + (fract(r*7.)-.5)*loose, 0, .5 + (fract(r*13.)-.5)*loose) + uOff;
  // every plant keeps its size and has its own distance at which it goes, so meadows thin out instead of shrinking
  float far = length(foot), keep = own ? max(64., uNear*2.) : uNear*(.55 + .45*fract(r*23.7)), size = (.92 + .25*r)*(1. - smoothstep(keep*.94, keep, far));
  bool rail = kind>20.5, pad = kind==16. || rail, hang = kind==17. || kind==18.;       // pads and rails lie flat, vines hang from above
  if(hang || rail) size /= .92 + .25*r; if(pad && gl_VertexID>3) size = 0.;
  vec2 g = foot.xz + uCam.xz; float wind = sin(uTime*1.9 + g.x*.55 + g.y*.35)*.07 + sin(uTime*3.7 + g.y)*.02;
  float high = kind==7. || kind==19. ? uTall : 1.;                       // packs have grass and purple flowers two blocks tall
  if(hang || kind==20.) wind = 0.;
  vec3 rel = pad ? foot + vec3((c.x-.5)*size, rail ? .03 : -.09, (c.y-.5)*size*(r>.5 || rail ? 1. : -1.)) : foot + vec3(cos(a)*(c.x-.5)*size + wind*c.y*high, c.y*size*high, sin(a)*(c.x-.5)*size);
  vTex = vec3(c.x, c.y*high*.5, kind); if(kind==22.) vTex = vec3(c.y, c.x*.5, 21.);
  vec3 s = (uShade*vec4(foot + vec3(0,.3,0), 1.)).xyz; vec2 n = s.xy*uClose.xy + uClose.zw, m = abs(n - .5); bool near = max(m.x, m.y) < .49;
  float sunny = texture(uMap, vec4(near ? n : s.xy, near ? 0. : 1., s.z));
  float hue = sin(g.x*.043 + 1.7*sin(g.y*.031))*sin(g.y*.039 + 1.3*sin(g.x*.027));
  float q = far*uReach; q *= q;
  vLight = vec4((uAmbient + uSunlight*sunny)*mix(.74,1.12,c.y)*(1. + hue*vec3(.13,.04,-.08)), exp2(-q*(q*5.5 + uHaze)));
  float behind = max(0., dot(foot.xz/far, uSun.xz)/length(uSun.xz)); vLight.rgb *= 1. + .30*behind*behind*sunny*c.y;
  if(kind<7.5 || kind==13.) vLight.rgb *= uTones[int(tone)];
  if(hang) vLight.rgb *= .82; if(pad) vLight.rgb *= 1./mix(.74, 1.12, c.y);
#ifdef CINE
  ivec3 cell = ivec3(floor(aPlant.xyz + vec3(uBase.x + .5, .5, uBase.y + .5))); vec2 l9 = vec2(0., 1.); if(cell.y<64){ cell.xz = ((cell.xz % uWrap) + uWrap) % uWrap; vec4 v = texelFetch(uLevels, cell, 0); if(v.a<.5) l9 = v.rg; }
  vec3 t9 = (1. + hue*vec3(.13,.04,-.08))*(kind<7.5 || kind==13. ? uTones[int(tone)] : vec3(1)); vLight.rgb = (uAmbient*1.05*skyLight(l9.y) + uSunlight*sunny*min(1., l9.y*3.)*.60*(1. + .7*behind*behind*c.y) + lampLight(l9.x)*.8)*t9*t9*(pad ? 1.2 : mix(.42, 1.12, c.y))*(hang ? .7 : 1.);
#endif
  vSky = sky(foot/far);
#ifdef BLOOM
  bool leafy = kind<7.5 || kind==13. || pad && !rail; vec3 l2 = leafy ? mix(uGrass[0], uGrass[1], c.y)*mix(uTones[int(tone)], vec3(1), .7) : uGrass[3]; l2 *= (1. + hue*vec3(.05,.02,-.03))*mix(uGrass[leafy ? 2 : 4], vec3(1), sunny)*(hang ? .82 : 1.);
  vLight.rgb = mix(vLight.rgb, l2, uBloom); float k0 = vLight.a, k1 = mistOf(uMist[4], q*uFar.x), k2 = k0*k1;                           // both kinds of haze in one
  vSky = (vSky*(1. - k0) + airOf(4, uAirs[4], foot/far, far)*mix(uVeil, vec3(1), sunny)*(k0 - k2))/max(1e-4, 1. - k2); vLight.a = k2;
#endif
  gl_Position = size < .02 ? vec4(2,2,2,1) : uVP*vec4(rel, 1.);
}`;
const PLANT_FS = `
precision mediump float; precision mediump sampler2DArray;
in highp vec3 vTex; in vec4 vLight; in vec3 vSky; uniform sampler2DArray uPlants; uniform highp vec2 uLeaf; uniform float uAlpha; out vec4 color;${FILM}
void main(){
  highp vec2 t = vTex.xy*uLeaf, w = fwidth(t), s = floor(t + .5); t = s + clamp((t-s)/min(w, vec2(1)), -.5, .5);
  vec4 c = texture(uPlants, vec3(t/uLeaf, vTex.z)); if(c.a < .5) discard;
  float own = (abs(vTex.z - 17.5) < .6 || abs(vTex.z - 20.) < .1) && c.r > c.g*.97 ? 1. : 0.;                       // berries and torches light themselves
#ifdef CINE
  color = vec4(mix(vSky, film(c.rgb*c.rgb*mix(vLight.rgb, vec3(1.7), own)), vLight.a), uAlpha);
#else
  color = vec4(mix(vSky, c.rgb*mix(vLight.rgb, vec3(1.3), own)*mix(1., mix(.66, 1., smoothstep(.5,.97,c.a)), clamp(1.8-3.*max(w.x,w.y), 0., 1.)), vLight.a), uAlpha);
#endif
}`;
const CLOUD_VS = SHARED + `
layout(location=0) in uvec4 aPos; layout(location=1) in vec4 aEdge; uniform vec3 uOff; uniform mediump float uClear; out mediump vec3 vColor; out highp vec4 vEdge;
 out mediump float vRim; out highp vec3 vSun;
const vec3 TONE[6] = vec3[6](vec3(.72,.92,1),vec3(.93,.985,1),vec3(.66,.89,.995),vec3(1),vec3(.75,.93,1),vec3(.88,.97,1));
void main(){
  vec3 rel = vec3(aPos.xyz)*vec3(${'CELL'}.,4.,${'CELL'}.) + uOff; float d = length(rel);
  float fade = smoothstep(90., 235., length(rel.xz));
#ifdef BLOOM
  fade = max(fade, uBloom);
#endif
#ifdef CINE
  const vec3 PUFF[6] = vec3[6](vec3(.80,.93,.91),vec3(1.,1.,.93),vec3(.66,.86,.86),vec3(1.,1.,.96),vec3(.78,.92,.91),vec3(.97,1.,.92)); vEdge = aEdge; vRim = 0.; vec3 dir = rel/d, air = sky(dir); vColor = mix(PUFF[int(aPos.w)]*mix(vec3(1), vec3(1.04,.74,.62), uLow*(1. - uDark))*mix(vec3(.50,.55,.57), vec3(1), uClear)*mix(vec3(1), vec3(.10,.15,.21), uDark), air, .10 + .90*fade);
#else
  vEdge = aEdge; vRim = (1. - fade)*(.35 + .65*uClear);
  vec3 dir = rel/d, air = sky(dir); vColor = mix(mix(TONE[int(aPos.w)]*mix(vec3(.52,.55,.60), vec3(1), uClear), air*(1.07 - .22*float(aPos.w==2u)) + vec3(.05,.01,.02), uLow*.88), air, .16 + .84*fade);
#endif
  vSun = vec3(dot(dir, normalize(vec3(uDisc.z, 0., -uDisc.x))), dot(dir, cross(uDisc, normalize(vec3(uDisc.z, 0., -uDisc.x)))), dot(dir, uDisc));
  gl_Position = uVP*vec4(rel, 1.);
}`;
const CLOUD_FS = `precision mediump float; in vec3 vColor; in highp vec4 vEdge; in float vRim; in highp vec3 vSun; uniform highp float uLow; out vec4 color;
#ifdef BLOOM
uniform highp float uBloom;
#else
const float uBloom = 0.;
#endif
void main(){ if(uLow>.4 && vSun.z>0. && max(abs(vSun.x),abs(vSun.y))<(mix(.055,.15,uLow) + .0275*uLow*uBloom)*vSun.z) discard;             // the low sun stays whole
  highp vec4 w = fwidth(vEdge) + 1e-4; vec4 l = clamp((.05 - vEdge)/w + .5, 0., 1.); color = vec4(vColor + max(max(l.x,l.y),max(l.z,l.w))*vRim*mix(vec3(.16,.09,.03), vec3(.07,.05,.03), uLow), 1.); }`;
const SKY_VS = `
precision highp float; layout(location=0) in vec2 aPos; uniform vec4 uView; uniform mat3 uTurn; out vec3 vDir;
void main(){ vDir = uTurn*vec3((aPos + uView.zw)*uView.xy, -1.); gl_Position = vec4(aPos, 1., 1.); }`;
const SKY_FS = SHARED + `
in vec3 vDir; uniform mediump float uClear; out vec4 color;
#ifdef CINE${CINE_STARS}
#endif
void main(){
  vec3 d = normalize(vDir), r = normalize(vec3(uDisc.z, 0., -uDisc.x)); float a = dot(d, uDisc);
#ifdef BLOOM
  float below = clamp(.5 - d.y/(fwidth(d.y) + 1e-6), 0., 1.), late = uLow*uBloom; vec3 c = mix(plainSky(d), bloomSky(d, below), uBloom);
#else
  const float below = 0., late = 0.; vec3 c = sky(d);
#endif
#ifdef CINE
  if(uDark>.3 && uClear>.01) c += stars(d)*smoothstep(.3, .9, uDark)*uClear;
#endif
  if(a>.5 && uClear>.01){                                                // the sun: a square, larger and paler when it is low
    float m = max(abs(dot(d, r)), abs(dot(d, cross(uDisc, r))))/a, size = mix(.055, .15, uLow) + .0275*late, w = fwidth(m) + 1e-5;
#ifdef CINE
    if(uDark>.5) size = .058; c = mix(c, uDark>.5 ? vec3(.50,.70,.80) : vec3(1.,.985,.80), uClear*(uDark>.5 ? .55 : 1.)*min(1., .75*exp2(-max(0., m - size)*22.)));
#else
    c += (vec3(1.,.95,.45) - c)*(uLow - late)*.55*exp2(-max(0., m - size)*9.);
#endif
#ifdef CINE
    if(uDark>.5){ vec2 s9 = floor(vec2(dot(d, r), dot(d, cross(uDisc, r)))/a/size*4.); c = mix(c, vec3(.86,.94,.98)*(abs(s9.x - 1.)<.6 && abs(s9.y + .5)<1.1 || abs(s9.x + 2.)<1.1 && s9.y==2. || s9.x==-3. && s9.y==-2. ? .84 : 1.), uClear*clamp((size - m)/w + .5, 0., 1.)); } else
#endif
    c = mix(c, vec3(1.,1.,.90), uClear*clamp((size - m)/w + .5, 0., 1.)*mix(mix(.95, .88, uLow), mix(.965, .53, below), late)); }
  color = vec4(c, 1.); }`;
const SHAPE_VS = `
precision highp float; layout(location=0) in vec3 aPos; layout(location=1) in vec2 aTex; layout(location=2) in vec4 aColor;
uniform mat4 uVP; out highp vec2 vTex; out mediump vec4 vColor;
void main(){ vTex = aTex; vColor = aColor; gl_Position = uVP*vec4(aPos, 1.); }`;
const SHAPE_FS = `
precision mediump float; in highp vec2 vTex; in vec4 vColor; uniform sampler2D uPic; uniform int uKind; out vec4 color;
void main(){                                   // 0 plain, 1 round, 2 picture, 3 frame of a block face
  float a = 1.;
  if(uKind==1){ float r = length(vTex*2.-1.); a = 1. - smoothstep(1.-2.*fwidth(r), 1., r); }
  if(uKind==2){ color = texture(uPic, vTex); return; }
  if(uKind==3){ highp vec2 e = min(vTex, 1.-vTex); highp vec2 w = fwidth(vTex); highp vec2 k = max(vec2(.013), w*1.1);
    highp vec2 a1 = 1. - smoothstep(k, k+w, e), a2 = 1. - smoothstep(k*2., k*2.+w, e); float i = max(a1.x, a1.y), o = max(a2.x, a2.y);
    color = vec4(vColor.rgb*i, 1.)*max(i*.9, o*.3); return; }
  color = vec4(vColor.rgb, 1.)*(vColor.a*a);
}`;
/* AR: the camera picture behind everything, and the table on which only shadows show */
const ROOM_VS = `precision highp float; layout(location=0) in vec2 aPos; uniform vec2 uCut; out highp vec2 vTex; void main(){ vTex = vec2(.5) + aPos*uCut*vec2(.5,-.5); gl_Position = vec4(aPos, 1., 1.); }`;
const ROOM_FS = `precision mediump float; in highp vec2 vTex; uniform sampler2D uPic; out vec4 color; void main(){ color = vec4(texture(uPic, vTex).rgb, 1.); }`;
/* In Cardboard the camera sees less than the lenses show. Its picture hangs in front of both eyes at its true size, moved so that the table seems as far away as it is, and beyond
   its edges there is only a dim glow of it. uView: how far the lenses see and where this eye is; uCam: how far the camera sees. */
const ROOM2_VS = `precision highp float; layout(location=0) in vec2 aPos; uniform vec3 uView; out highp vec2 vAt; void main(){ vAt = aPos*uView.xy - vec2(uView.z, 0.); gl_Position = vec4(aPos, 1., 1.); }`;
const ROOM2_FS = `precision highp float; in highp vec2 vAt; uniform vec2 uCam; uniform sampler2D uPic; out vec4 color; void main(){ vec2 p = vAt/uCam, q = clamp(p, -.985, .985), o = abs(p) - 1.; float far = length(max(o*uCam, 0.)), in2 = smoothstep(.0, -.035, max(o.x, o.y));
  vec3 c = texture(uPic, vec2(.5) + q*vec2(.5,-.5)).rgb, dim = c*.30*exp(-far*3.2); color = vec4(mix(dim, c, in2), 1.); }`;
const TABLE_VS = SHARED + `
uniform vec3 uOff; uniform mat4 uShade; uniform vec2 uFine; out highp vec2 vAt; out highp vec3 vShade; out mediump vec3 vSky; out highp vec3 vRel;
void main(){ vec2 c = vec2(gl_VertexID==1||gl_VertexID==2 ? 1. : 0., gl_VertexID>1 ? 1. : 0.); vAt = (c*2. - 1.)*UNSEEN; vec3 rel = vec3(vAt.y + 8., 0., vAt.x + 8.) + uOff; vAt = vAt.yx;
  vShade = (uShade*vec4(rel + vec3(0,uFine.y,0), 1.)).xyz; vRel = rel; vSky = sky(normalize(rel)); gl_Position = uVP*vec4(rel, 1.); }`;
const TABLE_FS = `
precision highp float; precision highp sampler2DArrayShadow;
in vec2 vAt; in vec3 vShade, vRel; in mediump vec3 vSky; uniform sampler2DArrayShadow uMap; uniform vec4 uClose; uniform vec3 uFloor; uniform float uSpread, uSeam, uHalf; out vec4 color;
void main(){
  float d = length(max(abs(vAt) - uHalf, 0.)), dark = 0., spread = uSpread*(1. + d*.12), turn = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233)))*43758.5453)*6.2832;
  for(int i=0;i<12;i++){                                                // a soft edge, softer farther from the canvas, as from a window or a lamp
    float a = turn + float(i)*2.39996, r = sqrt((float(i)+.5)/12.)*spread; vec2 s = vShade.xy + vec2(cos(a), sin(a))*r, n = s*uClose.xy + uClose.zw, m = abs(n - .5); bool near = max(m.x, m.y) < .49;
    dark += 1. - texture(uMap, vec4(near ? n : s, near ? 0. : 1., vShade.z)); }
  dark = dark/12.*.44*(1. - smoothstep(22., 46., d)); dark = 1. - (1. - dark)*(1. - uSeam*exp(-d*1.1));          // and the dim seam where it touches the table
  color = uFloor.x<0. ? vec4(0., 0., 0., dark) : vec4(mix(uFloor*(1. - dark), vSky, smoothstep(24., 118., length(vAt))), 1.);
}`;
const LENS_VS = `precision highp float; layout(location=0) in vec2 aPos; layout(location=1) in vec3 aSrc; uniform mat3 uWarp; out highp vec3 vTex;          // aSrc: which place of the eye's picture belongs here, how bright, and 2 more for the right eye
void main(){ float e = floor(aSrc.z*.5); vec3 h = uWarp*vec3(aSrc.xy, 1.); vec2 s = clamp(h.xy/h.z, -.999, .999); vTex = vec3(s.x*.25 + .25 + e*.5, s.y*.5 + .5, aSrc.z - 2.*e); gl_Position = vec4(aPos, 0., 1.); }`;
const LENS_FS = `precision mediump float; in highp vec3 vTex; uniform sampler2D uPic; out vec4 color; void main(){ color = vec4(texture(uPic, vTex.xy).rgb*vTex.z, 1.); }`;
/* What belongs to the head and not to the world (the dot, the strip with the blocks) goes on last, straight onto the screen and bent the same way: it stays put while the picture is turned on, and it is sharper.
   uEye: half the view as tangents, how far this eye sits beside the middle of the head, its side of the screen */
const VISOR_VS = `precision highp float; layout(location=0) in vec3 aPos; layout(location=1) in vec2 aTex; layout(location=2) in vec4 aColor; uniform vec4 uEye; out highp vec2 vTex; out mediump vec4 vColor;
void main(){ vTex = aTex; vColor = aColor; vec2 s = vec2(aPos.x - uEye.z, aPos.y)/(uEye.xy*max(-aPos.z, 1e-3)); float rho = length(s), r = min(rho*1.22, 1.); for(int i=0;i<6;i++){ float q = r*r; r -= (r*(1.+q*(.22+.12*q)) - 1.22*rho)/(1.+q*(.66+.6*q)); }
  s *= rho>1e-4 ? r/rho : 1.22; gl_Position = vec4((s.x + uEye.w)*.5, s.y, 0., 1.); }`;

const CELL = 11, SKY_N = 40, SKY_SPAN = CELL*SKY_N;            // clouds: a pattern of 40 x 40 cells that repeats

const program = (vs, fs, defs='') => endProgram(startProgram(vs, fs, defs, true));
function startProgram(vs, fs, defs, now){                  // now: say at once what is wrong with it. Otherwise the browser may take its time
  const p = gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const s = gl.createShader(type);
    gl.shaderSource(s, '#version 300 es\n'+(type===gl.VERTEX_SHADER && G.multi && src.includes('uAt[') ? '#extension GL_ANGLE_multi_draw : require\n#define MANY\n' : '')+defs+src.replaceAll('CELL.',CELL+'.')); gl.compileShader(s); gl.attachShader(p, s);
    if(now && !gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
  }
  gl.linkProgram(p); return p;
}
function endProgram(p){
  if(!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  const u = {p};
  for(let i=0, n=gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS)||0; i<n; i++){ const name = gl.getActiveUniform(p,i).name; u[name] = gl.getUniformLocation(p, name); }
  gl.useProgram(p);
  if(u.uTex) gl.uniform1i(u.uTex, 0); if(u.uMore) gl.uniform1i(u.uMore, 8); if(u.uInfo) gl.uniform1i(u.uInfo, 9); if(u.uReels) gl.uniform1i(u.uReels, 11);
  if(u.uMap) gl.uniform1i(u.uMap, 1); if(u.uSkin) gl.uniform1i(u.uSkin, 5); if(u.uBones) gl.uniform1i(u.uBones, 10);
  if(u.uPic) gl.uniform1i(u.uPic, 2);
  if(u.uPlants) gl.uniform1i(u.uPlants, 3);
  if(u.uWater) gl.uniform1i(u.uWater, 4); if(u.uWaves) gl.uniform1i(u.uWaves, 12); if(u.uSilh) gl.uniform1i(u.uSilh, 13); if(u.uLevels) gl.uniform1i(u.uLevels, 6);
  return u;
}
// every rectangle in the game shares one index list
function quadIndex(n, Type){
  const a = new Type(n*6);
  for(let i=0,o=0,v=0;i<n;i++,v+=4){ a[o++]=v; a[o++]=v+1; a[o++]=v+2; a[o++]=v; a[o++]=v+2; a[o++]=v+3; }
  const b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, a, gl.STATIC_DRAW);
  return b;
}
function mesh(data, usage, stride, layout, index=G.quads){
  const m = {vao:gl.createVertexArray(), vbo:gl.createBuffer()};
  gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
  if(data) gl.bufferData(gl.ARRAY_BUFFER, data, usage);
  layout.forEach(([size,type,offset,mode],i) => {
    gl.enableVertexAttribArray(i);
    if(mode==='int') gl.vertexAttribIPointer(i,size,type,stride,offset); else gl.vertexAttribPointer(i,size,type,mode==='unit',stride,offset);
    if(mode==='each') gl.vertexAttribDivisor(i,1);
  });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bindVertexArray(null);
  return m;
}
/* ---- one large store for the land ----
   All chunks lie side by side in one buffer, everything made of boxes in a second, all distant tiles in a third. A piece of it (slot) belongs to one of them: at which quad it begins, how many there is
   room for, and how many are in it. New land first goes into a buffer of its own and is copied over by the graphics chip, so that nobody waits for anybody */
function storeOf(bytes, layout, size){ const s = {bytes, layout, size, free:[[0,size]]}; openLand(s); return s; }
function openLand(s){
  if(!G.longQuads || G.longest<s.size){ G.longest = s.size; G.longQuads = quadIndex(s.size, Uint32Array); for(const o of [G.land,G.bits,G.tiles]) if(o && o.vao){ gl.bindVertexArray(o.vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.longQuads); gl.bindVertexArray(null); } }
  const m = mesh(null, 0, s.bytes/4, s.layout, G.longQuads); s.vao = m.vao; s.vbo = m.vbo; gl.bindBuffer(gl.ARRAY_BUFFER, s.vbo); gl.bufferData(gl.ARRAY_BUFFER, s.size*s.bytes, gl.STATIC_DRAW);
}
function growStore(s, n){
  const old = s.vbo, was = s.size; gl.deleteVertexArray(s.vao); s.vao = null; s.size = was+Math.max(n,was>>1); openLand(s); gl.bindBuffer(gl.COPY_READ_BUFFER, old); gl.bindBuffer(gl.COPY_WRITE_BUFFER, s.vbo); gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, 0, was*s.bytes); gl.deleteBuffer(old); giveBack(s, {at:was, n:s.size-was});
}
function giveBack(s, slot){ const f = s.free; let i = 0; while(i<f.length && f[i][0]<slot.at) i++; f.splice(i,0,[slot.at,slot.n]); if(i+1<f.length && f[i][0]+f[i][1]===f[i+1][0]){ f[i][1] += f[i+1][1]; f.splice(i+1,1); } if(i && f[i-1][0]+f[i-1][1]===f[i][0]){ f[i-1][1] += f[i][1]; f.splice(i,1); } }
function store(s, slot, data, n){                                          // puts n quads there; back comes where they lie now, or null for none
  if(slot && (slot.n<n || slot.n>n*2+400)){ giveBack(s,slot); slot = null; } if(!n){ if(slot) giveBack(s,slot); return null; }
  if(!slot){ const room = n+(n>>4)+4; let k = s.free.findIndex(f => f[1]>=room); if(k<0){ growStore(s,room); k = s.free.findIndex(f => f[1]>=room); } const f = s.free[k]; slot = {at:f[0], n:room, used:0}; f[0] += room; f[1] -= room; if(!f[1]) s.free.splice(k,1); }
  slot.used = n; if(!G.ferry) G.ferry = gl.createBuffer(); gl.bindBuffer(gl.COPY_READ_BUFFER, G.ferry); gl.bufferData(gl.COPY_READ_BUFFER, data, gl.STREAM_DRAW, 0, n*s.bytes); gl.bindBuffer(gl.COPY_WRITE_BUFFER, s.vbo); gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, slot.at*s.bytes, n*s.bytes); return slot;
}

const FAR_LAYOUT = () => [[4,gl.UNSIGNED_BYTE,0,'int'],[4,gl.UNSIGNED_BYTE,4,'int']];
const BLOCK_LAYOUT = () => [[4,gl.UNSIGNED_BYTE,0,'int'],[4,gl.UNSIGNED_BYTE,4,'unit'],[4,gl.UNSIGNED_BYTE,8,'int']];
/* the pictures in use: the game's own, or those of a texture pack */
const OWN = Object.assign(paintTextures(), {skins:paintSkins()});
OWN.more = paintMore(KINDS.pics);
OWN.tones = [[1,1,1],[1.16,1.06,.92],[.78,1,.62],[.80,.95,1.12],[1.28,1.03,.80],[.92,1,.96],[1.06,1.04,.80],[.86,.86,.62]];     // meadow, grove, jungle, cold, dry, cliffs, birches, swamp
let art = OWN;
function showArt(a){
  art = a;
  const upload3 = (unit, name, {data}, w, h, wrap, mag) => {
    gl.activeTexture(gl.TEXTURE0+unit); if(G[name]) gl.deleteTexture(G[name]); gl.bindTexture(gl.TEXTURE_2D_ARRAY, G[name] = gl.createTexture());
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, w, h, data.length/(w*h*4), 0, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,mag],[gl.TEXTURE_WRAP_S,wrap],[gl.TEXTURE_WRAP_T,wrap]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
  };
  upload3(0, 'tex', a.blocks, a.blocks.size, a.blocks.size, gl.REPEAT, G.block===G.plain ? gl.NEAREST : gl.LINEAR);
  upload3(8, 'moreTex', a.more, a.more.size, a.more.size, gl.REPEAT, G.block===G.plain ? gl.NEAREST : gl.LINEAR); G.info = null; showFilm(a);
  upload3(3, 'plantTex', a.plants, a.plants.size, a.plants.size*2, gl.CLAMP_TO_EDGE, gl.LINEAR);
  leafSteps(a.plants);
  upload3(4, 'waterTex', a.water, a.water.size, a.water.size, gl.REPEAT, a.water.crisp ? gl.NEAREST : gl.LINEAR);
  uploadSkins(a.skins); hudText = bag.paint = '';
}
// Smaller copies of see-through pictures normally lose their thin parts, so far grass would turn sparse.
// Here every copy is corrected until it covers as much as the original.
function leafSteps({data, size}){
  let w = size, h = size*2, px = Float32Array.from(data); const n = data.length/(w*h*4), cover = [];
  for(let l=0;l<n;l++){ let k=0; for(let i=l*w*h*4+3;i<(l+1)*w*h*4;i+=4) if(px[i]>127) k++; cover.push(k/(w*h)); }
  gl.activeTexture(gl.TEXTURE3);
  for(let level=1; w>1; level++){
    const W = w>>1, HH = h>>1, out = new Float32Array(W*HH*4*n), bytes = new Uint8Array(out.length);
    for(let l=0;l<n;l++){
      for(let y=0;y<HH;y++) for(let x=0;x<W;x++){
        const o = ((l*HH+y)*W+x)*4; let a=0, c=[0,0,0], d=[0,0,0];
        for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]]){ const p = ((l*h+y*2+j)*w+x*2+i)*4, q = px[p+3]; a += q; for(let k=0;k<3;k++){ c[k] += px[p+k]*q; d[k] += px[p+k]; } }
        for(let k=0;k<3;k++) out[o+k] = a>0 ? c[k]/a : d[k]/4; out[o+3] = a/4;
      }
      const from = l*W*HH*4, to = from+W*HH*4, alphas = []; for(let i=from+3;i<to;i+=4) alphas.push(out[i]); alphas.sort((a,b)=>b-a);
      const cut = alphas[Math.min(alphas.length-1, Math.max(0, Math.round(cover[l]*W*HH)-1))], gain = cover[l]>0 && cut>1 ? Math.max(1, 134/cut) : 1;
      for(let i=from;i<to;i+=4){ bytes[i]=out[i]; bytes[i+1]=out[i+1]; bytes[i+2]=out[i+2]; bytes[i+3]=Math.min(255,out[i+3]*gain); }
    }
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, level, 0,0,0, W,HH,n, gl.RGBA, gl.UNSIGNED_BYTE, bytes); w = W; h = HH; px = out;
  }
}
// the game's water drifts; a pack's water plays its own pictures in order
function waterMoment(now){
  const w = art.water;
  return w.order.length>1 ? [0, 0, w.order[Math.floor(now/w.beat)%w.order.length]] : [now*.011*8/w.grid%1, now*.006*8/w.grid%1, w.order[0]];
}
function initGL(){
  gl = gl || canvas.getContext('webgl2', {alpha:false, antialias:true, stencil:false, powerPreference:'high-performance'});
  if(!gl) return false;
  G = {}; G.multi = gl.getExtension('WEBGL_multi_draw');
  const fine = '#define FINE\n';
  G.fine = program(BLOCK_VS, BLOCK_FS, fine); G.plain = program(BLOCK_VS, BLOCK_FS); G.block = G.fine; G.water = program(BLOCK_VS, WATER_FS, '#define WET\n'); G.depth = program(DEPTH_VS, DEPTH_FS); G.cutout = program(CUT_VS, CUT_FS);
  G.far = program(FAR_VS, FAR_FS); G.farWater = program(FAR_VS, WATER_FS, '#define WET\n');
  G.plant = program(PLANT_VS, PLANT_FS); G.cloud = program(CLOUD_VS, CLOUD_FS); G.sky = program(SKY_VS, SKY_FS);
  G.shape = program(SHAPE_VS, SHAPE_FS); G.lens = program(LENS_VS, LENS_FS); G.visor = program(VISOR_VS, SHAPE_FS); G.room = program(ROOM_VS, ROOM_FS); G.room2 = program(ROOM2_VS, ROOM2_FS); G.table = program(TABLE_VS.replace('UNSEEN','120.'), TABLE_FS);
  for(const [n,d] of [['holes','#define HOLES\n'],['holesFine','#define HOLES\n#define FINE\n'],['glass','#define GLASS\n#define FINE\n']]) G[n] = program(BLOCK_VS, BLOCK_FS, d);
  G.quads = quadIndex(16384, Uint16Array); G.land = storeOf(48, BLOCK_LAYOUT(), 60000); G.bits = storeOf(80, [...BLOCK_LAYOUT(),[4,gl.UNSIGNED_BYTE,12,'int'],[4,gl.UNSIGNED_BYTE,16,'int']], 24000); G.tiles = storeOf(32, FAR_LAYOUT(), 200000); gl.vertexAttribI4ui(3,0,0,0,0); gl.vertexAttribI4ui(4,0,0,0,0);
  G.recipes = {fine:[BLOCK_VS, BLOCK_FS, fine], plain:[BLOCK_VS, BLOCK_FS], holes:[BLOCK_VS, BLOCK_FS, '#define HOLES\n'], holesFine:[BLOCK_VS, BLOCK_FS, '#define HOLES\n#define FINE\n'], glass:[BLOCK_VS, BLOCK_FS, '#define GLASS\n#define FINE\n'], water:[BLOCK_VS, WATER_FS, '#define WET\n'], far:[FAR_VS, FAR_FS], farWater:[FAR_VS, WATER_FS, '#define WET\n#define WIDE\n'], plant:[PLANT_VS, PLANT_FS], cloud:[CLOUD_VS, CLOUD_FS], sky:[SKY_VS, SKY_FS], pig:[PIG_VS, PIG_FS], cube:[CUBE_VS, PIG_FS], beast:[BEAST_VS, PIG_FS], word:[WORD_VS, PIG_FS]}; G.every = {...G.recipes}; G.pot = Object.fromEntries(Object.keys(G.recipes).map(n => [n,{tries:0}])); G.wait = 40;

  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); showArt(art);

  const F = gl.FLOAT, B = gl.UNSIGNED_BYTE;
  G.full = mesh(new Float32Array([-1,-1,3,-1,-1,3,-1,3]), gl.STATIC_DRAW, 8, [[2,F,0]]);
  G.clouds = mesh(null, 0, 8, [[4,B,0,'int'],[4,B,4]]); buildClouds();
  G.plants = mesh(null, 0, 16, [[4,F,0,'each']]); G.plantCount = 0; G.beds = [];
  G.shapes = mesh(new Float32Array(9*4*64), gl.DYNAMIC_DRAW, 36, [[3,F,0],[2,F,12],[4,F,20]]);
  G.foam = mesh(foam.data, gl.DYNAMIC_DRAW, 36, [[3,F,0],[2,F,12],[4,F,20]]); G.petals = mesh(petals.data, gl.DYNAMIC_DRAW, 36, [[3,F,0],[2,F,12],[4,F,20]]);
  G.vignette = mesh(vignetteShape(), gl.STATIC_DRAW, 36, [[3,F,0],[2,F,12],[4,F,20]]);
  G.lensMesh = lensShape(); initPigs();
  gl.activeTexture(gl.TEXTURE2); G.hud = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, G.camera = gl.createTexture()); for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  shadow.size = -1; plantsDirty = true; hudText = bag.paint = '';
  return true;
}
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
canvas.addEventListener('webglcontextrestored', () => { for(const c of [...chunks.values(),...tiles.values()]) c.vao = c.slot = null, c.part = null; clearChunks(); eyes = shadow.tex = shadow.fb = null; G = {}; lost = false; initGL(); van.on = cine.on = false; box.tex = null; chooseLook(van.want, true); resize(); });

/* clouds: flat white boxes, some with a smaller box on top */
function buildClouds(){
  const N = SKY_N, v = new Uint8Array(N*N), out = [];
  const wave = (x,z) => { let s=0; for(const [f,a] of [[3,1],[7,.55],[13,.3]]) s += a*Math.sin(f*x/N*6.2832+a*9)*Math.sin(f*z/N*6.2832+f) + a*.6*Math.sin((f*x+(f-1)*z)/N*6.2832+f*2); return s; };
  for(let z=0;z<N;z++) for(let x=0;x<N;x++){ const w = wave(x,z); v[x+z*N] = w>1.42?2:w>.78?1:0; }
  const at = (x,z) => v[(x+N)%N+(z+N)%N*N];
  // corners a b c d, and whether the edges ab, bc, cd, da are outer ones; each corner stores its distance to all four
  const quad = (f,c,e) => c.forEach((p,i)=>out.push(p[0],p[1],p[2],f, ...[[0,0,1,1],[1,0,0,1],[1,1,0,0],[0,1,1,0]].map((d,n)=>e[n]?d[i]:9)));
  for(let l=0;l<2;l++){
    const y0=l, y1=l+1, on=(x,z)=>at(x,z)>l, lid=(x,z)=>!(l===0&&at(x,z)>1);
    for(let z=0;z<N;z++) for(let x=0;x<N;x++){
      if(!on(x,z)) continue;
      if(!(l===0&&at(x,z)>1)) quad(3,[[x,y1,z],[x,y1,z+1],[x+1,y1,z+1],[x+1,y1,z]],[!on(x-1,z),!on(x,z+1),!on(x+1,z),!on(x,z-1)]);
      if(l===0) quad(2,[[x,y0,z],[x+1,y0,z],[x+1,y0,z+1],[x,y0,z+1]],[!on(x,z-1),!on(x+1,z),!on(x,z+1),!on(x-1,z)]);
      if(!on(x-1,z)) quad(0,[[x,y0,z],[x,y0,z+1],[x,y1,z+1],[x,y1,z]],[l===0,!on(x,z+1),lid(x,z),!on(x,z-1)]);
      if(!on(x+1,z)) quad(1,[[x+1,y0,z],[x+1,y1,z],[x+1,y1,z+1],[x+1,y0,z+1]],[!on(x,z-1),lid(x,z),!on(x,z+1),l===0]);
      if(!on(x,z-1)) quad(4,[[x,y0,z],[x,y1,z],[x+1,y1,z],[x+1,y0,z]],[!on(x-1,z),lid(x,z),!on(x+1,z),l===0]);
      if(!on(x,z+1)) quad(5,[[x,y0,z+1],[x+1,y0,z+1],[x+1,y1,z+1],[x,y1,z+1]],[l===0,!on(x+1,z),lid(x,z),!on(x-1,z)]);
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, G.clouds.vbo); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(out), gl.STATIC_DRAW);
  G.cloudQuads = out.length/32;
}
/* darker corners on the flat screen: only the outer ring is drawn, so the middle costs nothing */
function vignetteShape(){
  const out = [], n = 48, at = (a,edge) => { const x=Math.cos(a), y=Math.sin(a), k = edge ? 1/Math.max(Math.abs(x),Math.abs(y)) : .74;
    return [x*k,y*k,0, 0,0, .0,.05,.10, edge ? .40*Math.max(0,k-.9)+.03 : 0]; };
  for(let i=0;i<n;i++){ const a=i/n*2*Math.PI, b=(i+1)/n*2*Math.PI; out.push(...at(a,0),...at(a,1),...at(b,1),...at(b,0)); }
  return new Float32Array(out);
}
/* Cardboard lenses: a grid bent once at start-up, so each pixel is a single plain read */
function lensShape(){
  const v = [], idx = [], line = [-1]; for(let i=0;i<=22;i++) line.push(-.94+i*1.88/22); line.push(1);
  const N = line.length;
  for(let eye=0;eye<2;eye++) for(const y of line) for(const x of line){
    const rho = Math.hypot(x,y); let r = rho;
    for(let i=0;i<12;i++) r -= (r*(1+.22*r*r+.12*r**4)-1.22*rho)/(1+.66*r*r+.6*r**4);
    const k = rho ? r/rho : 1, edge = Math.max(Math.abs(x),Math.abs(y));
    v.push((x*k+(eye?1:-1))/2, y*k, x, y, (edge===1?0:1)+2*eye);
  }
  for(let eye=0;eye<2;eye++) for(let j=0;j<N-1;j++) for(let i=0;i<N-1;i++){ const a=eye*N*N+j*N+i; idx.push(a,a+1,a+N+1,a,a+N+1,a+N); }
  const b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);
  const m = mesh(new Float32Array(v), gl.STATIC_DRAW, 20, [[2,gl.FLOAT,0],[3,gl.FLOAT,8]], b); m.count = idx.length;
  return m;
}

/* ---------- shadows: a fine map around the player and a wide one for the rest, both kept between frames ---------- */
const shadow = {size:-1, full:true, close:true, fresh:[], cx:0, cz:0, radius:0, nx:1e9, ny:1e9, m:new Float32Array(16), turn:new Float32Array(9), fine:new Float32Array(9)};
const CLOSE = 26;                                              // the fine map reaches this many blocks to each side
function setShadowSize(n){
  if(shadow.size===n) return;
  if(shadow.tex) gl.deleteTexture(shadow.tex);
  for(const f of shadow.fb||[]) gl.deleteFramebuffer(f);
  const size = n||1; shadow.size = n; shadow.full = true;
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, shadow.tex = gl.createTexture());
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT16, size, size, 2);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
  shadow.fb = [0,1].map(layer => {
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, shadow.tex, 0, layer);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);         // with shadows off these single pixels say "lit everywhere"
    return f;
  });
}
function updateShadow(){
  const s = shadow, n = s.size;
  if(!n) { s.fresh.length = 0; return; }
  const cx = room ? 0 : Math.floor(view.x/CS), cz = room ? 0 : Math.floor(view.z/CS), R = SUN_R, U = SUN_U, here = room ? new V3(4,12,5) : new V3(view.x,28,view.z);
  if(cx!==s.cx || cz!==s.cz || radius!==s.radius){ s.cx = cx; s.cz = cz; s.radius = radius; s.full = true; }
  const hx = here.dot(R), hy = here.dot(U);
  if(Math.abs(hx-s.nx)>5 || Math.abs(hy-s.ny)>5) s.close = true;
  if(!s.full && !s.close && !s.fresh.length) return;
  const snap = (v,half)=>Math.round(v/(2*half/n))*(2*half/n);
  if(s.full){
    const reach = radius*CS*.85+8, flat = Math.sqrt(1-SUN.y*SUN.y), mid = new V3((cx+.5)*CS, 28, (cz+.5)*CS);
    s.X = reach; s.Y = reach*SUN.y+36*flat+2; s.D = reach*flat+36*SUN.y+6; s.offset = 3.2*CLOSE/n+.015;
    s.x = snap(mid.dot(R),s.X); s.y = snap(mid.dot(U),s.Y); s.d = mid.dot(SUN);
  }
  if(s.full||s.close){ s.nx = snap(hx,CLOSE); s.ny = snap(hy,CLOSE); }
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.viewport(0,0,n,n);
  gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.8,3);
  const u = G.depth; gl.useProgram(u.p);
  const pass = (layer, t, X, Y, x0, y0, wipe) => {
    const cut = []; gl.useProgram(u.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, s.fb[layer]);
    if(wipe) gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(1,1,n-2,n-2);       // the rim stays empty, so land beyond the map counts as lit
    t[0]=R.x/X; t[1]=U.x/Y; t[2]=-SUN.x/s.D; t[3]=R.y/X; t[4]=U.y/Y; t[5]=-SUN.y/s.D; t[6]=R.z/X; t[7]=U.z/Y; t[8]=-SUN.z/s.D;
    gl.uniformMatrix3fv(u.uTurn, false, t);
    for(const c of wipe ? chunks.values() : s.fresh){          // new chunks are simply added to the map
      if(!c.vao || !c.solid && !c.bits) continue;
      const x = c.cx*CS, z = c.cz*CS, a = x*R.x+z*R.z-x0, b = x*U.x+z*U.z-y0;
      if(Math.abs(a+8*(R.x+R.z))>X+12 || Math.abs(b+8*(U.x+U.z)+28*U.y)>Y+34) continue;
      gl.uniform3f(u.uOff, a/X, b/Y, (s.d-x*SUN.x-z*SUN.z)/s.D);
      if(c.solid){ gl.bindVertexArray(G.land.vao); gl.drawElements(gl.TRIANGLES, c.solid*6, gl.UNSIGNED_INT, c.slot.at*24); } if(c.bits) cut.push([c,a/X,b/Y,(s.d-x*SUN.x-z*SUN.z)/s.D]);
    }
    if(cut.length){ const q = G.cutout; gl.useProgram(q.p); gl.uniformMatrix3fv(q.uTurn, false, t); gl.uniform2f(q.uGrid2, 1/art.more.grid, art.more.size); gl.bindVertexArray(G.bits.vao); for(const [c,...o] of cut){ const s = c.part[0]; gl.uniform3f(q.uOff, ...o); gl.drawElements(gl.TRIANGLES, s.used*6, gl.UNSIGNED_INT, s.at*24); } }
    gl.disable(gl.SCISSOR_TEST);
  };
  if(s.full || s.fresh.length) pass(1, s.turn, s.X, s.Y, s.x, s.y, s.full);
  pass(0, s.fine, CLOSE, CLOSE, s.nx, s.ny, s.full||s.close);
  gl.disable(gl.POLYGON_OFFSET_FILL);
  s.full = s.close = false; s.fresh.length = 0; stats.shadows++;
}

/* ---------- plants near the player, all in one draw ---------- (torches, rails and all kinds from 32 on are drawn with the blocks, see sprout() in the engine) */
let plantsDirty = true, plantReach = 40, plantOX = 0, plantOZ = 0;
// picture + 32 x tone (+ 256 when the player put it up) + a random part that belongs to the place
const plantCode = (kind, tone, x, z) => (kind&31)+tone*32+(kind>=E.OWN ? 256 : 0)+((x*7+z*13&31)+.5)/33;
function updatePlants(){
  if(!plantsDirty) return;
  plantsDirty = false;
  const pcx = Math.floor(view.x/CS), pcz = Math.floor(view.z/CS), n = Math.ceil(plantReach/CS), list = [], beds = []; plantOX = pcx*CS; plantOZ = pcz*CS;
  for(const c of chunks.values()){                             // wild ones as far as the quality allows; what the player put up is always there
    const a = c.cx-pcx, b = c.cz-pcz, m = Math.max(Math.abs(a),Math.abs(b)), wild = plantReach && m<=n, p = c.plants; if(p && p.length && (wild || m<6 || room)) beds.push({c, p, a, b, wild, way:m<2 ? -9 : Math.atan2(b,a)});
  }
  beds.sort((q,r) => q.way-r.way); G.beds = [];                // those that lie in the same direction lie together: so what is in view comes in one or two runs
  for(const {c,p,a,b,wild} of beds){ const from = list.length/4; let low = 1e9, high = -1e9;
    for(let i=0;i<p.length;i+=4){ const own = p[i+3]>=E.OWN, k = p[i+3]&8191; if(k===20 || k===21 || k===22 || k>31) continue; if(own||wild){ list.push(a*CS+p[i], p[i+1], b*CS+p[i+2], plantCode(p[i+3], c.tones ? c.tones[p[i]+1+18*(p[i+2]+1)] : 0, c.cx*CS+p[i], c.cz*CS+p[i+2])); low = Math.min(low,p[i+1]); high = Math.max(high,p[i+1]); } }
    const n = list.length/4-from; if(n) G.beds.push({x:a*CS-1, z:b*CS-1, low:low-1.5, high:high+3, from, n}); }
  G.plantCount = list.length/4;
  gl.bindBuffer(gl.ARRAY_BUFFER, G.plants.vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.DYNAMIC_DRAW);
}
function drawPlants(u){
  const runs = [], X = plantOX-view.x, Y = -view.y, Z = plantOZ-view.z, D = CS+2; let run = null;
  for(const b of G.beds){ const x = b.x+X, z = b.z+Z; if(!room && !inFrame(x,b.low+Y,z,x+D,b.high+Y,z+D)) continue; if(run && b.from-run.from-run.n<160) run.n = b.from+b.n-run.from; else runs.push(run = {from:b.from, n:b.n}); }
  gl.bindVertexArray(G.plants.vao); gl.bindBuffer(gl.ARRAY_BUFFER, G.plants.vbo); for(const r of runs){ gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,r.from*16); stats.quads += r.n*2; onScreens(u, () => { gl.drawElementsInstanced(gl.TRIANGLES, 12, gl.UNSIGNED_SHORT, 0, r.n); stats.draws++; }); }
}

/* ---------- the current: light streaks that drift down the rivers near the player ---------- */
const foam = {list:[], count:0, last:0, data:new Float32Array(9*4*150)};
function updateFoam(now){
  const f = foam, dt = Math.min(.1, now-f.last), still = world.type==='flat' || world.gen<4 || view.under===2; f.last = now; f.count = 0;
  if(still || !plantReach){ f.list.length = 0; return; }
  const top = (x,z) => blockAt(x,SEA-1,z)===WATER && !blockAt(x,SEA,z), reach = 44;
  for(let tries=0; tries<6 && f.list.length<150; tries++){                  // a few new ones per frame, anywhere around
    const a = Math.random()*6.283, r = Math.sqrt(Math.random())*reach, x = view.x+Math.cos(a)*r, z = view.z+Math.sin(a)*r; if(!top(Math.floor(x),Math.floor(z))) continue;
    const v = E.flow(x,z); if(v) f.list.push({x, z, v, age:0, life:3+Math.random()*4, long:.7+Math.random()*2, wide:Math.random()<.4 ? .125 : .0625, next:Math.random()*.4});
  }
  const out = f.data; let o = 0;
  f.list = f.list.filter(p => {
    p.age += dt; p.next -= dt; p.x += p.v[0]*dt; p.z += p.v[1]*dt; const dx = p.x-view.x, dz = p.z-view.z, d = Math.hypot(dx,dz);
    if(p.age>p.life || d>reach+6 || !top(Math.floor(p.x),Math.floor(p.z))) return false;
    if(p.next<0){ p.next = .4; const v = E.flow(p.x,p.z); if(!v) return false; p.v = v; }
    const m = Math.hypot(p.v[0],p.v[1])||1, ax = p.v[0]/m*p.long*.5, az = p.v[1]/m*p.long*.5, bx = -p.v[1]/m*p.wide*.5, bz = p.v[0]/m*p.wide*.5;
    const alpha = .78*Math.min(1,p.age*1.6,(p.life-p.age)*1.6)*Math.max(0,1-d/(reach+4)), y = SEA-.085-view.y;
    for(const [i,j] of [[-1,-1],[-1,1],[1,1],[1,-1]]){ out[o++]=dx+ax*i+bx*j; out[o++]=y; out[o++]=dz+az*i+bz*j; out[o++]=0; out[o++]=0; out[o++]=.88; out[o++]=.98; out[o++]=1; out[o++]=alpha; }
    f.count++; return true;
  });
}
function drawFoam(){
  if(!foam.count) return;
  const u = G.shape; gl.useProgram(u.p); gl.uniform1i(u.uKind, 0); gl.bindVertexArray(G.foam.vao); gl.bindBuffer(gl.ARRAY_BUFFER, G.foam.vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, foam.data, 0, foam.count*36);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE);
  onScreens(u, () => { gl.drawElements(gl.TRIANGLES, foam.count*6, gl.UNSIGNED_SHORT, 0); stats.draws++; });
  gl.enable(gl.CULL_FACE);
}

/* ---------- the frame ---------- */
let vr = false, playing = false, quality = 1, eyes = null;
// AR: what the renderer needs to know. target: where to draw (null: the page), w, h; lens: half the view as tangents, or shape: a projection made by the phone;
// cut: the part of the camera picture on screen, or null when the phone shows it by itself; light: how bright the room is; floor: colour without a camera
let room = null;
const view = {x:0, y:0, z:0, q:new Q(), under:false}, stats = {draws:0, quads:0, shadows:0};
const NEAR = .08, FAR = 760, EYE = .032;
const screens = [0,1,2].map(()=>({x:0,w:0,vp:new Float32Array(16),lens:new Float32Array(4)}));   // flat, left, right
// whether a box, measured from the head, can be in view (after cull)
const inFrame = (x, y, z, X, Y, Z) => { const p = planes; for(let i=0;i<16;i+=4) if(p[i]*(p[i]>0 ? X : x)+p[i+1]*(p[i+1]>0 ? Y : y)+p[i+2]*(p[i+2]>0 ? Z : z)+p[i+3]<-.1) return false; return true; };
const turn = new Float32Array(9), planes = new Float32Array(16), seen = [], seenFar = [];
function resize(){
  const s = Math.min(devicePixelRatio||1, 3)*(vr ? Math.max(.7, quality) : quality), [wide,high] = vr ? cardRoom() : [innerWidth,innerHeight];
  const w = Math.max(1,Math.round(wide*s)), h = Math.max(1,Math.round(high*s));
  if(canvas.width!==w || canvas.height!==h){ canvas.width = w; canvas.height = h; }
  if(!gl || lost) return;
  if(eyes) for(const k of ['fb','out']) if(eyes[k]) gl.deleteFramebuffer(eyes[k]);
  if(eyes){ gl.deleteTexture(eyes.tex); gl.deleteRenderbuffer(eyes.color); gl.deleteRenderbuffer(eyes.depth); eyes = null; }
  if(!vr) return;
  // both eyes share one target: smoothed edges (4 samples) cost phones far less than more pixels would
  const e = Math.min(devicePixelRatio||1, 3)*quality, W = Math.round(wide*e/2)*2, H2 = Math.round(high*e);
  const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  eyes = {w:W, h:H2, fb:gl.createFramebuffer(), out:gl.createFramebuffer(), tex:gl.createTexture(), color:gl.createRenderbuffer(), depth:gl.createRenderbuffer()};
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, eyes.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H2);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindRenderbuffer(gl.RENDERBUFFER, eyes.color); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, W, H2);
  gl.bindRenderbuffer(gl.RENDERBUFFER, eyes.depth); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, W, H2);
  gl.bindFramebuffer(gl.FRAMEBUFFER, eyes.out); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, eyes.tex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, eyes.fb);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, eyes.color);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, eyes.depth);
}
// projection x head rotation (x eye shift), for points measured from the player's head
function setScreen(s, x, w, h, fov, shift, aside){                        // aside: the middle of the picture moved, in halves of the screen
  const near = Math.max(NEAR, .06*(scene.per>1 ? scene.per : 0)), ty = Math.tan(fov/2*RAD), tx = ty*w/h, t = turn, m = s.vp, a = 1/tx, b = 1/ty, c = -(FAR+near)/(FAR-near), d = -2*FAR*near/(FAR-near);
  const X = aside ? -aside[0] : 0, Y = aside ? -aside[1] : 0; s.x = x; s.w = w; s.h = h; s.fine = ty/h*.7; s.lens[0] = tx; s.lens[1] = ty; s.lens[2] = X; s.lens[3] = Y;
  for(let i=0;i<3;i++){ m[i*4] = a*t[i*3]+X*t[i*3+2]; m[i*4+1] = b*t[i*3+1]+Y*t[i*3+2]; m[i*4+2] = c*t[i*3+2]; m[i*4+3] = -t[i*3+2]; }
  m[12] = -a*shift; m[13] = 0; m[14] = d; m[15] = 0;
}
function lookAround(){
  const {x,y,z,w} = view.q;                                    // turn: rows are the head's right, up and back
  turn[0]=1-2*(y*y+z*z); turn[3]=2*(x*y+z*w); turn[6]=2*(x*z-y*w);
  turn[1]=2*(x*y-z*w); turn[4]=1-2*(x*x+z*z); turn[7]=2*(y*z+x*w);
  turn[2]=2*(x*z+y*w); turn[5]=2*(y*z-x*w); turn[8]=1-2*(x*x+y*y);
  if(vr){ const w = eyes.w/2, e = EYE*scene.per; setScreen(screens[1],0,w,eyes.h,95,-e); setScreen(screens[2],w,w,eyes.h,95,e); }
  else if(room) setRoom(screens[0]);
  else if(titleShows()) setScreen(screens[0],0,canvas.width,canvas.height,title.fov,0,title.slide); else setScreen(screens[0],0,canvas.width,canvas.height,75,0);
}
function setRoom(s){
  const p = room.shape, a = p ? p[0] : 1/room.lens[0], b = p ? p[5] : 1/room.lens[1], x = p ? p[8] : 0, y = p ? p[9] : 0, t = turn, m = s.vp, near = .4, far = 900, c = -(far+near)/(far-near);
  s.x = 0; s.w = room.w; s.h = room.h; s.fine = 1/b/room.h*.7; s.lens[0] = 1/a; s.lens[1] = 1/b; s.lens[2] = x; s.lens[3] = y;
  for(let i=0;i<3;i++){ m[i*4] = a*t[i*3]+x*t[i*3+2]; m[i*4+1] = b*t[i*3+1]+y*t[i*3+2]; m[i*4+2] = c*t[i*3+2]; m[i*4+3] = -t[i*3+2]; }
  m[12] = m[13] = m[15] = 0; m[14] = -2*far*near/(far-near);
}
function cull(){                                               // which chunks are in view and not lost in the haze, nearest first
  if(room){ seen.length = seenFar.length = 0; if(!ar.marking) for(const c of chunks.values()) if(c.vao){ c.x = c.cx*CS-view.x; c.z = c.cz*CS-view.z; seen.push(c); } return; }
  const m = screens[vr?1:0].vp, far = view.reach*view.reach*(view.reach>130 ? .86 : 1); seen.length = seenFar.length = 0;
  for(let i=0;i<4;i++){ const r = i>>1, s = i&1?-1:1; for(let k=0;k<4;k++) planes[i*4+k] = m[k*4+3]+s*m[k*4+r]; }
  const look = (c, size, list) => {
    if(!c.vao || !(c.solid||c.water||c.bits||c.sea||c.glass) || c.hide===65535) return;
    const x = c.cx*size-view.x, z = c.cz*size-view.z, y0 = c.y0-view.y-.2, y1 = c.y1-view.y+.2;
    for(let i=0;i<16;i+=4) if(planes[i]*(planes[i]>0?x+size+.1:x-.1)+planes[i+1]*(planes[i+1]>0?y1:y0)+planes[i+2]*(planes[i+2]>0?z+size+.1:z-.1)+planes[i+3]<-.1) return;
    const nx = Math.max(x,-x-size,0), nz = Math.max(z,-z-size,0);
    if(nx*nx+nz*nz>far) return;
    c.x = x; c.z = z; c.d = (x+size/2)*(x+size/2)+(z+size/2)*(z+size/2); list.push(c);
  };
  for(const c of chunks.values()) look(c, CS, seen);
  if(!view.under) for(const t of tiles.values()) look(t, TILE, seenFar);
  seen.sort((a,b)=>a.d-b.d); seenFar.sort((a,b)=>a.d-b.d);
}
function use(u){                                               // the values every program of the world shares
  gl.useProgram(u.p);
  const L = view.under===2 ? MOLTEN : view.under ? cine.on ? CINE_DEEP : DEEP : SKY;
  if(u.uZenith) gl.uniform3fv(u.uZenith, L.zenith);
  if(u.uHorizon) gl.uniform3fv(u.uHorizon, L.horizon);
  if(u.uGlow) gl.uniform3fv(u.uGlow, L.glow);
  if(u.uSun) gl.uniform3f(u.uSun, SUN.x, SUN.y, SUN.z);
  if(u.uLow) gl.uniform1f(u.uLow, view.under ? 0 : L.low||0); if(u.uDisc) gl.uniform3f(u.uDisc, DISC.x, DISC.y, DISC.z);
  if(u.uReach) gl.uniform1f(u.uReach, 1/view.reach);
  if(u.uGrid) gl.uniform2f(u.uGrid, 1/art.blocks.grid, art.blocks.size); if(u.uGrid2) gl.uniform2f(u.uGrid2, 1/art.more.grid, art.more.size);
  // the blue tint of far land depends on real distance; the closing haze on how much land is loaded
  if(u.uHaze) gl.uniform1f(u.uHaze, view.under ? 1.4 : Math.min(1.5, 1.2*(view.reach/93)**2) + (room ? 0 : 1.3*(L.soft||0)*(1-bloom.on) + (title.on ? 0 : .9*clime.rain)));
  if(u.uBloom) bloomInto(u);
  if(u.uAmbient) gl.uniform3fv(u.uAmbient, room ? L.ambient.map((v,i)=>v*room.light[i]) : L.ambient);
  if(u.uSunlight) gl.uniform3fv(u.uSunlight, room ? L.sun.map((v,i)=>v*room.light[i]) : L.sun);
  if(u.uCam) gl.uniform3f(u.uCam, view.x, view.y, view.z);
  if(u.uDrift) gl.uniform2f(u.uDrift, view.time*.012%1, view.time*.007%1);
  if(u.uFall) gl.uniform1f(u.uFall, view.time*3.2%64);
  if(u.uShade) gl.uniformMatrix4fv(u.uShade, false, shadow.m);
  if(u.uClose){ const s = shadow; gl.uniform4f(u.uClose, s.X/CLOSE, s.Y/CLOSE, (s.x-s.nx-s.X)/(2*CLOSE)+.5, (s.y-s.ny-s.Y)/(2*CLOSE)+.5); }
  if(u['uTones[0]']) gl.uniform3fv(u['uTones[0]'], art.tones.flat());
  if(u.uFilm){ gl.uniform4fv(u['uReel[0]'], reels.now); gl.uniform2f(u.uFilm, reels.n, reels.lava); }
  if(u.uAlpha) gl.uniform1f(u.uAlpha, 1);
  if(u.uMirror){ const r = room || title.on ? 0 : clime.rain; gl.uniform3f(u.uMirror, .62-.12*r,.90-.32*r,1-.36*r); }
  if(u.uMist2) vanInto(u); if(u.uClear) gl.uniform1f(u.uClear, room || title.on ? 1 : 1-clime.rain);
  if(u.uSoft) gl.uniform1f(u.uSoft, 1/Math.max(1,shadow.size)); if(u.uSway) gl.uniform1f(u.uSway, view.time%800); if(u.uCast) castInto(u); if(u.uWrap && !u.uMist2) gl.uniform2i(u.uWrap, box.wide, box.wide); if(u.uWide) gl.uniform2f(u.uWide, box.wide, box.wide); if(u.uWet) gl.uniform1f(u.uWet, room || title.on || view.under ? 0 : clime.wet); if(u.uDark) gl.uniform1f(u.uDark, view.under ? 0 : SKY.dark||0); if(u.uFlick) gl.uniform1f(u.uFlick, 1+.035*Math.sin(view.time*9.1)+.03*Math.sin(view.time*13.7+1.3)+.02*Math.sin(view.time*5.3));
  return u;
}
function usePlants(now){ const u = use(prog('plant')); if(u.uTime) gl.uniform1f(u.uTime, now%1000); gl.uniform1f(u.uNear, room ? 500 : plantReach); gl.uniform1f(u.uTall, art.plants.tall); gl.uniform2f(u.uLeaf, art.plants.size, art.plants.size*2); return u; }
function onScreens(u, draw, grow=1){
  if(casting.now){ gl.uniformMatrix4fv(u.uVP, false, casting.vp); draw(); return; }
  for(let i=vr?1:0; i<=(vr?2:0); i++){
    const s = screens[i]; gl.viewport(s.x,0,s.w,s.h);
    if(u.uVP) gl.uniformMatrix4fv(u.uVP, false, s.vp);
    if(u.uFine) gl.uniform2f(u.uFine, s.fine*grow, shadow.offset||0);
    draw(s);
  }
}
let shapeCount = 0;
const shapes = new Float32Array(9*4*64);
function corner(x,y,z,u,v,c){ const o = shapeCount++*9; shapes[o]=x; shapes[o+1]=y; shapes[o+2]=z; shapes[o+3]=u; shapes[o+4]=v; shapes[o+5]=c[0]; shapes[o+6]=c[1]; shapes[o+7]=c[2]; shapes[o+8]=c[3]; }

/* The pieces to draw are written down first, and then go to the graphics chip in one order, or in two in Cardboard: one for each eye. Every order costs the phone work, hundreds of them a lot */
const bunch = {n:0, count:new Int32Array(4096), from:new Int32Array(4096), at:new Float32Array(4096*4)};
function piece(first, quads, x, z, a, b){ let i = bunch.n; if(!quads || i>=4096) return; bunch.count[i] = quads*6; bunch.from[i] = first*24; i *= 4; bunch.at[i] = x; bunch.at[i+1] = z; bunch.at[i+2] = a; bunch.at[i+3] = b; bunch.n++; stats.quads += quads; }
// faces are stored by direction: -x, -z, +x, +z, top, bottom. Only those that can face the player are drawn, neighbours in one go
function sides(m, size, a, b){
  const at = m.at, s = m.slot.at, on = SEEN6; on[0] = m.x>-size; on[1] = m.z>-size; on[2] = m.x<0; on[3] = m.z<0; on[4] = m.y0<view.y; on[5] = m.y1>view.y;
  for(let i=0;i<6;){ if(!on[i]){ i++; continue; } let e = i+1; while(e<6 && on[e]) e++; piece(s+at[i], at[e]-at[i], m.x, m.z, a, b); i = e; }
}
const SEEN6 = [];
function drawBunch(u, store, grow){
  const b = bunch, at = u['uAt[0]']; if(!b.n) return; gl.bindVertexArray(store.vao); gl.uniform1f(u.uDown, -view.y);
  onScreens(u, () => {
    if(G.multi) for(let i=0;i<b.n;i+=PIECES){ const n = Math.min(PIECES,b.n-i); gl.uniform4fv(at, b.at, i*4, n*4); G.multi.multiDrawElementsWEBGL(gl.TRIANGLES, b.count, i, gl.UNSIGNED_INT, b.from, i, n); stats.draws++; }
    else for(let i=0;i<b.n;i++){ gl.uniform4fv(at, b.at, i*4, 4); gl.drawElements(gl.TRIANGLES, b.count[i], gl.UNSIGNED_INT, b.from[i]); stats.draws++; } }, grow);
  b.n = 0;
}
function render(scene, now){
  if(lost || !gl) return;
  if(vr && !eyes) resize();
  view.time = now; if(levels9()){ passHour(Math.min(.1, now-(van.at||now))); van.at = now; } bloom.on = bloomNow(); room || dusk<0 ? setSun(0,0) : cine.on ? setSun(...cineHour()) : setSun(dusk,mild,bloom.on);
  stats.draws = stats.quads = 0;
  if(levels9()) lightStep(); if(van.on) shineUp();
  stepReels(); lookAround(); updateShadow(); updatePlants(); if(!room && !van.on){ updateFoam(now); updatePetals(now); } cull();
  const s = shadow, m = s.m;
  if(s.size){                                                  // from "measured from the head" to a place in the shadow map
    const t = s.turn, p = new V3(view.x,view.y,view.z);
    for(let i=0;i<3;i++){ m[i*4]=t[i*3]*.5; m[i*4+1]=t[i*3+1]*.5; m[i*4+2]=t[i*3+2]*.5; m[i*4+3]=0; }
    m[12]=(p.dot(SUN_R)-s.x)/s.X*.5+.5; m[13]=(p.dot(SUN_U)-s.y)/s.Y*.5+.5; m[14]=(s.d-p.dot(SUN))/s.D*.5+.5; m[15]=1;
  }
  const cast9 = castsNow(); if(cast9) castHerd();
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, s.tex);
  gl.bindFramebuffer(gl.FRAMEBUFFER, vr ? eyes.fb : room ? room.target : null); gl.clearColor(0,0,0,room ? 0 : 1);
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);

  let u = use(blockProg());                                        // land, nearest first, so hidden pixels are never shaded
  const partsOf = (c, k) => { const q = c.part[k]; if(q) piece(q.at, q.used, c.x, c.z, inBox(c.cx), inBox(c.cz)); };          // 0: what is no full block, 1: sloping water, 2: glass
  for(const c of seen) if(c.solid) sides(c, CS, inBox(c.cx), inBox(c.cz)); drawBunch(u, G.land);
  if(seen.some(c => c.bits)){ u = use(prog(G.block===G.plain ? 'holes' : 'holesFine')); for(const c of seen) if(c.bits) partsOf(c,0); drawBunch(u, G.bits); }
  if(seenFar.length){                                          // then distant land: per tile only the sides that can face the player
    u = use(prog('far')); for(const t of seenFar) sides(t, TILE, t.n, t.hide); drawBunch(u, G.tiles);
  }

  if(cast9) drawHerdAgain(); else drawHerd(); drawLoose();
  gl.disable(gl.CULL_FACE);
  if(G.plantCount && !(room && ar.marking)){
    u = usePlants(now); gl.uniform3f(u.uOff, plantOX-view.x, -view.y, plantOZ-view.z); baseOf(u, {cx:plantOX/CS, cz:plantOZ/CS});
    drawPlants(u);
  }
  gl.enable(gl.CULL_FACE);
  const clouds = (high=88) => { if(view.under || room || bloom.on>=1 && !title.on) return;             // none in the blossom lands
    u = use(prog('cloud')); gl.bindVertexArray(G.clouds.vao);
    const ox = ((view.x-now*.55)%SKY_SPAN+SKY_SPAN)%SKY_SPAN, oz = (view.z%SKY_SPAN+SKY_SPAN)%SKY_SPAN;
    const y = high-view.y, near4 = []; for(let i=0;i<4;i++){       // the pattern repeats; only the copies around the player matter, and of those only what is in view
      const x = -ox+(i&1?(ox>SKY_SPAN/2?SKY_SPAN:-SKY_SPAN):0), z = -oz+(i&2?(oz>SKY_SPAN/2?SKY_SPAN:-SKY_SPAN):0); if(inFrame(x,y-1,z,x+SKY_SPAN+12,y+6,z+SKY_SPAN+12)) near4.push([x,z]); }
    if(near4.length) onScreens(u, () => { for(const [x,z] of near4){ gl.uniform3f(u.uOff, x, y, z); gl.drawElements(gl.TRIANGLES, G.cloudQuads*6, gl.UNSIGNED_SHORT, 0); stats.draws++; } });
  };
  const both2 = () => { clouds(); if(title.on) clouds(-13); };                    // the islands float over clouds as well
  if(!van.on) both2();
  gl.depthMask(false);                                         // the sky goes last, only where nothing else was drawn
  if(room && room.cam && vr){
    u = G.room2; gl.useProgram(u.p); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, G.camera); gl.uniform2f(u.uCam, ...room.cam); gl.bindVertexArray(G.full.vao); onScreens(u, e => { gl.uniform3f(u.uView, e.lens[0], e.lens[1], (e===screens[1] ? 1 : -1)*room.near); gl.drawArrays(gl.TRIANGLES, 0, 3); });
  } else if(room && room.cut){                                        // or what the camera sees
    u = G.room; gl.useProgram(u.p); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, G.camera); gl.uniform2f(u.uCut, ...room.cut); gl.bindVertexArray(G.full.vao); onScreens(u, () => gl.drawArrays(gl.TRIANGLES, 0, 3));
  } else if(!room || room.floor){
    u = use(prog('sky')); gl.uniformMatrix3fv(u.uTurn, true, turn); gl.bindVertexArray(G.full.vao);
    onScreens(u, e => { gl.uniform4fv(u.uView, e.lens); gl.drawArrays(gl.TRIANGLES, 0, 3); });
  }

  gl.enable(gl.BLEND);
  if(van.on){                                                  // the plain clouds let some of the sky through, but not each other
    gl.depthMask(true); gl.colorMask(false,false,false,false); both2(); gl.colorMask(true,true,true,true); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); both2(); gl.depthMask(false);
  }
  if(room && room.table && !(ar.marking && room.cut!==null || ar.marking && !room.floor)){                                      // shadows on the real table
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); u = use(G.table); gl.uniform3f(u.uOff, -view.x, -view.y, -view.z); gl.uniform3f(u.uFloor, ...(room.floor||[-1,0,0])); gl.uniform1f(u.uSeam, room.big ? 0 : .46); gl.uniform1f(u.uHalf, room.big ? 8 : work.n/2); gl.uniform1f(u.uSpread, shadow.size ? .42/shadow.X : 0);
    gl.bindVertexArray(G.full.vao); onScreens(u, () => gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0)); gl.enable(gl.CULL_FACE);
  }
  drawLids(); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  if(view.under) gl.disable(gl.CULL_FACE);
  if(seenFar.length){                                          // farthest first
    u = use(prog('farWater')); gl.uniform3f(u.uFlow, ...waterMoment(now)); gl.uniform2f(u.uGrid, 1/art.water.grid, art.water.size);
    for(let i=seenFar.length-1;i>=0;i--){ const t = seenFar[i]; if(t.water) piece(t.slot.at+t.solid, t.water, t.x, t.z, 1, t.hide); } drawBunch(u, G.tiles, 0);
  }
  u = use(prog('water')); gl.uniform3f(u.uFlow, ...waterMoment(now)); gl.uniform2f(u.uGrid, 1/art.water.grid, art.water.size);
  for(let i=seen.length-1;i>=0;i--){ const c = seen[i]; if(c.water) piece(c.slot.at+c.solid, c.water, c.x, c.z, inBox(c.cx), inBox(c.cz)); } drawBunch(u, G.land, 0); for(let i=seen.length-1;i>=0;i--) if(seen[i].sea) partsOf(seen[i],1); drawBunch(u, G.bits, 0);
  gl.enable(gl.CULL_FACE);
  if(seen.some(c => c.glass)){                                 // glass, farthest first; it is written into the depth, so that panes behind it are not drawn over it
    u = use(prog('glass')); gl.depthMask(true); for(let i=seen.length-1;i>=0;i--) if(seen[i].glass) partsOf(seen[i],2); drawBunch(u, G.bits, 0); gl.depthMask(false);
  }
  drawRain(now); drawBolts(); if(!room && !van.on){ if(!cine.on) drawFoam(); drawPetals(); } drawWords(performance.now()); drawSigns();
  if(!room || room.marks) drawMarkers(scene);

  if(vr){                                                      // drop the depth unread, join the samples once, bend for the lenses
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, eyes.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, eyes.out);
    gl.blitFramebuffer(0,0,eyes.w,eyes.h, 0,0,eyes.w,eyes.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]);
    eyes.done = true; throughLenses(scene, view.q);
  }
  gl.bindVertexArray(null);
}

/* The last step in Cardboard: the picture of both eyes, bent for the lenses. q: where the head points now. If it has turned on since the picture was made, the picture turns with it, exactly as if it were drawn anew:
   only what one sees by moving aside would be missing, and nothing of that shows between two pictures of somebody who stands still */
const warp = new Float32Array(9), visor = {turned:new Q(), dot:new V3(), q:new Q()};
function throughLenses(scene, q){
  const [tx,ty] = screens[1].lens, {x,y,z,w} = visor.turned.copy(view.q).invert().multiply(q), m = warp; visor.q.copy(q);
  m[0] = 1-2*(y*y+z*z); m[3] = 2*(x*y-z*w)*ty/tx; m[6] = -2*(x*z+y*w)/tx; m[1] = 2*(x*y+z*w)*tx/ty; m[4] = 1-2*(x*x+z*z); m[7] = -2*(y*z-x*w)/ty; m[2] = -2*(x*z-y*w)*tx; m[5] = -2*(y*z+x*w)*ty; m[8] = 1-2*(x*x+y*y);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0,0,canvas.width,canvas.height);
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(G.lens.p); gl.uniformMatrix3fv(G.lens.uWarp, false, warp); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, eyes.tex);
  gl.bindVertexArray(G.lensMesh.vao); gl.drawElements(gl.TRIANGLES, G.lensMesh.count, gl.UNSIGNED_SHORT, 0);
  onGlass(scene, q); gl.bindVertexArray(null);
}
function onGlass(scene, q){                                              // measured from the head: right, up, back
  const M = scene.per, W = [1,1,1,1], runs = []; shapeCount = 0;
  if(!scene.bare){                                                       // the dot. Aimed with the head it stays in the middle, aimed with the controller it stays where it lies in the world
    const p = visor.dot; if(q===view.q || scene.laser) p.set(scene.end.x-view.x, scene.end.y-view.y, scene.end.z-view.z).applyQuaternion(visor.turned.copy(q).invert());
    const n = Math.max(.3*M, p.length()*.6)*(lens.on ? .04 : .026); if(p.z<-.01){ for(const [k,c] of [[n*1.5,[0,.05,.1,.35]],[n,W]]) for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]) corner(p.x+(a-.5)*k, p.y+(b-.5)*k, p.z, a, b, c); runs.push([1, 0, shapeCount/4]); }
  }
  if(scene.hud){                                                         // messages are written larger. In small fields, because the lenses bend it
    const big = hudTall ? 1.5 : 1, high = (hudTall||.225)*big, mid = lens.on ? .33+high/2 : hudTall ? -.3-high/2 : -.56, nx = hudTall ? 10 : 14, ny = hudTall ? 6 : 4, from = shapeCount/4;
    for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]) corner(((i+a)/nx-.5)*big, mid+((j+b)/ny-.5)*high, -1.4, (i+a)/nx, (j+b)/ny, W); runs.push([2, from, shapeCount/4-from]);
  }
  if(!runs.length) return; const u = G.visor, l = screens[1].lens, half = canvas.width>>1;
  gl.useProgram(u.p); gl.bindTexture(gl.TEXTURE_2D, G.hud); gl.bindVertexArray(G.shapes.vao); gl.bindBuffer(gl.ARRAY_BUFFER, G.shapes.vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, shapes, 0, shapeCount*9);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.SCISSOR_TEST);
  for(const side of [-1,1]){ gl.scissor(side<0 ? 0 : half, 0, half, canvas.height);
    for(const [kind,from,n] of runs){ const far = kind===2 ? 1 : M; gl.uniform1i(u.uKind, kind); gl.uniform4f(u.uEye, l[0], l[1], side*EYE*far, side); gl.drawElements(gl.TRIANGLES, n*6, gl.UNSIGNED_SHORT, from*12); stats.draws++; } }
  gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
}

const IDENTITY = new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
function drawMarkers(scene){
  const t = scene.target;
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  shapeCount = 0; const runs = [], start = (kind, tex) => runs.push([kind, shapeCount/4, tex]), W = [1,1,1,1], M = scene.per;
  const pins = pinList(); if(pins.length) start(1); pins.forEach(([x,z],i) => { for(const [s,c] of [[.62,[0,.05,.1,.8]],[.46,i ? [.29,.64,1,1] : [1,.83,.36,1]]]) for(const [a,b] of [[-1,1],[1,1],[1,-1],[-1,-1]]) corner(x+a*s-view.x, .06-view.y, z+b*s-view.z, a*.5+.5, b*.5+.5, c); });       // the two marked points, on the table
  const frames2 = mateAims().map(([[x,y,z],c]) => [{x,y,z},[0,0,0,1,1,1],[...c,1],.02]);        // what the others aim at, in their colours
  if(t && (t.plant||t.hit)) for(const box of t.plant ? [t.plant.box] : outlineOf(t.hit)) frames2.push([t.plant||t.hit, box, W, 0]);      // outline of the block or plant you aim at
  for(const [c,[bx,by,bz,ex,ey,ez],W,out] of frames2){
    const x = c.x+bx-view.x-.003-out, y = c.y+by-view.y-.003-out, z = c.z+bz-view.z-.003-out; start(3);
    for(const [a,b,c,d] of [[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3],[0,2,3,1],[4,5,7,6]])
      [[a,0,0],[b,1,0],[c,1,1],[d,0,1]].forEach(([i,p,q]) => corner(x+(i&1)*(ex-bx+.006+2*out), y+(i>>1&1)*(ey-by+.006+2*out), z+(i>>2)*(ez-bz+.006+2*out), p, q, W));
  }
  const right = new V3(1,0,0).applyQuaternion(view.q), up = new V3(0,1,0).applyQuaternion(view.q);
  const card = (p,w,h,c) => { for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]) corner(p.x+right.x*(a-.5)*w+up.x*(b-.5)*h, p.y+right.y*(a-.5)*w+up.y*(b-.5)*h, p.z+right.z*(a-.5)*w+up.z*(b-.5)*h, a, b, c); };
  const head = new V3(view.x,view.y,view.z), end = scene.end.clone().sub(head);
  if(scene.laser){
    start(0); const o = scene.laser.clone().sub(head), side = end.clone().sub(o).cross(end).normalize(), c0 = [1,.86,.35,.9], c1 = [1,.95,.7,.55];
    for(const [p,k,c] of [[o,-.006*M,c0],[o,.006*M,c0],[end,.004*M,c1],[end,-.004*M,c1]]) corner(p.x+side.x*k,p.y+side.y*k,p.z+side.z*k,0,0,c);
  }
  const top = runs.length;
  if(scene.desk && vr){ start(4, G.desk); for(const {mid:o,right:r,up:q,wide,high,u:from} of scene.desk) for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) corner(o.x-view.x+r.x*wide*(u-.5)+q.x*high*(v-.5), o.y-view.y+r.y*wide*(u-.5)+q.y*high*(v-.5), o.z-view.z+r.z*wide*(u-.5)+q.z*high*(v-.5), from+u*.5, v, W); }          // the signs beside the plate (garden.js)
  if(scene.board){                                             // the inventory in Cardboard
    const {right:r,mid:m,high,wide=BOARD.wide,marks} = scene.board, a = wide/2, b = high/2, put = (u,v,c) => corner((m.x+r.x*a*(u*2-1))*M, (m.y+b*(v*2-1))*M, (m.z+r.z*a*(u*2-1))*M, u, v, c); start(4, scene.board.tex||G.bag);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) put(u,v,W); if(marks && marks.length){ start(0); for(const [x0,y0,x1,y1,c] of marks) for(const [x,y] of [[x0,y1],[x1,y1],[x1,y0],[x0,y0]]) put(x,1-y,c); }
  }
  if(!vr && !scene.bare){ start(1); const size = Math.max(.3*M, end.length()*.6)*.026; card(end, size*1.5, size*1.5, [0,.05,.1,.35]); card(end, size, size, W); }          // in Cardboard: onGlass
  if(!shapeCount && vr) return; runs.push([0, shapeCount/4]);

  const u = G.shape; gl.useProgram(u.p); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, G.hud);
  gl.bindVertexArray(G.shapes.vao); gl.bindBuffer(gl.ARRAY_BUFFER, G.shapes.vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, shapes, 0, shapeCount*9);
  gl.disable(gl.CULL_FACE);
  runs.slice(0,-1).forEach(([kind,from,tex],i) => {
    if(i===top) gl.disable(gl.DEPTH_TEST);
    if(kind===3) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE);
    if(kind===4) gl.bindTexture(gl.TEXTURE_2D, tex); else if(kind===2) gl.bindTexture(gl.TEXTURE_2D, G.hud);
    gl.uniform1i(u.uKind, kind===4 ? 2 : kind); onScreens(u, () => gl.drawElements(gl.TRIANGLES, (runs[i+1][1]-from)*6, gl.UNSIGNED_SHORT, from*12));
  });
  if(!vr && !room && !van.on){ gl.uniform1i(u.uKind, 0); gl.uniformMatrix4fv(u.uVP, false, IDENTITY); gl.bindVertexArray(G.vignette.vao); gl.drawElements(gl.TRIANGLES, 48*6, gl.UNSIGNED_SHORT, 0); }
  gl.enable(gl.DEPTH_TEST);
}
