/* ---------- animals: their boxes and their skins ----------
   An animal is a set of boxes hung on joints, 16 to a block: a body, a head that looks around, and four legs that swing from the hip. The proportions and the way
   the sides lie unfolded in the picture follow Java Edition, so the animal pictures of a resource pack fit. The skins here are painted for this game. */
const PIG_JOINTS = [[0,0,0],[0,12,-6],[-3,6,-5],[3,6,-5],[-3,6,7],[3,6,7]], SHEEP_JOINTS = [[0,0,0],[0,18,-8],[-3,12,-5],[3,12,-5],[-3,12,7],[3,12,7]];       // body, head, front legs, hind legs
// joint, name, place in the picture, size, lowest corner measured from the joint; "lies": a box made upright and laid down around this point
const legs = (h, at) => [2,3,4,5].map(joint => ({joint, name:'leg', uv:[0,16], size:[4,h,4], at:[-2,at,-2]}));
const PIG_BOXES = [{joint:0, name:'body', uv:[28,8], size:[10,16,8], at:[-5,-6,-7], lies:[0,13,2]}, {joint:1, name:'head', uv:[0,0], size:[8,8,8], at:[-4,-4,-8]}, {joint:1, name:'snout', uv:[16,16], size:[4,3,1], at:[-2,-3,-9]}, ...legs(6,-6)];
const SHEEP_BOXES = [{joint:0, name:'body', uv:[28,8], size:[8,16,6], at:[-4,-6,-7], lies:[0,19,2]}, {joint:1, name:'head', uv:[0,0], size:[6,6,8], at:[-3,-2,-6]}, ...legs(12,-12)];
const COAT_BOXES = [{...SHEEP_BOXES[0], grow:1.75}, {joint:1, name:'head', uv:[0,0], size:[6,6,6], at:[-3,-2,-4], grow:.6}, ...legs(6,-6).map(b => ({...b, grow:.5}))];
const SADDLE_BOXES = PIG_BOXES.map(b => ({...b, grow:.5}));
// the six sides of a box: 0 -x, 1 +x, 2 below, 3 above, 4 front, 5 back; corners in the order of the picture: low left, low right, high right, high left
function sidesOf(box, grow=0){
  if(box.mirror) return sidesOf({...box, mirror:false, at:[-box.at[0]-box.size[0],box.at[1],box.at[2]]}, grow).map(s => ({...s, back:!s.back, face:s.face<2 ? s.face^1 : s.face, corners:s.corners.map(([x,y,z]) => [-x,y,z])}));       // the same picture, seen in a mirror
  const [w,h,d] = box.size, [U,V] = box.uv, thin = box.size.map(v => v ? grow : grow+.02), a = box.at.map((v,i) => v-thin[i]), b = box.at.map((v,i) => v+box.size[i]+thin[i]), [x,y,z] = a, [X,Y,Z] = b;       // the two pictures of a flat part lie a hair apart, so they never flicker through each other
  const list = [[1,[U,V+d,d,h],[X,y,Z],[X,y,z],[X,Y,z],[X,Y,Z]], [4,[U+d,V+d,w,h],[X,y,z],[x,y,z],[x,Y,z],[X,Y,z]], [0,[U+d+w,V+d,d,h],[x,y,z],[x,y,Z],[x,Y,Z],[x,Y,z]],
    [5,[U+2*d+w,V+d,w,h],[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]], [3,[U+d,V,w,d],[X,Y,z],[x,Y,z],[x,Y,Z],[X,Y,Z]], [2,[U+d+w,V,w,d],[X,y,z],[x,y,z],[x,y,Z],[X,y,Z]]];
  return list.filter(([,q]) => q[2] && q[3]).map(([f,rect,...c]) => ({rect, back:f===2, face:box.lies ? [0,1,5,4,2,3][f] : f, corners:box.lies ? c.map(([p,q,r]) => [p+box.lies[0], r+box.lies[1], -q+box.lies[2]]) : c}));
}
function boxMesh(boxes){
  const out = []; for(const box of boxes) for(const s of sidesOf(box, box.grow)){ const [u,v,w,h] = s.rect, e = .02, uv = [[u+e,v+h-e],[u+w-e,v+h-e],[u+w-e,v+e],[u+e,v+e]];
    for(const i of s.back ? [0,3,2,1] : [0,1,2,3]){ const p = s.corners[i]; out.push(p[0]/16,p[1]/16,p[2]/16, uv[i][0],uv[i][1], box.joint*8+s.face); } }
  return new Float32Array(out);
}
const BODIES = {pig:boxMesh(PIG_BOXES), saddle:boxMesh(SADDLE_BOXES), sheep:boxMesh(SHEEP_BOXES), coat:boxMesh(COAT_BOXES)};
/* Players. The body, its joints and the way a skin lies unfolded are the well-known ones of Java Edition: 64 x 64, with a second, slightly wider layer for hair, hats and
   clothes. So the player picture of a resource pack fits. The people themselves are painted below, for this game. */
const MATE_JOINTS = [[0,24,0],[0,24,0],[-5,22,0],[5,22,0],[-1.9,12,0],[1.9,12,0]], MATE_SIZE = .9375;             // body, head, left arm, right arm, left leg, right leg; the whole is a little less than two blocks high
const MATE_BOXES = [[0,'body',[16,16],[16,32],.25,[8,12,4],[-4,-12,-2]],[1,'head',[0,0],[32,0],.5,[8,8,8],[-4,0,-4]],[2,'armL',[32,48],[48,48],.25,[4,12,4],[-3,-10,-2]],[3,'armR',[40,16],[40,32],.25,[4,12,4],[-1,-10,-2]],[4,'legL',[16,48],[0,48],.25,[4,12,4],[-2,-12,-2]],[5,'legR',[0,16],[0,32],.25,[4,12,4],[-2,-12,-2]]]
  .flatMap(([joint,name,uv,over,grow,size,at]) => [{joint,name,uv,size,at}, {joint,name:name+'+',uv:over,size,at,grow}]);
BODIES.mate = boxMesh(MATE_BOXES);
// how the joints turn, for the drawing in both looks: arms and legs swing, and those of players also move to the side and around themselves
const JOINTED = `
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aTex; layout(location=2) in float aPart;
layout(location=3) in vec4 iAt;                // where it stands, measured from the eyes; its size
layout(location=4) in vec4 iTurn;              // which way it faces, how far it has fallen over, the head to the side, the head up and down
layout(location=5) in vec4 iLimbs;             // the swing of the four limbs
layout(location=6) in vec4 iCoat;              // the colour of its coat; how red it is from a blow
layout(location=7) in vec4 iMore;              // how light it is there; the size of the head; how far the head hangs down; the size of everything but the head
layout(location=8) in vec4 iReach;             // the arms, left and right: turned around themselves, and lifted to the side
layout(location=9) in vec4 iStance;            // the trunk turned at the waist; the legs apart: turned, and to the side
uniform vec3 uHinge[6];
const vec3 N[6] = vec3[6](vec3(-1,0,0),vec3(1,0,0),vec3(0,-1,0),vec3(0,1,0),vec3(0,0,-1),vec3(0,0,1));
void jointed(out vec3 rel, out vec3 n){
  int part = int(aPart), f = part & 7, j = part >> 3; bool head = j==1, arm = j==2 || j==3; float a = head ? iTurn.w : j>1 ? iLimbs[j-2] : 0.;
  float b = head ? iTurn.z : j==0 ? iStance.x : j==2 ? iReach.x : j==3 ? iReach.z : j==4 ? iStance.y : -iStance.y, e = j==2 ? iReach.y : j==3 ? iReach.w : j==4 ? -iStance.z : j==5 ? iStance.z : 0.;
  float cx = cos(a), sx = sin(a), cy = cos(b), sy = sin(b), cz = cos(e), sz = sin(e), ct = cos(iStance.x), st = sin(iStance.x), c0 = cos(iTurn.x), s0 = sin(iTurn.x), c1 = cos(iTurn.y), s1 = sin(iTurn.y), size = iAt.w*(head ? iMore.y : iMore.w);
  mat3 L = mat3(cz,sz,0., -sz,cz,0., 0.,0.,1.)*mat3(cy,0.,-sy, sy*sx,cx,cy*sx, sy*cx,-sx,cy*cx), B = iTurn.y>9. ? mat3(c0,0.,-s0, s0,0.,c0, 0.,-1.,0.) : mat3(c0*c1,s1,-s0*c1, -c0*s1,c1,s0*s1, s0,0.,c0);            // more than 9: lies on its back
  vec3 h = uHinge[j]; if(arm) h = vec3(ct*h.x + st*h.z, h.y, ct*h.z - st*h.x);                // the shoulders go along with the trunk
  rel = iAt.xyz + B*((h - vec3(0., head ? iMore.z : 0., 0.))*iAt.w/16. + L*aPos*size); n = B*(L*N[f]);
}`;
// the same for loose blocks, which turn any way they like and can be pulled long or flat
const TUMBLED = `
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aTex; layout(location=2) in float aPart;
layout(location=3) in vec4 iPlace;             // where its middle is, measured from the eyes; how light it is there
layout(location=4) in vec4 iSpin;              // how it is turned
layout(location=5) in vec3 iForm;              // how wide, high and deep
layout(location=6) in vec3 iTint;              // its picture is multiplied with this
const vec3 N[6] = vec3[6](vec3(-1,0,0),vec3(1,0,0),vec3(0,-1,0),vec3(0,1,0),vec3(0,0,-1),vec3(0,0,1));
#define iCoat vec4(iTint, 0.)
#define iMore vec4(iPlace.w)
void jointed(out vec3 rel, out vec3 n){ vec3 p = aPos*iForm, q = iSpin.xyz, m = N[int(aPart)]; rel = iPlace.xyz + p + 2.*cross(q, cross(q, p) + iSpin.w*p); n = m + 2.*cross(q, cross(q, m) + iSpin.w*m); }`;
// and for what is written on signs: a flat piece that stands upright, and the part of the sheet it shows
const WRITTEN = `
layout(location=0) in vec2 aSpot;              // a corner, from -.5 to .5
layout(location=1) in vec4 iPlace;             // where its middle is, measured from the eyes; how light it is there
layout(location=2) in vec4 iWide;              // from its left edge to its right one: x and z; how high it is
layout(location=3) in vec4 iCell;              // left, top, width and height on the sheet
layout(location=4) in vec3 iTint;
#define iCoat vec4(iTint, 0.)
#define iMore vec4(iPlace.w)
#define aTex (iCell.xy + vec2(aSpot.x + .5, .5 - aSpot.y)*iCell.zw)
void jointed(out vec3 rel, out vec3 n){ rel = iPlace.xyz + vec3(iWide.x*aSpot.x, iWide.z*aSpot.y, iWide.y*aSpot.x); n = normalize(vec3(-iWide.y, 0., iWide.x)); }`;
BODIES.cube = boxMesh([{joint:0, name:'cube', uv:[0,0], size:[16,16,16], at:[-8,-8,-8]}]);
/* What somebody holds: a small block, or a thing seen as a flat picture, fixed to the right arm. The place and the slant are those of Java Edition. */
function handMesh(id){
  const flat = flatThing(id), rod = id===STICK, [move,turn,k] = flat ? rod ? [[0,4,2.5],[0,90,55],.85] : [[0,3,1],[0,0,0],.55] : [[0,2.5,0],[75,45,0],.375], [A,B2,C] = turn.map(v => v*RAD);
  const R = v => { let [x,y,z] = v; [x,y] = [x*Math.cos(C)-y*Math.sin(C), x*Math.sin(C)+y*Math.cos(C)]; [x,z] = [x*Math.cos(B2)+z*Math.sin(B2), z*Math.cos(B2)-x*Math.sin(B2)]; [y,z] = [y*Math.cos(A)-z*Math.sin(A), y*Math.sin(A)+z*Math.cos(A)]; return [x,y,z]; };
  const place = p => { const v = R(p.map(q => (q/16-.5)*k)).map((q,i) => q+move[i]/16+[.0625,.125,-.625][i]); return [v[0],v[2],-v[1]]; }, out = [];
  const face = (corners, uv, n) => { const m = R(n), d = [m[0],m[2],-m[1]], a = d.map(Math.abs), i = a.indexOf(Math.max(...a)), f = [d[0]<0 ? 0 : 1, d[1]<0 ? 2 : 3, d[2]<0 ? 4 : 5][i]; for(let q=0;q<4;q++) out.push(...place(corners[q]), ...uv[q], 3*8+f); };
  if(flat){ const c = [[0,0,8],[16,0,8],[16,16,8],[0,16,8]], uv = [[0,64],[64,64],[64,0],[0,0]]; face(c,uv,[0,0,1]); face([0,3,2,1].map(i => c[i]), [0,3,2,1].map(i => uv[i]), [0,0,-1]); return new Float32Array(out); }
  const NORMAL = [[-1,0,0],[1,0,0],[0,-1,0],[0,1,0],[0,0,-1],[0,0,1]], pics = picsOf(id); for(const b of boxesInHand(id)) for(let f=0;f<6;f++){ const q = sideAt(id,b,f); if(!q) continue; const [u0,v0,u1,v1] = q.part, i = pics.indexOf(q.l), at = [[0,1],[1,1],[1,0],[0,0]];           // every picture it needs has a field of its own, four to a row
    face(at.map(([a,c]) => q.spot(a,c)), at.map(([a,c]) => [(i&3)*16+(u0+(u1-u0)*a)*.996+.03, (i>>2)*16+(v0+(v1-v0)*c)*.996+.03]), NORMAL[f]); }
  return new Float32Array(out);
}
// some boxes of a thing as a body of their own, which can be turned around this point: the clapping lid, the swinging bell. It wears the same sheet as the thing in your hand
function looseMesh(id, boxes, pivot){
  const out = [], pics = picsOf(id); for(const b of boxes) for(let f=0;f<6;f++){ const q = sideAt(id,b,f); if(!q) continue; const [u0,v0,u1,v1] = q.part, i = pics.indexOf(q.l); for(const [a,c] of [[0,1],[1,1],[1,0],[0,0]]) out.push(...q.spot(a,c).map((v,k) => (v-pivot[k])/16), (i&3)*16+(u0+(u1-u0)*a)*.996+.03, (i>>2)*16+(v0+(v1-v0)*c)*.996+.03, f); }
  return new Float32Array(out);
}
const picsOf = id => { const l = []; for(const b of boxesInHand(id)) for(let f=0;f<6;f++){ const q = sideAt(id,b,f); if(q && !l.includes(q.l)) l.push(q.l); } return l; };
function sheetOf(id, list, rows){                                        // pictures side by side: list has a number, a column and a row for each
  const first = id===WATER ? watery(0) : picOf(list[0][0]), k = Math.min(32,first.width), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 4*k; c.height = rows*k; g.imageSmoothingEnabled = first.width>k; for(const [l,x,y] of list) g.drawImage(id===WATER ? first : picOf(l), x*k,y*k,k,k); return {w:4*k, h:rows*k, px:new Uint8Array(g.getImageData(0,0,4*k,rows*k).data)};
}
function handSkin(id){                                                   // the picture that goes with it: all it shows, or the one from the inventory
  if(flatThing(id)){ const c = iconOf(id===81 ? 82 : id===86 ? 85 : id); return {w:64, h:64, px:new Uint8Array(c.getContext('2d').getImageData(0,0,64,64).data)}; }
  const l = picsOf(id); return sheetOf(id, l.map((p,i) => [p,i&3,i>>2]), l.length+3>>2);
}
const cubeSkin = id => sheetOf(id, [[1,0,1],[4,1,1],[0,2,1],[5,3,1],[3,1,0],[2,2,0]].map(([f,x,y]) => [E.FACES[f][id],x,y]), 2);       // the six sides of a full block, unfolded

const toRgb = h => [0,2,4].map(i => parseInt(h.slice(i,i+2),16)), shades = s => s.split(' ').map(toRgb);
const FLEECE = [['white',.81836,[.97,.96,.93]],['light gray',.05,[.62,.62,.60]],['gray',.05,[.30,.32,.35]],['black',.05,[.13,.13,.16]],['brown',.03,[.47,.31,.20]],['pink',.00164,[.95,.62,.72]]];
const fleece = t => { for(let i=0;i<FLEECE.length;i++) if((t -= FLEECE[i][1])<0) return i; return 0; };

function paintSkins(){
  let seed = 4711; const rnd = () => (seed = Math.imul(seed,48271)%2147483647, (seed&0xffff)/65536), pick = (set,t) => set[Math.max(0,Math.min(set.length-1, t*set.length|0))];
  // every pixel is asked by its place on the animal: which box, which side, where
  const skin = (boxes, ask, high=32) => { const px = new Uint8Array(64*high*4), done = new Set(); for(const box of boxes){ if(done.has(box.name)) continue; done.add(box.name);
    for(const {rect:[u,v,w,h],face,corners:[p,q,,r]} of sidesOf(box)) for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const s = (i+.5)/w, t = (j+.5)/h, c = ask(box.name, face, ...p.map((k,n) => k+(q[n]-k)*s+(r[n]-k)*t)); if(c) px.set([c[0],c[1],c[2],255], ((v+h-1-j)*64+u+i)*4); } }
    return {w:64, h:high, px}; };
  const DARK = toRgb('241a1c'), WHITE = toRgb('fbf6ee'), light = f => f===3 ? .2 : f===2 ? -.2 : 0;
  const pig = (coat, patch, nose, hoof) => { coat = shades(coat); patch = shades(patch); nose = toRgb(nose); hoof = toRgb(hoof); return skin(PIG_BOXES, (name,f,x,y,z) => {
    let set = coat; const X = Math.abs(x), t = .3+.2*rnd()+(rnd()<.07 ? (rnd()<.5 ? -.25 : .25) : 0)+light(f);
    if(name==='snout') return f===4 && X>1 && y>-2 && y<-1 ? hoof : nose.map(q => q*(.94+.1*rnd())|0);
    if(name==='leg' && y<-4) return hoof.map(q => q*(y>-5 ? 1.12 : .95)|0);
    if(name==='body'){ if(f!==2 && f!==4 && z>1.5+Math.sin(x*1.7+y)*1.1 && y>9+Math.sin(z*.9)*1.3) set = patch; }              // a dark rump
    if(name==='head'){ if(f===4 && X>2 && X<3 && y>0 && y<1) return DARK; if(f===4 && X>3 && y>0 && y<1) return WHITE; if(x<-1 && y>-1 && z<-6 && (f===4 || f===0 || f===3)) set = patch; }       // and one dark eye patch
    return pick(set,t+(name==='body' && f!==3 ? (y-10)*.03 : 0)); }); };
  const HIDE = shades('8c2f2a a03a31 b4483a'), GOLD = toRgb('f0c766'), STEEL = toRgb('c9cfd6');
  const saddle = skin(PIG_BOXES, (name,f,x,y,z) => { if(name!=='body') return null; const on = z>-4 && z<4;
    if(f===3 && on) return z<-3 || z>3 || Math.abs(x)>4 ? GOLD : pick(HIDE,.3+.5*rnd()); if(f<2 && on && y>10) return y<11 || z<-3 || z>3 ? GOLD : pick(HIDE,.2+.4*rnd()); if(f<2 && z>-1 && z<1 && y>7) return STEEL; return null; });
  const SKIN = shades('c79f86 d4ad94 dfbaa2 e9c8b2'), HOOF = toRgb('4b3a35'), NOSE = toRgb('d98f8c'), LIP = toRgb('a86a68'), WOOL = shades('d2d2d2 e4e4e4 f3f3f3 ffffff');
  const sheep = skin(SHEEP_BOXES, (name,f,x,y,z) => { const X = Math.abs(x); if(name==='leg' && y<-10) return HOOF;
    if(name==='head' && f===4){ if(y>1 && y<2 && X>2) return DARK; if(y>1 && y<2 && X>1) return WHITE; if(y<0 && X<1) return y>-1 ? NOSE : LIP; } return pick(SKIN,.45+.25*rnd()+light(f)); });
  const coat = skin(COAT_BOXES, (name,f,x,y,z) => pick(WOOL,.55+.3*Math.sin(x*1.9+z*.7)*Math.sin(y*1.9+z*1.3+x*.3)+.2*(rnd()-.5)+light(f)*.8));              // small curls
  return {...crew(), pig0:pig('c97a80 d98a8e e4999b eda8a8','9c5464 ab606e b86c79','e98f97','6d3f43'), pig1:pig('95502a a96033 ba7140 cb8453','60331f 70402a 7f4c34','d08a63','3d2217'), pig2:pig('bba48d cbb69f d9c7b1 e6d8c5','6b5a50 7b6a5e 8a7869','d9a79a','3f3430'), saddle, sheep, coat};
  /* The builders of this game, one for each colour of the team: jacket and boots in their colour, a cardboard viewer pushed up on the forehead, a parcel on the back. */
  function crew(){
    const CARD = shades('a87a48 b98a55 c79a64 d6ad78'), TAPE = toRgb('ead7ae'), STRAP = toRgb('6d4a2b'), LENS = toRgb('1b2733'), GLINT = toRgb('8fd8ff'), EYE = toRgb('fbfaf6'), GLOVE = shades('8a6238 9c7142 ab8050');
    // jacket; skin; hair and its cut: 0 short, 1 to the chin, 2 long, 3 curls; eyes; trousers; boots
    const LOOKS2 = [['d94a3c','c98f6b','33211c',3,'3f7a45','474d5c','5b3a25'],['3f8fe0','f0c9a8','ded8cc',1,'3b5fa8','57493f','2f3038'],['4cb548','70492f','1a1512',0,'3a2413','6a5a44','3a3530'],['f0b92e','b57a52','43291b',2,'24423f','3a5868','6b4a2a'],
      ['9a63e6','f3d3bd','2f7a7c',1,'6a3f8f','393548','26232f'],['f0862e','8a5a3c','14100f',3,'4a2c16','4c5942','33261e'],['ee78b4','e7b592','f0cc74',2,'2f7f8a','655570','e6ddd2'],['e6ebf0','d9a27c','8f3f2c',0,'4d6b2f','454d59','7d342d']];
    const step = (c, k) => c.map(v => Math.max(0,Math.min(255,k<1 ? v*k : v+(255-v)*(k-1)))|0), range = (hex, a=.74, b=1.16) => { const c = toRgb(hex); return [0,1,2,3].map(i => step(c, a+(b-a)*i/3)); };
    return Object.fromEntries(LOOKS2.map(([coat,flesh,hair,style,eye,cloth,shoe],who) => {
      const C = range(coat), F = range(flesh,.84,1.07), W = range(hair,.8,1.14), T = range(cloth), S = range(shoe), I = toRgb(eye), LIP = step(toRgb(flesh),.72), DARK2 = step(toRgb(coat),.56);
      return ['mate'+who, skin(MATE_BOXES, (name,f,x,y,z) => { const X = Math.abs(x), t = .32+.36*rnd()+light(f), front = f===4, back = f===5, side = f<2, long = style===2, chin = style===1 || long;
        if(name==='head'){
          if(f===3 || back && y>1 || side && (y>5 || z>1 && y>(chin ? 0 : 2))) return pick(W,t); if(f===2) return pick(F,t);
          if(front){ if(y>6 || y>5 && (X>3 || who%2 && X>2)) return pick(W,t); if(y>2 && y<4 && X>1 && X<3) return X<2 ? y>3 ? step(I,.7) : I : EYE; if(y>4 && y<5 && X>1 && X<3) return pick(W,.2); if(y>1 && y<2 && X<1) return LIP; if(y>1 && y<2 && X>2 && X<4) return pick(F,.95); }
          if(side && y>2 && y<4 && z>-1 && z<1) return pick(F,.05); return pick(F,t); }
        if(name==='head+'){
          if(front && y>5) return X>1 && X<3 && y<7 ? (y>6 && x<0 ? X>2 ? GLINT : LENS : y>6 && X<2 ? GLINT : LENS) : y>7 ? CARD[3] : pick(CARD,t);          // the viewer, with its two lenses
          if((side || back) && y>5 && y<6) return STRAP; if(side && y>6 && z<-2) return pick(CARD,t-.2); if(f===3 && z<-3) return CARD[3];
          if(style===3) return (f===3 || back && y>2 || side && (y>6 || z>0 && y>3)) && rnd()<.72 ? pick(W,t+.1) : null;
          if(chin && (back && y<5 || side && z>-1 && y<5)) return pick(W,t); if(style===0 && f===3 && z>-1 && rnd()<.4) return pick(W,t+.15); return null; }
        if(name==='body'){
          if(y>-1 && front && X<1) return pick(F,t); if(y<-11) return DARK2; if(front && X<.6) return y<-1 ? step(C[3],1.25) : C[0];                      // open at the neck, and a zip
          if(front && y>-10 && y<-8 && X>1.6 && X<4) return y>-9 ? DARK2 : pick(C,.1); if(front && x<-1 && x>-3 && y<-3 && y>-5) return y>-4 ? TAPE : CARD[1]; return pick(C,t+(y+6)*.02); }       // pockets, and a small box as a badge
        if(name==='body+'){
          if(long && back && y>-3) return pick(W,t); if(y>-1 && !front || y>-2 && front && X>2) return pick(C,.85);                                         // the collar
          if(back && X<3 && y<-3 && y>-10) return X<.6 ? TAPE : y>-4 || y<-9 ? CARD[0] : pick(CARD,t); if((front || back) && X>2.9 && X<4 && y<-1 && y>-9 || f===3 && X>2.9) return STRAP; return null; }        // the parcel and its straps
        const arm = name.startsWith('arm'), over = name.endsWith('+');
        if(arm) return over ? y>-8 && y<-6 ? pick(C,.9) : null : y<-8 ? pick(GLOVE,t) : y<-7 ? DARK2 : side && y>-3 && y<-1 ? step(C[3],1.3) : pick(C,t+(y+4)*.02);
        return over ? y<-7 && y>-9 ? pick(S,.9) : null : y<-11 ? step(S[0],.7) : y<-8 ? pick(S,t) : front && y>-7 && y<-5 && X<1.2 ? pick(T,.9) : pick(T,t); }, 64)];
    }));
  }
}
// small signs next to each other: a heart, and a puff of dust
const SIGNS = (() => { const px = new Uint8Array(16*8*4), sign = (ox, rows, colors) => rows.forEach((r,v) => [...r].forEach((k,u) => { if(k!=='.') px.set([...toRgb(colors[k]),255], (v*16+ox+u)*4); }));
  sign(0,['.11.11..','1231121.','1222221.','1222221.','.12221..','..121...','...1....','........'],{1:'a3122e',2:'ee3a55',3:'ffc2cb'}); sign(8,['..111...','.12221..','1222221.','1222221.','1222211.','.12211..','..111...','........'],{1:'c9d2da',2:'f4f8fb'});
  return px; })();

/* pictures of the things that go with them, for the inventory */
function drawThing(g, id){
  const own = art.things && art.things[id]; if(own){ g.imageSmoothingEnabled = own.width>60; g.drawImage(own,2,2,60,60); return; }                  // the picture of the pack
  const cut = (skin, u, v, w, h, x, y, W2, H2) => { const s = skin.w/64, c = document.createElement('canvas'); c.width = skin.w; c.height = skin.h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(skin.px),skin.w,skin.h),0,0); g.imageSmoothingEnabled = s>2; g.drawImage(c,u*s,v*s,w*s,h*s,x,y,W2,H2); };
  if(id===PIG){ cut(art.skins.pig0,8,8,8,8, 4,4,56,56); cut(art.skins.pig0,17,17,4,3, 18,32,28,21); return; }
  if(id===SHEEP){ cut(art.skins.coat,28,14,6,6, 2,2,60,60); cut(art.skins.sheep,8,8,6,6, 11,14,42,42); return; }
  if(id>=BUCKET && id<=FULL_LAVA){ const fill = id===FULL_WATER ? ['#2f86d8','#6cc7f3','#1f63b4'] : id===FULL_LAVA ? ['#f07a14','#ffd24a','#c8420a'] : ['#3a424d','#4b5563','#2b323c'], px = (x,y,w,h,c) => { g.fillStyle = c; g.fillRect(2+x*5,2+y*5,w*5,h*5); };
    px(2,1,8,1,'#59616d'); px(1,2,1,2,'#59616d'); px(10,2,1,2,'#59616d'); px(2,2,8,2,fill[0]); px(3,2,2,1,fill[1]); px(7,3,2,1,fill[2]); [[2,4,8],[2,5,8],[2,6,8],[3,7,6],[3,8,6],[3,9,6],[4,10,4]].forEach(([x,y,w],i) => { px(x,y,w,1,i%6===5 ? '#7f8894' : '#a6afba'); px(x,y,1,1,'#59616d'); px(x+1,y,1,1,'#dfe5ec'); px(x+w-1,y,1,1,'#59616d'); }); return; }
  if(EGGS[id]) return drawBeastIcon(g, EGGS[id], EGGS[id]==='tropical_fish' ? 0|0<<1|1<<4|0<<8 : EGGS[id]==='boat' ? id-BOAT : 0);
  const MORSELS = {[BONE]:['.........bb.','........bBBb','........bBBb','.......bBbb.','......bBb...','.....bBb....','....bBb.....','...bBb......','.bbBb.......','bBBb........','bBBb........','.bb.........'], [BEEF]:['............','....rrrr....','..rrRRRRrr..','.rRRfRRRRRr.','.rRfffRRRRr.','rRRfwfRRRfRr','rRRfffRRffRr','rRRRRRRRRRRr','.rRRRRfRRRr.','.rrRRRRRRrr.','...rrrrrr...','............'],
    [FISH]:['............','.........c..','........cCc.','.c.....cCCc.','cCc..ccCCCCc','cCCccCCCCeCc','.cCCCCCCCCCc','.cCCllllCCc.','cCCcclllcc..','cCc...cc....','.c..........','............'], [BERRIES]:['......g.....','.....gGg....','..g.gGGg....','.gGgGGg.....','..gGGg.mm...','...gg.mMpm..','..mm..mMMm..','.mMpm..mm...','.mMMm.mm....','..mm.mMpm...','.....mMMm...','......mm....'], [WEED]:['..g.....g...','..gG...gG...','...G...G....','.g.gG.gG.g..','.gG.G.G.gG..','..G.gGG.G...','..gG.G.gG...','...G.GgG....','...gGGG.....','....GGG.g...','....gGgG....','.....GG.....'], [BAMBOO]:['.........gG.','..gg....gGw.','..GGg..gGw..','...gGggGw...','.....gGwg...','....gGwgGGg.','...gGw..ggg.','..gGw.......','.gGwgg......','gGw.gGGg....','Gw...ggg....','w...........'], [SPIDEREYE]:['............','....rrrr....','..rrmMMmrr..','.rmMMpMMMmr.','.rMMwwpMMMr.','rmMweewpMMmr','rmMweewMMMmr','.rMMwwMMMMr.','.rmMMMMMMmr.','..rrmMMmrr..','....rrrr..r.','.........rr.'], [SLIMEBALL]:['............','....gggg....','..ggGGGGgg..','..gGGwGGGg..','.gGGwwGGGGg.','.gGGGGGGGGg.','.gGGGGGGgGg.','.gGGGGGGgGg.','..gGGGggGg..','..ggGGGGgg..','....gggg....','............']};
  const rows = MORSELS[id] || (id===SEEDS ? ['............','............','.....g......','....gYg.....','.....g..g...','..g....gYg..','.gYg....g...','..g..g......','....gYg..g..','.....g..gYg.','.........g..','............'] : id===WHEAT ? ['....y..y..y.','...yY.yY.yY.','...Yy.Yy.Yy.','....yYyY.y..','...y.YyYyY..','....yYyYy...','.....yYy....','....hHHh....','.....yY.....','....y.Yy....','...y..Y.y...','......y.....'] :
    id===SHEARS ? ['..t......t..','..tt....tt..','..st....ts..','...tt..tt...','...st..ts...','....tttt....','.....ss.....','....ttts....','..hhh..hhh..','..h.h..h.h..','..hhh..hhh..','............'] : id===CARROT || id===GOLDROOT ? ['.........gG.','........gG.g','.......GgGg.','......oogG..','.....oOOog..','....oOOOo...','...oOdOo....','..oOOOo.....','.oOdOo......','.oOOo.......','oOOo........','.oo.........'] :
    id===BONEMEAL ? ['............','............','.....bb.....','....bBBb....','...bBtBBb...','..bBBBBtBb..','.bBtBBBBBBb.','bBBBBBtBBBBb','bbBBtBBBBBbb','.bbbBBBBbbb.','...bbbbbb...','............'] :
    id===HOE ? ['..sssss.....','.stttts.....','..sss.ts....','......tww...','......wHw...','.....wHw....','....wHw.....','...wHw......','..wHw.......','.wHw........','wHw.........','ww..........'] :
    id===SHOVEL ? ['........sss.','.......stts.','......sttts.','......sttss.','.....wsss...','....wHw.....','...wHw......','..wHw.......','.wHw........','wHw.........','ww..........','............'] :
    id===AXE ? ['....sss.....','...sttts....','..sttttts...','..stttsww...','..stts.wHw..','...ss.wHw...','.....wHw....','....wHw.....','...wHw......','..wHw.......','.wHw........','.ww.........'] :
    id===POTATO ? ['............','....yyyy....','..yyYYYYyy..','.yYYYyYYYYy.','.yYYYYYYYYYy','yYYyYYYYyYYy','yYYYYYYYYYYy','yYYYYyYYYYYy','.yYYYYYYYyYy','.yyYYYYYYYy.','...yyyyyyy..','............'] :
    [BEETSEEDS,MELONSEEDS,PUMPKINSEEDS,TORCHSEEDS].includes(id) ? ['............','.....gg.....','....gYYg....','.....gg..gg.','..gg....gYYg','.gYYg....gg.','..gg..gg....','.....gYYg...','.gg...gg..g.','gYYg.....gYg','.gg.......g.','............'] :
    id===PITCHERPOD ? ['............','.....gG.....','....gGG.....','....cCc.....','...cCCCc....','..cCCCCCc...','..cCcCcCc...','..cCcCcCc...','..cCcCcCc...','...cCCCc....','....ccc.....','............'] :
    id===FLINT ? ['............','.sssss......','.stttts.....','.st..sts....','.st...ss....','.sts........','..sts..hh...','...ss.hHHh..','.....hHHoHh.','.....hHHHh..','......hhh...','............'] :
    id===SADDLE ? ['............','.hhh....hhh.','.hHHhhhhHHh.','.hHHHHHHHHh.','..hHHHHHHh..','..hhhhhhhh..','..h......h..','..h......h..','.sss....sss.','.s.s....s.s.','.sss....sss.','............'] :
    ['..........ww','.........w.t','........w..t','.......w...t','......w....t','.....w.....t','....w......t','...w......g.','..w......gog','.w........oO','w.........oO','...........o']);
  const C = {g:'#4f9a2a',G:'#79c43f',o:'#d9681c',O:'#f58a2e',d:'#c25510',h:'#e0b04e',H:'#a03a31',s:'#b9c1c9',w:'#8f6234',y:'#c99a2e',Y:'#efd068',t:'#eef3f6',b:'#b9b29c',B:'#f1ecdc',r:'#8f2a24',R:'#c9443a',f:'#f0b7a8',c:'#7d683f',C:'#bba476',l:'#e8dfc6',e:'#17131a',m:'#8e1622',M:'#d4303c',p:'#ffa7a0'}; if(id===BEEF) C.w = '#fbeee6'; if(id===FLINT) Object.assign(C,{s:'#858f9a',h:'#1d2027',H:'#434a56',o:'#7d8794'}); if(id===BONEMEAL) Object.assign(C,{b:'#b8bcc2',B:'#eceff2',t:'#ffffff'}); if([HOE,SHOVEL,AXE].includes(id)) Object.assign(C,{s:'#7d8791',t:'#dfe5ea',w:'#5e4123',H:'#94693a'}); if(id===POTATO) Object.assign(C,{y:'#a67a35',Y:'#dcb765'}); if(id===BEETSEEDS) Object.assign(C,{g:'#7d6638',Y:'#c4a866'}); if(id===MELONSEEDS) Object.assign(C,{g:'#1d1a16',Y:'#4a4138'}); if(id===PUMPKINSEEDS) Object.assign(C,{g:'#b09a5e',Y:'#f0e4b8'}); if(id===TORCHSEEDS) Object.assign(C,{g:'#1f5a4c',Y:'#e8842e'}); if(id===PITCHERPOD) Object.assign(C,{c:'#8a6a3a',C:'#cda96a',g:'#2b7a5f',G:'#63bd8e'}); if(id===WEED) Object.assign(C,{g:'#1f5f3a',G:'#3a9456'}); if(id===BAMBOO) Object.assign(C,{g:'#3f7d24',G:'#6fb03a',w:'#a6d85e'}); if(id===SPIDEREYE) Object.assign(C,{r:'#5a0f1c',w:'#f2d9d9',p:'#ff8f96'}); if(id===SLIMEBALL) Object.assign(C,{g:'#3f8f35',G:'#7ccf6b',w:'#d9f7cf'}); if(id===GOLDROOT) Object.assign(C,{o:'#d99a1c',O:'#ffd75a',d:'#b97a12'}); rows.forEach((r,y) => [...r].forEach((k,x) => { if(C[k]){ g.fillStyle = C[k]; g.fillRect(2+x*5,2+y*5,5,5); } }));
}
