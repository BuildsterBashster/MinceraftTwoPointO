/* ---------- block textures, painted once at start-up ----------
   Each layer holds 8 x 8 blocks of 16 x 16 pixels, so patterns only repeat every 8 blocks. Row 0 is the bottom.
   Layers: 0 grass top, 1 grass side, 2 dirt, 3 stone, 4 bark, 5 wood end, 6 leaves, 7 brick, 8 sand, 9 gold, 10 snow, 11 dirt top, 12 sand top.
   14-44 are the island blocks: 14 to 25 cherry, pine and jungle wood, leaves and planks; 26 to 35 red sand, clays, sandstone and moss;
   36 to 44 snowy grass, ices, stones, copper ore and cobbles; 45 to 53 birch, flowering leaves and dark oak; 54 to 57 cactus and pumpkin;
   58 to 67 calcite, lava, rooted dirt, gravel, mossy cobbles, wool, copper, old green copper and hay; 68 pine needles under snow. They repeat every 4 blocks, which halves the painting time.
   Plants have a picture each, one block wide and room for two high; water has its own set, with one picture per moment. */
const TEX = 128, LAYERS = 69, LEAFKINDS = 22;
function paintTextures(){
  const blocks = new Uint8Array(TEX*TEX*4*LAYERS), water = new Uint8Array(TEX*TEX*4), plants = new Uint8Array(16*32*4*LEAFKINDS);
  let out = blocks;
  let seed = 20261225, span = TEX;                              // span: how many pixels a pattern covers before it repeats
  const rnd = () => { seed = seed+0x6D2B79F5|0; let t = Math.imul(seed^seed>>>15,1|seed); t = t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  const int = n => rnd()*n|0;
  const hex = h => [0,2,4].map(i=>parseInt(h.slice(i,i+2),16));
  const ramp = s => s.split(' ').map(hex);
  const put = (l,x,y,c,a=255) => { const i = ((y&span-1)*TEX+(x&span-1)+l*TEX*TEX)*4; out[i]=c[0]; out[i+1]=c[1]; out[i+2]=c[2]; out[i+3]=a; };
  const each = (l,f) => { for(let y=0;y<span;y++) for(let x=0;x<span;x++) put(l,x,y,f(x,y)); };
  const pick = (r,t) => r[Math.max(0,Math.min(r.length-1,t*r.length|0))];
  // random tones in w x h pixel patches, and the same smoothed; both wrap around
  const patch = (w,h=w) => { const n=span/w, v=Float32Array.from({length:n*span/h},rnd); return (x,y)=>v[(x/w|0)+(y/h|0)*n]; };
  const soft = (w,h=w) => { const n=span/w, m=span/h, v=Float32Array.from({length:n*m},rnd), s=t=>t*t*(3-2*t);
    return (x,y)=>{ const i=x/w|0, j=y/h|0, a=s(x/w-i), b=s(y/h-j), g=(p,q)=>v[(p%n)+(q%m)*n];
      return (g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b; }; };
  const dash = (l,x,y,w,c) => { for(let i=0;i<w;i++) put(l,x+i,y,c); };

  // 0 grass from above: calm patches with loose lighter blades
  { const r=ramp('4a8420 518921 588f24 5f9627 67a02b'), a=soft(16), b=soft(32), c=patch(4,2), d=patch(1);
    each(0,(x,y)=>pick(r,.1+.34*a(x,y)+.24*b(x,y)+.2*c(x,y)+.12*d(x,y)));
    for(let i=0;i<190;i++){ const x=int(128), y=int(128), w=2+int(3), k=hex(rnd()<.72?'77b334':'447d1c'); dash(0,x,y,w,k); if(rnd()<.4) dash(0,x+1,y+1,w-1,k); } }
  // 2 dirt, also the lower part of 1, the grass side
  const dirt = l => { const r=ramp('86501f 8f5725 98602b a26931 ab7238'), a=soft(16,8), b=patch(4,2), c=patch(2), d=patch(1);
    each(l,(x,y)=>pick(r,.06+.36*a(x,y)+.22*b(x,y)+.2*c(x,y)+.16*d(x,y)));
    for(let i=0;i<330;i++){ const light=rnd()<.68, x=int(128), y=int(128); dash(l,x,y,1+int(2),hex(light?(rnd()<.5?'c48d50':'b98146'):'6f3f18')); } };
  dirt(2); dirt(1);
  { const g=ramp('477f1b 559323 64a52b 74b534 8ecb48'), low=ramp('6a3c17 76451b');
    for(let row=0;row<8;row++){
      const wave=soft(8), top=row*16+15; let x=0, drip=0;
      while(x<TEX){                                              // turf hangs over the edge in uneven strands
        const w=1+int(3), deep=2+Math.round(wave(x,row)*2.4)+(drip--<=0?(drip=2+int(4),1+int(4)):0);
        for(let i=0;i<w&&x<TEX;i++,x++){
          for(let k=0;k<deep;k++) put(1,x,top-k,k===0?g[4]:k===deep-1?g[rnd()<.5?0:1]:pick(g,.25+.5*(1-k/deep)+.18*rnd()));
          put(1,x,top-deep,low[0]); if(rnd()<.5) put(1,x,top-deep-1,low[1]);
        }
      } } }
  // 3 stone: long uneven layers with a light upper edge, broken by a few short cracks
  { const r=ramp('474c56 555b65 626871 6d737c 798087 899097'), grain=patch(2,1), wide=soft(16,8), broad=soft(64,32);
    const edge=[]; for(let y=0;y<TEX;){ edge.push(y); y+=3+int(6); }
    const bend=edge.map(()=>soft(16,128)), tone=edge.map(()=>rnd());
    each(3,(x,y)=>{ let k=edge.length-1, top=TEX, low=0;
      for(let i=0;i<edge.length;i++){ const e=edge[i]+Math.round((bend[i](x,0)-.5)*4); if(i&&y<e){ k=i-1; top=e; break; } low=e; }
      let v=.17+tone[k]*.26+broad(x,y)*.2+(wide(x,y)-.5)*.34+(grain(x,y)-.5)*.13+.18;
      if(y===top-1) v+=.2; else if(y<=low) v-=.3;
      return pick(r,v); });
    for(let i=0;i<46;i++){ let x=int(128), y=int(128); for(let k=2+int(4);k>0;k--){ put(3,x,y,r[0]); put(3,x+1,y,r[4]); y--; if(rnd()<.35) x++; } } }
  // 4 bark and 5 the cut end of a trunk
  { const r=ramp('3f2214 4f2d1a 623b22 754a2b 895a35');
    for(let x=0;x<TEX;){ const w=1+int(3), base=rnd();
      for(let y=0;y<TEX;){ const h=5+int(15), t=.12+base*.55+(rnd()-.5)*.3;
        for(let j=0;j<h&&y<TEX;j++,y++) for(let i=0;i<w;i++) put(4,x+i,y,pick(r,t+(i===0?.14:0)-(j===0?.25:0))); }
      x+=w; }
    const e=ramp('a87443 b98350 c6915b'), n=patch(1);
    each(5,(x,y)=>{ const d=Math.max(Math.abs((x&15)-7.5),Math.abs((y&15)-7.5)); return d>7?r[1]:d>6?r[3]:pick(e,((d|0)%2?.7:.25)+(n(x,y)-.5)*.35); }); }
  // 6 leaves: clumps in clumps
  { const r=ramp('256a12 2f7d17 3b911c 48a322 58b52a'), a=soft(16), b=patch(4), c=patch(2), d=patch(1);
    each(6,(x,y)=>pick(r,-.02+.3*a(x,y)+.34*b(x,y)+.26*c(x,y)+.14*d(x,y)));
    for(let i=0;i<150;i++){ const x=int(128), y=int(128); dash(6,x,y,1+int(2),hex(rnd()<.55?'1d5a0f':'6cc638')); } }
  // 7 brick
  { const r=ramp('9c432c a94c33 b6573c c26447 cf7455'), n=patch(1), tone=Float32Array.from({length:512},rnd);
    each(7,(x,y)=>{ const row=y>>2, sx=x+(row&1)*4&127; if((y&3)===0||(sx&7)===0) return hex(n(x,y)<.5?'c9baa8':'d5c8b7');
      return pick(r,.12+tone[(sx>>3)+row*16]*.55+(n(x,y)-.5)*.2+((y&3)===3?.18:0)); }); }
  // 8 sand
  { const r=ramp('dcc686 e4d093 ebd9a0 f2e3b0'), a=soft(16,8), b=patch(8,1), c=patch(1); each(8,(x,y)=>pick(r,.05+.4*a(x,y)+.3*b(x,y)+.2*c(x,y))); }
  // 9 gold: a bevelled bar per block
  { const r=ramp('d9971a eaae24 f6c335 fcd650 ffe985'), n=patch(2,1);
    each(9,(x,y)=>{ const u=x&15, v=y&15; if(v===15||u===0) return r[4]; if(v===0||u===15) return r[0]; if(v===14||u===1) return r[3]; if(v===1||u===14) return r[1];
      return pick(r,.42+(((u-v+32)%11)<3?.28:0)+(n(x,y)-.5)*.16); }); }
  // 10 snow
  { const r=ramp('dbe8f4 e6f0f9 f1f7fc ffffff'), a=soft(16), b=patch(4,2), c=patch(1); each(10,(x,y)=>pick(r,.15+.45*a(x,y)+.25*b(x,y)+.12*c(x,y))); }
  // water: slow bright dashes
  out = water;
  { const r=ramp('1b7cc9 2187d3 2993dc 329ee4'), a=soft(16,8), b=soft(32); each(0,(x,y)=>pick(r,.55*a(x,y)+.42*b(x,y)));
    for(let i=0;i<120;i++){ const x=int(128), y=int(128), w=3+int(6); dash(0,x,y,w,hex('6cc7f3')); if(rnd()<.4) dash(0,x+2,y+1,w-3,hex('a5e1fa')); } }
  out = blocks;
  // plants: 0-3 low tufts, 4-7 tall grass, 8-11 flowers
  { const g=ramp('3f7a17 4f8f1f 62a42a 78b936 93cd4c'), clear=hex('5c9c28');
    for(let i=0;i<plants.length;i+=4) plants.set([...clear,0],i);
    const dot=(k,x,y,c)=>{ if(x>=0&&x<16&&y>=0&&y<16) plants.set([...c,255],(k*512+y*16+x)*4); };
    for(let k=0;k<8;k++) for(let b=0,n=k<4?7:9;b<n;b++){
      const x=1.5+(b+.2+rnd()*.6)*13/n, h=(k<4?3:8)+int(k<4?5:7), lean=(x-8)*.05+(rnd()-.5)*.22, wide=rnd()<.6, shade=rnd()*.22;
      for(let y=0;y<h;y++){ const px=Math.floor(x+lean*y*(y/h)), c=pick(g,.08+shade+.72*y/h); dot(k,px,y,c); if(wide&&y<h-1) dot(k,px+1,y,c); } }
    [['fff27a','fdd835','e89a1c'],['ffffff','eef3fa','f7c531'],['ff8a6b','ee4f3c','7a1f1a'],['cfa6ff','a873ee','fbe06a']].forEach((f,i)=>{
      const k=8+i, [hi,mid,eye]=f.map(hex), h=6+int(3);
      for(let y=0;y<h;y++) dot(k,8,y,g[y<2?0:1]); dot(k,7,2,g[2]); dot(k,6,3,g[3]); dot(k,9,3,g[2]); dot(k,10,4,g[3]);
      for(let y=0;y<4;y++) for(let x=0;x<4;x++) if(!((x===0||x===3)&&(y===0||y===3))) dot(k,6+x,h+y,y>1?hi:mid);
      dot(k,7,h+1,eye); dot(k,8,h+1,eye); dot(k,8,h+2,eye); }); }
  // 11 and 12: dirt and sand seen from above
  dirt(11);
  { const r=ramp('dcc686 e4d093 ebd9a0 f2e3b0'), a=soft(16), b=patch(4,2), c=patch(1); each(12,(x,y)=>pick(r,.05+.42*a(x,y)+.28*b(x,y)+.2*c(x,y))); }
  /* ---- island blocks ---- */
  span = 64;
  const some = (n,f) => { for(let i=0;i<n;i++) f(int(64),int(64)); };
  const barkOf = (l,r,mark) => { r = ramp(r);
    for(let x=0;x<span;){ const w=1+int(3), base=rnd(); for(let y=0;y<span;){ const h=4+int(12), t=.1+base*.55+(rnd()-.5)*.32; for(let j=0;j<h&&y<span;j++,y++) for(let i=0;i<w;i++) put(l,x+i,y,pick(r,t+(i===0?.14:0)-(j===0?.24:0))); } x+=w; }
    mark(r); };
  const endOf = (l,r,bark) => { const e=ramp(r), b=ramp(bark), n=patch(1); each(l,(x,y)=>{ const u=(x&15)-7.5, v=(y&15)-7.5, d=Math.max(Math.abs(u),Math.abs(v),(Math.abs(u)+Math.abs(v))*.72); return Math.max(Math.abs(u),Math.abs(v))>7?b[1]:d>6?b[3]:pick(e,((d|0)%2?.7:.25)+(n(x,y)-.5)*.35); }); };
  const leafOf = (l,r,light,dark,n) => { r=ramp(r); const a=soft(16), b=patch(4), c=patch(2), d=patch(1); each(l,(x,y)=>pick(r,-.02+.3*a(x,y)+.34*b(x,y)+.26*c(x,y)+.14*d(x,y))); some(n,(x,y)=>dash(l,x,y,1+int(2),hex(rnd()<.55?light:dark))); };
  const boardsOf = (l,r) => { r=ramp(r); const g=patch(4,1), n=patch(1);                                     // boards four pixels high, joints staggered
    for(let row=0;row<16;row++) for(let x=int(16),end=x+64;x<end;){ const w=Math.min(end-x,16+int(3)*8), t=.3+rnd()*.32;
      for(let i=0;i<w;i++) for(let j=0;j<4;j++) put(l,x+i,row*4+j,pick(r,t+(g(x+i&63,row*4+j)-.5)*.26+(n(x+i&63,row*4+j)-.5)*.08+(j===3?.18:j===0?-.34:0)-(i===w-1?.3:0))); x+=w; } };
  const clayOf = (l,r) => { r=ramp(r); const a=soft(16,8), b=patch(8,1), c=patch(2,1); each(l,(x,y)=>pick(r,.1+.36*a(x,y)+.26*b(x,y)+.2*c(x,y))); some(16,(x,y)=>dash(l,x,y,1+int(3),r[0])); };
  const speckOf = (l,r,n,light,dark) => { r=ramp(r); const a=soft(16), b=patch(4,2), c=patch(2), d=patch(1); each(l,(x,y)=>pick(r,.04+.26*a(x,y)+.24*b(x,y)+.24*c(x,y)+.22*d(x,y))); some(n,(x,y)=>{ const k=hex(rnd()<.5?light:dark); dash(l,x,y,1+int(2),k); if(rnd()<.4) put(l,x,y+1,k); }); };
  const iceOf = (l,r,n,light,down) => { r=ramp(r); const a=soft(32), b=soft(16,8), c=patch(4,2); each(l,(x,y)=>pick(r,.08+.34*a(x,y)+.3*b(x,y)+.2*c(x,y))); some(n,(x,y)=>{ const k=hex(light); for(let i=3+int(6);i>0;i--){ put(l,x,y,k); x++; y+=down; if(rnd()<.35) x++; } }); };
  barkOf(14,'35202b 482c39 5c3a48 704a58 845d6a',()=>some(34,(x,y)=>dash(14,x,y,3+int(4),hex(rnd()<.6?'a98a94':'2b1822'))));          // cherry: smooth, with pale rings
  endOf(15,'d59a92 e2aca2 edbfb4','35202b 482c39 5c3a48 704a58');
  leafOf(16,'d0668f e07fa6 ec99bb f6b5cf fccfe0','fff1f7','b84a78',52);
  barkOf(17,'2a1d14 3b291c 4d3726 604632 735640',()=>some(20,(x,y)=>{ for(let i=0;i<5;i++) put(17,x+(i>2?1:0),y+i,hex('1f140d')); }));  // pine: dark, with upright cracks
  endOf(18,'8d6843 a07a50 b38c5e','2a1d14 3b291c 4d3726 604632');
  leafOf(19,'174638 1f5744 296a51 357d5e 44906c','6fb48c','10352b',46);
  barkOf(20,'4a3a1a 5e4b23 745e2e 8a723a 9f8648',()=>some(30,(x,y)=>dash(20,x,y,2+int(3),hex(rnd()<.6?'6f8f35':'3a2d12'))));          // jungle: golden, with moss
  endOf(21,'b48c55 c69e66 d8b17a','4a3a1a 5e4b23 745e2e 8a723a');
  leafOf(22,'1f6410 2a7a16 38911d 49a726 5fbd34','8fdb50','164b0c',50);
  boardsOf(23,'8f6936 a67d44 ba9053 cca264 dcb578'); boardsOf(24,'c98583 d99a95 e6aea7 f0c1b9 f8d4cc'); boardsOf(25,'4a3420 5e4429 725534 866640 99774c');
  { const r=ramp('b45a1f c06727 cc7531 d8843d'), a=soft(16,8), b=patch(8,1), c=patch(1); each(26,(x,y)=>pick(r,.05+.4*a(x,y)+.3*b(x,y)+.2*c(x,y))); }
  clayOf(27,'a05a40 ac644a b87055 c47c61'); clayOf(28,'b65f24 c46b2c d17836 dd8743'); clayOf(29,'c68f2c d49d38 e1ab45 ecb956'); clayOf(30,'d9c0aa e4cdb9 eedac8 f6e6d6'); clayOf(31,'923423 a03f2c ae4a36 bb5742'); clayOf(32,'573422 643e2a 714933 7e543c');
  { const r=ramp('cbae6c d8bd7f e4cc92 eedaa6 f6e6ba'), a=soft(32,8), n=patch(4,1), c=patch(1); each(33,(x,y)=>{ const v=y&15; return pick(r,.14+.3*a(x,y)+.3*n(x,y)+.12*c(x,y)+(v>13?.24:v===13?-.12:v<2?-.22:0)); }); some(22,(x,y)=>dash(33,x,y,4+int(8),hex('bf9f5c')));
    const b=soft(16), d=patch(2); each(34,(x,y)=>pick(r,.3+.34*b(x,y)+.22*d(x,y))); }
  leafOf(35,'44661c 537824 638a2d 749c38 86ae45','a9cb62','35520f',44);
  { const l=36, a=soft(16,8), b=patch(2), r=ramp('86501f 8f5725 98602b a26931 ab7238'), w=ramp('cfe0ef e2eef8 f4faff ffffff');               // earth under a cap of snow
    each(l,(x,y)=>pick(r,.06+.4*a(x,y)+.42*b(x,y))); some(60,(x,y)=>put(l,x,y,hex(rnd()<.6?'c48d50':'6f3f18')));
    for(let row=0;row<4;row++){ const wave=soft(8), top=row*16+15; for(let x=0;x<64;){ const k=1+int(4), deep=3+Math.round(wave(x,row*16)*2.6)+(rnd()<.3?1+int(2):0); for(let i=0;i<k&&x<64;i++,x++){ for(let j=0;j<deep;j++) put(l,x,top-j,j===0?w[3]:j===deep-1?w[0]:w[rnd()<.4?1:2]); put(l,x,top-deep,hex('6a3c17')); } } } }
  iceOf(37,'8ccdf5 9cd7f8 aee1fb c1ebfd',16,'eafaff',-1); iceOf(38,'74b4ec 83c0f1 95ccf5 a9d9f9',20,'d4f0ff',1); iceOf(39,'3f8cec 4f9cf2 62adf6 79bff9',18,'b5e4ff',-1);
  speckOf(40,'73797c 80868a 8d9396 9ba1a4',60,'b0b6b8','5e6467'); speckOf(41,'8c5546 9b6353 aa7261 b98170',64,'d3a493','70402f'); speckOf(42,'aeb2b8 bfc3c8 d0d3d7 e1e3e6',80,'f4f5f7','868c94');
  { const r=ramp('565c66 636972 6e747d 7a8088'), a=soft(16,8), g=patch(2,1); each(43,(x,y)=>pick(r,.1+.5*a(x,y)+.28*g(x,y)));                 // copper: nuggets with a green tarnish
    for(let by=0;by<4;by++) for(let bx=0;bx<4;bx++) for(let k=0;k<4;k++){ const x=bx*16+2+int(10), y=by*16+2+int(10), w=2+int(3);
      for(let j=0;j<2+int(2);j++) for(let i=0;i<w;i++) put(43,x+i-(j&1),y+j,hex(['c8662c','de7f3f','f09a5b'][int(3)])); put(43,x+w,y,hex('4fae90')); if(rnd()<.6) put(43,x-1,y+1,hex('6cc7a4')); dash(43,x,y-1,w,hex('474c56')); } }
  { const pts=[]; for(let j=0;j<8;j++) for(let i=0;i<8;i++) pts.push([i*8+rnd()*7,j*8+rnd()*7,rnd()]); const r=ramp('50565f 666c75 787e87 8a9099 9ba1a9'), n=patch(1);   // cobbles, each lit from above
    each(44,(x,y)=>{ let a=1e9,b=1e9,p=null; for(const q of pts){ let dx=Math.abs(x-q[0]), dy=y-q[1]; dx=Math.min(dx,64-dx); if(dy>32) dy-=64; if(dy<-32) dy+=64; const d=Math.hypot(dx,dy*1.15); if(d<a){ b=a; a=d; p=[q[2],dy]; } else if(d<b) b=d; }
      return b-a<1.1 ? hex('3b4049') : pick(r,.22+p[0]*.34+p[1]*.07+(n(x,y)-.5)*.14); }); }
  /* ---- the second batch ---- */
  barkOf(45,'c9c7bd dcdad1 ebe9e2 f6f5f0 fdfcf9',()=>some(46,(x,y)=>{ const n=2+int(5), k=hex(rnd()<.7?'35332f':'8b877c'); dash(45,x,y,n,k); if(n>4) dash(45,x+1,y+1,n-3,k); }));     // birch: white, with dark scars
  endOf(46,'d9c48f e5d3a3 f0e2ba','c9c7bd 4a4741 ebe9e2 dcdad1');
  leafOf(47,'6f9e36 84b344 9cc855 b3da6c c8e985','e4f7a6','547d27',50); boardsOf(48,'c4ab74 d3bc87 dfca99 ead9ad f4e7c4');
  leafOf(49,'35701f 458529 579a35 6bb044 80c456','a5dd74','27541a',36); some(30,(x,y)=>{ const a=hex('ee76b8'), b=hex('ffc2e2'); put(49,x,y,b); for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]) put(49,x+i,y+j,a); });          // with pink flowers
  barkOf(50,'20150c 2f2013 3f2c1a 523b24 675034',()=>some(26,(x,y)=>{ for(let i=0;i<7;i++) put(50,x+(i>3?1:0),y+i,hex('150d07')); }));
  endOf(51,'70522f 84643c 98774a','20150c 2f2013 3f2c1a 523b24'); leafOf(52,'193f12 235119 2f6521 3d7a2b 4d8f37','6cad4c','112d0c',46); boardsOf(53,'2c1b0e 3d2815 4d351e 5e4329 705236');
  { const g=ramp('2c6424 387a2c 479036 59a543 70ba56'), pale=hex('e6efc0'), n=patch(1), m=patch(1,4);                          // cactus: ridges with pale thorns
    each(54,(x,y)=>{ const u=x&15; return u===0||u===15?hex('1f4c1a'):u%4===2?g[4]:pick(g,.2+(u%4===0?-.1:.2)+m(x,y)*.4+n(x,y)*.12); });
    for(let by=0;by<4;by++) for(let bx=0;bx<4;bx++) for(let u=2;u<16;u+=4) for(let y=int(5);y<16;y+=4+int(3)){ put(54,bx*16+u,by*16+y,pale); put(54,bx*16+u+(rnd()<.5?1:-1),by*16+y,hex('b7c98a')); }
    each(55,(x,y)=>{ const u=Math.abs((x&15)-7.5), v=Math.abs((y&15)-7.5), d=Math.max(u,v); return d>7?hex('1f4c1a'):d>6?g[4]:pick(g,.35+(d%3<1?.3:0)+(n(x,y)-.5)*.3); }); }
  { const o=ramp('a94c0c c55f12 dd761d ee8c2c fba448'), n=patch(1,2);                                                         // pumpkin: ribs, and a stalk on top
    each(56,(x,y)=>{ const u=(x&15)%5, v=y&15; return pick(o,.36+[-.32,.05,.28,.2,-.02][u]+(v<2||v>13?-.18:0)+(n(x,y)-.5)*.24); });
    each(57,(x,y)=>{ const u=(x&15)-7.5, v=(y&15)-7.5, d=Math.hypot(u,v), a=Math.atan2(v,u)*8/6.2832; if(d<1.6) return hex(u+v<0?'8a9a44':'5f6f2a'); return pick(o,.42+(Math.abs(a-Math.round(a))>.36?-.3:.12)+(d>8?-.12:0)+(n(x,y)-.5)*.2); }); }
  { const r=ramp('cfd2cc dadcd6 e6e7e2 f1f2ee fafaf7'), a=soft(32,16), b=patch(4,2), c=patch(2); each(58,(x,y)=>pick(r,.1+.34*a(x,y)+.3*b(x,y)+.26*c(x,y))); some(40,(x,y)=>dash(58,x,y,2+int(4),hex(rnd()<.6?'bfc3bd':'ffffff'))); }   // calcite
  { const r=ramp('b8300a d44a0d ec6a12 fa8f1e ffb636 ffdb66'), a=soft(16), b=soft(8), c=patch(2); each(59,(x,y)=>pick(r,-.1+.55*a(x,y)+.42*b(x,y)+.22*c(x,y))); some(26,(x,y)=>dash(59,x,y,2+int(3),hex('fff0a0'))); }                       // lava
  { const a=soft(16), b=patch(4,2), c=patch(2), r=ramp('7d4b24 8b5630 99623a a86f45'); each(60,(x,y)=>pick(r,.05+.3*a(x,y)+.32*b(x,y)+.3*c(x,y)));                                             // earth full of pale roots
    some(30,(x,y)=>{ const k=hex(rnd()<.6?'d8b78c':'bd9464'); for(let i=3+int(6);i>0;i--){ put(60,x,y,k); y--; if(rnd()<.45) x+=rnd()<.5?1:-1; } }); }
  { const pts=[]; for(let j=0;j<16;j++) for(let i=0;i<16;i++) pts.push([i*4+rnd()*3.4,j*4+rnd()*3.4,rnd()]); const r=ramp('5d5a5a 726e6c 87827f 9c9792 b3ada6'), n=patch(1);          // gravel
    each(61,(x,y)=>{ let a=1e9,b=1e9,p=0; const ci=x>>2, cj=y>>2; for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++){ const q=pts[((cj+j)&15)*16+((ci+i)&15)]; let dx=Math.abs(x-q[0]), dy=Math.abs(y-q[1]); dx=Math.min(dx,64-dx); dy=Math.min(dy,64-dy); const d=dx+dy; if(d<a){ b=a; a=d; p=q[2]; } else if(d<b) b=d; } return b-a<.7?hex('4b4848'):pick(r,p*.85+n(x,y)*.15); }); }
  { const m=ramp('3c6a22 4c7f2b 5f9637 74ab47'), a=soft(16,8), b=patch(2); each(62,(x,y)=>{ const i=(44*TEX*TEX+y*TEX+x)*4, k=a(x,y)*.7+b(x,y)*.4; return k>.58?pick(m,(k-.55)*1.6+blocks[i]/420-.12):[blocks[i],blocks[i+1],blocks[i+2]]; }); }
  { const r=ramp('dde1e6 e8ebef f2f4f6 fcfdfe'), a=soft(16,8), n=patch(1); each(63,(x,y)=>pick(r,.2+.3*a(x,y)+((x>>1)+(y>>1)&1?.22:0)+((x+y)&3?0:-.16)+n(x,y)*.14)); }                                  // wool
  const plateOf = (l,r) => { r=ramp(r); const a=soft(16), n=patch(4,1), c=patch(2); each(l,(x,y)=>{ const u=x&15, v=y&15, edge=u===0||v===0?-.34:u===15||v===15?.3:u===1||v===14?.12:0, bolt=(u===2||u===13)&&(v===2||v===13)?-.34:0; return pick(r,.3+edge+bolt+.24*a(x,y)+.16*n(x,y)+.1*c(x,y)); }); };
  plateOf(64,'9c4c2b b75f38 cd7547 e08d5d f2ab7f'); plateOf(65,'2f7a68 3f9480 55ab95 6fc2aa 92d9c2');
  { const r=ramp('a87a14 c09222 d6aa33 e8c04a f7d76c'), a=patch(1,8), b=patch(1,4), n=patch(1), band=hex('9a3f1c');                                                                              // hay: straw, tied twice
    each(66,(x,y)=>{ const v=y&15; return v===4||v===11?band:v===3||v===10?hex('6f2a10'):pick(r,.1+.5*a(x,y)+.3*b(x,y)+.1*n(x,y)); });
    each(67,(x,y)=>{ const u=(x&15)-7.5, w=(y&15)-7.5, d=Math.max(Math.abs(u),Math.abs(w)); return pick(r,(d%2<1?.2:.55)+(n(x,y)-.5)*.6); }); }
  { const l=68, w=ramp('cfe0ef e2eef8 f4faff ffffff');                                                                        // pine needles with snow on top
    each(l,(x,y)=>{ const i=(19*TEX*TEX+y*TEX+x)*4; return [blocks[i],blocks[i+1],blocks[i+2]]; });
    for(let row=0;row<4;row++){ const wave=soft(8), top=row*16+15; for(let x=0;x<64;){ const k=1+int(3), deep=4+Math.round(wave(x,row*16)*3)+(rnd()<.3?2+int(2):0); for(let i=0;i<k&&x<64;i++,x++){ for(let j=0;j<deep;j++) put(l,x,top-j,j===0?w[3]:j===deep-1?w[0]:w[rnd()<.4?1:2]); put(l,x,top-deep,hex('153c31')); } } } }
  { // 16 once more: cherry blossom, calm pink with scattered small flowers, each four round petals around a darker heart
    let s2 = 7; const r2 = () => { s2 = s2+0x6D2B79F5|0; let t = Math.imul(s2^s2>>>15,1|s2); t = t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }, i2 = n => r2()*n|0;
    const base = ramp('e789b1 ea90b6 ed97bb'), cell = Float32Array.from({length:256},r2), P1 = hex('f8bfd4'), P2 = hex('f3aac6'), H1 = hex('cf5f92'), D = hex('de7fa9'), taken = [];
    each(16,(x,y)=>pick(base,.15+.7*cell[(x>>2)+(y>>2)*16]));
    const free = (x,y,r) => taken.every(([a,b,q])=>{ let dx=Math.abs(a-x), dy=Math.abs(b-y); dx=Math.min(dx,64-dx); dy=Math.min(dy,64-dy); return Math.max(dx,dy)>=r+q; });
    for(let n=0,t=0;n<62&&t<4000;t++){ const x=i2(64), y=i2(64); if(!free(x,y,3)) continue; taken.push([x,y,3.2]); n++; const c=r2()<.62?P1:P2;                  // big ones, five pixels wide
      const m=r2()<.5?-1:1, shade=r2()<.62?P2:P1; for(const [i,j,q] of [[-1,2,0],[0,2,0],[-1,1,0],[0,1,1],[1,1,0],[2,1,0],[1,0,1],[2,0,0],[0,-1,1],[1,-1,0],[0,-2,0],[1,-2,0],[-2,0,0],[-1,0,1],[-2,-1,0],[-1,-1,0]]) put(16,x+i*m,y+j,q?shade:c); put(16,x,y,H1); }
    for(let n=0,t=0;n<44&&t<4000;t++){ const x=i2(64), y=i2(64); if(!free(x,y,1.6)) continue; taken.push([x,y,1.7]); n++; for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]) put(16,x+i,y+j,P2); put(16,x,y,r2()<.5?H1:P1); }      // small ones
    for(let n=0,t=0;n<50&&t<3000;t++){ const x=i2(64), y=i2(64); if(!free(x,y,.8)) continue; taken.push([x,y,.8]); n++; put(16,x,y,D); } }
  for(let l=14;l<LAYERS;l++) for(let y=0;y<TEX;y++) for(let x=y<64?64:0;x<TEX;x++) blocks.copyWithin(((y+l*TEX)*TEX+x)*4,(((y&63)+l*TEX)*TEX+(x&63))*4,(((y&63)+l*TEX)*TEX+(x&63))*4+4);
  // plants 12-15: a pink flower, fern, dry bush, a blue flower. 16 lily pad, seen from above; 17 and 18 hanging vine with glowing berries and its tip; 19 tall purple flower; 20 torch, 21 rails
  { const g=ramp('3f7a17 4f8f1f 62a42a 78b936 93cd4c'), dry=ramp('6b4a26 85602f 9f763c'), dot=(k,x,y,c)=>{ if(x>=0&&x<16&&y>=0&&y<16) plants.set([...c,255],(k*512+y*16+x)*4); };
    for(let i=12*2048;i<plants.length;i+=4) plants.set([...hex(i<14*2048||i>=15*2048&&i<16*2048||i>=19*2048?'5c9c28':i<15*2048?'85602f':i<20*2048?'3f8a2c':'8a6a48'),0],i);
    [[12,'ffc6dd','f28bb5','c94f86',6],[15,'a9d4ff','5b9cf0','2c5fb8',8]].forEach(([k,a,b,c,h])=>{ [a,b,c]=[a,b,c].map(hex);
      for(const [x0,q] of k===12?[[4,h-2],[8,h],[11,h-3]]:[[8,h]]){ for(let y=0;y<q;y++) dot(k,x0,y,g[y<2?0:1]); dot(k,x0-1,1,g[2]); dot(k,x0+1,2,g[3]); for(let y=0;y<3;y++) for(let x=-1;x<2;x++) dot(k,x0+x,q+y,x===0&&y===1?hex('fff0a8'):y===2?a:y?b:c); } });
    for(const s of [-1,1]) for(let n=0;n<3;n++) for(let i=0;i<8-n;i++){ const x=Math.round(7.5+s*(.5+i*(.45+n*.28))), y=Math.round(i*(1.5-n*.36)); dot(13,x,y,g[1+Math.min(3,i>>1)]); if(i>1){ dot(13,x+s,y-1,g[2]); dot(13,x-s,y+1,g[3]); } }
    for(const [x,y,a,b,n] of [[7,0,0,1,5],[7,4,-1,1,6],[8,4,1,1,6],[7,3,-1,.5,6],[8,2,1,.6,6],[5,7,0,1,5],[10,6,0,1,6],[4,5,-1,.3,3]]) for(let i=0;i<n;i++) dot(14,Math.round(x+a*i),Math.round(y+b*i),dry[Math.min(2,i>>1)]);
    const pad=ramp('2f7a28 3b8f31 4aa53c 5fbb4c');
    for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const u=x-7.5, v=y-7.5, q=Math.hypot(u,v); if(q<7.6 && !(v>.5&&Math.abs(u-v*.3)<v*.3)) dot(16,x,y,pad[q>6.6?0:Math.abs(Math.sin(Math.atan2(v,u)*4))<.2?3:q>3.5?1:2]); }
    const vine=ramp('2c5a1c 3b7325 4d8c30 63a53e'), glow=ramp('e88a12 ffb52e ffe07a');
    for(const k of [17,18]) for(const [x,from,c] of [[4,k===18?7:0,1],[8,k===18?2:0,2],[11,k===18?9:0,1]]) for(let y=15;y>=from;y--){ dot(k,x,y,vine[c]); if((y+x)%4===1){ dot(k,x-1,y,vine[3]); dot(k,x-2,y-1,vine[2]); } if((y+x)%4===3){ dot(k,x+1,y,vine[3]); dot(k,x+2,y-1,vine[1]); }
      if((y*3+x)%7===2){ dot(k,x+1,y-1,glow[1]); dot(k,x+2,y-1,glow[2]); dot(k,x+1,y-2,glow[0]); dot(k,x+2,y-2,glow[1]); } }
    for(let y=0;y<10;y++) for(let x=7;x<9;x++) dot(20,x,y,hex(y>7?(x+y&1?'fff3b0':'ffd23f'):x===7?'6f4a24':'8d6233')); dot(20,7,10,hex('ffb42e')); dot(20,8,10,hex('ffe98a')); dot(20,8,11,hex('ff8a1e'));
    for(let y=0;y<16;y++) for(let x=0;x<16;x++){ if(y%4<2) dot(21,x,y,hex((x*5+y*3)%7<2?'5d4022':y%4?'8a6236':'75512b')); if(x===3||x===12) dot(21,x,y,hex('d5dbe0')); if(x===2||x===13) dot(21,x,y,hex('8d979f')); }
    const lilac=ramp('7a3fa8 9a5bc8 b97fe0 dab2f4');
    for(const [x0,q] of [[5,14],[10,11]]){ for(let y=0;y<q-4;y++) dot(19,x0,y,g[y%3?1:0]); dot(19,x0-1,3,g[2]); dot(19,x0-2,4,g[3]); dot(19,x0+1,5,g[2]); dot(19,x0+2,6,g[3]);
      for(let y=q-7;y<=q;y++) for(let x=-1;x<2;x++) if(y<q-1||x===0) dot(19,x0+x,y,lilac[(x*2+y*3+6)%4]); } }
  return {blocks:{data:blocks, size:TEX, grid:8}, plants:{data:plants, size:16, tall:1}, water:{data:water, size:TEX, grid:8, frames:1, order:[0], beat:1, crisp:false}};
}
