/* ---------- world engine: runs in the page and, as the same source, in background workers ---------- */
function makeEngine(T){                                                    // T: the lists of kinds.js
  "use strict";
  const CS=16, H=64, P=18, SEA=24, WATER=10;
  const GRASS=1, DIRT=2, STONE=3, WOOD=4, LEAVES=5, SAND=7, SNOW=9;
  // blocks that came with the island worlds
  const CHERRY=11, BLOSSOM=12, PINE=13, NEEDLES=14, JUNGLE=15, CANOPY=16, REDSAND=20, TERRA=21, ORANGE=22, YELLOW=23, WHITE=24, RED=25, BROWN=26,
    SANDSTONE=27, MOSS=28, SNOWY=29, ICE=30, PACKED=31, BLUEICE=32, ANDESITE=33, GRANITE=34, DIORITE=35, COPPER=36, COBBLE=37,
    BIRCH=38, BIRCHLEAF=39, FLOWERING=41, DARKWOOD=42, DARKLEAF=43, DARKPLANK=44, CACTUS=45, PUMPKIN=46, CALCITE=47, LAVA=48, ROOTED=49, GRAVEL=50, MOSSCOBBLE=51,
    WOOL=52, TEAL=54, HAY=55, SNOWNEEDLE=56, OAKPLANK=17, PINEPLANK=19;
  const idx=(x,y,z)=>(x+1)+P*((z+1)+P*y);
  /* what every number stands for. FORM: see kinds.js. FACES: the picture on each of the six sides (-x +x -y +y -z +z), SPIN: by how many quarters it is turned there.
     THIN: glass and the like, which lets colours through; SHINE: pictures that glow by themselves; FINE: pictures of 32 points, whose parts are counted in thirty-seconds; MODEL: which list of boxes it is made of.
     COARSE: what is left of it far away. SHAPE and VAR: which boxes, and which of its variants; STUFF: what it is made of; ITEM: what you hold when you pick it.
     LAMP: how brightly it shines. SWALLOW and SHUT: see light(). LEVEL: of water and lava, 0 is a source, 8 falls; DEEP: how high it stands in its cell */
  const N=4096, bytes=v=>new Uint8Array(N).fill(v||0), words=()=>new Uint16Array(N), FORM=bytes(), FACES=[0,1,2,3,4,5].map(words), SPIN=[0,1,2,3,4,5].map(()=>bytes()), THIN=bytes(), SHINE=new Uint8Array(2048), FINE=new Uint8Array(2048), MODEL=words(), MODELS=T.models, LEAFY=bytes(), GREEN=bytes(), LOG=bytes(), LAMP=bytes(), GLOW=bytes(), COARSE=words(), SHAPE=bytes(), VAR=bytes(), STUFF=words(), ITEM=words(),
    JOINS=bytes(), SWALLOW=bytes(15), SHUT=bytes(), LEVEL=bytes(), DEEP=new Float32Array(N), DRENCHED=new Uint8Array(512), STONES=[], CARVED=[];
  let seed=1, gen=1, perm=new Uint8Array(512);
  // gen 1 keeps older worlds exactly as they were; gen 2 adds shelves, bigger trees and thinner soil; gen 3 is the first island world; gen 4 has big lands and rivers
  // gen 5 is gen 4 with ponds on the blossom heights
  let tarnsOn=false;
  function setSeed(s,g){
    if(tarnsOn!==(g===5)){ tarnsOn=g===5; perm[1]=perm[2]; } if(g===5) g=4;
    const same=gen===(g||1); gen=g||1;
    if(s===seed && perm[1]!==perm[2]){ if(!same) chart(); return; }
    seed=s; let a=s>>>0;
    const rnd=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
    const p=[...Array(256).keys()];
    for(let i=255;i>0;i--){const j=rnd()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]];}
    for(let i=0;i<512;i++) perm[i]=p[i&255];
    chart();
  }
  function hash(x,z,n){
    let h=Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(seed+n,1442695041);
    h=Math.imul(h^h>>>13,1274126177); return ((h^h>>>16)>>>0)/4294967296;
  }
  const OWN=8192;                                                           // added to the number of a plant's picture when somebody put it there
  const GX=[1,-1,1,-1,1.41,-1.41,0,0], GZ=[1,1,-1,-1,0,0,1.41,-1.41];
  const fade=t=>t*t*t*(t*(t*6-15)+10), mix=(a,b,t)=>a+(b-a)*t;
  const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  function noise(x,z){
    const X=Math.floor(x), Z=Math.floor(z); x-=X; z-=Z;
    const i=X&255, j=Z&255;
    const g=(a,dx,dz)=>GX[a&7]*dx+GZ[a&7]*dz;
    const u=fade(x), v=fade(z);
    return mix(mix(g(perm[perm[i]+j],x,z), g(perm[perm[i+1]+j],x-1,z),u),
               mix(g(perm[perm[i]+j+1],x,z-1), g(perm[perm[i+1]+j+1],x-1,z-1),u), v);
  }
  function fbm(x,z,oct){ let s=0,a=1,n=0; for(let o=0;o<oct;o++){ s+=a*noise(x+o*17.3,z-o*9.1); n+=a; a*=.5; x*=2.03; z*=2.03; } return s/n; }
  function ridged(x,z,oct){ let s=0,a=1,n=0,w=1; for(let o=0;o<oct;o++){ let r=1-Math.abs(noise(x-o*5.7,z+o*3.9)); r*=r*w; w=Math.min(1,r*2); s+=a*r; n+=a; a*=.5; x*=2.1; z*=2.1; } return s/n; }
  const SPLINE=[[-2,8],[-.45,11],[-.2,18],[-.07,23],[.02,26],[.18,28],[.45,32],[2,37]];
  function spline(c){ let i=1; while(i<SPLINE.length-1 && c>SPLINE[i][0]) i++; const [x0,y0]=SPLINE[i-1],[x1,y1]=SPLINE[i]; return mix(y0,y1,smooth(x0,x1,c)); }

  /* ---- the island world ----
     One island per 128-block square, bent and stretched so the squares never show. The eleven kinds are laid out so that any
     island and the eight around it are all different: whichever way you go, the next shore is another land. */
  const SPAN=128, MEADOW=0, GROVE=1, REDROCK=2, FROST=3, PINES=4, HIGHJUNGLE=5, DUNES=6, CLIFFS=7, BIRCHES=8, PEAKS=9, SWAMP=10, LANDS=11;
  const isles=new Map(); let order=[], shift=0, bands=[];
  function chart(){
    isles.clear(); patches.clear(); tarns.clear(); order=[...Array(LANDS).keys()];
    for(let i=LANDS-1;i>0;i--){ const j=hash(i,3,70)*(i+1)|0; [order[i],order[j]]=[order[j],order[i]]; }
    shift=hash(5,5,71)*LANDS|0; bands=Array(48).fill(TERRA);                    // the colour of every level in red rock
    for(let y=0;y<48;){ const id=[ORANGE,YELLOW,WHITE,RED,BROWN,ORANGE,WHITE][hash(y,2,72)*7|0]; for(let n=id===WHITE||id===BROWN?1:1+(hash(y,3,72)*2.6|0);n>0&&y<48;n--) bands[y++]=id; y+=1+(hash(y,4,72)*3|0); }
  }
  function isleAt(gx,gz){
    const k=gx*65537+gz; let c=isles.get(k); if(c) return c;
    const a=hash(gx,gz,53)*6.283, e=1+(hash(gx,gz,55)-.5)*.36;
    c={gx,gz, x:(gx+.5)*SPAN+(hash(gx,gz,50)-.5)*62, z:(gz+.5)*SPAN+(hash(gx,gz,51)-.5)*62, r:46+hash(gx,gz,52)*26, kind:order[((gx+3*gz+shift)%LANDS+LANDS)%LANDS], v:hash(gx,gz,54), a, ca:Math.cos(a), sa:Math.sin(a), e}; c.hx=c.x; c.hz=c.z;
    isles.set(k,c); return c;
  }
  // height of one island at a place; s runs from 0 at the shore to 1 in the middle, and below 0 at sea
  function rise(c,s,x,z){
    if(s<0) return SEA-1.3+s*c.r*.32+noise(x/14,z/14)*.8;
    const n=fbm(x/44+c.v*90,z/44-c.v*70,3), edge=smooth(0,.2,s), shore=SEA-1.3+2.9*smooth(0,.07,s); let up=0;
    if(c.kind===MEADOW){
      up=9*smooth(.04,.5,s)+n*10*edge+7*smooth(-.05,.3,noise(x/37+c.v*40,z/37))*smooth(.06,.13,s);
      const f=(shore+up)/4, b=Math.floor(f); up=mix(up,(b+smooth(.62,.97,f-b))*4+.3-shore,.85*smooth(.1,.2,s));
    } else if(c.kind===GROVE) up=8*smooth(.04,.6,s)+n*8*edge;
    else if(c.kind===REDROCK){
      const m=noise(x/25+c.v*30,z/25)+.45*noise(x/11,z/11+c.v*20);
      up=2.2*edge+n*2*edge+smooth(.1,.24,s)*(smooth(.14,.22,m)*(13+6*noise(x/70,z/70+3))+smooth(.40,.48,m)*9);
    } else if(c.kind===FROST) up=3*smooth(.04,.4,s)+n*3*edge+smooth(.2,.7,s)*(3+27*ridged(x/40+c.v*9,z/40,3)**1.6);
    else if(c.kind===PINES) up=10*smooth(.04,.6,s)+n*11*edge;
    else if(c.kind===HIGHJUNGLE) up=2*edge+smooth(.08,.5,s)*(3+24*ridged(x/56+c.v*7,z/56,3)**1.4)+n*5*edge;
    else if(c.kind===DUNES){ const w=1-Math.abs(noise(x/19+z/55,z/38)); up=1.4*edge+3.6*w*w*edge+smooth(.3,.42,s)*smooth(.08,.17,noise(x/27+c.v*33,z/27))*10; }
    else if(c.kind===BIRCHES) up=9*smooth(.04,.6,s)+n*10*edge;
    else if(c.kind===PEAKS) up=2.5*edge+n*4*edge+smooth(.08,.5,s)*(4+30*ridged(x/34+c.v*11,z/34+c.v*5,3)**1.5);
    else if(c.kind===SWAMP) up=.9*edge+Math.max(0,n)*5*edge-4.6*smooth(.10,.32,noise(x/12+c.v*20,z/12)+.4*noise(x/5,z/5)-(gen===4?.14:0))*smooth(.05,.14,s);
    else { const t=s+.07*noise(x/9,z/9)+.10*noise(x/31,z/31+c.v*12); up=1.2*edge+17*smooth(.11,.17,t)+n*7*smooth(.2,.5,s); }
    return shore+up;
  }
  function islands(x,z){
    const wx=x+24*noise(x/58+3,z/58)+7*noise(x/19,z/19+8), wz=z+24*noise(x/58,z/58+7)+7*noise(x/19+5,z/19);
    const gx=Math.floor(wx/SPAN), gz=Math.floor(wz/SPAN); let a=null, b=null, sa=-9, sb=-9;
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){
      const c=isleAt(gx+i,gz+j), dx=wx-c.x, dz=wz-c.z; if(sa>-.5 && dx*dx+dz*dz>c.r*c.r*3.2) continue;          // too far to matter
      const u=(dx*c.ca+dz*c.sa)*c.e, v=(dz*c.ca-dx*c.sa)/c.e, s=1-Math.sqrt(u*u+v*v)/c.r;
      if(s>sa){ b=a; sb=sa; a=c; sa=s; } else if(s>sb){ b=c; sb=s; }
    }
    sa+=Math.max(0,noise(x/21+40,z/21-60)-.42)*1.5*smooth(-.55,-.2,sa);             // islets off the coast
    let h=rise(a,sa,x,z);
    if(sa-sb<.2 && sb>-.25) h=mix(rise(b,sb,x,z),h,.5+.5*smooth(0,.2,sa-sb));     // where two islands meet
    return {h:Math.floor(Math.max(9,Math.min(56,h))), kind:a.kind, s:sa, isle:a, turn:a.kind===CLIFFS?Math.atan2(wz-a.z,wx-a.x):0, c:1, river:0, water:SEA, bed:false};
  }

  /* ---- the river world ----
     A field is a patch of one kind of country, about 112 blocks wide. Several fields together make one big island, and where two big
     islands meet there is a river: so rivers never stop halfway, they join each other or the open sea. Brooks cut some islands into
     parts. Every island and every field on it has a height of its own, from meadows just above the water to plateaus with steep banks. */
  const FIELD=112, patches=new Map();
  // which piece of a coarse, uneven pattern a place belongs to
  function patch(n,size,uneven,x,z){
    const gx=Math.floor(x/size), gz=Math.floor(z/size); let best=null, near=1e9;
    for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++){
      const a=gx+i, b=gz+j, k=((a+32768)*65536+b+32768)*4+n; let p=patches.get(k);
      if(!p) patches.set(k,p={id:k,gx:a,gz:b,x:(a+.5)*size+(hash(a,b,100+n)-.5)*size*.7,z:(b+.5)*size+(hash(a,b,104+n)-.5)*size*.7,grow:(hash(a,b,108+n)-.5)*uneven,u:hash(a,b,112+n),v:hash(a,b,116+n)});
      const dx=x-p.x, dz=z-p.z, d=Math.sqrt(dx*dx+dz*dz)-p.grow; if(d<near){ near=d; best=p; }
    }
    return best;
  }
  const bigIsle=(x,z)=>patch(0,450,260,x,z);
  // everything bends, on three scales, so that rivers wind and no border is straight
  const bendX=(x,z)=>x+58*noise(x/170+3,z/170)+15*noise(x/54,z/54+8)+3*noise(x/13+2,z/13), bendZ=(x,z)=>z+58*noise(x/170,z/170+7)+15*noise(x/54+5,z/54)+3*noise(x/13,z/13+4);
  function fieldAt(gx,gz){
    const k=gx*65537+gz; let c=isles.get(k); if(c) return c;
    const x=(gx+.5)*FIELD+(hash(gx,gz,50)-.5)*88, z=(gz+.5)*FIELD+(hash(gx,gz,51)-.5)*88, big=bigIsle(x,z), part=patch(1,235,90,x,z), t=hash(gx,gz,57);
    const kind=order[((gx+3*gz+shift)%LANDS+LANDS)%LANDS], sea=big.v<.25 && big.id!==bigIsle(0,0).id, low=sea||big.u<.36, high=!low&&big.u>.7;
    // lift: how far the whole field stands above the shore. relief: how much of its hills it has
    let lift=(low?0:high?8:3)+(t<.35?0:t<.7?3:6)*(low?.4:1), relief=t<.4?.3:low?.55:.9;
    if(kind===REDROCK||kind===PEAKS||kind===CLIFFS){ lift*=.35; relief=1; } else if(kind===HIGHJUNGLE) relief=low?.7:.95; else if(kind===DUNES){ lift*=.35; relief=low?.6:.95; }
    else if(kind===FROST){ lift*=.25; relief=t<.45?.2:1; } else if(kind===SWAMP){ lift=0; relief=1; } else if(kind===GROVE) relief=Math.max(relief,.55);
    c={gx,gz,x,z,r:58,kind,v:hash(gx,gz,54),a:hash(gx,gz,53)*6.283,big,part,land:!sea||hash(gx,gz,56)<.4,small:sea?18+hash(gx,gz,55)*30:0,lift,relief,steep:hash(gx,gz,59)<.5,nb:null,run:[]};
    c.hx=x; c.hz=z; for(let i=0;i<7;i++){ const a=bendX(c.hx,c.hz)-c.hx, b=bendZ(c.hx,c.hz)-c.hz; c.hx=x-a; c.hz=z-b; }         // where its middle ends up after the bending
    isles.set(k,c); return c;
  }
  // what lies between two fields: 0 nothing, 1 a brook, 2 a river, 3 the sea
  const between=(c,n)=>!c.land||!n.land||c.small||n.small?3:n.big!==c.big?2:n.part!==c.part&&hash(n.part.gx+c.part.gx,n.part.gz+c.part.gz,58)<.5?1:0;
  // the fields that really touch this one. run: the ways down to the water. tips: where a brook between two others ends at this field
  function borders(c){
    if(c.nb) return c.nb; const all=[], ways=[]; c.nb=[]; c.tips=[];
    for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++) if(i||j) all.push(fieldAt(c.gx+i,c.gz+j));
    for(const n of all){
      const dx=n.x-c.x, dz=n.z-c.z, l=Math.sqrt(dx*dx+dz*dz), ux=dx/l, uz=dz/l, mx=(c.x+n.x)/2, mz=(c.z+n.z)/2; let lo=-300, hi=300, a0=null, b0=null;
      for(const o of all) if(o!==n){                                         // cut the dividing line wherever another field is closer
        const ox=o.x-c.x, oz=o.z-c.z, a=2*(ux*oz-uz*ox), r=(o.x*o.x+o.z*o.z-c.x*c.x-c.z*c.z-2*(mx*ox+mz*oz))/a; if(a>0){ if(r<hi){ hi=r; b0=o; } } else if(a<0 && r>lo){ lo=r; a0=o; }
      }
      if(hi-lo<.5) continue;
      const water=between(c,n), t=(lo+hi)/2; c.nb.push({n,ux,uz,m:mx*ux+mz*uz,water,long:hi-lo,x:mx-uz*t,z:mz+ux*t}); if(water) ways.push([(water===2?0:60)-(hi-lo),Math.atan2(mz+ux*t-c.z,mx-uz*t-c.x)]);
      if(!water) for(const [o,at] of [[a0,lo],[b0,hi]]) if(o && !between(c,o) && between(n,o)===1) c.tips.push([mx-uz*at,mz+ux*at]);
    }
    c.run=ways.sort((a,b)=>a[0]-b[0]).map(w=>w[1]); return c.nb;
  }
  function rise4(c,dw,x,z){                                                  // dw: blocks from the water's edge, below 0 in the water
    if(dw<=0) return SEA-1.3+dw*.34+noise(x/14,z/14)*.8;
    const s=Math.min(1,dw/58), shore=SEA-1.3+2.9*smooth(0,.07,s);
    const h=shore+(rise(c,s,x,z)-shore)*c.relief+c.lift*(c.steep?smooth(2.5,8,dw):smooth(3,34,dw));
    return h>45?45+(h-45)*.55:h;
  }
  function country(x,z){
    const wx=bendX(x,z), wz=bendZ(x,z), gx=Math.floor(wx/FIELD), gz=Math.floor(wz/FIELD); let c=null, near=1e9;
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){ const n=fieldAt(gx+i,gz+j), dx=wx-n.x, dz=wz-n.z, q=dx*dx+dz*dz; if(q<near){ near=q; c=n; } }
    const nb=c.nb||borders(c), sandy=()=>Math.max(1.5,7+11*noise(x/75+31,z/75-12)); let dw=99, side=99, other=null, way=null, isle=c;
    if(c.land){
      let sea=80, river=80, brook=80, a=null, b=null, q=null;                // how far it is to the nearest border of each sort
      for(let i=0;i<nb.length;i++){
        const k=nb[i], e=k.m-wx*k.ux-wz*k.uz;
        if(k.water===0){ if(e<side){ side=e; other=k.n; } } else if(k.water===2){ if(e<river){ river=e; b=k; } } else if(k.water===3){ if(e<sea){ sea=e; a=k; } } else if(e<brook){ brook=e; q=k; }
      }
      if(b){ dw=river-12-9*noise(x/130+20,z/130); way=b; }
      if(a){ const d=sea-sandy(); if(d<dw){ dw=d; way=a; } }
      if(q||c.tips.length){ const thin=3.8+2.2*noise(x/60-9,z/60); if(q&&brook-thin<dw){ dw=brook-thin; way=q; } for(const [a,b] of c.tips){ const d=Math.sqrt((wx-a)**2+(wz-b)**2)-thin; if(d<dw) dw=d; } }
      if(c.small){ const d=c.small-Math.sqrt(near); if(d<dw){ dw=d; way=null; } }
    } else {
      const coast=sandy(); dw=-60; for(const k of nb) if(k.n.land){ const n=k.n, dx=wx-n.x, dz=wz-n.z, d=n.small?n.small-Math.sqrt(dx*dx+dz*dz):wx*k.ux+wz*k.uz-k.m-coast; if(d>dw){ dw=d; isle=n; } }
    }
    if(dw<-6 && (!way||way.water===3)) dw+=Math.max(0,noise(x/21+40,z/21-60)-.4)*110*smooth(-40,-22,dw)*smooth(-6,-17,dw);          // sandbanks off the coast
    let h=rise4(isle,dw,x,z);
    if(other && dw>0 && side<13) h=mix((h+rise4(other,dw,x,z))/2,h,smooth(0,13,side));                             // two kinds of country meet
    return {h:Math.floor(Math.max(9,Math.min(56,h))), kind:isle.kind, s:Math.min(1,dw/58), isle, turn:isle.kind===CLIFFS?Math.atan2(wz-isle.z,wx-isle.x):0, c:1, river:0, water:SEA, bed:false, wx, wz, way};
  }
  // from the bent map back to the place in the world
  function unbend(x,z){ let a=x, b=z; for(let i=0;i<7;i++){ const p=bendX(a,b)-a, q=bendZ(a,b)-b; a=x-p; b=z-q; } return [a,b]; }
  /* A sunken basin beside a river: its floor lies fourteen blocks below the water next to it. The river spills in over the edge, a
     cave opens at the bottom and runs on below the river, and on the far side the ground climbs back up in steps. */
  const LOW=10;                                                              // water level at the bottom
  function basinOf(c){
    if(c.pit!==undefined) return c.pit; c.pit=null;
    const k=[MEADOW,GROVE,HIGHJUNGLE,CLIFFS,BIRCHES,PINES].includes(c.kind) && c.land && !c.small && borders(c).filter(k=>k.water===2).sort((a,b)=>b.long-a.long)[0];
    if(!k || hash(c.gx,c.gz,150)>(c.kind===CLIFFS?.95:.5)) return null;
    const R=14+hash(c.gx,c.gz,151)*5;
    for(let t=R+10;t<R+62;t+=3){                                             // from the river inland, until it fits
      const [fx,fz]=unbend(k.x-k.ux*t,k.z-k.uz*t), x=Math.round(fx), z=Math.round(fz); let least=99, at=0, fits=true;
      for(let i=0;i<20&&fits;i++){ const a=i*.31416, p=country(Math.round(x+Math.cos(a)*(R+3)),Math.round(z+Math.sin(a)*(R+3))), w=p.s*58; if(w<3||p.isle!==c) fits=false; if(w<least){ least=w; at=a; } }
      if(!fits) continue; if(least>13) return null;
      return c.pit={x,z,R,ang:at,v:hash(c.gx,c.gz,152),side:hash(c.gx,c.gz,153)<.5?1:-1};
    }
    return null;
  }
  function riverland(x,z){
    const p=country(x,z); if(p.s<=0) return p; const b=p.isle.pit===undefined?basinOf(p.isle):p.isle.pit; if(!b) return p;
    const dx=x-b.x, dz=z-b.z, q2=dx*dx+dz*dz; if(q2>(b.R+44)**2) return p; const q=Math.sqrt(q2);
    const a=Math.atan2(dz,dx)-b.ang, turn=a-Math.round(a/6.2832)*6.2832, back=smooth(1.95,2.6,Math.abs(turn)), n=noise(x/7,z/7);
    const R=b.R*(1+.09*Math.sin(turn*3+b.v*9))+2*n, pool=smooth(.78,.5,q/b.R+.3*noise(x/9+4,z/9)-.12*Math.cos(turn));
    const floor=LOW+1.2+1.4*Math.max(0,noise(x/6+9,z/6))-3.4*pool, wall=floor+Math.max(0,q-R+9*back)*mix(7,.84,back);
    let h=p.h, water=SEA, pit=null, spill=false;
    if(wall<h && p.s>.085){ h=Math.floor(wall); water=LOW; pit=b; }                       // the bank beside the river always stays
    for(const i of [-1,1]){                                                  // where the river spills in
      const w=b.ang+i*(1.02+.12*Math.sin(b.v*40+i)), along=dx*Math.cos(w)+dz*Math.sin(w), off=Math.abs(dz*Math.cos(w)-dx*Math.sin(w)+1.4*noise(along/7,i*9+b.v*30));
      if(off<1.8 && along>R-7){ spill=true; if(!pit||h>=SEA-1){ h=SEA-1; water=SEA; pit=b; } }
    }
    return pit||spill ? {...p,h,water,pit,spill,back} : h<SEA&&p.s>.04 ? {...p,h:SEA} : p;
  }
  /* A grotto: the way in is a tunnel under water; inside you come up in a chamber with air, moss and glowing vines. */
  function grottoOf(c){
    if(c.den!==undefined) return c.den; c.den=null;
    if(!c.land || c.small || c.kind===SWAMP || hash(c.gx,c.gz,160)>.75) return null; const taken=basinOf(c);
    for(const k of borders(c).filter(k=>k.water>1).sort((a,b)=>b.long-a.long)) for(const off of [0,-22,22]){
      if(Math.abs(off)*2>k.long) continue;
      let from=null; for(let t=-20;t<50;t+=2){ const [x,z]=unbend(k.x-k.ux*t-k.uz*off,k.z-k.uz*t+k.ux*off), p=country(Math.round(x),Math.round(z)); if(p.s>0){ from=[x,z,t]; break; } }
      if(!from) continue;
      const [x2,z2]=unbend(k.x-k.ux*(from[2]+18)-k.uz*off,k.z-k.uz*(from[2]+18)+k.ux*off), l=Math.hypot(x2-from[0],z2-from[1])||1, dx=(x2-from[0])/l, dz=(z2-from[1])/l; let good=true;
      for(const [u,v] of [[9,0],[17,0],[24,0],[17,8],[17,-8]]) if(country(Math.round(from[0]+dx*u-dz*v),Math.round(from[1]+dz*u+dx*v)).h<SEA+9) good=false;
      if(taken && Math.hypot(from[0]+dx*15-taken.x,from[1]+dz*15-taken.z)<taken.R+46) good=false;
      if(good) return c.den={x:from[0],z:from[1],dx,dz,v:hash(c.gx,c.gz,161)};
    }
    return null;
  }
  /* Ponds high up between the blossom trees: at most one per square of 52 blocks, where the ground is fairly level. The water stands as high as the
     lowest place on its bank; above that the hillside comes down to it gently. */
  const tarns=new Map(), POND=52;
  function tarnOf(gx,gz){
    const k=gx*65537+gz; let t=tarns.get(k); if(t!==undefined) return t; t=null;
    if(hash(gx,gz,170)<.8) for(let i=0;i<5&&!t;i++){
      const x=gx*POND+18+(hash(gx*7+i,gz,171)*16|0), z=gz*POND+18+(hash(gx*7+i,gz,172)*16|0), R=4.5+hash(gx,gz,173)**1.6*7.5, m=riverland(x,z); if(m.kind!==GROVE || m.pit || m.s<.1 || m.h<SEA+5 || m.h>44 || stream(m,x,z)<9) continue;
      let lo=99, hi=0, good=true; for(let j=0;j<24&&good;j++){ const a=j*.2618, q=j%2?R+2:R+6, X=Math.round(x+Math.cos(a)*q), Z=Math.round(z+Math.sin(a)*q), p=riverland(X,Z); if(p.kind!==GROVE || p.pit || p.spill || p.s<.05 || stream(p,X,Z)<5) good=false; if(j%2) lo=Math.min(lo,p.h); hi=Math.max(hi,p.h); }
      if(!good || lo<SEA+4 || hi-lo>7) continue; const g=grottoOf(m.isle); if(g && Math.hypot(g.x-x,g.z-z)<R+42) continue;
      t={x,z,R,L:lo,v:hash(gx,gz,174)*50};
    }
    tarns.set(k,t); return t;
  }
  function heights(x,z){
    const p=riverland(x,z); if(p.kind!==GROVE || p.s<=.03 || p.pit) return p; const gx=Math.floor(x/POND), gz=Math.floor(z/POND);
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){ const t=tarnOf(gx+i,gz+j); if(!t) continue; const dx=x-t.x, dz=z-t.z, q=Math.hypot(dx,dz); if(q>t.R+13) continue;
      const a=Math.atan2(dz,dx), d=q-t.R*(1+.16*Math.sin(a*2+t.v)+.09*Math.sin(a*3-t.v*2))-1.1*noise(x/6+t.v,z/6);          // below 0: in the water
      if(d<0) return {...p, h:t.L-Math.min(4,1+Math.floor(-d*.62)), water:t.L, tarn:1}; if(d<10){ const top=t.L+Math.max(0,d-2.2)*.75; return {...p, h:Math.max(d<2.6?t.L:0,Math.floor(Math.min(p.h,top))), tarn:d<5?2:0}; }
    }
    return p;
  }
  const shoreland=(x,z)=>gen===4?(tarnsOn?heights(x,z):riverland(x,z)):islands(x,z), cellAt=(gx,gz)=>gen===4?fieldAt(gx,gz):isleAt(gx,gz);
  /* The current: everything drifts the same way overall, and along the banks wherever there are banks. So water parts at the upper
     end of an island and comes together again at the lower end. Blocks per second, or null where it stands still. */
  function flow(x,z){
    if(gen!==4) return null;
    const p=country(x,z), k=p.way; if(!k || k.water===3 || p.s>-.008) return null;
    const at=(x,z)=>bendX(x,z)*k.ux+bendZ(x,z)*k.uz; let nx=at(x+1.5,z)-at(x-1.5,z), nz=at(x,z+1.5)-at(x,z-1.5); const l=Math.hypot(nx,nz)||1; nx/=l; nz/=l;
    const d=nx*.8+nz*.6, fx=.8-nx*d, fz=.6-nz*d, m=Math.hypot(fx,fz); if(m<.06) return null;
    const v=(.5+1.1*m)*smooth(0,.05,-p.s)/m; return [fx*v,fz*v];
  }
  // streams run from the heights to the sea: water on jungle and cliff islands, lava on the grey peaks. Returns the distance to the nearest one.
  function stream(col,x,z){
    const c=col.isle, four=gen===4; let n=c.kind===PEAKS||c.kind===HIGHJUNGLE?2:c.kind===CLIFFS?3:four&&c.lift>5&&c.v<.6?1:0, best=9; if(!n||col.s<.03||col.s>.7) return best;
    if(four){ x=col.wx; z=col.wz; n=Math.min(n,c.run.length); }
    for(let i=0;i<n;i++){
      const a=four?c.run[i]:c.a+i*6.283/n+c.v*2, dx=x-c.x, dz=z-c.z, t=dx*Math.cos(a)+dz*Math.sin(a);
      if(t>0) best=Math.min(best,Math.abs(dz*Math.cos(a)-dx*Math.sin(a)+4*noise(t/13,i*7+c.v*50)));
    }
    return best;
  }
  // two hollows per cliff island, open to the sea; below 1 is inside
  function hollow(col,x,y,z){
    let best=9; for(let i=0;i<2;i++){ let t=col.turn-(gen===4?(col.isle.run.length?col.isle.run[i%col.isle.run.length]+(i?-.5:.5):9):col.isle.a+1.2+i*2.7); t-=Math.round(t/6.2832)*6.2832;
      const along=t*col.isle.r*.76/9.5, inward=(col.s-.23)*col.isle.r/11, up=(y-SEA-5)/5.8; best=Math.min(best,along*along+inward*inward+up*up); }
    return best+.45*noise(x/5+y*.21,z/5-y*.17);
  }

  /* height and climate of one column */
  function land(x,z){
    const wx=x+34*fbm(x/170+3.1,z/170,3), wz=z+34*fbm(x/170,z/170+7.7,3);   // domain warping
    const c=fbm(wx/430+.4,wz/430+.2,4)*1.9+.06;                              // continents and oceans
    const rough=smooth(-.3,.35,fbm(x/300+11,z/300-4,2));                     // erosion mask
    let h=spline(c) + fbm(wx/62,wz/62,4)*13*(.25+rough);                     // rolling hills
    const m=ridged(wx/150+5,wz/150-8,4);
    h+=m*m*34*rough*smooth(.04,.34,c);                                       // mountain ridges
    let river=0, valley=0;
    if(h>SEA-3){
      const r=Math.abs(fbm(wx/260-13,wz/260+21,3));
      valley=1-smooth(.01,.14,r); river=1-smooth(.012,.045,r);
      h=mix(h,SEA+1.2,valley*valley*.92);
      h=mix(h,SEA-3.5,river);
    }
    if(gen>1 && h>SEA+2){                                                    // hillsides break into shelves
      const k=smooth(-.2,.16,fbm(x/130+40,z/130-60,2))*(1-smooth(0,.4,valley))*smooth(SEA+2,SEA+5,h);
      const f=h/4, b=Math.floor(f);
      h=mix(h,(b+smooth(.66,.97,f-b))*4+.3,k);
    }
    return {h:Math.max(3,Math.min(55,h)), c, river};
  }
  /* ponds: one possible pond per 48-block cell, with a raised rim so the water stays in */
  function ponds(x,z,col){
    const gx=Math.floor(x/48), gz=Math.floor(z/48);
    if(hash(gx,gz,1)>.55) return;
    const px=gx*48+14+hash(gx,gz,2)*20|0, pz=gz*48+14+hash(gx,gz,3)*20|0;
    const r=4+hash(gx,gz,4)*5;
    const wob=noise(x/5,z/5)*1.8, d=Math.hypot(x-px,z-pz)+wob;
    if(d>r+5) return;
    const mid=land(px,pz);
    if(mid.h<SEA+3 || mid.h>40 || mid.river>0) return;
    const level=Math.floor(mid.h)-1;
    if(d<r){ col.h=level-Math.ceil((1-d/r)*3.5); col.water=level; col.bed=true; }
    else col.h = d<r+2 ? Math.max(level+.5,Math.min(col.h,level+1.5)) : mix(Math.max(col.h,level+.5),col.h,(d-r-2)/3);
  }
  /* the garden a statue stands in: its plot of 16 x 16 in the middle, gravel around it and four ways out, flower beds, blossom trees, a hedge, and hills all around.
     The lawn is layer 0, so every place on the plot has the same numbers as on the AR canvas. */
  /* blocks that do not fill their cell. Numbers from 128 on: ten for each material (slab below, slab above, stairs that rise to -z, +x, +z, -x, and the same four upside
     down), then the fences. A shape is a list of boxes, measured in sixteenths of a block. near(k): what stands beside it in direction k */
  const MATS=[OAKPLANK,18,PINEPLANK,40,DARKPLANK,STONE,COBBLE,6,SANDSTONE,ANDESITE,DIORITE], SHAPED=128, FENCES=SHAPED+MATS.length*10, LAST=FENCES+4, SIDES4=[[0,-1],[1,0],[0,1],[-1,0]];
  const FLAT7=[[0,0,0,16,1,16]], stuffOf=id=>STUFF[id], coarse=id=>id<N?COARSE[id]:0, cellOf=id=>id<N?(FORM[id]?id:0):id<8192&&DRENCHED[id-N]?WATER:0;                 // cellOf: what fills the cell; plants are kept beside the blocks, and some of them stand in water
  const halfTo=(d,lo,hi)=>d===0?[0,lo,0,16,hi,8]:d===1?[8,lo,0,16,hi,16]:d===2?[0,lo,8,16,hi,16]:[0,lo,0,8,hi,16], both4=(a,b)=>a.map((v,i)=>i<3?Math.max(v,b[i]):Math.min(v,b[i]));
  const joined=(n,k)=>JOINS[n]>>(k^2)&1;                                       // does the side of n that looks this way take a fence, a wall or a pane? k: where n stands
  /* Redstone dust. LINKS: what it runs up to (kinds.js); CONDUCT: whole blocks hand power on. links: for each side 0 nothing, 1 a line that way, 2 a line that also climbs the wall; get(x,y,z) says what stands at that distance. Where nothing
     else is, it runs straight on, and all by itself it points every way */
  const LINKS=bytes(), CONDUCT=bytes(), linkOf=id=>id<N?LINKS[id]:T.plants[id-N]&&T.plants[id-N].link||0;
  function links(get){
    const out=[0,0,0,0], up=get(0,1,0), roof=up<N&&CONDUCT[up]; for(let k=0;k<4;k++){ const [a,b]=SIDES4[k], n=get(a,0,b), l=linkOf(n), full=n<N&&CONDUCT[n]; if(!roof&&n&&n<N&&SHAPE[get(a,1,b)]===7) out[k]=full?2:1; else if(l===1||l===2+(k&1)||!full&&SHAPE[get(a,-1,b)]===7) out[k]=1; }
    const ns=out[0]||out[2], ew=out[1]||out[3]; if(!ns){ out[1]=out[1]||1; out[3]=out[3]||1; } if(!ew){ out[0]=out[0]||1; out[2]=out[2]||1; } return out;
  }
  const shadeOf7=v=>v?1+Math.floor((v-1)/3):0;
  function dustBoxes(v,on){ const M=T.dust[shadeOf7(v)], out=[]; if(!on.some(Boolean)||on[0]&&on[1]||on[1]&&on[2]||on[2]&&on[3]||on[3]&&on[0]) out.push(...MODELS[M[0]]); on.forEach((q,k)=>{ if(q) out.push(...MODELS[M[1+k]]); if(q===2) out.push(...MODELS[M[5+k]]); }); return out; }
  function shape(id,near){
    const kind=SHAPE[id], v=VAR[id]; if(kind===5) return MODELS[MODEL[id]]; if(kind===7) return FLAT7;
    if(kind===1){
      if(v<2) return [v?[0,8,0,16,16,16]:[0,0,0,16,8,16]];
      const d=(v-2)&3, up=v>5, lo=up?0:8, hi=lo+8, out=[up?[0,8,0,16,16,16]:[0,0,0,16,8,16]], facing=q=>{ const n=near(q&3), j=VAR[n]; return SHAPE[n]===1&&j>1&&j>5===up ? (j-2)&3 : -1; };
      const a=facing(d), b=facing(d+2);                                    // corners make themselves: outside where the stairs behind turn, inside where those in front do
      if(a>=0&&(a^d)&1&&facing(a+2)!==d) out.push(both4(halfTo(d,lo,hi),halfTo(a,lo,hi))); else { out.push(halfTo(d,lo,hi)); if(b>=0&&(b^d)&1&&facing(b)!==d) out.push(both4(halfTo(d^2,lo,hi),halfTo(b,lo,hi))); } return out;
    }
    if(kind===2){ const out=[[6,0,6,10,16,10]]; for(let k=0;k<4;k++){ const n=near(k); if(!(SHAPE[n]===2 && VAR[n]===v || joined(n,k))) continue;
      for(const [lo,hi] of [[6,9],[12,15]]) out.push(k===0?[7,lo,0,9,hi,6]:k===1?[10,lo,7,16,hi,9]:k===2?[7,lo,10,9,hi,16]:[0,lo,7,6,hi,9]); } return out; }
    if(kind===3){ const u=near(4), high=JOINS[u]===15||SHAPE[u]===3||SHAPE[u]===1&&SHUT[u]&4?16:14, on=[0,1,2,3].map(k=>{ const n=near(k); return SHAPE[n]===3||SHAPE[n]===4||joined(n,k); }), out=[];              // a wall: a post, unless it simply runs straight on
      if(on[0]!==on[2]||on[1]!==on[3]||!on[0]&&!on[1]||u&&!FORM[u]) out.push([4,0,4,12,16,12]); if(on[0]) out.push([5,0,0,11,high,8]); if(on[2]) out.push([5,0,8,11,high,16]); if(on[1]) out.push([8,0,5,16,high,11]); if(on[3]) out.push([0,0,5,8,high,11]); return out; }
    if(kind===6){ const out=[[4,4,4,12,12,12]], grows=n=>SHAPE[n]===6||VAR[n]===9&&SHAPE[n]===5; [[4,4,0,12,12,4],[12,4,4,16,12,12],[4,4,12,12,12,16],[0,4,4,4,12,12],[4,12,4,12,16,12],[4,0,4,12,4,12]].forEach((b,k)=>{ const n=near(k); if(grows(n)||k===5&&FORM[n]===1) out.push(b); }); return out; }              // a chorus plant reaches out to its neighbours on all six sides
    if(kind===4){ const on=[0,1,2,3].map(k=>{ const n=near(k); return SHAPE[n]===4||SHAPE[n]===3||joined(n,k); }), a=on[0]||on[2], b=on[1]||on[3], out=[];
      if(!THIN[id]){ if(!a&&!b) return [[8,0,7,8,16,9],[7,0,8,9,16,8]]; if(a) out.push([8,0,on[0]?0:7,8,16,on[2]?16:9]); if(b) out.push([on[3]?0:7,0,8,on[1]?16:9,16,8]); return out; }       // bars are flat, panes two thick
      out.push([7,0,on[0]?0:7,9,16,on[2]?16:9]); if(on[1]) out.push([9,0,7,16,16,9]); if(on[3]) out.push([0,0,7,7,16,9]); return out; }
    return [[0,0,0,16,16,16]];
  }
  let half=8, wider=0;                                                       // half the width of the plot, and how much more that is than usual
  const plotFor=flat=>{ const n=flat===2?16:flat>100?flat-100:0; if(n){ half=n/2; wider=half-8; } return n>0; };
  function gardenHigh(x,z){
    const r=Math.hypot(x-7.5,z-7.5)-wider+noise(x/17+3,z/17)*7, up=smooth(44,104,r); return up<=0 ? 1 : 1+Math.floor(up*(8+13*smooth(-.45,.6,fbm(x/64+5,z/64-8,3)))); }
  const LAMPS=[[-12.5,-12.5],[12.5,-12.5],[-12.5,12.5],[12.5,12.5],[-3.5,-28.5],[3.5,-28.5],[-3.5,28.5],[3.5,28.5],[-28.5,-3.5],[-28.5,3.5],[28.5,-3.5],[28.5,3.5]];
  const outward=v=>Math.abs(v)<5?v:v+Math.sign(v)*wider;
  const inBed=(a,b)=>{ const p=Math.max(a,b)-wider, q=Math.min(a,b); return p>13&&p<19&&q>4&&q<11 ? 1 : 0; };                        // a and b: how far from the middle along both axes
  function gardener(put){                                                    // trees for whoever hands over the way to put a block down
    const disc=(x,y,z,r,id,n)=>{ const R=Math.ceil(r); for(let a=-R;a<=R;a++) for(let b=-R;b<=R;b++){ const e=r+.2+(hash(x+a,z+b,n)-.5)*.8; if(a*a+b*b<=e*e) put(x+a,y,z+b,id); } };
    const tree=(x,y,z,size,turn)=>{                                          // a leaning pair of wide, flat crowns, as on the blossom islands
      const tall=5+(size*3|0), cx=Math.round(Math.cos(turn)*2.4), cz=Math.round(Math.sin(turn)*2.4);
      const crown=(px,py,pz,r)=>{ disc(px,py,pz,r,BLOSSOM,41); disc(px,py+1,pz,r*.78,BLOSSOM,42); disc(px,py+2,pz,r*.42,BLOSSOM,43);
        const Q=Math.ceil(r); for(let a=-Q;a<=Q;a++) for(let b=-Q;b<=Q;b++){ const q=a*a+b*b; if(q>(r-1.3)**2&&q<=(r+.2)**2&&hash(px+a,pz+b,44)<.34){ put(px+a,py-1,pz+b,BLOSSOM); if(hash(px+a,pz+b,45)<.3) put(px+a,py-2,pz+b,BLOSSOM); } } };
      crown(x-cx,y+tall,z-cz,3.6+size*.9); crown(x+cx,y+tall-2,z+cz,2.7+size*.6); for(let i=0;i<tall-2;i++) put(x,y+i,z,CHERRY,true);
      for(let i=1;i<=2;i++){ put(x-Math.round(cx*i/2),y+tall-3+i,z-Math.round(cz*i/2),CHERRY,true); put(x+Math.round(cx*i/2),y+tall-4+i,z+Math.round(cz*i/2),CHERRY,true); } };
    return {disc,tree};
  }
  function garden(d,ox,oz){
    const put=(x,y,z,id,force)=>{ x-=ox; z-=oz; if(x<-1||x>CS||z<-1||z>CS||y<0||y>=H) return; const i=idx(x,y,z); if(force||!d[i]) d[i]=id; };
    for(let z=-1;z<=CS;z++) for(let x=-1;x<=CS;x++){
      const wx=ox+x, wz=oz+z, h=gardenHigh(wx,wz), a=Math.abs(wx-7.5), b=Math.abs(wz-7.5), m=Math.max(a,b)-wider, w=Math.min(a,b), A=8-half, B=7+half; for(let y=0;y<h;y++) d[idx(x,y,z)]=y===h-1?GRASS:y>h-4?DIRT:STONE;
      if(m<8) d[idx(x,0,z)] = wx>A&&wz>A&&wx<B&&wz<B ? (wx+wz&1 ? WOOL : CALCITE) : DARKPLANK;
      else if(m<11 || w<2&&m<34) d[idx(x,0,z)] = hash(wx,wz,70)<.16 ? COBBLE : GRAVEL;
      else if(inBed(a,b)) d[idx(x,0,z)] = ROOTED;
      else if(m>29.4&&m<31.6&&w>2.6){ const tall=2+(hash(wx>>1,wz>>1,71)<.3?1:0); for(let y=1;y<=tall;y++) d[idx(x,y,z)]=hash(wx,wz+y*9,72)<.12?FLOWERING:DARKLEAF; }
    }
    for(const [a,b] of LAMPS) for(let y=1;y<3;y++) put(7.5+outward(a),y,7.5+outward(b),y<2?COBBLE:DARKWOOD,true);
    for(const s of [-1,1]) for(const t of [-5,-4,4,5]){ put(t+(t<0?7:8),1,s<0?-5-wider:20+wider,OAKPLANK,true); put(s<0?-5-wider:20+wider,1,t+(t<0?7:8),OAKPLANK,true); }        // benches
    const {disc,tree}=gardener(put);
    for(const [u,v,s,t] of [[-14,-13,.9,.8],[29,-14,.5,2.2],[-14,28,.4,-.7],[28,29,.95,3.9]]){ const x=u<0?u-wider:u+wider, z=v<0?v-wider:v+wider; if(Math.abs(x-ox-8)<18&&Math.abs(z-oz-8)<18) tree(x,1,z,s,t); }
    const C=11; for(let gz=Math.floor((oz-9)/C);gz<=Math.floor((oz+CS+8)/C);gz++) for(let gx=Math.floor((ox-9)/C);gx<=Math.floor((ox+CS+8)/C);gx++){       // and a loose wood on the hills
      const x=gx*C+2+(hash(gx,gz,73)*7|0), z=gz*C+2+(hash(gx,gz,74)*7|0); if(Math.max(Math.abs(x-7.5),Math.abs(z-7.5))-wider<41 || hash(gx,gz,75)>.62) continue; const y=gardenHigh(x,z), size=hash(gx,gz,76);
      if(hash(gx,gz,77)<.72) tree(x,y,z,size,hash(gx,gz,78)*6.28); else { const tall=5+(size*3|0); [1.5,2.3,2.1,1.2,.3].forEach((r,i)=>disc(x,y+tall-2+i,z,r,BIRCHLEAF,30+i)); for(let i=0;i<tall;i++) put(x,y+i,z,BIRCH,true); } }
  }
  function gardenPlants(d,ox,oz,edits){
    const out=[]; for(let z=0;z<CS;z++) for(let x=0;x<CS;x++){
      const wx=ox+x, wz=oz+z, y=gardenHigh(wx,wz), a=Math.abs(wx-7.5), b=Math.abs(wz-7.5), on=d[idx(x,y-1,z)], r=hash(wx,wz,20); if(d[idx(x,y,z)] || on!==GRASS&&on!==ROOTED) continue; let kind=-1;
      if(on===ROOTED){ if(r<.8) kind=[12,11,15,9][((wx<8?1:0)+(wz<8?2:0)+(hash(wx,wz,22)<.22?1:0))&3]; }
      else if(y===1 && Math.max(a,b)-wider<32){ if(r<.035) kind=9; else if(r<.10) kind=hash(wx,wz,21)*4|0; }                            // a mown lawn with a few daisies
      else { const patch=smooth(-.15,.4,noise(wx/19+3,wz/19)); if(r<.05) kind=hash(wx,wz,22)<.7?12:9; else if(r<.12+.2*patch) kind=(hash(wx,wz,21)*4|0)+(patch>.55&&hash(wx,wz,23)<.4?4:0); }
      if(kind>=0) out.push(x,y,z,kind);
    }
    for(const [a,b] of LAMPS){ const x=7.5+outward(a)-ox, z=7.5+outward(b)-oz; if(x>=0&&x<CS&&z>=0&&z<CS) out.push(x,3,z,20); }
    return planted(out,ox,oz,edits);
  }
  /* ---- the islands behind the menu ----
     They float in the sky, one for every part of the menu. All of it is put up once, block by block, and then handed out in chunks. ISLES: middle x and z, how high the
     ground lies, how far it reaches. */
  const ISLES={home:[0,0,34,16], gate:[37,-54,39,9], map:[66,-6,33,10], work:[47,50,35,11], fire:[-14,66,32,11], gear:[-47,-42,36,12]}; let skyland=null;
  function skyIsles(){
    if(skyland) return skyland; const land=new Map(), wild=[], num=(a,b)=>(a+99)*512+b+99;
    const each=(x,z,act)=>{ for(let a=Math.ceil((x-CS)/CS);a<=Math.floor((x+1)/CS);a++) for(let b=Math.ceil((z-CS)/CS);b<=Math.floor((z+1)/CS);b++) act(a,b); };
    const put=(x,y,z,id,force)=>{ if(y>0&&y<H) each(x,z,(a,b)=>{ let d=land.get(num(a,b)); if(!d) land.set(num(a,b),d=new Uint16Array(P*P*H)); const i=idx(x-a*CS,y,z-b*CS); if(force||!d[i]) d[i]=id; }); };
    const get=(x,y,z)=>{ const a=Math.floor(x/CS), b=Math.floor(z/CS), d=land.get(num(a,b)); return d&&y>=0&&y<H?d[idx(x-a*CS,y,z-b*CS)]:0; }, {disc,tree}=gardener(put), plant=(x,y,z,kind)=>wild.push([x,y,z,kind]);
    const fill=(x0,y0,z0,x1,y1,z1,id,force=true)=>{ for(let y=y0;y<=y1;y++) for(let z=z0;z<=z1;z++) for(let x=x0;x<=x1;x++) put(x,y,z,typeof id==='function'?id(x,y,z):id,force); };
    // a lump of ground: flat on top, ragged at the rim, running out into points below, with vines hanging from it
    const lump=(cx,cz,top,r,o={})=>{ const {skin=GRASS,soil=DIRT,rock=null,deep=.95,rise,vines=.2}=o, R=Math.ceil(r*1.3)+1;
      for(let z=-R;z<=R;z++) for(let x=-R;x<=R;x++){ const a=Math.atan2(z,x), d=Math.hypot(x,z)/(r*(1+.17*noise(cx*.31+Math.cos(a)*1.7+9,cz*.27+Math.sin(a)*1.7+4)+.05*noise(cx+Math.cos(a)*5,cz+Math.sin(a)*5))); if(d>=1) continue;
        const wx=cx+x, wz=cz+z, h=top+(rise?Math.round(rise(x,z)*smooth(1,.72,d)):0), spike=noise(wx/2.3+40,wz/2.3)>.42?r*.4*(1-d):0, end=Math.max(2,top-2-Math.floor((1-d**1.5)*r*deep*(.86+.5*noise(wx/3.7,wz/3.9))+spike+hash(wx,wz,91)*1.4));
        for(let y=end;y<h;y++){ const n=noise(wx/6+y*.17,wz/6-y*.13); put(wx,y,wz,y===h-1?(typeof skin==='function'?skin(x,z,h):skin):y>h-4?soil:rock?rock(wx,y,wz):n>.32?ANDESITE:n<-.36?MOSSCOBBLE:STONE); }
        if(d>.62&&hash(wx,wz,92)<vines){ const long=1+(hash(wx,wz,93)*5|0); for(let q=0;q<long&&end-1-q>1;q++) plant(wx,end-1-q,wz,q===long-1?18:17); } } };
    const meadow=(cx,cz,top,r,flower,kinds)=>{ for(let z=-r-4;z<=r+4;z++) for(let x=-r-4;x<=r+4;x++) for(let y=top+6;y>=top-3;y--){ const wx=cx+x, wz=cz+z, on=get(wx,y-1,wz); if(!on) continue; if((on===GRASS||on===MOSS||on===SNOWY)&&!get(wx,y,wz)){ const p=hash(wx,wz,20); if(p<flower) plant(wx,y,wz,kinds[hash(wx,wz,22)*kinds.length|0]); else if(p<flower+(on===SNOWY?.04:.26)) plant(wx,y,wz,on===SNOWY?13:(hash(wx,wz,21)*4|0)+(hash(wx,wz,23)<.18?4:0)); } break; } };
    const pine=(x,y,z,tall,leaf=NEEDLES)=>{ for(let i=0;i<tall;i++) put(x,y+i,z,PINE,true); for(let i=2;i<=tall+1;i++) disc(x,y+i,z,i>tall?.2:(i&1?.55:1)*(.5+(tall-i)*.42),leaf,30+i); };
    const birch=(x,y,z,tall)=>{ [1.5,2.3,2.1,1.2,.3].forEach((r,i)=>disc(x,y+tall-2+i,z,r,BIRCHLEAF,30+i)); for(let i=0;i<tall;i++) put(x,y+i,z,BIRCH,true); }, lamp=(x,y,z,post=FENCES)=>{ put(x,y,z,post,true); plant(x,y+1,z,20); };
    const spill=(x,z,top,long)=>{ for(let y=top;y>top-long;y--) put(x,y,z,WATER,!get(x,y,z)||y===top); };

    { // home: a pond that runs over the edge, a big cherry tree, and the house, which is a huge cardboard viewer. The nose is the door
      const [cx,cz,T,R]=ISLES.home; lump(cx,cz,T,R,{rise:(x,z)=>Math.max(0,2.6-Math.hypot(x+10,z+9)*.42)+Math.max(0,1.7-Math.hypot(x-11,z+9)*.36)});
      const door=-2; for(let z=-8;z<=R+2;z++){ const x=door+Math.round(2.2*smooth(-4,12,z)+.8*Math.sin(z*.45)); for(const a of [0,1]) if(get(x+a,T-1,z)&&!get(x+a,T,z)) put(x+a,T-1,z,hash(x+a,z,70)<.2?COBBLE:GRAVEL,true); }
      const wet=(x,z)=>Math.hypot((x-9)/1.25,z+1)<3.2+.5*noise(x/2,z/2); for(let z=-7;z<6;z++) for(let x=3;x<20;x++) if(wet(x,z)||x>10&&z>-3&&z<0){ if(!get(x,T-1,z)) continue; for(let y=T;y<T+4;y++) put(x,y,z,0,true); put(x,T-1,z,WATER,true); put(x,T-2,z,SAND,true); if(!get(x+1,T-1,z)&&z>-3&&z<0) spill(x+1,z,T-1,24); }
      for(const [x,z] of [[7,1],[10,-3],[8,-2]]) if(get(x,T-1,z)===WATER) plant(x,T,z,16);
      const X=door-6, Z=-14, front=["ooooooooooooo","obdddbbbdddbo","odgggdbdgggdo","odggwdbdggwdo","odgwgdbdgwgdo","obdddbbbdddbo","obbbb...bbbbo","obbbb...bbbbo"], key={o:OAKPLANK,b:40,d:DARKPLANK,g:BLUEICE,w:ICE,'.':0}; fill(X,T-1,Z,X+12,T-1,Z+6,17);
      fill(X,T,Z,X+12,T+7,Z+6,(x,y,z)=>{ const a=x-X, h=y-T, c=z-Z; if(c===6) return key[front[7-h][a]]; if(a&&a<12&&h<7&&c) return 0; const edge=(a===0||a===12)+(h===0||h===7)+(c===0); return edge>1?OAKPLANK:h===7&&(a===6)||c===0&&a===6?WHITE:40; }); for(const a of [2,10]) plant(X+a,T,Z+3,20);
      tree(-13,T+(get(-13,T,-3)?1:0),-3,.95,.5); tree(13,T,-10,.3,2.4); lamp(door-3,T,-5); lamp(door+4,T,-5); lamp(1,T,9); for(const [x,z] of [[-9,10],[-8,10],[-7,11],[-6,11],[-5,12]]) if(get(x,T-1,z)) put(x,T,z,FENCES+1,true);
      meadow(cx,cz,T,R,.13,[12,12,9,8,11,10]); }
    { // the way into the world: a round terrace with steps up to it. The ring above it is not land, it turns (title.js)
      const [cx,cz,T,R]=ISLES.gate; lump(cx,cz,T,R,{skin:(x,z)=>Math.hypot(x,z)<5.4?(Math.hypot(x,z)>4.4?CALCITE:x+z&1?DIORITE:ANDESITE):GRASS}); for(const [x,z] of [[-6,-4],[6,-4],[-6,5],[6,5]]){ fill(cx+x,T,cz+z,cx+x,T+2,cz+z,CALCITE); plant(cx+x,T+3,cz+z,20); } fill(cx-2,T-1,cz+6,cx+2,T-1,cz+9,GRAVEL); meadow(cx,cz,T,R,.08,[9,15,19]); }
    { // the workbench of the worlds: the small world above it is not land either
      const [cx,cz,T,R]=ISLES.map; lump(cx,cz,T,R); disc(cx,T,cz,3.2,OAKPLANK,7); disc(cx,T+1,cz,2.2,DARKPLANK,7); birch(cx-7,T,cz-5,7); birch(cx+7,T,cz-6,6); lamp(cx-6,T,cz+5); lamp(cx+6,T,cz+5); meadow(cx,cz,T,R,.1,[8,15,10,9]); }
    { // the canvas of the AR mode, in the snow
      const [cx,cz,T,R]=ISLES.work; lump(cx,cz,T,R,{skin:SNOWY,rock:(x,y,z)=>noise(x/5,z/5+y*.2)>.1?PACKED:STONE,vines:0}); fill(cx-6,T-1,cz-6,cx+5,T-1,cz+5,(x,y,z)=>x===cx-6||x===cx+5||z===cz-6||z===cz+5?DARKPLANK:x+z&1?WOOL:CALCITE); pine(cx-8,T,cz-5,8,SNOWNEEDLE); pine(cx+8,T,cz-6,7,SNOWNEEDLE); pine(cx+9,T,cz+2,5,SNOWNEEDLE); lamp(cx-8,T,cz+4,FENCES+2); lamp(cx+7,T,cz+6,FENCES+2); meadow(cx,cz,T,R,0,[13]); }
    { // logs around a fire, under pines
      const [cx,cz,T,R]=ISLES.fire; lump(cx,cz,T,R,{skin:(x,z)=>noise(x/4+2,z/4)>.25?MOSS:GRASS}); disc(cx,T-1,cz,1.6,COBBLE,9); fill(cx-1,T-1,cz-1,cx+1,T-1,cz+1,(x,y,z)=>x===cx&&z===cz?LAVA:MOSSCOBBLE); for(const [x,z] of [[-5,-1],[-5,0],[-5,1],[5,-1],[5,0],[5,1],[-1,-5],[0,-5],[1,-5]]) put(cx+x,T,cz+z,PINE,true);
      pine(cx-7,T,cz-6,9); pine(cx+6,T,cz-7,8); pine(cx+9,T,cz-1,6); pine(cx-10,T,cz+1,7); meadow(cx,cz,T,R,.05,[13,13,10]); }
    { // red rock, for the machines
      const [cx,cz,T,R]=ISLES.gear; const band=y=>[ORANGE,TERRA,YELLOW,TERRA,RED,ORANGE,WHITE,BROWN][((y%8)+8)%8]; lump(cx,cz,T,R,{skin:REDSAND,soil:TERRA,rock:(x,y)=>band(y),vines:.05,rise:(x,z)=>z<-4?Math.max(0,(-4-z)*.9):0}); fill(cx-3,T-1,cz-1,cx+3,T-1,cz+3,53); for(const [x,z,h] of [[-8,2,3],[8,3,4],[9,-3,2]]) for(let i=0;i<h;i++) put(cx+x,T+i,cz+z,CACTUS,true); }
    // small ones in between, each from another land
    lump(24,-26,46,3.6,{deep:1.5}); tree(24,46,-26,0,1); meadow(24,-26,46,4,.2,[12,9]); lump(-33,-20,47,4,{skin:SNOWY,rock:()=>PACKED,deep:1.4,vines:0}); pine(-33,47,-20,6,SNOWNEEDLE); lump(-31,8,30,3.4,{skin:MOSS,deep:1.5}); birch(-31,30,8,5); meadow(-31,8,30,4,.2,[13,10]);
    lump(27,16,28,3.2,{skin:MOSS,deep:1.6}); pine(27,28,16,5); lump(20,46,42,3,{skin:REDSAND,soil:TERRA,rock:(x,y)=>y&1?ORANGE:YELLOW,deep:1.5,vines:0}); put(20,42,46,CACTUS,true); put(20,43,46,CACTUS,true); lump(-40,40,44,4,{deep:1.4}); tree(-40,44,40,.1,2); spill(-36,40,43,16); lump(70,-44,45,4,{skin:MOSS,deep:1.4}); birch(70,45,-44,6); lump(4,-52,28,4.5,{deep:1.3}); tree(4,28,-52,.2,3); meadow(4,-52,28,5,.2,[12,9]);
    const plants=new Map(); for(const [x,y,z,kind] of wild){ if(get(x,y,z)) continue; const a=Math.floor(x/CS), b=Math.floor(z/CS), k=num(a,b); if(!plants.has(k)) plants.set(k,[]); plants.get(k).push(x-a*CS,y,z-b*CS,kind); }
    return skyland={at:(a,b)=>({data:(land.get(num(a,b))||new Uint16Array(P*P*H)).slice(), tones:new Uint8Array(P*P), plants:new Uint16Array(plants.get(num(a,b))||[])})};
  }
  function column(x,z,flat){
    if(flat) return {h:plotFor(flat) ? gardenHigh(x,z) : SEA, c:1, river:0, water:0};
    if(gen>2) return shoreland(x,z);
    const col=land(x,z); col.water=SEA; col.bed=false;
    ponds(x,z,col); col.h=Math.floor(col.h); return col;
  }

  /* fill one chunk plus a 1-block border, so it can be meshed without its neighbours */
  function generate(cx,cz,flat,edits,bare){                                 // bare: without plants, for distant land
    const d=new Uint16Array(P*P*H), ox=cx*CS, oz=cz*CS, cols=[];
    if(flat===3) return skyIsles().at(cx,cz);
    if(plotFor(flat)){ garden(d,ox,oz); for(const [wx,y,wz,id] of edits){ const x=wx-ox, z=wz-oz; if(x>=-1&&x<=CS&&z>=-1&&z<=CS&&y>=0&&y<H) d[idx(x,y,z)]=bare?coarse(id):cellOf(id); } return {data:d, tones:new Uint8Array(P*P), plants:bare?null:gardenPlants(d,ox,oz,edits)}; }
    for(let z=-2;z<=CS+1;z++) for(let x=-2;x<=CS+1;x++) cols[(x+2)+20*(z+2)]=column(ox+x,oz+z,flat);
    const at=(x,z)=>cols[(x+2)+20*(z+2)], tones=new Uint8Array(P*P);
    if(gen>2 && !flat){
      const roofs=new Uint8Array(P*P), extra=[]; isleGround(d,ox,oz,at,tones); if(gen===4) isleCaves(d,ox,oz,at,roofs); isleTrees(d,ox,oz); isleWorks(d,ox,oz,extra); if(!bare) falling(d);
      for(const [wx,y,wz,id] of edits){ const x=wx-ox, z=wz-oz; if(x>=-1&&x<=CS&&z>=-1&&z<=CS&&y>=0&&y<H) d[idx(x,y,z)]=bare?coarse(id):cellOf(id); }
      return {data:d, tones, plants:bare?null:islePlants(d,ox,oz,at,edits,roofs,extra)};
    }
    for(let z=-1;z<=CS;z++) for(let x=-1;x<=CS;x++){
      const col=at(x,z), h=col.h;
      const slope=Math.max(Math.abs(at(x+1,z).h-at(x-1,z).h),Math.abs(at(x,z+1).h-at(x,z-1).h));
      const jitter=hash(ox+x,oz+z,5)*3;
      let top=GRASS, under=DIRT;
      if(!flat){
        if(h<=SEA+1 && (col.c<.16 || h<SEA) || col.bed){ top=SAND; under=SAND; }
        else if(col.river>.3){ top=SAND; }
        else if(h+jitter>49){ top=SNOW; under=STONE; }
        else if(slope>=(gen>1?6:4) || h+jitter>43){ top=STONE; under=STONE; }
        if(h<SEA-6) top=under=(noise((ox+x)/9,(oz+z)/9)>.1?STONE:SAND);
      }
      const soil=gen>1&&!flat ? 3+(noise((ox+x)/11+7,(oz+z)/11)*4|0) : 5;
      for(let y=0;y<h;y++) d[idx(x,y,z)] = y===h-1?top : y>h-soil?under : STONE;
      for(let y=h;y<col.water;y++) d[idx(x,y,z)]=WATER;
    }
    if(!flat) (gen>1?bigTrees:trees)(d,ox,oz);
    for(const [wx,y,wz,id] of edits){
      const x=wx-ox, z=wz-oz;
      if(x>=-1&&x<=CS&&z>=-1&&z<=CS&&y>=0&&y<H) d[idx(x,y,z)]=bare?coarse(id):cellOf(id);
    }
    return {data:d, tones, plants:bare?null:plants(d,ox,oz,at,flat,edits,tones)};
  }
  function falling(d){ for(const [still,f] of [[WATER,263],[LAVA,271]]) for(let i=PP;i<d.length-PP;i++) if(d[i]===still && FORM[d[i+PP]]===FORM[still]){ const x=i%P, z=(i%PP)/P|0; if(x>0&&!d[i-1] || x<P-1&&!d[i+1] || z>0&&!d[i-P] || z<P-1&&!d[i+P]) d[i]=f; } }
  // for a small copy of a world: four spots of a chunk seen from above, what lies there and how high
  function survey(cx,cz,flat,edits){ const {data:d}=generate(cx,cz,flat,edits,true), out=new Uint16Array(8); for(let i=0;i<4;i++) for(let y=H-1;y>=0;y--){ const id=d[idx(4+(i&1)*8,y,4+(i>>1)*8)]; if(!id||LOG[id]) continue; out[i*2]=id; out[i*2+1]=y+1; break; } return out; }
  // stone that can be seen gets its veins and patches
  function rock(x,y,z,kind){
    if((kind===CLIFFS||kind===MEADOW) && noise(x/3.3+y*.47,z/3.1-y*.39)>(kind===CLIFFS?.56:.63)) return COPPER;
    if(kind===HIGHJUNGLE && noise(x/7+y*.21,z/7-y*.1)>.16) return MOSS;
    const n=noise(x/15+y*.075,z/15-y*.085);
    return n>.30?ANDESITE : n<-.36?GRANITE : noise(x/17-y*.07,z/17+9)>.42?DIORITE : STONE;
  }
  // grass is a little different on every kind of island
  const TONE=[0,1,4,3,3,2,4,5,6,5,7];
  function isleGround(d,ox,oz,at,tones){
    for(let z=-1;z<=CS;z++) for(let x=-1;x<=CS;x++){
      const col=at(x,z), h=col.h, k=col.kind, wx=ox+x, wz=oz+z, e=at(x+1,z).h, w=at(x-1,z).h, s=at(x,z+1).h, n=at(x,z-1).h;
      const slope=Math.max(Math.abs(e-w),Math.abs(s-n)), lo=Math.min(e,w,s,n,h), hi=Math.max(e,w,s,n), j=hash(wx,wz,5), sea=h<=SEA, beach=h<=SEA+1;
      let top=GRASS, soil=DIRT, deep=3, body=0;                             // body 0: stone with veins
      if(k===REDROCK){ top=h<SEA+7?REDSAND:0; soil=h<SEA+7?REDSAND:0; deep=2; body=1; }
      else if(k===FROST){ const peak=h>SEA+8; top=peak&&slope>=4?PACKED:SNOW; soil=peak?PACKED:SNOW; body=peak?2:0; if(sea) top=soil=STONE; }
      else if(k===PINES){ top=sea?GRAVEL:beach?SNOW:slope>=6?(j<.4?ANDESITE:STONE):SNOWY; soil=beach||slope>=6?STONE:DIRT; }
      else if(k===DUNES){ const bare=slope>=3&&h>SEA+5; top=bare?SANDSTONE:SAND; soil=bare?SANDSTONE:SAND; body=3; }
      else if(k===CLIFFS){ const low=h<=SEA+3; top=low?(j<.45?COBBLE:j<.75?STONE:MOSS):slope>=5?0:noise(wx/9,wz/9+4)>.2?MOSS:GRASS; soil=low||slope>=5?0:DIRT; deep=slope>=3?2:4; }
      else if(k===HIGHJUNGLE){ const steep=slope>=5; top=beach?SAND:steep?DIRT:GRASS; soil=beach?SAND:DIRT; deep=steep?5+(noise(wx/7,wz/7)*6|0):3; }
      else if(k===PEAKS){ const bare=slope>=4||h>SEA+9+j*4; top=beach?GRAVEL:bare?0:GRASS; soil=beach?GRAVEL:bare?0:DIRT; deep=2; body=4; }
      else if(k===SWAMP){ top=sea?(noise(wx/6,wz/6)>.1?GRAVEL:DIRT):GRASS; }
      else { top=beach?SAND:slope>=7?0:GRASS; soil=beach?SAND:DIRT; }
      const pit=col.pit, level=pit||col.tarn===1?col.water:SEA; if(col.tarn===1){ top=soil=noise(wx/5,wz/5)>.05?GRAVEL:DIRT; deep=2; }
      if(pit){                                                               // sunken basin: gravel in the pool, grass and moss around it, bare rock up the sides
        const m=noise(wx/6+30,wz/6); if(level===SEA){ top=soil=GRAVEL; deep=2; }
        else if(h<=LOW){ top=soil=m>.1?GRAVEL:DIRT; } else if(slope<4){ top=m>.16&&h<LOW+6?MOSS:GRASS; soil=DIRT; deep=3; } else { top=m>.24?MOSS:0; soil=0; deep=1; }
      }
      if(!pit && h<SEA-5 && k!==REDROCK){ const q=noise(wx/9,wz/9); top=soil=q>.22?STONE:q>.04?GRAVEL:SAND; }
      const lift=body===1?Math.round(noise(wx/45,wz/45)*1.6):0;
      for(let y=0;y<h;y++){
        let id=y===h-1?top:y>=h-deep?soil:0;
        if(!id){
          if(body===1) id=y>SEA?bands[(y+lift)%48]:TERRA;
          else if(y<lo-2) id=STONE;                                         // out of sight: no need to work out veins
          else if(body===2) id=noise(wx/6+y*.17,wz/6-y*.12)>.18?BLUEICE:PACKED;
          else if(body===3) id=y>lo-3?SANDSTONE:STONE;
          else id=body===4&&Math.abs(noise(wx/24+y*.025,wz/24+7))<.085?CALCITE:rock(wx,y,wz,k);
        }
        d[idx(x,y,z)]=id;
      }
      for(let y=h;y<level;y++) d[idx(x,y,z)]=WATER;
      if(col.spill) for(let y=h;y<Math.min(hi,SEA);y++) if(!d[idx(x,y,z)]) d[idx(x,y,z)]=WATER;              // the falls
      if((k===FROST||k===PINES) && !pit && h<SEA && col.s>-.22 && noise(wx/8,wz/8)>-.12) d[idx(x,SEA-1,z)]=ICE;      // sheets of ice along cold shores
      if(k===CLIFFS && !pit && col.s>.01 && col.s<.5 && !(gen===4&&basinOf(col.isle))) for(let y=SEA-1;y<SEA+13&&y<h;y++){                             // mossy hollows with a pool
        const q=hollow(col,wx,y,wz); if(q>1.5) continue; const m=noise(wx/4+y*.3,wz/4-y*.2);
        if(y<SEA){ if(q<1.15) d[idx(x,y,z)]=m>.12?WATER:MOSS; }
        else if(q<1) d[idx(x,y,z)]=0; else if(m>-.12) d[idx(x,y,z)]=y>SEA+6&&m>.3?ROOTED:MOSS;
      }
      if((h>SEA+1||pit&&level<SEA&&h>LOW) && stream(col,wx,wz)<1.6){                                  // a channel in the ground, and a fall at every step down
        const flow=k===PEAKS?LAVA:WATER; if(d[idx(x,h-1,z)]) d[idx(x,h-1,z)]=flow;
        for(let y=h;y<hi-1;y++) if(!d[idx(x,y,z)]) d[idx(x,y,z)]=flow;
      } else if(k===CLIFFS && col.s<.1 && hi-h>=6 && stream({...col,s:.1},wx,wz)<1.6) for(let y=h;y<hi-1;y++) if(d[idx(x,y,z)]===0) d[idx(x,y,z)]=WATER;
      tones[(x+1)+P*(z+1)]=pit&&level<SEA?7:TONE[k];
    }
  }
  // the caves below the basins, and the grottos. roofs: height of the ceiling in every column that has one, for the vines
  function isleCaves(d,ox,oz,at,roofs){
    const gx=Math.floor((ox+8)/FIELD), gz=Math.floor((oz+8)/FIELD);
    for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++){
      const c=fieldAt(gx+i,gz+j); if(!c.land || Math.abs(c.hx-ox-8)>150 || Math.abs(c.hz-oz-8)>150) continue;
      const b=basinOf(c), g=grottoOf(c);
      if(b && Math.abs(b.x-ox-8)<b.R+45 && Math.abs(b.z-oz-8)<b.R+45){
        const ca=Math.cos(b.ang), sa=Math.sin(b.ang);
        for(let z=-1;z<=CS;z++) for(let x=-1;x<=CS;x++){
          const wx=ox+x, wz=oz+z, dx=wx-b.x, dz=wz-b.z, u=dx*ca+dz*sa-b.R, v=dz*ca-dx*sa; if(u<-9||u>33||Math.abs(v)>15) continue;
          const col=at(x,z), n=noise(wx/6+b.v*30,wz/6), m=noise(wx/9,wz/9+b.v*20), wide=(u<8?9.5:9.5-(u-8)*.31)+n*2.2, e=Math.abs(v)/wide; if(wide<1.2||e>1.25) continue;
          const open=col.pit&&col.h<SEA-2; if(open&&col.h<=LOW+2) continue;
          let top=(u<4?20:Math.max(15,20-(u-4)*.52))-4.5*e**3+m*1.9; top=open?col.h:Math.ceil(Math.min(top,col.h-4)); const low=LOW+Math.floor(Math.max(0,n*2.6+e*.9)), wet=n<-.1&&low===LOW;
          if(e<1){
            if(top<=low+1) continue; for(let y=low;y<top;y++) d[idx(x,y,z)]=0;
            d[idx(x,low-1,z)]=wet?WATER:MOSS; if(!wet) d[idx(x,low-2,z)]=DIRT; if(!open){ const over=idx(x,top,z); if(d[over]&&d[over]!==WATER) d[over]=m>.02?MOSS:hash(wx,wz,170)<.6?ROOTED:d[over]; roofs[x+1+P*(z+1)]=top; }
          } else for(let y=low;y<top+1;y++){ const q=idx(x,y,z); if(d[q]&&d[q]!==WATER&&hash(wx*3+y,wz,171)<.62) d[q]=MOSS; }
        }
      }
      if(g && Math.abs(g.x-ox-8)<46 && Math.abs(g.z-oz-8)<46) for(let z=-1;z<=CS;z++) for(let x=-1;x<=CS;x++){
        const wx=ox+x, wz=oz+z, dx=wx-g.x, dz=wz-g.z, u=dx*g.dx+dz*g.dz, v=dz*g.dx-dx*g.dz; if(u<-15||u>30||Math.abs(v)>12) continue;
        const col=at(x,z), n=noise(wx/6+g.v*30,wz/6);
        if(u<14) for(let y=SEA-8;y<SEA-1;y++) if(v*v+(y-SEA+4.5)**2<6.4+n*1.6 && d[idx(x,y,z)]) d[idx(x,y,z)]=WATER;                                   // the way in
        for(let y=SEA-7,roof=0;y<Math.min(SEA+7,col.h-3);y++){
          const e=((u-17)/9.5)**2+(v/8.4)**2+((y-SEA-.5)/(y<SEA?6:5.4))**2+n*.35, q=idx(x,y,z);
          if(e<1){ if(y>=SEA){ d[q]=0; roof=y+1; } else if(u<19+n*3) d[q]=WATER; else if(y===SEA-1) d[q]=MOSS; if(roof) roofs[x+1+P*(z+1)]=roof; }
          else if(e<1.5 && d[q] && d[q]!==WATER && hash(wx*3+y,wz,172)<.6) d[q]=MOSS;
        }
      }
    }
  }
  function isleTrees(d,ox,oz){
    const put=(x,y,z,id,force)=>{ x-=ox; z-=oz; if(x<-1||x>CS||z<-1||z>CS||y<0||y>=H) return; const i=idx(x,y,z); if(force||!d[i]) d[i]=id; };
    const disc=(x,y,z,r,id,n)=>{ const R=Math.ceil(r); for(let a=-R;a<=R;a++) for(let b=-R;b<=R;b++){ const e=r+.35+(hash(x+a,z+b,n)-.5)*.9; if(a*a+b*b<=e*e) put(x+a,y,z+b,id); } };
    const G=7;
    for(let gz=Math.floor((oz-8)/G);gz<=Math.floor((oz+CS+7)/G);gz++)
    for(let gx=Math.floor((ox-8)/G);gx<=Math.floor((ox+CS+7)/G);gx++){
      const pick=hash(gx,gz,8);
      const x=gx*G+1+(hash(gx,gz,6)*5|0), z=gz*G+1+(hash(gx,gz,7)*5|0), col=shoreland(x,z), y=col.h, k=col.kind, size=hash(gx,gz,9), turn=hash(gx,gz,11)*6.283;
      if(y<=SEA+1 || col.tarn===1 || stream(col,x,z)<3.2) continue;
      const site=siteOf(col.isle); if(site && !site.ship && Math.abs(x-site.x)<9 && Math.abs(z-site.z)<9) continue;
      if(pick>.8){                                                          // pumpkins in the grass, mossy boulders between the pines
        if(pick>.965 && (k===MEADOW||k===SWAMP||k===BIRCHES)) for(let i=0;i<3;i++){ const a=x+(hash(x+i,z,60)*5|0)-2, b=z+(hash(x,z+i,61)*5|0)-2, p=shoreland(a,b); if(p.h>SEA+1&&p.kind===k) put(a,p.h,b,PUMPKIN); }
        if(pick>.94 && k===PINES) for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++) for(let c=-1;c<=2;c++) if(a*a+b*b+c*c<=1.4+size*2.6+hash(x+a,z+b,62)) put(x+a,y+c,z+b,MOSSCOBBLE);
        continue;
      }
      const wild=smooth(-.2,.2,noise(x/40+7,z/40-3));
      if(k===FROST){                                                        // spires of ice
        if(pick>(y>SEA+12?.10:.26)) continue;
        const R=1.1+size*size*2.4, tall=Math.min(H-3-y,7+Math.round(size*17)); if(tall<5) continue;
        for(let i=-2;i<tall;i++){ const r=R*Math.max(.16,1-Math.max(0,i)/tall)**.8; for(let a=-3;a<=3;a++) for(let b=-3;b<=3;b++) if(a*a+b*b<=(r+hash(x+a,z+b,31)*.5)**2) put(x+a,y+i,z+b,a*a+b*b<R*.5&&i>tall*.35?BLUEICE:PACKED,true); }
        continue;
      }
      if(y>47 || k===REDROCK && (pick>.05||y<SEA+12)) continue;
      const slope=Math.max(Math.abs(shoreland(x+1,z).h-shoreland(x-1,z).h),Math.abs(shoreland(x,z+1).h-shoreland(x,z-1).h));
      if(slope>3) continue;
      if(k===DUNES){ if(pick<.17 && slope<2) for(let i=0;i<1+size*3;i++) put(x,y+i,z,CACTUS); continue; }
      if(k===GROVE){                                                        // blossom trees: a leaning pair of wide, flat crowns with petals hanging from the rim
        if(pick>.16+.42*wild) continue;
        const tall=5+(size*3|0), cx=Math.round(Math.cos(turn)*2.4), cz=Math.round(Math.sin(turn)*2.4);
        const crown=(px,py,pz,r)=>{ disc(px,py,pz,r,BLOSSOM,41); disc(px,py+1,pz,r*.78,BLOSSOM,42); disc(px,py+2,pz,r*.42,BLOSSOM,43);
          const Q=Math.ceil(r); for(let a=-Q;a<=Q;a++) for(let b=-Q;b<=Q;b++){ const q=a*a+b*b; if(q>(r-1.3)**2&&q<=(r+.2)**2&&hash(px+a,pz+b,44)<.34){ put(px+a,py-1,pz+b,BLOSSOM); if(hash(px+a,pz+b,45)<.3) put(px+a,py-2,pz+b,BLOSSOM); } } };
        crown(x-cx,y+tall,z-cz,3.6+size*.9); crown(x+cx,y+tall-2,z+cz,2.7+size*.6);
        for(let i=0;i<tall-2;i++) put(x,y+i,z,CHERRY,true);
        for(let i=1;i<=2;i++){ put(x-Math.round(cx*i/2),y+tall-3+i,z-Math.round(cz*i/2),CHERRY,true); put(x+Math.round(cx*i/2),y+tall-4+i,z+Math.round(cz*i/2),CHERRY,true); }
      } else if(k===PINES || k===PEAKS){
        if(pick>(k===PEAKS?.12:.22+.5*wild)) continue;
        const tall=Math.min(H-4-y,8+(size*7|0));
        for(let i=2;i<=tall+1;i++){ const q=tall+1-i; disc(x,y+i,z,q<1?0:Math.min(3.3,(q%3===0?.5:q%3===1?1.1:1.7)+q*.13),NEEDLES,30+i); }
        for(let i=0;i<tall;i++) put(x,y+i,z,PINE,true);
      } else if(k===HIGHJUNGLE){                                            // tall trunks, crowns in storeys, strands hanging down
        if(pick>.30+.45*wild) continue;
        const tall=Math.min(H-4-y,9+(size*9|0)); if(tall<6) continue;
        const crown=(px,py,pz,r)=>{ disc(px,py,pz,r,CANOPY,51); disc(px,py+1,pz,r*.62,CANOPY,52);
          const Q=Math.ceil(r); for(let a=-Q;a<=Q;a++) for(let b=-Q;b<=Q;b++) if(a*a+b*b<=r*r&&a*a+b*b>(r-1.4)**2&&hash(px+a,pz+b,53)<.2) for(let i=1,n=2+(hash(px+a,pz+b,54)*4|0);i<=n;i++) put(px+a,py-i,pz+b,CANOPY); };
        crown(x,y+tall,z,3.4+size*1.1);
        if(tall>9){ const px=x+Math.round(Math.cos(turn)*2.6), pz=z+Math.round(Math.sin(turn)*2.6), py=y+Math.round(tall*.6); crown(px,py,pz,2.2); put(x+Math.sign(px-x),py-1,z+Math.sign(pz-z),JUNGLE,true); }
        for(let i=0;i<tall;i++) put(x,y+i,z,JUNGLE,true);
      } else if(k===BIRCHES){                                               // slim white trunks, light crowns
        if(pick>.12+.42*wild) continue;
        const tall=5+(size*3|0); [1.5,2.3,2.1,1.2,.3].forEach((r,i)=>disc(x,y+tall-2+i,z,r,BIRCHLEAF,30+i));
        for(let i=0;i<tall;i++) put(x,y+i,z,BIRCH,true);
      } else if(k===SWAMP){                                                 // stout dark trees under a wide, flat roof of leaves
        if(pick>.14+.34*wild) continue;
        const tall=5+(size*2.4|0); disc(x,y+tall,z,3.5+size*.8,DARKLEAF,61); disc(x,y+tall+1,z,2.6+size*.6,DARKLEAF,62);
        for(let a=-4;a<=4;a++) for(let b=-4;b<=4;b++) if(a*a+b*b<=13&&a*a+b*b>5&&hash(x+a,z+b,63)<.26) for(let i=1;i<=1+hash(x+a,z+b,64)*3;i++) put(x+a,y+tall-i,z+b,DARKLEAF);
        for(let i=-1;i<tall;i++) for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]) put(x+a,y+i,z+b,DARKWOOD,true);
      } else if(k===CLIFFS){                                                // flowering trees; their roots reach down to the hollows
        if(pick>.12+.2*wild) continue;
        const tall=4+(size*2|0), bx=Math.round(Math.cos(turn)), bz=Math.round(Math.sin(turn));
        [2.3,3.2,2.7,1.3].forEach((r,i)=>disc(x+bx,y+tall-1+i,z+bz,r,FLOWERING,70+i));
        for(let i=0;i<tall;i++) put(x+(i>=tall-2?bx:0),y+i,z+(i>=tall-2?bz:0),WOOD,true); if(bx||bz){ put(x,y+tall-2,z,WOOD,true); if(bx&&bz) put(x+bx,y+tall-2,z,WOOD,true); }
        for(let i=1;i<4;i++) for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) if(!i||hash(x+a+i*9,z+b,71)<(a||b?.55:1)){ const X=x+a-ox, Z=z+b-oz; if(X>=-1&&X<=CS&&Z>=-1&&Z<=CS&&d[idx(X,y-i,Z)]===DIRT) d[idx(X,y-i,Z)]=ROOTED; }
      } else {                                                              // broad green trees elsewhere
        if(pick>(k===MEADOW?.04+.2*wild:.05)) continue;
        const big=size<.6, tall=(big?5:4)+(size*10%3|0);
        (big?[2.2,3.1,3,2.2,1.1]:[2,2.2,1.6,.7]).forEach((r,i)=>disc(x,y+tall-2+i,z,r,LEAVES,30+i));
        for(let i=0;i<tall;i++) put(x,y+i,z,WOOD,true);
      }
    }
    // snow lies on every pine branch that sees the sky
    for(let c=0;c<PP;c++) for(let y=H-1;y>SEA;y--){ const id=d[c+PP*y]; if(id){ if(id===NEEDLES && snowy(ox+c%P-1,oz+(c/P|0)-1)) d[c+PP*y]=SNOWNEEDLE; break; } }
  }
  const snowy=(x,z)=>shoreland(x,z).kind!==PEAKS;

  /* ---- things somebody left behind: a hut, a wreck, wooden platforms on a cliff ---- */
  function siteOf(c){
    if(c.site!==undefined) return c.site;
    c.site=null; const ship=c.kind===DUNES||c.kind===REDROCK, hut=c.kind===PINES||c.kind===MEADOW||c.kind===BIRCHES;
    if(!(ship||hut) || hash(c.gx,c.gz,90)>.8 || gen===4&&!c.land) return null;
    let best=ship?5:4;
    for(let i=0;i<60;i++){                                                  // the most level of sixty places
      const a=hash(c.gx*97+i,c.gz,91)*6.283, q=(ship?1.02+.34*hash(c.gx*97+i,c.gz,92):.2+.6*hash(c.gx*97+i,c.gz,92))*c.r, x=Math.round(c.hx+Math.cos(a)*q), z=Math.round(c.hz+Math.sin(a)*q), side=hash(c.gx*97+i,c.gz,93)<.5;
      let lo=99, hi=0; for(const [u,v] of ship?[[-7,0],[-3,2],[-3,-2],[0,0],[3,2],[3,-2],[7,0]]:[[-4,-3],[4,-3],[-4,3],[4,3],[0,0],[0,5]]){ const p=shoreland(x+(side?v:u),z+(side?u:v)); lo=Math.min(lo,p.h); hi=Math.max(hi,p.h); if(!ship&&p.isle!==c) hi=99; }
      if(ship ? lo<SEA-6||hi>SEA-1 : lo<SEA+3||hi>44) continue;
      if(hi-lo<best){ best=hi-lo; c.site={x,z,lo,y:hi,side,ship}; }
    }
    return c.site;
  }
  function isleWorks(d,ox,oz,extra){
    const put=(x,y,z,id,soft)=>{ x-=ox; z-=oz; if(x<-1||x>CS||z<-1||z>CS||y<0||y>=H) return; const i=idx(x,y,z); if(!soft||!d[i]||d[i]===WATER) d[i]=id; };
    const size=gen===4?FIELD:SPAN, R=gen===4?2:1, gx=Math.floor((ox+8)/size), gz=Math.floor((oz+8)/size);
    for(let i=-R;i<=R;i++) for(let j=-R;j<=R;j++){
      const c=cellAt(gx+i,gz+j), b=gen===4&&Math.abs(c.hx-ox-8)<150&&Math.abs(c.hz-oz-8)<150?basinOf(c):null;
      if(b && Math.abs(b.x-ox-8)<46 && Math.abs(b.z-oz-8)<46){                 // an old mine in the side of a basin: two platforms, each with a tunnel behind it
        if(!b.dig){
          b.dig=[]; const w=b.ang+b.side*1.6, cw=Math.cos(w), sw=Math.sin(w), ux=Math.abs(cw)>Math.abs(sw)?Math.sign(cw):0, uz=ux?0:Math.sign(sw);
          for(const [y,v] of [[LOW+3,-3],[LOW+9,4]]) for(let q=-4;q<b.R+12;q++){                       // from the middle of that side straight on, until there is a wall
            const x=Math.round(b.x+cw*(b.R-8))+ux*q-uz*v, z=Math.round(b.z+sw*(b.R-8))+uz*q+ux*v; if(riverland(x,z).h<y+4) continue;
            let long=0; while(long<10 && riverland(x+ux*long,z+uz*long).h>=y+4 && country(x+ux*(long+2),z+uz*(long+2)).s>.04) long++; if(long>3) b.dig.push({x,y,z,ux,uz,long}); break; }
        }
        for(const {x,y,z,ux,uz,long} of b.dig){
          const at=(u,v)=>[x+ux*u-uz*v,z+uz*u+ux*v], set=(u,q,v,id,soft)=>{ const [a,c]=at(u,v); put(a,q,c,id,soft); };
          for(let u=-4;u<long;u++) for(let v=-2;v<=2;v++){ if(u<0) set(u,y-1,v,OAKPLANK,true); else if(Math.abs(v)<2){ set(u,y-1,v,OAKPLANK); const frame=u%3===0; for(let q=0;q<3;q++) set(u,y+q,v,frame&&q===2?OAKPLANK:frame&&v?WOOD:0); } }
          for(const v of [-2,2]){ const [a,c]=at(-4,v), g=riverland(a,c).h; for(let q=g;q<y-1;q++) put(a,q,c,WOOD,true); extra.push([...at(-1,v).slice(0,1),y,at(-1,v)[1],20]); }
          for(let u=-3;u<long;u++){ const [a,c]=at(u,0); extra.push([a,y,c,ux?22:21]); } if(long>5){ const [a,c]=at(long-1,1); extra.push([a,y,c,20]); }
        }
      }
      if(Math.abs(c.hx-ox-8)>c.r*1.4+24 || Math.abs(c.hz-oz-8)>c.r*1.4+24) continue;
      if(c.kind===CLIFFS){                                                  // platforms on posts against the wall
        if(gen===4){ if(!c.land) continue; borders(c); if(!c.run.length) continue; }
        const a=gen===4?c.run[0]-.35:c.a+2.3, cos=Math.cos(a), sin=Math.sin(a), alongX=Math.abs(cos)>Math.abs(sin), dir=Math.sign(alongX?cos:sin);
        if(c.wall===undefined){ c.wall=0; for(let t=c.r*1.3;t>c.r*.3;t--) { const p=shoreland(Math.round(c.hx+cos*t),Math.round(c.hz+sin*t)); if(p.h>SEA+13){ if(p.isle===c) c.wall=t; break; } } }
        if(!c.wall) continue; const X=Math.round(c.hx+cos*c.wall), Z=Math.round(c.hz+sin*c.wall), to=(u,v)=>alongX?[X+u*dir,Z+v]:[X+v,Z+u*dir];
        for(const [y,off,wide,out] of [[SEA+5,0,3,5],[SEA+11,3,2,3]]){
          for(let u=-3;u<=out;u++) for(let v=-wide;v<=wide;v++){ const [px,pz]=to(u,v+off); put(px,y,pz,OAKPLANK,true); }
          for(const v of [-wide,wide]) for(let u=out;u>0;u-=out){ const [px,pz]=to(u,v+off), g=shoreland(px,pz).h; for(let q=Math.min(g,y);q<y;q++) put(px,q,pz,WOOD,true); if(u===out) put(px,y+1,pz,WOOD,true); }
        }
        continue;
      }
      const s=siteOf(c); if(!s || Math.abs(s.x-ox-8)>20 || Math.abs(s.z-oz-8)>20) continue;
      const at=(u,v)=>s.side?[s.x+v,s.z+u]:[s.x+u,s.z+v], set=(u,y,v,id,soft)=>{ const [a,b]=at(u,v); put(a,y,b,id,soft); };
      if(s.ship){                                                           // the ribs and masts of an old boat, half under water
        const B=SEA-3; for(let u=-8;u<=7;u++){
          const w=u===7?0:u>4||u<-7?1:2, high=u>4?6:u<-4?6:4;
          for(let v=-w;v<=w;v++){ const edge=Math.abs(v)===w, some=n=>hash(s.x+u*3+n,s.z+v*5+n,95)<(edge?.88:.7);
            set(u,B,v,PINEPLANK); if(edge) for(let y=1;y<=high;y++) if(u%3===0||some(y)) set(u,B+y,v,u%3===0?PINE:y%2?DARKPLANK:PINEPLANK); else set(u,B+y,v,B+y<SEA?WATER:0);
            if(!edge && u<-2 && some(9)) set(u,B+4,v,DARKPLANK); }
        }
        for(const [u,tall,w] of [[-4,12,3],[1,9,2],[5,7,0]]){ for(let y=0;y<=tall;y++) set(u,B+y,0,PINE); for(let v=-w;v<=w;v++) if(v) set(u,B+tall-2,v,PINE); }
      } else {                                                              // a hut of planks under a green copper roof
        const Y=s.y; for(let u=-3;u<=3;u++) for(let v=-2;v<=2;v++){
          for(let y=s.lo-1;y<Y-1;y++) set(u,y,v,COBBLE,true); set(u,Y-1,v,Math.abs(u)===3||Math.abs(v)===2?COBBLE:OAKPLANK);
          const wall=Math.abs(u)===3||Math.abs(v)===2, post=Math.abs(u)===3&&Math.abs(v)===2;
          for(let y=0;y<3;y++) set(u,Y+y,v,post?PINE:!wall?0:v===2&&u===0&&y<2||y===1&&(Math.abs(u)===2&&Math.abs(v)===2||Math.abs(u)===3&&v===0)?0:OAKPLANK);
        }
        for(let u=-4;u<=4;u++) for(let v=-3;v<=3;v++){ const y=Y+5-Math.abs(v); set(u,y,v,TEAL); if(Math.abs(u)===3) for(let q=Y+3;q<y;q++) set(u,q,v,OAKPLANK); else for(let q=Y+3;q<y;q++) if(Math.abs(v)<3) set(u,q,v,0); }
        for(let y=0;y<8;y++) set(2,Y+y,-1,COBBLE);
        set(-2,Y,-1,WOOL); set(-2,Y,0,WOOL); set(2,Y,1,HAY);
        for(let q=0;q<5;q++){ const u=5+(q>2?1:0), v=q%3-1, [a,b]=at(u,v), g=shoreland(a,b).h; if(Math.abs(g-Y)<3) set(u,g,v,q%2?PUMPKIN:HAY,true); }
      }
    }
  }
  // a good first view of an island world: high open ground on a green or blossom island, facing the most colourful neighbours
  function start(){
    const spots=[], land=new Map(), LURE=[.5,1.3,1.5,1.4,.9,.9,.8,.7,.7,1,.3];
    const free=(x,y,z)=>{ const cx=Math.floor(x/CS), cz=Math.floor(z/CS), k=cx+','+cz; if(!land.has(k)) land.set(k,generate(cx,cz,false,[]).data); return y>=H || !land.get(k)[idx(x-cx*CS,y,z-cz*CS)]; };
    const four=gen===4, R=four?3:2; for(let gx=-R;gx<R;gx++) for(let gz=-R;gz<R;gz++){
      const c=cellAt(gx,gz); if(four&&!c.land) continue; if(c.kind!==MEADOW&&c.kind!==GROVE&&c.kind!==BIRCHES) continue;
      for(let a=-60;a<=60;a+=5) for(let b=-60;b<=60;b+=5){
        const x=Math.round(c.hx+a), z=Math.round(c.hz+b), p=shoreland(x,z);
        if(p.isle===c && p.s>.05 && p.h>SEA+5 && p.h<46 && !p.pit && !p.tarn && !(four&&stream(p,x,z)<3)) spots.push({x,z,h:p.h,c,score:(p.h-SEA)*.09-p.s-Math.hypot(x,z)*.002});
      }
    }
    spots.sort((a,b)=>b.score-a.score);
    let best=null, tried=0;
    for(const s of spots){
      if(tried>=14) break;
      let clear=true; for(let a=-1;a<=1&&clear;a++) for(let b=-1;b<=1&&clear;b++) for(let y=s.h+(four&&!a&&!b?0:1);y<s.h+11&&clear;y++) clear=free(s.x+a,y,s.z+b);
      if(!clear) continue;
      tried++;
      for(let i=0;i<24;i++){
        const yaw=i*Math.PI/12, ux=-Math.sin(yaw), uz=-Math.cos(yaw); let view=0;
        for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++){                      // lands ahead count for their colours, near ones more
          const o=cellAt(s.c.gx+a,s.c.gz+b); if(o===s.c || four&&!o.land) continue;
          const dx=o.hx-s.x, dz=o.hz-s.z, l=Math.hypot(dx,dz), aim=(dx*ux+dz*uz)/l; if(aim>.8) view+=LURE[o.kind]*smooth(.8,.95,aim)*60/Math.max(60,l-o.r);
        }
        if(four) for(let t=8;t<80;t+=8) for(let w=-1;w<=1;w++) if(shoreland(Math.round(s.x+ux*t-uz*w*t*.3),Math.round(s.z+uz*t+ux*w*t*.3)).h<SEA) view+=.055;      // and the river
        if(four) for(const o of [s.c,...borders(s.c).map(k=>k.n)]){ const b=basinOf(o); if(!b) continue; const dx=b.x-s.x, dz=b.z-s.z, l=Math.hypot(dx,dz); if(l>b.R+6&&l<85) view+=.9*smooth(.8,.97,(dx*ux+dz*uz)/l); }          // and a hollow with its falls
        if(best && view+s.score<=best.score) continue;
        let open=true;                                                      // nothing in the way: land falls off, no trees close by
        for(let t=2;t<64&&open;t+=t<20?1:4) for(let w=-1;w<=1&&open;w++){
          const x=Math.floor(s.x+.5+ux*t-uz*w*t*.2), z=Math.floor(s.z+.5+uz*t+ux*w*t*.2);
          open=shoreland(x,z).h<s.h+1.5-t*.05 && (t>26 || free(x,s.h+1,z)&&free(x,s.h+2,z));
        }
        if(open) best={x:s.x,z:s.z,yaw,score:view+s.score};
      }
    }
    return best || (spots[0]&&{...spots[0],yaw:0});
  }
  // what the player planted or put up: numbers from 64 on, 64 + the picture
  function planted(out,ox,oz,edits){ for(const [wx,y,wz,id] of edits) if(id>63&&id<120||id>=N&&id<8192){ const x=wx-ox, z=wz-oz; if(x>=0&&x<CS&&z>=0&&z<CS) out.push(x,y,z,OWN+(id<N?id-64:id-N+32)); } return new Uint16Array(out); }
  /* grass tufts and flowers: decoration only, never on a cell the player changed or under a roof */
  function plants(d,ox,oz,at,flat,edits,tones){
    const out=[], touched=new Set(edits.map(e=>e[0]+','+e[1]+','+e[2]));
    for(let z=0;z<CS;z++) for(let x=0;x<CS;x++){
      const col=at(x,z), y=col.h, wx=ox+x, wz=oz+z;
      if(y>=H || d[idx(x,y,z)] || d[idx(x,y-1,z)]!==GRASS) continue;
      const patch=smooth(-.15,.4,noise(wx/19+3,wz/19)), r=hash(wx,wz,20);
      const meadow=(flat?.03:.05)+(flat?.05:.24)*patch, bloom=.012+.05*smooth(.1,.5,noise(wx/13-8,wz/13+5));
      let kind=-1;
      if(r<bloom) kind=8+(noise(wx/31,wz/31+9)>.12?1:0)+(hash(wx,wz,22)<.2?2:0);
      else if(r<bloom+meadow) kind=(hash(wx,wz,21)*4|0)+(patch>.55&&hash(wx,wz,23)<.6?4:0);
      if(kind<0 || touched.has(wx+','+y+','+wz) || touched.has(wx+','+(y-1)+','+wz)) continue;
      let roof=false;
      for(let k=y+1;k<H;k++){ const id=d[idx(x,k,z)]; if(id&&id!==LEAVES){ roof=true; break; } }
      if(!roof) out.push(x,y,z,kind);
    }
    return planted(out,ox,oz,edits);
  }
  function islePlants(d,ox,oz,at,edits,roofs,extra){
    const out=[], touched=new Set(edits.map(e=>e[0]+','+e[1]+','+e[2]));
    for(let z=0;z<CS;z++) for(let x=0;x<CS;x++){
      const col=at(x,z), y=col.h, k=col.kind, wx=ox+x, wz=oz+z, roof=roofs[x+1+P*(z+1)], pit=col.pit&&col.water<SEA;
      const spare=(y)=>!d[idx(x,y,z)] && !touched.has(wx+','+y+','+wz);
      if(roof){                                                              // below ground: vines from the ceiling, ferns and flowers on the moss
        if(hash(wx,wz,27)<.36 && d[idx(x,roof,z)] && d[idx(x,roof,z)]!==WATER){ const long=1+(hash(wx,wz,28)*5|0); let i=0; while(i<long && spare(roof-1-i) && !d[idx(x,roof-2-i,z)]) i++; for(let q=0;q<i;q++) out.push(x,roof-1-q,z,q===i-1?18:17); }
        let f=roof-1; while(f>1 && !d[idx(x,f-1,z)]) f--; if(d[idx(x,f-1,z)]===MOSS && f<roof-3 && spare(f) && hash(wx,wz,20)<.3) out.push(x,f,z,hash(wx,wz,24)<.5?13:hash(wx,wz,22)<.3?12:hash(wx,wz,21)*4|0);
      }
      if(pit && y<LOW && spare(LOW) && d[idx(x,LOW-1,z)]===WATER && hash(wx,wz,26)<.14) out.push(x,LOW,z,16);
      if(k===SWAMP && y<SEA && col.s>.03 && d[idx(x,SEA-1,z)]===WATER && !d[idx(x,SEA,z)] && hash(wx,wz,26)<.2 && !touched.has(wx+','+SEA+','+wz)) out.push(x,SEA,z,16);       // lily pads
      if(k===CLIFFS && col.s>.01 && col.s<.5 && y>SEA+3) for(let c=SEA+2;c<SEA+14&&c<y;c++) if(!d[idx(x,c,z)] && d[idx(x,c+1,z)] && d[idx(x,c+1,z)]!==WATER && hash(wx,wz,27)<.34){      // glowing vines in the hollows
        const long=1+(hash(wx,wz,28)*4|0); let i=0; while(i<long && c-i>SEA && !d[idx(x,c-i,z)] && !touched.has(wx+','+(c-i)+','+wz)) i++; for(let q=0;q<i;q++) out.push(x,c-q,z,q===i-1?18:17); break; }
      if(col.tarn===1 && spare(col.water) && hash(wx,wz,26)<.07) out.push(x,col.water,z,16);
      if(y<=(pit?LOW:SEA)||y>=H||d[idx(x,y,z)]) continue;
      const on=d[idx(x,y-1,z)], r=hash(wx,wz,20), patch=smooth(-.15,.4,noise(wx/19+3,wz/19)), bloom=smooth(.05,.5,noise(wx/13-8,wz/13+5)); let kind=-1;
      if(on===GRASS||on===MOSS){
        const flower=k===GROVE?.05+.16*bloom:k===HIGHJUNGLE||k===SWAMP?.012:k===BIRCHES?.03+.11*bloom:.012+.05*bloom, green=col.tarn?.5:k===HIGHJUNGLE?.2+.2*patch:k===CLIFFS?.10+.15*patch:.05+.2*patch;
        if(r<flower) kind=k===GROVE?(hash(wx,wz,22)<.72?12:9):8+(noise(wx/31,wz/31+9)>.12?1:0)+(hash(wx,wz,22)<.2?2:0);
        else if(r<flower+green) kind=k===HIGHJUNGLE&&hash(wx,wz,24)<.55?13:(hash(wx,wz,21)*4|0)+(patch>.55&&hash(wx,wz,23)<.5?4:0);
        if(kind===8&&hash(wx,wz,25)<.25) kind=15; if(kind>7&&kind<12&&(k===CLIFFS||k===BIRCHES)&&hash(wx,wz,29)<.4) kind=19;
      } else if(on===SNOWY){ if(r<.05) kind=13; }
      else if(on===SAND||on===REDSAND||on>=TERRA&&on<=BROWN){ if(y>SEA+1&&r<(on===SAND?.012:.02)) kind=14; }
      if(kind<0 || touched.has(wx+','+y+','+wz) || touched.has(wx+','+(y-1)+','+wz)) continue;
      let lid=false; for(let i=y+1;i<H;i++){ const id=d[idx(x,i,z)]; if(id&&!LEAFY[id]){ lid=true; break; } }
      if(!lid) out.push(x,y,z,kind);
    }
    for(const [wx,y,wz,kind] of extra||[]){ const x=wx-ox, z=wz-oz; if(x>=0&&x<CS&&z>=0&&z<CS&&!d[idx(x,y,z)]&&d[idx(x,y-1,z)]&&!touched.has(wx+','+y+','+wz)&&!touched.has(wx+','+(y-1)+','+wz)) out.push(x,y,z,kind); }      // torches and rails
    return planted(out,ox,oz,edits);
  }
  /* broad crowns in stacked, uneven layers, and tiered pines on high ground */
  function bigTrees(d,ox,oz){
    const put=(x,y,z,id,force)=>{ x-=ox; z-=oz; if(x<-1||x>CS||z<-1||z>CS||y<0||y>=H) return; const i=idx(x,y,z); if(force||!d[i]) d[i]=id; };
    const C=7;
    for(let gz=Math.floor((oz-6)/C);gz<=Math.floor((oz+CS+5)/C);gz++)
    for(let gx=Math.floor((ox-6)/C);gx<=Math.floor((ox+CS+5)/C);gx++){
      const x=gx*C+1+(hash(gx,gz,6)*5|0), z=gz*C+1+(hash(gx,gz,7)*5|0);
      const forest=smooth(-.05,.22,fbm(x/190-31,z/190+17,3));
      if(hash(gx,gz,8)>.05+forest*.8) continue;
      const col=column(x,z,false), y=col.h;
      if(y<=SEA+1 || y>43 || col.river>.05 || col.bed || col.water>y) continue;
      const pine=y>36 || fbm(x/240+50,z/240,2)>.2, big=hash(gx,gz,11)<.6;
      const tall=(pine?6:big?5:4)+(hash(gx,gz,9)*3|0);
      const disc=(r,k,n)=>{ const R=Math.ceil(r);
        for(let a=-R;a<=R;a++) for(let b=-R;b<=R;b++){
          const e=r+.35+(hash(x+a,z+b,n)-.5)*.9;
          if(a*a+b*b<=e*e) put(x+a,y+k,z+b,LEAVES); } };
      if(pine){ for(let k=2;k<=tall+1;k++) disc((tall+1-k)%3===0?Math.min(.8,(tall+1-k)*.4):(tall+1-k)%3===1?1.4+(tall-k)*.14:2.1+(tall-k)*.12,k,30+k); }
      else (big?[2.2,3.1,3,2.2,1.1]:[2,2.2,1.6,.7]).forEach((r,i)=>disc(r,tall-2+i,30+i));
      for(let k=0;k<tall;k++) put(x,y+k,z,WOOD,true);
    }
  }
  /* jittered-grid trees; moisture noise decides where forests grow */
  function trees(d,ox,oz){
    const put=(x,y,z,id,force)=>{ x-=ox; z-=oz; if(x<-1||x>CS||z<-1||z>CS||y<0||y>=H) return; const i=idx(x,y,z); if(force||!d[i]) d[i]=id; };
    for(let gz=Math.floor((oz-4)/5);gz<=Math.floor((oz+CS+4)/5);gz++)
    for(let gx=Math.floor((ox-4)/5);gx<=Math.floor((ox+CS+4)/5);gx++){
      const x=gx*5+1+(hash(gx,gz,6)*3|0), z=gz*5+1+(hash(gx,gz,7)*3|0);
      const forest=smooth(-.05,.22,fbm(x/190-31,z/190+17,3));
      if(hash(gx,gz,8)>.012+forest*.78) continue;
      const col=column(x,z,false), y=col.h;
      if(y<=SEA+1 || y>42 || col.river>.05 || col.bed || col.water>y) continue;
      const tall=4+(hash(gx,gz,9)*3|0), pine=y>34 || fbm(x/240+50,z/240,2)>.2;
      if(pine){
        for(let k=2;k<=tall+2;k++){ const r=k===tall+2?0:((tall+2-k)%2?2:1);
          for(let a=-r;a<=r;a++) for(let b=-r;b<=r;b++) if(Math.abs(a)+Math.abs(b)<=r+(r>1)) put(x+a,y+k,z+b,LEAVES); }
      } else {
        for(let k=-2;k<=1;k++){ const r=k<0?2:1;
          for(let a=-r;a<=r;a++) for(let b=-r;b<=r;b++){
            if(Math.abs(a)===r&&Math.abs(b)===r&&(k>0||hash(x+a,z+b,10+k)<.5)) continue;
            put(x+a,y+tall+k,z+b,LEAVES); } }
      }
      for(let k=0;k<tall;k++) put(x,y+k,z,WOOD,true);
    }
  }

  /* mesh builder. Twelve bytes per corner: x, y, z, direction + corner bits | texture, corner shade, cover, water depth
     | width, height, kind of each edge (0 flat join, 1 outward, 2 crease), spare.
     Matching faces merge into one rectangle, also along edges whose shading only changes across them. */
  const PP=P*P, V=new Uint8Array(PP*(H+2)), W=new Uint8Array(PP*(H+2)), S=new Uint8Array(PP*H), mask=new Int32Array(CS*H), rim=new Uint16Array(CS*H), who=new Uint16Array(CS*H);
  // picture of each of the first blocks on its sides, on top and below. Pictures 0-12 are described where they are painted; 14 onwards belong to blocks 11-37.
  { const SIDE0=[0,1,2,3,4,6,7,8,9,10,13, 14,16,17,19,20,22,23,24,25,26,27,28,29,30,31,32,33,35,36,37,38,39,40,41,42,43,44, 45,47,48,49,50,52,53,54,56, 58,59,60,61,62,63,64,65,66, 68];
    const TOP0=[0,0,11,3,5,6,7,12,9,10,13, 15,16,18,19,21,22,23,24,25,26,27,28,29,30,31,32,34,35,10,37,38,39,40,41,42,43,44, 46,47,48,49,51,52,53,55,57, 58,59,60,61,62,63,64,65,67, 10], BOTTOM0=TOP0.slice(); BOTTOM0[1]=BOTTOM0[29]=11; BOTTOM0[SNOWNEEDLE]=19;
    const look=(id,side,top,below)=>{ for(let f=0;f<6;f++) FACES[f][id]=f===2?below:f===3?top:side; };
    for(let id=1;id<SIDE0.length;id++){ FORM[id]=id===WATER?2:id===LAVA?3:1; look(id,SIDE0[id],TOP0[id],BOTTOM0[id]); COARSE[id]=STUFF[id]=ITEM[id]=id; }
    for(const i of [LEAVES,BLOSSOM,NEEDLES,CANOPY,BIRCHLEAF,FLOWERING,DARKLEAF,SNOWNEEDLE]) LEAFY[i]=1;
    for(const i of [GRASS,LEAVES,CANOPY,DARKLEAF]) GREEN[i]=1;             // blocks that take the tone of their island
    for(const i of [WOOD,CHERRY,PINE,JUNGLE,BIRCH,DARKWOOD]) LOG[i]=1;
    const bit=(id,m,kind,v)=>{ FORM[id]=4; SHAPE[id]=kind; VAR[id]=v; STUFF[id]=m; for(let f=0;f<6;f++) FACES[f][id]=FACES[f][m]; COARSE[id]=kind===1?COARSE[m]:0; SWALLOW[id]=0; if(kind===1) SHUT[id]=v<2?(v?8:4):(v>5?8:4)|[16,2,32,1][(v-2)&3]; };
    MATS.forEach((m,k)=>{ for(let v=0;v<10;v++){ bit(SHAPED+k*10+v,m,1,v); ITEM[SHAPED+k*10+v]=SHAPED+k*10+(v<2?0:2); } if(k<5){ bit(FENCES+k,m,2,0); ITEM[FENCES+k]=FENCES+k; } });
    LAMP[LAVA]=15; DEEP[WATER]=DEEP[LAVA]=8/9; GLOW[LAVA]=1; for(const l of T.shine||[]) SHINE[l]=1; for(const l of T.fine||[]) FINE[l]=1;
    for(const o of T.list){ const id=o.id; FORM[id]=o.form; if(o.glow) GLOW[id]=1; if(o.leafy) LEAFY[id]=1; ITEM[id]=o.item||id; STUFF[id]=COARSE[id]=id; if(o.f) o.f.forEach((l,f)=>{ FACES[f][id]=l; }); if(o.spin) o.spin.forEach((q,f)=>{ SPIN[f][id]=q; }); if(o.thin) THIN[id]=1;
      if(o.form===4){
        const m=o.of; SHAPE[id]=o.shape; VAR[id]=o.v||0; SWALLOW[id]=COARSE[id]=0; if(m){ STUFF[id]=m; if(!o.f) for(let f=0;f<6;f++) FACES[f][id]=o.side&&f!==2&&f!==3?o.side:FACES[f][m]; } else if(!o.f&&o.shape===5) for(let f=0;f<6;f++){ const q=MODELS[o.model].map(b=>b[6]&&b[6][f]).find(q=>q)||MODELS[o.model].flatMap(b=>b[6]||[]).find(q=>q); if(q) FACES[f][id]=q[0]; } if(o.edge) FACES[2][id]=FACES[3][id]=o.edge;
        if(o.shape===1){ const v=o.v; COARSE[id]=COARSE[m]; SHUT[id]=v<2?(v?8:4):(v>5?8:4)|[16,2,32,1][(v-2)&3]; }
        if(o.shape===5){ MODEL[id]=o.model; const b=MODELS[o.model]; if(b.length===1&&b[0][0]===0&&b[0][1]===0&&b[0][4]>=14&&b[0][5]===16&&b[0][3]===16){ SHUT[id]=55; COARSE[id]=id; } }              // paths and fields fill nearly all of their cell
      }
      if(o.form===2||o.form===3){ const m=o.form===2?WATER:LAVA; for(let f=0;f<6;f++) FACES[f][id]=FACES[f][m]; LEVEL[id]=o.level; DEEP[id]=(o.level===8?8:8-o.level)/9; COARSE[id]=o.level===8?m:0; STUFF[id]=ITEM[id]=m; }
      if(o.lamp) LAMP[id]=o.lamp; if(o.link) LINKS[id]=o.link; }
    // JOINS: the sides a fence or a pane holds on to (bit 0 -z, 1 +x, 2 +z, 3 -x)
    for(let i=0;i<N;i++) CONDUCT[i]=FORM[i]===1&&!LEAFY[i]&&!(T.dull||[]).includes(i)?1:0;
    for(let i=0;i<N;i++){ if(FORM[i]===1||FORM[i]===5) JOINS[i]=15; if(LEAFY[i]){ SWALLOW[i]=1; JOINS[i]=0; } if(FORM[i]===3||!FORM[i]) SWALLOW[i]=0; if(FORM[i]===2) SWALLOW[i]=1; if(FORM[i]===5) SWALLOW[i]=THIN[i]&&T.dark.includes(i)?15:0; if(SHAPE[i]===1&&VAR[i]>1) JOINS[i]=1<<((VAR[i]-2)&3); } SWALLOW[CACTUS]=JOINS[CACTUS]=0; SWALLOW[ICE]=1;
    for(const o of T.list) if(o.way==='gate') JOINS[o.id]=(o.id-o.item>>1)&1?5:10; }
  const SIDE=FACES[0], TOP=FACES[3], BOTTOM=FACES[2];
  const bufs=[new Uint8Array(1<<16),new Uint8Array(1<<13)], pos=[0,0,0], FULL=3|3<<5|3<<10|3<<15;
  function mesh(raw,tones,plants,skip){                                    // skip: cells that are drawn by somebody else just now
    const deep=3;
    // V: 1 = solid, 16 = open but under a roof or tree. W: how deep under water. Both have a spare layer below and above.
    // Everything that is no full block and no calm water is made apart: things made of boxes, and water and lava that slope. S: these cells of water are skipped here
    let d=raw, bits=null, seas=null, molten=null; for(let i=0;i<raw.length;i++){ const f=FORM[raw[i]]; if(f<2) continue; if(f>3) (bits||(bits=[])).push(i); else if(f===3) (molten||(molten=[])).push(i); else if(raw[i]!==WATER || !calm(raw,i)) (seas||(seas=[])).push(i); }
    if(bits||seas||molten) d=raw.slice(); if(bits) for(const i of bits) d[i]=0; if(molten) for(const i of molten) d[i]=0; if(seas){ S.fill(0); for(const i of seas){ if(raw[i]!==WATER) d[i]=WATER; S[i]=1; } if(seas.length) seas=seas.filter(i=>{ if(i+PP<raw.length && FORM[raw[i+PP]]===2){ S[i]=0; return false; } return true; }); }      // with water above it, it fills its cell
    V.fill(1,0,PP); V.fill(0,PP*(H+1)); W.fill(0);
    let top=0, low=H;
    for(let c=0;c<PP;c++){
      let cover=0, depth=0, rock=0;                                        // rock: how much of it lies above
      for(let y=H-1;y>=0;y--){
        const id=d[c+PP*y], i=c+PP*(y+1);
        if(id && y>=top) top=y+1;
        if(id && id!==WATER){ V[i]=1; cover=16; depth=0; if(!LEAFY[id]) rock++; }
        else { if(!id && d!==raw){ const r=raw[c+PP*y]; if(r){ if(y>=top) top=y+1; V[i]=cover; W[i]=0; if(y<low) low=y; if(SHUT[r]&12||FORM[r]===3) cover=16; continue; } } V[i]=cover; depth=id?Math.min(7,depth+1):0; W[i]=depth|(rock>=deep*4?24:rock>=deep*2?16:rock>=deep?8:0); if(y<low) low=y; }
      }
    }
    const lo=[0,Math.max(0,low-1),0], hi=[CS,top,CS], stride=[1,PP,P], base=1+P+PP, count=[0,0];
    const at=[0];                                              // where the faces of each direction begin: -x, -z, +x, +z, top, bottom
    const corner=(me,a,b,c)=>((a&b&1)?0:3-(a&1)-(b&1)-(c&1)) | (me+a+b+c>>4)<<2;
    for(const face of ORDER){
      const a=face>>1, s=face&1?1:-1, u=(a+1)%3, v=(a+2)%3, su=stride[u], sv=stride[v], U=hi[u]-lo[u], N2=hi[v]-lo[v];
      {
        const out=s*stride[a], layer=FACES[face], spin=SPIN[face];
        for(let k=lo[a];k<hi[a];k++){
          if(face===2 && k===0) continue;                      // nobody sees the underside of the world
          let any=0, m=0;
          for(let j=lo[v];j<hi[v];j++){
            let p=base+k*stride[a]+lo[u]*su+j*sv;
            for(let i=0;i<U;i++,p+=su,m++){
              const id=d[p-PP], q=p+out; let code=0, edge=0;
              if(id && !(V[q]&1)){
                if(id===WATER){ if(!(W[q]&7) && !(seas&&S[p-PP])){ code=1|FULL<<6|(W[p+PP]&7?0:1)<<29; edge=(W[q]&8)<<8|(W[q]&16)<<10; } }
                else {
                  const l=V[q-su], r=V[q+su], b=V[q-sv], t=V[q+sv], me=V[q];
                  code=1|(corner(me,l,b,V[q-su-sv])|corner(me,r,b,V[q+su-sv])<<5|corner(me,r,t,V[q+su+sv])<<10|corner(me,l,t,V[q-su+sv])<<15)<<6|(W[q]&7)<<26;
                  // a wall rises there: crease. The block ends there: outward edge. Otherwise the surface simply goes on.
                  edge=(l&1?2:V[p-su]&1?0:1)|(r&1?2:V[p+su]&1?0:1)<<2|(b&1?2:V[p-sv]&1?0:1)<<4|(t&1?2:V[p+sv]&1?0:1)<<6;
                  edge|=(W[q]&8)<<8|(W[q]&16)<<10;
                  if(tones&&GREEN[id]) edge|=tones[(p-PP)%PP]<<8;
                }
              }
              mask[m]=code; rim[m]=edge; who[m]=id; any|=code;
            }
          }
          if(!any) continue;
          m=0;
          for(let j=0;j<N2;j++) for(let i=0;i<U;){
            const code=mask[m];
            if(!code){ i++; m++; continue; }
            const c=[code>>6&31,code>>11&31,code>>16&31,code>>21&31], id=who[m], wet=code>>26&7, surface=code>>29&1, tone=rim[m]>>8;
            let w=1, h=1, far=rim[m]&192;                      // merging keeps each outer edge of one kind along its length
            const near=rim[m]&48, left=rim[m]&3;
            if(c[0]===c[1]&&c[3]===c[2]) while(i+w<U && mask[m+w]===code && who[m+w]===id && (rim[m+w]&240)===(near|far) && rim[m+w]>>8===tone) w++;
            const right=rim[m+w-1]&12;
            if(c[0]===c[3]&&c[1]===c[2]) grow: for(;j+h<N2;h++){
              const o=m+h*U, end=rim[o]&192;
              if((rim[o]&3)!==left || (rim[o+w-1]&12)!==right) break;
              for(let t=0;t<w;t++) if(mask[o+t]!==code || who[o+t]!==id || (rim[o+t]&192)!==end || rim[o+t]>>8!==tone) break grow;
              far=end;
            }
            for(let y=0;y<h;y++) mask.fill(0,m+y*U,m+y*U+w);
            const n=id===WATER?1:0; let o=count[n]*48, B=bufs[n];
            if(o+48>B.length){ const big=new Uint8Array(B.length*2); big.set(B); B=bufs[n]=big; }
            const light=x=>(x&3)*3-(x>>2), flip=light(c[0])+light(c[2])<light(c[1])+light(c[3])?1:0, pic=layer[id], more=tone|pic>>8<<4|GLOW[id]<<7, lies=spin[id]<<6;
            for(let e=0;e<4;e++,o+=12){
              const x=s>0?(e+flip)&3:(4-e+flip)&3, cu=x===1||x===2?1:0, cv=x>1?1:0;
              pos[a]=k+(s>0?1:0); pos[u]=lo[u]+i+(cu?w:0); pos[v]=lo[v]+j+(cv?h:0);
              const sink=surface&&(face===3||(a===0?cu:a===2?cv:0))?32:0;   // the water surface lies a little lower
              B[o]=pos[0]; B[o+1]=pos[1]; B[o+2]=pos[2]; B[o+3]=face|cu<<3|cv<<4|sink|lies;
              B[o+4]=pic&255; B[o+5]=(c[x]&3)*85; B[o+6]=(c[x]>>2)*63; B[o+7]=wet*36;
              B[o+8]=w; B[o+9]=h; B[o+10]=left|right|near|far; B[o+11]=more;
            }
            count[n]++; i+=w; m+=w;
          }
        }
        at.push(count[0]);
      }
    }
    const verts=new Uint8Array((count[0]+count[1])*48);
    verts.set(bufs[0].subarray(0,count[0]*48)); verts.set(bufs[1].subarray(0,count[1]*48),count[0]*48);
    let leafs=null; if(plants) for(let i=0;i<plants.length;i+=4){ const k=plants[i+3]&8191; if(k===20||k===21||k===22||k>31){ (leafs||(leafs=[])).push(plants[i],plants[i+1],plants[i+2],k); if(plants[i+1]>=top) top=Math.min(H,plants[i+1]+2); } }
    const lists=[null,null,null]; if(skip&&bits) bits=bits.filter(i=>!skip.includes(i)); if(seas||molten||bits||leafs) partMesh(raw,bits,seas,molten,leafs,lists);
    return {verts, at, solid:count[0], water:count[1], y0:lo[1], y1:top, parts:lists[0], sea:lists[1], glass:lists[2]};
  }
  /* ---- water and lava with their slopes ----
     How high it stands at a corner is the mean of the four cells around it: a full one counts ten times, open air pulls it down, a wall does not count, and where more of the same
     falls from above it reaches all the way up. The current runs from high to low. */
  const highOf=(d,f,p)=>{ const id=d[p]; return FORM[id]===f ? p+PP<d.length&&FORM[d[p+PP]]===f?1:DEEP[id] : FORM[id]&&FORM[id]!==2&&FORM[id]!==3 ? -1 : 0; };
  const calm=(d,p)=>{ const c=p%PP, x=c%P, z=c/P|0; if(p+PP<d.length&&FORM[d[p+PP]]===2) return true;                    // still water: all around it stands as high as here, or there is a wall
    for(let b=-1;b<2;b++) for(let a=-1;a<2;a++){ if(x+a<0||x+a>=P||z+b<0||z+b>=P) continue; const id=d[p+a+b*P]; if(id===WATER){ if(p+PP<d.length&&FORM[d[p+a+b*P+PP]]===2) return false; } else if(!FORM[id]||FORM[id]===2||FORM[id]===3){ if(a&&b){ const m=highOf(d,2,p+a), n=highOf(d,2,p+b*P); if(m<=0&&n<=0) continue; } return false; } } return true; };
  function currentIn(d,p){                                                  // of the water or lava in this cell: [x, z], not longer than 1, or null
    const f=FORM[d[p]], own=DEEP[d[p]]; let x=0, z=0;
    for(const [a,b] of SIDES4){ const q=p+a+b*P, id=d[q]; let h=0; if(FORM[id]===f) h=own-DEEP[id]; else if(!FORM[id]){ if(q>=PP&&FORM[d[q-PP]]===f) h=own-DEEP[d[q-PP]]+8/9; } x+=a*h; z+=b*h; }
    const l=Math.hypot(x,z); return l<.001?null:[x/l,z/l];
  }
  /* Everything that is not a full block, side by side, twenty bytes per corner: the twelve from above, but the size in sixteenths, then the place within the block and in what it is
     measured (1: sixteenths, 2: hundred and forty-fourths, 3: eightieths, counted from one cell before), then the place in the picture, for sides that say so themselves. Three lists: solid things, water, glass.
     The lines run along real edges only: where the same surface goes on, there is none; where something rises, it is a crease. */
  const heaps=[1,2,3].map(()=>({a:new Uint8Array(1<<13),n:0}));
  /* What the new plants, the crops, the rails and the torches look like: a list of four-cornered pictures, made once for each kind. A corner is x, y, z in sixteenths and its place in the
     picture; a cell is counted from one to the left, below and in front, so that something may stick out of it */
  const sprouts=[];
  /* nth: how many of its kind follow above it (below it, if it hangs): the last one of a row can look different, see `end` in kinds.js */
  function sprout(k,nth=0){
    const n0=nth>3?3:nth, name=n0?k+n0*1000:k; if(sprouts[name]) return sprouts[name]; const o=k===20?{look:'i',pics:[T.torch]}:k<32?{look:'=',pics:[T.rail],way:k-21}:T.plants[k-32], out=sprouts[name]=[]; if(!o) return out; let [p,p2]=o.pics; if(o.end&&!n0) p=o.end; if(o.spike) p=o.spike[n0];
    const quad=(pic,pts,uv,glow,one)=>{ const T2=FINE[pic]?32:16, c=[0,1,2,3].map(i=>[...pts[i].map(v=>Math.round((v+16)*5)),[uv[0],uv[2],uv[2],uv[0]][i],[T2-uv[3],T2-uv[3],T2-uv[1],T2-uv[1]][i], 1|((i===1||i===2)===uv[2]>uv[0]?2:0)|(i>1===uv[3]>uv[1]?4:0)]); out.push({pic,c,glow}); if(!one) out.push({pic,c:[c[1],c[0],c[3],c[2]],glow}); }, all=[0,0,16,16];
    const cross=(pic,y)=>{ for(const [a,b] of [[1,15],[15,1]]) quad(pic,[[a,y,1],[b,y,15],[b,y+16,15],[a,y+16,1]],all); }, spun=(q,n)=>{ let [x,y,z]=q; for(;n>0;n--) [x,z]=[16-z,x]; return [x,y,z]; };
    if(o.look==='m'){ for(const b of [...MODELS[o.model],...(o.crown&&o.crown[n0]!==undefined?MODELS[o.crown[n0]]:[])]) for(let f=0;f<6;f++){ const q=b[6]&&b[6][f]; if(!q||q.length<3) continue; const r=q[5]||0, at=(s,t)=>{ const c=r===0?T.corner[f](b,s,t):r===1?T.corner[f](b,1-t,s):r===2?T.corner[f](b,1-s,1-t):T.corner[f](b,t,1-s); return b[7]?leaned(b[7],c):c; }; quad(q[0],[at(0,1),at(1,1),at(1,0),at(0,0)],q.slice(1,5),SHINE[q[0]],1); out.at(-1).f=f; } }
    else if(o.look==='x'||o.look==='^'){ cross(p,0); if(p2) cross(p2,16); if(o.pics[2]){ quad(o.pics[2],[[10,15,15],[10,15,1],[8,30,1],[8,30,15]],all,0,1); quad(o.pics[3],[[10,15,1],[10,15,15],[8,30,15],[8,30,1]],all,0,1); } }
    else if(o.look==='#') for(const a of [4,12]){ quad(p,[[a,-1,0],[a,-1,16],[a,15,16],[a,15,0]],all); quad(p,[[0,-1,a],[16,-1,a],[16,15,a],[0,15,a]],all); }
    else if(o.look==='_') quad(p,[[0,.3,16],[16,.3,16],[16,.3,0],[0,.3,0]],all);
    else if(o.look==='=') quad(p,(o.way?[[16,1,16],[16,1,0],[0,1,0],[0,1,16]]:[[0,1,16],[16,1,16],[16,1,0],[0,1,0]]),all);
    else if(o.look==='|') quad(p,[[0,0,.8],[16,0,.8],[16,16,.8],[0,16,.8]].map(q=>spun(q,o.way)),all);
    else { const lean=o.look==='w', S=.38268, C=.92388, at=lean?(x,y,z)=>spun([8+x,3.5+C*y-S*z,S*y+C*z],o.way):(x,y,z)=>[x+8,y,z+8];                 // on a wall it stands off by 22.5 degrees
      for(const [y0,y1,v0,v1,glow] of [[0,8,8,16,0],[8,10,6,8,1]]) for(const [a,b,c2,d2] of [[-1,1,1,1],[1,1,1,-1],[1,-1,-1,-1],[-1,-1,-1,1]]) quad(p,[at(a,y0,b),at(c2,y0,d2),at(c2,y1,d2),at(a,y1,b)],[7,v0,9,v1],glow,1); quad(p,[at(-1,10,1),at(1,10,1),at(1,10,-1),at(-1,10,-1)],[7,6,9,8],1,1); quad(p,[at(-1,0,-1),at(1,0,-1),at(1,0,1),at(-1,0,1)],[7,13,9,15],0,1); }
    for(const q of out){ const a=(q.f===undefined?3:q.f)>>1, u=(a+1)%3, v=(a+2)%3, mu=(q.c[0][u]+q.c[1][u]+q.c[2][u]+q.c[3][u])/4, mv=(q.c[0][v]+q.c[1][v]+q.c[2][v]+q.c[3][v])/4; q.b=q.c.map(c=>(c[u]>mu?8:0)|(c[v]>mv?16:0)); }          // which way each corner points: that way a face grows by half a pixel on the screen, so no gap shows between two of them
    return out;
  }
  // a box that leans: turned around one axis (0 x, 1 y, 2 z) by so many degrees, about a point
  const leaned=([axis,deg,ox,oy,oz],p)=>{ const a=deg*Math.PI/180, C=Math.cos(a), S=Math.sin(a), x=p[0]-ox, y=p[1]-oy, z=p[2]-oz; return axis===0?[ox+x,oy+C*y-S*z,oz+S*y+C*z]:axis===1?[ox+C*x+S*z,oy+y,oz-S*x+C*z]:[ox+C*x-S*y,oy+S*x+C*y,oz+z]; };
  function partMesh(d,cells,seas,molten,leafs,lists){
    for(const h of heaps) h.n=0;
    const at=(x,y,z)=>y<0?STONE:y>=H||x<-1||x>CS||z<-1||z>CS?0:d[idx(x,y,z)], known=new Map(), side=(x,y,z)=>k=>k<4?at(x+SIDES4[k][0],y,z+SIDES4[k][1]):at(x,k===5?y-1:y+1,z), room=k=>{ const h=heaps[k]; if((h.n+1)*80>h.a.length){ const big=new Uint8Array(h.a.length*2); big.set(h.a); h.a=big; } return h.n++*80; };
    let rows=null; const kindIn=(x,y,z)=>{ if(!rows){ rows=new Map(); if(leafs) for(let i=0;i<leafs.length;i+=4) rows.set(leafs[i]+leafs[i+1]*64+leafs[i+2]*16384,leafs[i+3]); } return rows.get(x+y*64+z*16384); };
    const boxes=(id,x,y,z)=>{ const k=idx(x,y,z); let b=known.get(k); if(!b) known.set(k,b=SHAPE[id]===7?dustBoxes(VAR[id],links((a,c,e)=>{ const n=at(x+a,y+c,z+e), p=n?0:kindIn(x+a,y+c,z+e); return n||(p>31?N+p-32:0); })):shape(id,side(x,y,z))); return b; };
    let clear=0;                                                            // glass hides only glass of its own kind
    const inside=(X,Y,Z)=>{ const x=Math.floor(X/16), y=Math.floor(Y/16), z=Math.floor(Z/16), id=at(x,y,z), f=FORM[id]; if(f===1) return true; if(f===5) return id===clear; if(f!==4) return false; const p=X-x*16, q=Y-y*16, r=Z-z*16; for(const b of boxes(id,x,y,z)) if(!b[7]&&!b[8]&&p>b[0]&&p<b[3]&&q>b[1]&&q<b[4]&&r>b[2]&&r<b[5]) return true; return false; };
    const in3=p=>inside(p[0],p[1],p[2]), q=[0,0,0], on=[0,0,0];
    if(cells) for(const i of cells){
      const y=i/PP|0, z=(i%PP/P|0)-1, x=i%P-1; if(x<0||x>=CS||z<0||z>=CS) continue; const id=d[i], c0=[x*16,y*16,z*16], cover=V[i+PP]>1?252:0, tone=(W[i+PP]&8)|(W[i+PP]&16)<<2, k0=THIN[id]?2:0; clear=FORM[id]===5?id:0;
      for(const b of boxes(id,x,y,z)){ const lean=b[7], fine=lean||b[0]%1||b[1]%1||b[2]%1||b[3]%1||b[4]%1||b[5]%1||b[0]<0||b[2]<0; for(let f=0;f<6;f++){ const skin=b[6]?b[6][f]:null; if(skin===0) continue;
        const a=f>>1, s=f&1?1:-1, u=(a+1)%3, v=(a+2)%3, plane=s>0?b[3+a]:b[a], w=b[3+u]-b[u], h=b[3+v]-b[v], P0=(pu,pv,out)=>{ q[a]=c0[a]+plane+s*out; q[u]=c0[u]+pu; q[v]=c0[v]+pv; return q; };
        if(y===0&&f===2&&!plane) continue; const flat=b[3+a]===b[a]; if(!w||!h) continue;
        let shut=!lean; if(shut) for(const [g,k] of [[.5,.5],[.08,.08],[.92,.08],[.08,.92],[.92,.92]]) if(!in3(P0(b[u]+w*g,b[v]+h*k,.5))){ shut=false; break; } if(shut) continue;       // nobody can see it
        const rim=(pu,pv)=>in3(P0(pu,pv,.5))?2:in3(P0(pu,pv,-.5))?0:1, mu=b[u]+w/2, mv=b[v]+h/2, pic=skin?skin[0]:FACES[f][id], shine=GLOW[id]||SHINE[pic], edge=flat||shine||lean?0:rim(b[u]-.5,mv)|rim(b[3+u]+.5,mv)<<2|rim(mu,b[v]-.5)<<4|rim(mu,b[3+v]+.5)<<6;
        const lit=lean?[3,3,3,3]:[0,1,2,3].map(k=>{ const cu=k===1||k===2, cv=k>1, pu=cu?b[3+u]:b[u], pv=cv?b[3+v]:b[v], du=cu?.7:-.7, dv=cv?.7:-.7, A=in3(P0(pu+du,pv-dv,.7))?1:0, C=in3(P0(pu-du,pv+dv,.7))?1:0, D=in3(P0(pu+du,pv+dv,.7))?1:0; return A&C?0:3-A-C-D; }), flip=lit[0]+lit[2]<lit[1]+lit[3]?1:0;
        let o=room(k0); const B=heaps[k0].a, more=tone|(pic>>8&3)<<4|pic>>10|shine<<7, turn=(SPIN[f][id]||0)<<6;
        for(let e=0;e<4;e++,o+=20){ const k=s>0?(e+flip)&3:(4-e+flip)&3, cu=k===1||k===2?1:0, cv=k>1?1:0; B[o]=x; B[o+1]=y; B[o+2]=z; B[o+3]=f|cu<<3|cv<<4|turn; B[o+4]=pic&255; B[o+5]=lit[k]*85; B[o+6]=cover; B[o+7]=0; B[o+8]=w; B[o+9]=h; B[o+10]=edge; B[o+11]=more;
          q[a]=plane; q[u]=cu?b[3+u]:b[u]; q[v]=cv?b[3+v]:b[v]; if(fine){ const c=lean?leaned(lean,q):q; B[o+12]=Math.round((c[0]+16)*5); B[o+13]=Math.round((c[1]+16)*5); B[o+14]=Math.round((c[2]+16)*5); B[o+15]=3; } else { B[o+12]=q[0]; B[o+13]=q[1]; B[o+14]=q[2]; B[o+15]=1; } B[o+16]=B[o+17]=B[o+18]=B[o+19]=0; on[a]=s>0?1:0; on[u]=cu; on[v]=cv;
          if(skin&&skin.length>1){                                          // this side says itself which part of the picture it shows: left, top, right, bottom, quarters turned to the right
            const X=on[0]&&b[3]!==b[0]?1:0, Y=on[1]&&b[4]!==b[1]?1:0, Z=on[2]&&b[5]!==b[2]?1:0, s0=f===0?Z:f===1?1-Z:f===4?1-X:X, t0=f===3?Z:f===2?1-Z:1-Y, r=skin[5]||0, p1=r===0?s0:r===1?t0:r===2?1-s0:1-t0, p2=r===0?t0:r===1?1-s0:r===2?1-t0:s0;
            B[o+16]=skin[1]+(skin[3]-skin[1])*p1; B[o+17]=(FINE[pic]?32:16)-(skin[2]+(skin[4]-skin[2])*p2); B[o+18]=FINE[pic]?3:1; B[o+19]=1|(skin[3]>skin[1]===p1>.5?2:0)|(skin[4]>skin[2]===p2>.5?0:4); } }
      } }
    }
    const enders=k=>k>31&&T.plants[k-32]&&(T.plants[k-32].end||T.plants[k-32].crown||T.plants[k-32].spike);
    if(leafs) for(let i=0;i<leafs.length;i+=4){ const x=leafs[i], y=leafs[i+1], z=leafs[i+2], p=idx(x,y,z), cover=V[p+PP]>1?252:0, tone=(W[p+PP]&8)|(W[p+PP]&16)<<2;
      const kind=leafs[i+3]; let nth=0; if(enders(kind)){ const d=T.plants[kind-32].look==='^'?-1:1; while(nth<2&&kindIn(x,y+(nth+1)*d,z)===kind) nth++; if(nth===2&&T.plants[kind-32].spike&&kindIn(x,y-d,z)!==kind) nth=3; }
      for(const q of sprout(kind,nth)){ let o=room(0); const B=heaps[0].a; for(let e=0;e<4;e++,o+=20){ const c=q.c[e]; B[o]=x; B[o+1]=y; B[o+2]=z; B[o+3]=(q.f===undefined?3:q.f)|q.b[e]; B[o+4]=q.pic&255; B[o+5]=255; B[o+6]=cover; B[o+7]=0; B[o+8]=B[o+9]=16; B[o+10]=0; B[o+11]=tone|(q.pic>>8&3)<<4|q.pic>>10|(q.glow?128:0); B[o+12]=c[0]; B[o+13]=c[1]; B[o+14]=c[2]; B[o+15]=3; B[o+16]=c[3]; B[o+17]=c[4]; B[o+18]=FINE[q.pic]?3:1; B[o+19]=c[5]; } } }
    for(const [f,list,k0] of [[2,seas,1],[3,molten,0]]) if(list) for(const i of list){
      const y=i/PP|0, z=(i%PP/P|0)-1, x=i%P-1; if(x<0||x>=CS||z<0||z>=CS) continue; const id=d[i], own=highOf(d,f,i), tone=(W[i+PP]&8)|(W[i+PP]&16)<<2, high=(a,b)=>highOf(d,f,i+a+b*P);
      const mean=(h1,h2,a,b)=>{ if(own>=1||h1>=1||h2>=1) return 1; let t=0, n=0; const add=h=>{ if(h>=.8){ t+=h*10; n+=10; } else if(h>=0){ t+=h; n++; } }; if(h1>0||h2>0){ const h=high(a,b); if(h>=1) return 1; add(h); } add(own); add(h1); add(h2); return t/n; };
      const n=high(0,-1), e=high(1,0), so=high(0,1), w=high(-1,0), C=[[mean(n,w,-1,-1),mean(so,w,-1,1)],[mean(n,e,1,-1),mean(so,e,1,1)]], way=own<1?currentIn(d,i):null, turn=way?1+(Math.round(Math.atan2(way[1],way[0])/6.283185*250)+250)%250:0, pic=FACES[3][id], more=tone|pic>>8<<4|GLOW[id]<<7;
      const above=i+PP<d.length?d[i+PP]:0, below=i>=PP?d[i-PP]:STONE;
      const side6=(face,pts,run)=>{ let o=room(k0); const B=heaps[k0].a, a=face>>1, u=(a+1)%3, v=(a+2)%3; for(let e2=0;e2<4;e2++,o+=20){ const k=face&1?e2:(4-e2)&3, cu=k===1||k===2?1:0, cv=k>1?1:0, p=pts(cu,cv); B[o]=x; B[o+1]=y; B[o+2]=z; B[o+3]=face|cu<<3|cv<<4; B[o+4]=pic&255; B[o+5]=255; B[o+6]=0; B[o+7]=0; B[o+8]=B[o+9]=16; B[o+10]=0; B[o+11]=more;
        B[o+12]=Math.round(p[0]*144); B[o+13]=Math.round(p[1]*144); B[o+14]=Math.round(p[2]*144); B[o+15]=2; B[o+16]=run; B[o+17]=0; B[o+18]=run?2:0; B[o+19]=0; } };
      if(FORM[above]!==f && !(FORM[above]===1 && Math.min(C[0][0],C[0][1],C[1][0],C[1][1])>=1)) side6(3,(cu,cv)=>[cv,C[cv][cu],cu],turn);          // the surface: u runs along z, v along x
      if(FORM[below]!==f && FORM[below]!==1) side6(2,(cu,cv)=>[cv,.007,cu],0);
      for(const [face,a,b] of [[0,-1,0],[1,1,0],[4,0,-1],[5,0,1]]){ const g=FORM[d[i+a+b*P]]; if(g===f||g===1) continue; const at1=face===1?.993:.007, z1=face===5?.993:.007;
        if(a) side6(face,(cu,cv)=>[at1,cu?C[face===1?1:0][cv]:0,cv],0); else side6(face,(cu,cv)=>[cu,cv?C[cu][face===5?1:0]:0,z1],0); }
    }
    heaps.forEach((h,k)=>{ if(h.n) lists[k]=h.a.slice(0,h.n*80); });
  }
  /* ---- distant land ----
     Tiles of 64 x 64 blocks, built from cubes of n = 1, 2 or 4 blocks. With n = 1 every block is there, only plants and fine corner
     shading are left out. In coarser tiles trunks keep their real width, because thick trunks are what gives them away. Sun and shade
     are worked out here once, since the shadow map does not reach that far. Eight bytes per corner:
     x, y, z in blocks, direction + corner bits | texture, light from the sky, which sixteenth of the tile + sunlit, tone of the grass + water depth.
     Faces are sorted by direction, so that sides facing away from the player need not be drawn at all. */
  const TILE=64, ORDER=[0,4,1,5,3,2], fars={}, faces=[0,1,2,3,4,5,6].map(()=>({a:new Uint8Array(1<<14),n:0}));
  const tally=new Uint16Array(N);
  const SUNX=.641, SUNZ=.487;                                               // how far the light moves sideways per block of height
  function quad(list,face,layer,x,y,z,w,h,light,part,tone,sink,glow,spin){        // w and h along the two axes that follow the direction's own
    const f=faces[list]; if((f.n+1)*32>f.a.length){ const big=new Uint8Array(f.a.length*2); big.set(f.a); f.a=big; }
    const a=face>>1, u=(a+1)%3, v=(a+2)%3, B=f.a; let o=f.n++*32;
    for(let e=0;e<4;e++,o+=8){
      const c=face&1?e:(4-e)&3, cu=c===1||c===2?1:0, cv=c>1?1:0; pos[0]=x; pos[1]=y; pos[2]=z; if(cu) pos[u]+=w; if(cv) pos[v]+=h;
      B[o]=pos[0]; B[o+1]=pos[1]; B[o+2]=pos[2]; B[o+3]=face|cu<<3|cv<<4|(sink&&(face===3||(a===0?cu:a===2?cv:0))?32:0)|(spin||0)<<6; B[o+4]=layer&255; B[o+5]=light; B[o+6]=part|layer>>8<<5|(glow?128:0); B[o+7]=tone;
    }
  }
  function distant(tx,tz,n,flat,edits){
    const C=TILE/n, R=C+2, RR=R*R, HH=H/n, per=CS/n, cube=n*n*n, four=TILE/CS;
    const F=fars[n]||(fars[n]={cell:new Uint16Array(RR*(HH+2)),tone:new Uint8Array(RR),lid:new Int16Array(RR),mask:new Int32Array(C*Math.max(C,HH)),data:[]}), {cell,tone,lid,mask}=F; cell.fill(0);
    for(const f of faces) f.n=0; let top=0; const posts=[];
    for(let b=0;b<four;b++) for(let a=0;a<four;a++){
      const {data:d,tones}=generate(tx*four+a,tz*four+b,flat,edits[a+b*four]||[],true); let end=d.length; while(end&&!d[end-1]) end--; const tall=Math.ceil(end/PP); top=Math.max(top,tall);
      if(n===1){
        const x0=a?0:-1, x1=a===3?CS:CS-1, z0=b?0:-1, z1=b===3?CS:CS-1;         // the outermost columns come from beyond the tile
        for(let z=z0;z<=z1;z++) for(let x=x0;x<=x1;x++){ const c=x+1+P*(z+1), t=a*CS+x+1+R*(b*CS+z+1); tone[t]=tones[c]; for(let y=0;y<tall;y++) cell[t+RR*y]=COARSE[d[c+PP*y]]; }
        continue;
      }
      let base=0; deep: for(;base<H;base++) for(let q=0;q<PP;q++){ const id=d[q+PP*base]; if(!id||id===WATER) break deep; }
      const first=Math.max(0,Math.floor(base/n)-1);
      for(let j=0;j<per;j++) for(let i=0;i<per;i++){
        const t=a*per+i+1+R*(b*per+j+1); tone[t]=tones[i*n+(n>>1)+1+P*(j*n+(n>>1)+1)];
        for(let k=0;k<first;k++) cell[t+RR*k]=STONE;
        for(let k=first;k*n<tall;k++){
          let full=0, wet=0, thin=0, pick=0, most=0;
          for(let y=k*n;y<k*n+n;y++) for(let z=j*n;z<j*n+n;z++) for(let x=i*n;x<i*n+n;x++){
            const p=x+1+P*(z+1+P*y), id=COARSE[d[p]]; if(!id||LOG[id]) continue; if(id===WATER){ wet++; continue; }
            const over=y<H-1?COARSE[d[p+PP]]:0, q=tally[id]+=over&&over!==WATER?1:n*n;      // what lies on top is what you see
            full++; if(LEAFY[id]) thin++; if(q>most){ most=q; pick=id; }
          }
          if(full) tally.fill(0);
          cell[t+RR*k]=full*2>=cube||thin*2.6>=cube?pick:(wet+full)*2>=cube&&wet||wet*3>=cube?WATER:0;
        }
      }
      for(let z=0;z<CS;z++) for(let x=0;x<CS;x++) for(let y=0;y<tall;y++) if(LOG[d[idx(x,y,z)]]){            // trunks and posts, exactly where they stand
        const id=d[idx(x,y,z)]; let e=y; while(e<tall && d[idx(x,e,z)]===id) e++;
        for(const [face,i,j] of [[0,-1,0],[1,1,0],[4,0,-1],[5,0,1]]) for(let q=y;q<e;q++) if(!d[idx(x+i,q,z+j)]){ let r=q; while(r<e && !d[idx(x+i,r,z+j)]) r++; posts.push(face,id,a*CS+x,q,b*CS+z,r-q); q=r; }
        y=e;
      }
    }
    top=Math.min(HH,Math.ceil(top/n));
    if(n>1) for(let k=-1;k<=C;k++) for(const [to,from] of [[R*(k+1),1+R*(k+1)],[R*(k+1)+R-1,C+R*(k+1)],[k+1,k+1+R],[k+1+R*(R-1),k+1+R*C]]){ tone[to]=tone[from]; for(let y=0;y<top;y++) cell[to+RR*y]=cell[from+RR*y]; }
    // lid: the highest thing in every column. Below thick rock it is dark: hollows are filled with gloom, so nobody sees through a hill
    const GLOOM=N-1, thick=Math.ceil(3/n);
    let low=top; for(let c=0;c<RR;c++){ let rock=0, y=top-1; while(y>=0&&(!cell[c+RR*y]||cell[c+RR*y]===WATER)) y--; lid[c]=y; for(;y>=0;y--){ const id=cell[c+RR*y]; if(id&&id!==WATER){ if(!LEAFY[id]) rock++; } else if(rock>=thick) cell[c+RR*y]=GLOOM; else if(y<low) low=y; } if(lid[c]+1<low) low=lid[c]+1; }
    const sunny=(x,y,z)=>{ let a=x+.5, b=z+.5; for(let k=y+1;k<top;k++){ a+=SUNX; b+=SUNZ; if(a>=C||b>=C) return 1; const id=cell[(a|0)+1+R*((b|0)+1)+RR*k]; if(id&&id!==WATER) return 0; } return 1; };
    const lo=[0,Math.max(0,low-1),0], hi=[C,top,C], stride=[1,RR,R], here=[0,0,0], part=n===1?4:n===2?3:9;
    for(let face=0;face<6;face++){
      const a=face>>1, s=face&1?1:-1, u=(a+1)%3, v=(a+2)%3, out=s*stride[a], U=hi[u]-lo[u], N3=hi[v]-lo[v], layer=FACES[face]; if(U<1||N3<1) continue;
      for(let k=lo[a];k<hi[a];k++){
        if(face===2&&k===0) continue; let any=0, m=0; const edge=n>1&&a!==1&&(s>0?k===C-1:k===0);
        for(let j=lo[v];j<hi[v];j++){
          let p=1+R+k*stride[a]+lo[u]*stride[u]+j*stride[v];
          for(let i=0;i<U;i++,p+=stride[u],m++){
            const id=cell[p]; let code=0;
            if(id){
              const q=p+out, next=cell[q];
              if(id===WATER){ if(!next) code=WATER; }
              else if(!next || next===WATER || edge && (!cell[p+RR] || cell[p+RR]===WATER)){                                      // at the rim of a coarse tile a short wall hides small steps
                here[a]=k; here[u]=lo[u]+i; here[v]=lo[v]+j; const x=here[0], y=here[1], z=here[2], c=p-RR*y; code=id;
                if(id!==GLOOM){
                  if(s>0 && next!==WATER && sunny(x+(a===0?1:0),y+(a===1?1:0),z+(a===2?1:0))) code|=4096;
                  if(!edge && y+(a===1?s:0)<lid[c+(a===1?0:out)]) code|=8192;                               // under a tree
                  if(GREEN[id]) code|=tone[c]<<14;
                  if(next===WATER){ let deep=0, w=q; while(deep<7&&cell[w]===WATER){ deep++; w+=RR; } code|=deep<<17; }
                }
              }
              if(code && n<4) code|=((x_(a,k,u,i,v,j,lo,0)>>part)|(x_(a,k,u,i,v,j,lo,2)>>part)<<2)<<20;
            }
            mask[m]=code; any|=code;
          }
        }
        if(!any) continue;
        for(let j=0,m=0;j<N3;j++) for(let i=0;i<U;){
          const code=mask[m]; if(!code){ i++; m++; continue; }
          let w=1, h=1; while(i+w<U && mask[m+w]===code) w++;
          grow: for(;j+h<N3;h++) for(let t=0;t<w;t++) if(mask[m+h*U+t]!==code) break grow;
          for(let y=0;y<h;y++) mask.fill(0,m+y*U,m+y*U+w);
          here[a]=k+(s>0?1:0); here[u]=lo[u]+i; here[v]=lo[v]+j; const id=code&4095, wet=id===WATER;
          quad(wet?6:ORDER.indexOf(face), face, id===GLOOM?3:layer[id], here[0]*n, here[1]*n, here[2]*n, w*n, h*n, id===GLOOM?70:code&8192?190:243, code>>20|(code&4096?16:0), code>>14&7|(code>>17&7)<<3, wet, GLOW[id], SPIN[face][id]);
          i+=w; m+=w;
        }
      }
    }
    for(let i=0;i<posts.length;i+=6){
      const [face,id,x,y,z,h]=[posts[i],posts[i+1],posts[i+2],posts[i+3],posts[i+4],posts[i+5]], a=face>>1, X=x+(face===1?1:0), Z=z+(face===5?1:0);
      const lit=face&1&&sunny(((x+(face===1?1:0))/n)|0,Math.min(top-1,((y+h/2)/n)|0),((z+(face===5?1:0))/n)|0);
      quad(ORDER.indexOf(face),face,SIDE[id],X,y,Z,a===0?h:1,a===0?1:h,190,(n===2?(x>>4)|(z>>4)<<2:0)|(lit?16:0),0,false);
    }
    const total=faces.reduce((t,f)=>t+f.n,0), verts=new Uint8Array(total*32), at=[0]; let o=0;
    for(const f of faces){ verts.set(f.a.subarray(0,f.n*32),o); o+=f.n*32; at.push(o/32); }
    return {verts, at, y0:lo[1]*n, y1:Math.min(H,top*n)};
  }
  // position along x (which 0) or z (which 2) of a cell given in slice coordinates
  const x_=(a,k,u,i,v,j,lo,which)=>a===which?k:u===which?lo[u]+i:lo[v]+j;
  chart();

  /* ---- how light it is, for the Vanilla look ----
     Every cell knows how much daylight and how much lamplight reaches it, 0 to 15 each, as the two halves of a byte: daylight*16+lamplight. Daylight falls straight
     down without loss; every other step, and every block of leaves or water, takes one away. This looks at one chunk alone; the page joins the chunks (vanilla.js). */
  const STEP=[-1,1,-PP,PP,-P,P];      // what a block takes away (15: nothing gets through), and which of its sides are closed: -x +x -y +y -z +z
  const RIM=new Uint8Array(PP), PLANTLAMP=new Uint8Array(512), lampOf=k=>PLANTLAMP[k&511]; PLANTLAMP[17]=PLANTLAMP[18]=PLANTLAMP[20]=14; T.plants.forEach((o,k)=>{ if(o.lamp) PLANTLAMP[32+k]=o.lamp; if(o.wet) DRENCHED[k]=1; });                   // torches, and vines with their glowing berries
  for(let c=0;c<PP;c++) RIM[c]=(c%P===0?1:0)|(c%P===P-1?2:0)|(c<P?16:0)|(c>=PP-P?32:0);
  let way=new Int32Array(1<<15);
  function light(d,plants){
    const L=new Uint8Array(d.length), high=new Int16Array(PP); let n=0; const put=p=>{ if(n===way.length){ const w=new Int32Array(n*2); w.set(way); way=w; } way[n++]=p; };
    const run=s=>{ const keep=s?15:240; for(let i=0;i<n;i++){ const p=way[i], v=L[p]>>s&15; if(v<2) continue; const rim=RIM[p%PP]|(p<PP?4:0)|(p>=PP*(H-1)?8:0)|SHUT[d[p]];
      for(let k=0;k<6;k++){ if(rim>>k&1) continue; const q=p+STEP[k], id=d[q], less=SWALLOW[id]; if(less===15||SHUT[id]>>(k^1)&1) continue; const w=s&&k===2&&v===15&&!less?15:v-(less||1); if(w>(L[q]>>s&15)){ L[q]=L[q]&keep|w<<s; put(q); } } } n=0; };
    for(let c=0;c<PP;c++){ let y=H; for(;y>0;y--){ const p=c+PP*(y-1), id=d[p]; if(SWALLOW[id]||SHUT[id]&8||y<H&&SHUT[d[p+PP]]&4) break; L[p]=240; } high[c]=y; }
    for(let c=0;c<PP;c++){ let t=high[c]+1; for(const k of [0,1,4,5]) if(!(RIM[c]>>k&1)) t=Math.max(t,high[c+STEP[k]]); for(let y=high[c];y<t&&y<H;y++) put(c+PP*y); }       // only where light can get in sideways or into water and leaves
    run(4);
    for(let i=0;i<plants.length;i+=4){ const v=lampOf(plants[i+3]), p=idx(plants[i],plants[i+1],plants[i+2]); if(v){ L[p]=L[p]&240|v; put(p); } }
    for(let p=0;p<d.length;p++){ const v=LAMP[d[p]]; if(v&&v>(L[p]&15)){ L[p]=L[p]&240|v; put(p); } }
    run(0); return L;
  }
  return {leaned,ISLES,CS,H,P,SEA,WATER,SIDE,TOP,BOTTOM,idx,setSeed,column,flow,generate,mesh,distant,survey,start,TILE,shape,stuffOf,cellOf,MATS,SHAPED,FENCES,LAST,SIDES4,light,lampOf,SWALLOW,SHUT,N,FORM,FACES,SPIN,THIN,LEAFY,GREEN,LAMP,GLOW,SHAPE,VAR,STUFF,ITEM,JOINS,LEVEL,DEEP,DRENCHED,OWN,currentIn,links,CONDUCT};
}
