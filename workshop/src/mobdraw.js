/* ---------- drawing animals and other players ----------
   Everything with the same body and the same skin goes to the graphics chip in one go, whether it is one or a thousand: 28 numbers for each say where it stands and how
   it holds itself, and the joints are turned over there. */
const PIG_VS = SHARED + JOINTED + `
uniform mat4 uShade; uniform vec3 uAmbient, uSunlight; uniform highp sampler2DArrayShadow uMap; uniform vec4 uClose; uniform float uHaze; uniform vec2 uSheet; uniform vec3 uShift;      // uShift: how far you have moved since they were posed
out highp vec2 vTex; out mediump vec4 vLight, vCoat; out mediump vec3 vSky;
#ifdef BLOOM
uniform vec3 uBeast[3], uAirs[8]; uniform vec2 uMist[8], uFar;${BLOOM_AIR}
#endif
#ifdef CINE${CINE_SIDE}${CINE_LAMP}
#endif
void main(){
  vec3 rel, n; jointed(rel, n); rel += uShift; float dim = iMore.x;
  vec3 s = (uShade*vec4(rel + n*.12, 1.)).xyz; vec2 c = s.xy*uClose.xy + uClose.zw, m = abs(c - .5); bool near = max(m.x,m.y) < .49;
  float sunny = texture(uMap, vec4(near ? c : s.xy, near ? 0. : 1., s.z)), far = length(rel), q = far*uReach; q *= q;
  vLight = vec4((uAmbient*(.80 + .20*n.y) + uSunlight*sunny*max(0., dot(n,uSun))*(1.15 + .35*uLow))*dim, exp2(-q*(q*5.5 + uHaze)));
#ifdef CINE
  vec2 l9 = vec2(mod(dim, 16.), floor(dim/16.))/15.; vLight.rgb = dim>254.5 ? vec3(1.5) : uAmbient*sideOf(n)*skyLight(l9.y) + uSunlight*(sunny*min(1., l9.y*3.)*max(0., dot(n,uSun))) + lampLight(l9.x)*(.75 + .25*n.y);
#endif
  vTex = aTex/uSheet; vCoat = iCoat; vSky = sky(rel/far); gl_Position = uVP*vec4(rel,1.);
#ifdef BLOOM
  vLight.rgb = mix(vLight.rgb, (uBeast[0]*(.86 + .14*n.y) + uBeast[1]*max(0., n.y)*.5 + uBeast[2]*sunny*max(0., dot(n, uSun)))*dim, uBloom); float k0 = vLight.a, k2 = k0*mistOf(uMist[7], q*uFar.x);
  vSky = (vSky*(1. - k0) + airOf(7, uAirs[7], rel/far, far)*(k0 - k2))/max(1e-4, 1. - k2); vLight.a = k2;
#endif
}`;
const PIG_FS = `
precision mediump float; in highp vec2 vTex; in vec4 vLight, vCoat; in vec3 vSky; uniform sampler2D uSkin; uniform float uSee; out vec4 color;              // uSee: 1 for what one can see through${FILM}
#ifdef CINE
#define SHINE(c,l) film(c*c*l)
#else
#define SHINE(c,l) (c*l)
#endif
void main(){ vec4 c = texture(uSkin,vTex); if(c.a<.5-uSee*.46) discard; c.rgb *= vCoat.rgb; color = vec4(mix(vSky, mix(SHINE(c.rgb,vLight.rgb), vCoat.a<0. ? vec3(1.) : vec3(.86,.12,.10), abs(vCoat.a)), vLight.a), mix(1.,c.a,uSee)); }`;
// flat pictures: the soft shadow under an animal, hearts and dust. Also all in one go
const SIGN_VS = SHARED + `
layout(location=0) in vec2 aPos; layout(location=1) in vec4 iAt; layout(location=2) in vec4 iA; layout(location=3) in vec3 iB; layout(location=4) in vec4 iCut; layout(location=5) in vec3 iTint;
out highp vec2 vTex; out mediump vec2 vAt; out mediump vec3 vFade, vTint;
void main(){ vec3 rel = iAt.xyz + iA.xyz*aPos.x + iB*aPos.y; vAt = aPos; vTex = iCut.xy + (aPos*vec2(.5,-.5)+.5)*iCut.zw; float q = length(rel)*uReach; q *= q; vFade = vec3(exp2(-q*(q*5.5+1.)), iAt.w, iA.w); vTint = iTint; gl_Position = uVP*vec4(rel,1.); }`;
const SIGN_FS = `
precision mediump float; in highp vec2 vTex; in vec2 vAt; in vec3 vFade, vTint; uniform sampler2D uSkin; out vec4 color;
void main(){ if(vFade.y>.02){ float r = 1. - min(1., dot(vAt,vAt)); color = vec4(0.,.03,.08, r*vFade.y*.42*vFade.x); return; } vec4 c = textureLod(uSkin,vTex,0.); if(c.a<.5) discard; color = vec4(c.rgb*vTint, vFade.z*vFade.x); }`;
const HINGES = {pig:new Float32Array(PIG_JOINTS.flat()), sheep:new Float32Array(SHEEP_JOINTS.flat()), mate:new Float32Array(MATE_JOINTS.flat()), head:new Float32Array([[0,0,0],[0,-4,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0]].flat())};
const CUBE_VS = PIG_VS.replace(JOINTED,TUMBLED), WORD_VS = PIG_VS.replace(JOINTED,WRITTEN);
function initPigs(){
  G.pig = program(PIG_VS,PIG_FS); G.cube = program(CUBE_VS,PIG_FS); G.word = program(WORD_VS,PIG_FS); G.words = G.letters = null; G.beast = program(BEAST_VS,PIG_FS); G.bones = null; beastHeaps.clear(); G.loose = new Map(); G.sign = program(SIGN_VS,SIGN_FS); for(const u of [G.pig,G.cube,G.word,G.sign]){ gl.useProgram(u.p); gl.uniform1i(u.uSkin,5); }
  G.heaps = new Map(); G.square = heapOf(new Float32Array([-1,-1,1,-1,1,1,-1,1]), 8, [[2,gl.FLOAT,0]], [4,4,3,4,3]); G.signs = skinTexture({w:16,h:8,px:SIGNS}); G.names = null;
}
// a shape, and a list with some numbers for each time it is to be drawn
function heapOf(shape, stride, layout, each){
  const h = mesh(shape, gl.STATIC_DRAW, stride, layout), wide = each.reduce((a,b) => a+b); let at = 0; gl.bindVertexArray(h.vao); gl.bindBuffer(gl.ARRAY_BUFFER, h.list = gl.createBuffer());
  each.forEach((n,i) => { const k = layout.length+i; gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k,n,gl.FLOAT,false,wide*4,at*4); gl.vertexAttribDivisor(k,1); at += n; }); gl.bindVertexArray(null);
  return Object.assign(h, {wide, n:0, data:new Float32Array(wide*16), quads:shape.length*4/stride/4});
}
function onHeap(h, numbers){ if((h.n+1)*h.wide>h.data.length){ const d = new Float32Array(h.data.length*2); d.set(h.data); h.data = d; } h.data.set(numbers, h.n++*h.wide); }
function drawHeap(u, h, again){                                            // again: what lies on the graphics chip from the last picture
  gl.bindVertexArray(h.vao); if(!again){ gl.bindBuffer(gl.ARRAY_BUFFER,h.list); gl.bufferData(gl.ARRAY_BUFFER, h.data.subarray(0,h.n*h.wide), gl.DYNAMIC_DRAW); h.last = h.n; h.n = 0; }
  onScreens(u, () => { gl.drawElementsInstanced(gl.TRIANGLES,h.quads*6,gl.UNSIGNED_SHORT,0,h.last); stats.draws++; stats.quads += h.quads*h.last; });
}
function skinTexture({w,h,px}){ const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D,t); gl.pixelStorei(gl.UNPACK_ALIGNMENT,1); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,px);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,w>64 ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST); for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE); return t; }
function uploadSkins(skins){ for(const t of Object.values(G.skins||{})) gl.deleteTexture(t.tex); G.skins = Object.fromEntries(Object.entries(skins).filter(([k]) => !SKIN_SHAPE[k]).map(([k,s]) => [k, {tex:skinTexture(s), high:64*s.h/s.w}])); }

const POSE = new Float32Array(28), PLAIN = [1,1,1];                      // the 28 numbers, in the order of the shader (JOINTED in mobart.js)
function layer(body, skin, hinge, tint, ghost){ const id = body+skin+hinge+(ghost ? '*' : ''); let h = G.heaps.get(id); if(!h) G.heaps.set(id, h = Object.assign(heapOf(BODIES[body], 24, [[3,gl.FLOAT,0],[2,gl.FLOAT,12],[1,gl.FLOAT,20]], [4,4,4,4,4,4,4]), {skin, hinge:HINGES[hinge], ghost:!!ghost})); POSE[12] = tint[0]; POSE[13] = tint[1]; POSE[14] = tint[2]; onHeap(h, POSE); }
// far animals move 20 times a second; in between they are drawn on the way from the last place to this one
const SPOT = [0,0,0]; function standsAt(p){ const e = p.span ? Math.max(0,1-p.due/p.span) : 0; SPOT[0] = p.x; SPOT[1] = p.y; SPOT[2] = p.z; if(e){ SPOT[0] -= (p.x-p.ox)*e; SPOT[1] -= (p.y-p.oy)*e; SPOT[2] -= (p.z-p.oz)*e; } }
function posePig(p){
  const k = sizeOf(p), roll = p.dying ? Math.min(1,p.dying*2.2)**.5*Math.PI/2 : 0, step = Math.cos(p.stride*.6662)*1.4*p.swing;       // legs swing in opposite pairs
  const bite = p.bite>0 ? Math.min(1,p.bite/5,(40-p.bite)/5) : 0; p.head += (bite-p.head)*.25; standsAt(p);        // grazing: the head goes down
  POSE[0] = SPOT[0]-view.x; POSE[1] = SPOT[1]-view.y+Math.sin(roll)*.3*k; POSE[2] = SPOT[2]-view.z; POSE[3] = k;
  POSE[4] = p.yaw; POSE[5] = roll; POSE[6] = p.headYaw; POSE[7] = p.headPitch*(1-p.head)-p.head*(.55+.14*Math.sin(view.time*17)); POSE[8] = POSE[11] = step; POSE[9] = POSE[10] = -step;
  POSE[15] = p.hurt>0 || p.dying ? .45 : 0; POSE[16] = shadeOf(p); POSE[17] = small(p) ? 1.45 : 1; POSE[18] = p.head*9; POSE[19] = 1;       // little ones have big heads
}
const pigsSeen = []; let pigsDrawn = 0;
function findPigs(){
  pigsSeen.length = 0; if(room || !world.pigs) return; const m = screens[vr?1:0].vp, far = Math.min(72,view.reach*.95), casts = castsNow();         // casts: their shadows can be seen even when they cannot
  for(const p of nearby()){ const x = p.x-view.x, y = p.y+.5-view.y, z = p.z-view.z; if(Math.abs(x)>far || Math.abs(z)>far) continue; const d = Math.hypot(x,y,z); if(d>far) continue; const w = m[3]*x+m[7]*y+m[11]*z; if(d>(casts ? 18 : 2) && (w<-1 || Math.abs(m[0]*x+m[4]*y+m[8]*z)>w+2.5 || Math.abs(m[1]*x+m[5]*y+m[9]*z)>w+2.5)) continue; pigsSeen.push(p); }
}
function shadeOf(p){ if(levels9()) return lumAt(p.x,p.y+.6,p.z);                                                    // darker under rock; looked up two or three times a second
  if(p.dimAt>view.time && p.dimAt<view.time+1) return p.dim; p.dimAt = view.time+dice(.3,.5); let y = Math.floor(p.y+1); for(let i=0;i<24 && y<H;i++,y++){ const b = blockAt(Math.floor(p.x),y,Math.floor(p.z)); if(b===3||b===2||b>=33&&b<=35||isWet(b)) return p.dim = .55; } return p.dim = 1;
}
/* On a screen that shows 120 pictures a second the animals are posed for every second one: they move 60 times a second at most anyway. In between the same poses are drawn once more, from where you are now */
const herd = {at:[0,0,0], when:-9, key:''};
function drawHerd(){ if(poseHerd()){ drawBodies(false); drawBeasts(false); } else drawHerdAgain(); }                 // animals and players
function poseHerd(){                                                     // false: the poses of the last picture still hold
  const key = (vr ? 1 : 0)+(van.on ? 2 : cine.on ? 32 : 0)+(room ? 4 : 0)+(title.on ? 8 : 0)+(lost ? 16 : 0), again = !riding && !title.on && herd.g===G && herd.key===key && view.time>=herd.when && view.time-herd.when<.0105;
  herd.again = again; if(again) return false; herd.g = G; herd.key = key; herd.when = view.time; herd.at[0] = view.x; herd.at[1] = view.y; herd.at[2] = view.z; for(const h of G.heaps.values()) h.last = 0; for(const h of beastOrder) h.last = 0;
  findPigs(); pigsDrawn = pigsSeen.length; POSE.fill(0);
  for(const p of pigsSeen){ const wool = p.kind==='sheep'; if(!wool && p.kind!=='pig' || small(p) && ownBody(p)){ drawBeast(p); continue; } posePig(p); layer(p.kind, wool ? 'sheep' : 'pig'+p.look, p.kind, PLAIN); if(wool && !p.shorn) layer('coat','coat','sheep',FLEECE[p.look][2]); if(p.saddle) layer('saddle','saddle','pig',PLAIN); }
  poseMates(); poseBells(); poseSlides(); poseFalls(); posePrimed(); poseLids(); poseBeams(); titleFolk(); if(castsNow()) poseMe(); gl.activeTexture(gl.TEXTURE5); return true;
}
function drawHerdAgain(){ gl.activeTexture(gl.TEXTURE5); drawBodies(true); drawBeasts(true); }
const shiftOf = (u, again) => again ? gl.uniform3f(u.uShift,herd.at[0]-view.x,herd.at[1]-view.y,herd.at[2]-view.z) : gl.uniform3f(u.uShift,0,0,0);
function drawBodies(again){
  let u = null; const all = clear => { for(const h of G.heaps.values()) if((again ? h.last : h.n) && !!h.clear===clear && (!h.ghost || casting.now)){ if(!u){ u = use(prog('pig')); shiftOf(u,again); } gl.uniform1f(u.uSee,clear ? 1 : 0); const s = G.skins[h.skin]; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D,s.tex); gl.uniform2f(u.uSheet,64,s.high); gl.uniform3fv(u['uHinge[0]'],h.hinge); drawHeap(u,h,again); } }; all(false);
  if(beaming.length && !casting.now){ gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); all(true); gl.depthMask(true); gl.disable(gl.BLEND); if(u) gl.uniform1f(u.uSee,0); }
}
// the surface below a place, at most five blocks down; -1 if there is none
function floorAt(x, y, z){ const a = Math.floor(x), b = Math.floor(z); for(let h=Math.floor(y+.05), i=0;i<6 && h>=0;h--,i++){ const k = blockAt(a,h,b); if(!k || isWet(k)) continue; const top = h+(isBit(k) ? Math.max(0,...shapeAt(k,a,h,b).filter(q => x-a>=q[0]/16 && x-a<=q[3]/16 && z-b>=q[2]/16 && z-b<=q[5]/16).map(q => q[4]))/16 : 1); if(top<=y+.1 && top>h) return top; } return -1; }
function drawSigns(){                                                    // see-through things, after everything solid
  if(!pigsSeen.length && !sparks.length && !net.mates.size && !title.on) return; const h = G.square; drawNames(h); if(room) return smallShadows(h);
  for(const p of [...pigsSeen,...net.mates.values(),...titleFeet()]){ standsAt(p); const [px,py,pz] = SPOT; if(p.fx!==px || p.fy!==py || p.fz!==pz || view.time>p.ft){ p.fg = floorAt(px,py,pz); p.fx = px; p.fy = py; p.fz = pz; p.ft = view.time+.6; } const y = p.fg, lift = py-y; if(y<0 || lift>4 || ['swim','jet','fly'].includes(ANIMALS[p.kind]?.move) && p.wet) continue;
    const r = (ANIMALS[p.kind] ? bodyOf(p).half*1.38 : .62)*sizeOf(p)*(1-lift*.12), c = Math.cos(p.yaw), s = Math.sin(p.yaw); const faint = casting.any && castsNow() && Math.hypot(px-view.x,pz-view.z)<CAST-1 ? .38+.62*clime.rain : 1; onHeap(h, [px-view.x,y+.02-view.y,pz-view.z,(1-lift*.22)*faint, c*r,0,-s*r,1, s*r*1.35,0,c*r*1.35, 0,0,0,0, 1,1,1]); }
  const right = new V3(1,0,0).applyQuaternion(view.q), up = new V3(0,1,0).applyQuaternion(view.q);
  for(const q of sparks){ const k = q.s*.5*Math.min(1,q.t*4), c = q.tint || (q.kind===2 ? FLEECE[q.look][2] : PLAIN); onHeap(h, [q.x-view.x,q.y-view.y,q.z-view.z,0, right.x*k,right.y*k,right.z*k,1, up.x*k,up.y*k,up.z*k, q.kind ? .5 : 0,0,.5,1, ...c]); }
  if(!h.n) return; const u = use(G.sign); gl.disable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D,G.signs); drawHeap(u,h); gl.enable(gl.CULL_FACE);
}
/* Whoever wears a skin of his own cannot be told by the colour of the jacket any more. Then names say who is who. */
function drawNames(h){
  if(lookOnly() || ![...net.mates.values()].some(ownStyle)) return; const right = new V3(1,0,0).applyQuaternion(view.q), up = new V3(0,1,0).applyQuaternion(view.q);
  if(!G.names){ const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 256; c.height = 256; g.font = '24px Stepcut, sans-serif'; g.textBaseline = 'middle'; G.nameWide = TEAM.map((t,i) => { const w = Math.min(250,Math.ceil(g.measureText(t.name).width)+18); g.fillStyle = '#16202e'; g.fillRect(0,i*32,w,32); g.fillStyle = t.css; g.fillText(t.name,9,i*32+17); return w; }); G.names = skinTexture({w:256, h:256, px:new Uint8Array(g.getImageData(0,0,256,256).data)}); }
  for(const m of net.mates.values()){ if(net.mode==='s' && !m.small || Math.hypot(m.x-view.x,m.z-view.z)>48) continue; const w = G.nameWide[m.c], b = .15, a = b*w/32; onHeap(h, [m.x-view.x,m.y-m.low*.58+2.28-edgeDrop(m)-view.y,m.z-view.z,0, right.x*a,right.y*a,right.z*a,.86, up.x*b,up.y*b,up.z*b, 0,m.c/8,w/256,1/8, 1,1,1]); }
  if(!h.n) return; const u = use(G.sign); gl.disable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D,G.names); drawHeap(u,h); gl.enable(gl.CULL_FACE);
}
// in AR: under the little builders on the canvas, on the statue, or on the table beside it
function smallShadows(h){
  for(const m of net.mates.values()){ if(!m.small) continue; const drop = edgeDrop(m), x = Math.floor(m.x), z = Math.floor(m.z); let y = 0; if(drop<.5){ y = Math.min(CANVAS_TOP,Math.floor(m.y+.05)); while(y>1 && !filled(x,y-1,z)) y--; }
    const lift = m.y-drop-y; if(lift>14 || lift<-.6) continue; const r = .62*(1+Math.max(0,lift)*.05), c = Math.cos(m.yaw), s = Math.sin(m.yaw); onHeap(h, [m.x-view.x,y+.03-view.y,m.z-view.z,Math.max(.1,1.5-lift*.1), c*r,0,-s*r,1, s*r,0,c*r, 0,0,0,0, 1,1,1]); }
  if(!h.n) return; const u = use(G.sign); gl.disable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D,G.signs); drawHeap(u,h); gl.enable(gl.CULL_FACE);
}
