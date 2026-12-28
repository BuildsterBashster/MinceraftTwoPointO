/* ---------- loose blocks ----------
   Blocks that are not part of the land: they fly, spin and put themselves together into things. Every kind goes to the graphics chip in one go, however many there are.
   What a block is made of: its number among the blocks, or the name of one of the pictures below. */
const STUFFS = {
  // cardboard: folds along the edges, a strip of tape around the middle
  card:(f,x,y,r) => { const edge = Math.min(x,y,15-x,15-y), tape = f<4 ? x>5 && x<10 && (y<5 || f===3 || f===2) : x>5 && x<10 && y<5; return tape ? shade([232,212,168],.95+.07*r) : edge<1 ? [146,104,60] : shade([200,155,101],(y&1 ? 1 : .955)+.06*(r-.5)+(edge<2 ? .05 : 0)); },
  // plain and pale, to be given a colour, with a lit edge as the blocks in the world have
  plain:(f,x,y,r) => { const e = Math.min(x,y,15-x,15-y); return shade([240,240,240], (e<1 ? y<1 ? 1.06 : .86 : 1)-.03*r); },
  smooth:() => [255,255,255]
};
const shade = (c, k) => c.map(v => Math.max(0,Math.min(255,v*k))|0);
function looseSkin(kind){                                                // six sides in one picture, as cubeSkin does it
  if(typeof kind==='number'){ const s = cubeSkin(kind), n = s.w/4; if(van.want!=='vanilla') for(let q=0;q<8;q++) for(let i=0;i<n;i++) for(const [x,y,k] of [[i,0,1.16],[i,n-1,.74],[0,i,.86],[n-1,i,.86]]){ const o = (((q>>2)*n+y)*s.w+(q&3)*n+x)*4; for(let c=0;c<3;c++) s.px[o+c] = Math.min(255,s.px[o+c]*k); } return s; }
  const px = new Uint8Array(64*32*4); let seed = 77; const rnd = () => (seed = Math.imul(seed,48271)%2147483647, (seed&0xffff)/65536);
  for(const [f,u,v] of [[1,0,16],[4,16,16],[0,32,16],[5,48,16],[3,16,0],[2,32,0]]) for(let y=0;y<16;y++) for(let x=0;x<16;x++) px.set([...STUFFS[kind](f,x,y,rnd()),255], ((v+y)*64+u+x)*4); return {w:64, h:32, px};
}
function cube(kind, x, y, z, w, h, d, q, light=1, tint=PLAIN){           // the middle of it in the world, its size, how it is turned, how light it is there
  const name = 'loose'+kind; let s = G.loose.get(name); if(!s) G.loose.set(name, s = heapOf(BODIES.cube, 24, [[3,gl.FLOAT,0],[2,gl.FLOAT,12],[1,gl.FLOAT,20]], [4,4,3,3])); s.kind = kind;
  if((s.n+1)*14>s.data.length){ const more = new Float32Array(s.data.length*2); more.set(s.data); s.data = more; } const o = s.n++*14, a = s.data;
  a[o] = x-view.x; a[o+1] = y-view.y; a[o+2] = z-view.z; a[o+3] = van.on ? 255 : cine.on ? 240 : light; a[o+4] = q.x; a[o+5] = q.y; a[o+6] = q.z; a[o+7] = q.w; a[o+8] = w; a[o+9] = h; a[o+10] = d; a[o+11] = tint[0]; a[o+12] = tint[1]; a[o+13] = tint[2];
}
function drawLoose(){
  if(titleShows()) looseThings(); let u = null; gl.activeTexture(gl.TEXTURE5);
  for(const [name,h] of G.loose) if(h.n){ if(!G.skins[name]) G.skins[name] = {tex:skinTexture(looseSkin(h.kind)), high:32}; u = u || use(prog('cube')); gl.bindTexture(gl.TEXTURE_2D,G.skins[name].tex); gl.uniform2f(u.uSheet,64,32); drawHeap(u,h); }
}
